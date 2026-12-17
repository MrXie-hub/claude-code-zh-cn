"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readTables, rebuild, patchAot } = require("../scripts/patch-aot.js");

function words(...values) {
  const bytes = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => bytes.writeUInt32LE(value, i * 4));
  return bytes;
}

// 只构造只读表，不需要可执行程序。前两条短常量共享同一段原文；
// 第三条与 Strings 表共享长记录；第四条有独占的可选哈希；第五条指向标识符。
function fixture(room = 48) {
  const image = Buffer.alloc(16384);
  image.write("BUNAOT01");
  image.writeBigUInt64LE(BigInt(image.length), 40);
  image.writeUInt32LE(6, 72);
  image.writeUInt32LE(2, 564);
  image.writeUInt32LE(2, 568);
  image.writeUInt32LE(1, 572);
  image.writeUInt32LE(2, 580);
  const tables = {
    11: words(0x38000000),
    12: words(11, 0xabcdef, (12 << 8) | 4, 0x123456),
    13: Buffer.from("Your prompt box!", "latin1"),
    14: Buffer.from([0, 1]),
    15: words(11, 15, 0x38000000, 0x38000002, 0x16000001, 0xabcdef, 0x556677),
    17: words(0, 0, 11, 0x12abcdef),
    22: words(0x44505943, 0, 0, 5),
  };
  let pos = 592;
  for (let i = 0; i < 28; i++) {
    if (i === 16) pos += room;
    const bytes = tables[i] || Buffer.alloc(0);
    image.writeUInt32LE(pos, 112 + 8 * i);
    image.writeUInt32LE(bytes.length, 116 + 8 * i);
    bytes.copy(image, pos);
    pos += Math.ceil(bytes.length / 16) * 16;
  }
  return image;
}

const strings = t => Array.from({ length: t.count }, (_, i) => t.decode(t.cell(i)));

test("AOT：短串转 UTF-16 不破坏共享前缀、独立记录、同名键或原始镜像", () => {
  const image = fixture(), original = Buffer.from(image);
  const source = readTables(image);
  assert.deepEqual(strings(source), ["Your prompt", "Your prompt box", "Your prompt", "box!", "Your prompt"]);
  const plan = new Map([[0, "你的提示词🙂"], [4, "提示："]]);
  const result = rebuild(image, source, plan);
  assert.deepEqual(image, original);
  assert.deepEqual(rebuild(image, source, plan), result);
  const after = readTables(result);
  assert.equal(after.placed, 0);
  assert.deepEqual(strings(after), ["你的提示词🙂", "Your prompt box", "Your prompt", "box!", "提示："]);
  assert.equal(after.cell(0).length, 7);
  assert.equal(after.cell(0).wide, true);
  assert.equal(after.cell(0).hashSlot, undefined);
  assert.equal(after.cell(1).wide, false);
  assert.equal(after.cell(1).offset, 0);
  for (const index of [11, 14, 17, 22]) assert.deepEqual(after.sections[index].bytes, source.sections[index].bytes);
});

test("AOT：独占哈希槽可改存范围，Strings 同时使用的哈希保持原样", () => {
  const image = fixture(16), source = readTables(image);
  // 去掉第四条的预存哈希，余下的共享哈希不能给第二条短串用。
  const meta = source.sections[12].offset;
  const cells = source.sections[15].offset;
  image.writeUInt32LE(12, 116 + 12 * 8);
  image.writeUInt32LE(0x18000002, cells + 12);
  assert.throws(() => rebuild(image, readTables(image), new Map([[0, "输入"]])), /独占/);
  // 将共享引用改为普通无哈希范围，释放第一个哈希槽。
  image.writeUInt32LE(0x18000002, source.sections[11].offset);
  const rebuilt = readTables(rebuild(image, readTables(image), new Map([[0, "输入"]])));
  assert.deepEqual(strings(rebuilt), ["输入", "Your prompt box", "Your prompt", "box!", "Your prompt"]);
  assert.equal(rebuilt.cell(2).hashSlot, undefined);
  assert.equal(rebuilt.cell(1).offset, 0);
  assert.equal(image.readUInt32LE(meta + 4), 0xabcdef);
});

test("AOT：长译文使用扩展记录，单字使用短标志，重复译文复用文本", () => {
  const image = fixture(1024), source = readTables(image), long = "文".repeat(256);
  const after = readTables(rebuild(image, source, new Map([[0, long], [2, long], [3, "框"]])));
  assert.equal(after.decode(after.cell(0)), long);
  assert.equal(after.cell(0).offset, after.cell(2).offset);
  assert.equal(after.constants.readUInt32LE(12) >>> 24, 0x59);
  assert.equal(after.decode(after.cell(3)), "框");
  assert.equal(after.listed.readUInt32LE(4), 0xabcdef);
});

test("AOT：拒绝未知构建、格式、重叠表、越界记录和空间不足，原件不变", () => {
  const image = fixture();
  assert.throws(() => patchAot(image, new Map(), { version: "2.1.351", sourceHash: "unknown" }), /指纹/);
  const source = readTables(image);
  for (const [offset, value, message] of [
    [72, 7, /格式/], [112 + 13 * 8, source.sections[12].offset, /重叠/],
    [580, 6, /尺寸/], [source.sections[22].offset + 12, 99, /尺寸/],
    [source.sections[15].offset, 0xfffffff0, /短常量/],
    [source.sections[15].offset + 8, 0x38000004, /索引越界/],
    [source.sections[15].offset + 16, 0x16000002, /字符串头越界/],
    [source.sections[12].offset + 8, 20, /文本越界/],
    [source.sections[12].offset + 12, 0, /预存哈希/],
  ]) {
    const bad = Buffer.from(image);
    bad.writeUInt32LE(value, offset);
    assert.throws(() => readTables(bad), message);
  }
  assert.throws(() => rebuild(image, source, new Map([[0, "中文".repeat(100)]])), /空间不足/);
  assert.deepEqual(image, fixture());
});

test("2.1.351 的帮助保留参数、示例和信任提醒", () => {
  const table = require("../cli-translations.json");
  for (const [prefix, required] of [
    [/^Check the health of your Claude Code installation\. Reads settings files in the current directory without a trust prompt\.$/, ["当前目录", "信任", "不会"]],
    ["Install the Claude Code native build. Use", ["[target]", "stable", "latest"]],
    ["Model for the current session. Use an alias", ["fable", "opus", "sonnet"]],
    ["Minimal mode: skip hooks (those defined in settings and by installed plugins; features built into Claude Code and", ["托管插件", "CLAUDE_CODE_SIMPLE=1", "ANTHROPIC_API_KEY", "apiKeyHelper", "OAuth", "--add-dir", "--plugin-dir"]],
    ["JSON Schema for structured output validation (only works", ["JSON Schema", "--print", '"required":["name"]']],
    ["Forward subagent text and thinking blocks", ["parent_tool_use_id", "--print", "--output-format=stream-json"]],
    ["Re-emit user messages from stdin", ["stdin", "stdout", "--input-format=stream-json", "--output-format=stream-json"]],
    ["Admin-managed (policy) settings and the hooks", ["仍然生效", "CLAUDE_CODE_SAFE_MODE=1"]],
    [/^Record the system prompt once per conversation.*except under --bare/, ["on", "默认值", "非云端、非后台", "--bare", "--system-prompt", "--append-system-prompt", "直到对话被压缩", "off", "每次请求"]],
    ["Trust the current folder for this run only", ["仅本次运行", "不再询问", "不带值", "PR 编号或基准分支", "之前", "仅用于你信任的文件夹", "Git 配置", "项目设置可以运行程序"]],
    [/^Run eval cases \(<eval dir>.*--trust-plugin/, ["--eval-dir", "`plugin@marketplace`", "以你的身份", "只有主动启用", "脚手架脚本和真实 MCP", "沙盒", "不保证安全", "不等于通过安全审查", "--trust-plugin"]],
    ["Allow rules and added directories in .claude/settings.json", ["不应用", "沙盒仍允许", "写入", "访问", ".claude/settings.local.json", "可以生效"]],
    ...["List configured MCP servers", "Get details about an MCP server"].map(prefix => [
      new RegExp(`^${prefix}.*Unapproved .*In a folder you have not trusted`), ["⏸ 待批准", "不会连接", "已获批准", "健康检查", "禁用", "尚未信任", "不会启动", "用户、插件和托管", "stdio", "未检查"],
    ]),
  ]) {
    const rows = table.filter(({ en }) => prefix instanceof RegExp ? prefix.test(en) : en.startsWith(prefix));
    assert.equal(rows.length, 1, String(prefix));
    for (const token of required) assert.ok(rows[0].zh.includes(token), token);
  }
});

test("AOT 专用片段不进入通用主表和旧字节码池，不改变快捷键", () => {
  const { DISPLAY_FRAGMENTS } = require("../scripts/patch-aot.js");
  const { POOL_TRANSLATIONS } = require("../scripts/patch-bytecode.js");
  const main = new Set(require("../cli-translations.json").map(x => x.en));
  const keys = text => text.match(/ctrl\+x (?:tab|c\/s|[fsx])|\/btw/g);
  for (const [en, zh] of DISPLAY_FRAGMENTS) {
    assert.ok(!main.has(en) && !POOL_TRANSLATIONS.has(en), en);
    assert.deepEqual(keys(zh), keys(en), en);
  }
});

test("2.1.351 的 mcp add 仅翻译说明和注释，不改命令、引号或参数顺序", () => {
  const examples = require("../cli-translations.json").filter(({ en }) =>
    en.startsWith("Add an MCP server to Claude Code.\n") && en.includes("claude mcp add --web"));
  assert.equal(examples.length, 1);
  const { en, zh } = examples[0];
  const commands = text => text.split("\n").filter(line => line.trim().startsWith("claude mcp add "));
  assert.equal(commands(en).length, 5);
  assert.deepEqual(commands(zh), commands(en));
  assert.equal(zh.match(/^  # .*\p{Script=Han}/gmu)?.length, 5);
});
