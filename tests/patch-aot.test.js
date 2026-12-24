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

test("AOT 文案差异审计直接读取常量并去重，不把它们当作 JS 源码", () => {
  const { collectAotInventory } = require("../scripts/generate-upstream-text-diff.js");
  const image = fixture();
  assert.deepEqual(collectAotInventory(image).sort(), ["Your prompt", "Your prompt box", "box!"]);
  assert.deepEqual(image, fixture());
  const translated = rebuild(image, readTables(image), new Map([[0, "提示词"], [1, "提示框"]]));
  assert.deepEqual(collectAotInventory(translated).sort(), ["Your prompt", "box!"]);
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

test("AOT：PE 和 Mach-O 必须分别匹配格式、版本、原件指纹、常量表与标题编号", () => {
  const { findAotBuild } = require("../scripts/patch-aot.js");
  const win = { format: "PE", version: "2.1.351", sourceHash: "75202132ee12f652d018d711092243bbfce75c36b450b3d705ade897f6196f5a" };
  const mac = { format: "MachO", version: "2.1.351", sourceHash: "0f19a841eeb28706d4264421655fdf2a456d256ec2f3a154ee7f0bce0171634c" };
  const image = fixture();
  for (const [context, other] of [[win, mac], [mac, win]]) {
    for (const invalid of [{ format: other.format }, { sourceHash: other.sourceHash }, { version: "2.1.352" }, { format: "ELF" }]) {
      assert.throws(() => patchAot(image, new Map(), { ...context, ...invalid }), /指纹/);
    }
    assert.throws(() => patchAot(image, new Map(), context), /构建常量表/);
  }
  const pe = findAotBuild(win.format, win.version);
  assert.deepEqual([pe.count, pe.placed], [202226, 126343]);
  assert.deepEqual([...pe.titles], [[178771, "Options:"], [178772, "Arguments:"], [185398, "Commands:"]]);
  assert.deepEqual([...findAotBuild(mac.format, mac.version).titles.keys()], [182088, 182089, 188697]);
  const ids = new Set(pe.displayIds);
  assert.equal(ids.size, pe.displayIds.length);
  assert.ok(pe.displayIds.every(i => Number.isInteger(i) && i >= 0 && i < pe.count));
  assert.equal(ids.size, 1013);
  for (const i of [7200, 7224, 97577, 143875, 186003, 190571, ...pe.titles.keys()]) assert.ok(ids.has(i));
  // 共享前缀、写给模型的计划修订/初始化指令和另一平台的标题不能跟着翻译。
  for (const i of [1060, 8555, 8569, 13443, 13785, 14286, 23367, 24680, 25165, 47201, 101678, 170943, 172225,
    ...findAotBuild(mac.format, mac.version).titles.keys()]) assert.ok(!ids.has(i));
  assert.deepEqual(image, fixture());
});

const samples = [
  {
    label: "Windows 2.1.351", env: "CCZH_WINDOWS_AOT_EXE", version: "2.1.351", format: "PE",
    sha256: "75202132ee12f652d018d711092243bbfce75c36b450b3d705ade897f6196f5a",
    layout: [92108800, 149256192, 310704128], count: 202226, placed: 126343,
    prompt: 7200, titles: [178771, 178772, 185398],
  },
  {
    label: "macOS 2.1.351", env: "CCZH_MACOS_AOT_351", version: "2.1.351", format: "MachO",
    sha256: "0f19a841eeb28706d4264421655fdf2a456d256ec2f3a154ee7f0bce0171634c",
    layout: [65716224, 122486784, 314490880], count: 205507, placed: 128011,
    prompt: 8763, titles: [182088, 182089, 188697],
  },
  {
    label: "macOS 2.1.358", env: "CCZH_MACOS_AOT_358", version: "2.1.358", format: "MachO",
    sha256: "82c0947e258f28cc8531d6d37fb367f06f2731c9bc06368a54038250c34b8d89",
    layout: [65355776, 124862464, 324632576], count: 211263, placed: 131909,
    prompt: 9127, titles: [188044, 188045, 194208],
    display: [8953, 9239, 96717, 96723, 104314, 108597, 125028, 125101, 125117, 152027, 183976, 191153, 194896],
    protected: [1146, 10530, 16801, 16802, 17643, 18285, 27673, 33061, 44377, 107392, 180207, 182104],
  },
  {
    label: "Windows 2.1.358", env: "CCZH_WINDOWS_AOT_358", version: "2.1.358", format: "PE",
    sha256: "3aa9da6362ba934b2fd096415918aab8281aa8c9d0fd03341477de9fbfaf5454",
    layout: [91992064, 151908352, 320057344], count: 208023, placed: 130253,
    prompt: 7455, titles: [184757, 184758, 190933],
    display: [7281, 7567, 95220, 95226, 102817, 107119, 123391, 123464, 123480, 148445, 180658, 187870, 191544],
    protected: [1093, 8832, 13865, 14202, 14680, 24029, 25340, 25825, 36842, 175299, 177256],
  },
];

test("AOT：两个版本各自锁定平台、原件、显示编号与标题，拒绝交叉套用", () => {
  const { findAotBuild } = require("../scripts/patch-aot.js");
  for (const sample of samples) {
    const { format, version, sha256, count, placed } = sample;
    const build = findAotBuild(format, version);
    assert.deepEqual([build.sha256, build.count, build.placed], [sha256, count, placed]);
    assert.deepEqual([...build.titles.keys()], sample.titles);
    assert.ok(build.displayIds.every((i, n, ids) => Number.isInteger(i) && i >= 0 && i < count && (!n || i > ids[n - 1])));
    assert.equal(build.displayIds.length, version === "2.1.351" ? 1013 : 1123);
    for (const i of [...sample.titles, ...sample.display || []]) assert.ok(build.displayIds.includes(i), `${sample.label}: ${i}`);
    for (const i of sample.protected || []) assert.ok(!build.displayIds.includes(i), `${sample.label}: ${i}`);
    for (const other of samples) if (other !== sample) {
      assert.throws(() => patchAot(fixture(), new Map(), { format, version, sourceHash: other.sha256 }), /指纹/);
    }
  }
  for (const format of ["MachO", "PE"]) {
    for (let i = 352; i <= 357; i++) assert.equal(findAotBuild(format, `2.1.${i}`), undefined);
  }
});

// 只读原件，在内存中重建，不执行程序，也不能作为运行验收报告。
for (const sample of samples) test(`${sample.label} 官方样本：静态重建、全量回读、英文参数和非显示项不变`, {
  skip: process.env[sample.env] ? false : `通过 ${sample.env} 指定 ${sample.label} 原件`,
}, () => {
  const fs = require("node:fs"), crypto = require("node:crypto");
  const io = require("../bun-binary-io.js");
  const { translationTable } = require("../scripts/patch-bytecode.js");
  const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
  const exe = process.env[sample.env], file = fs.readFileSync(exe);
  const sourceHash = sha(file);
  assert.equal(sourceHash, sample.sha256);
  const { format, aot } = io.extractNativeBun(io.loadNodeLief(), exe, { allowAot: true, file });
  assert.equal(format, sample.format);
  assert.deepEqual([aot.offset, aot.offset + aot.image.length, aot.codeEnd], sample.layout);
  const context = { format, version: sample.version, sourceHash };
  const patch = table => patchAot(aot.image, table, context);
  const empty = patch(translationTable([], { mainTableOnly: true, preferFull: true }));
  assert.equal(empty.summary.patched, 0);
  assert.equal(empty.data, aot.image);
  const table = translationTable(require("../cli-translations.json"), { preferFull: true });
  const { data, summary } = patch(table);
  const is358 = sample.version === "2.1.358";
  assert.equal(summary.patched, is358 ? 1123 : 1013);
  assert.equal(summary.checkedConstants, sample.count);
  assert.ok(data.equals(patch(table).data));
  const before = readTables(aot.image), after = readTables(data);
  assert.equal(before.count, after.count);
  assert.ok(after.text.subarray(0, before.text.length).equals(before.text));
  for (const [i, section] of before.sections.entries()) {
    if (![12, 13, 15].includes(i)) assert.ok(after.sections[i].bytes.equals(section.bytes), `表 ${i}`);
  }
  const changed = [];
  const flags = s => [...new Set(s.match(/--[a-z][a-z0-9-]*/g) || [])].sort();
  for (let i = 0; i < before.count; i++) {
    const en = before.decode(before.cell(i)), zh = after.decode(after.cell(i));
    if (en === zh) continue;
    assert.equal(zh, table.get(en), `常量 ${i}`);
    assert.deepEqual(flags(zh), flags(en), `常量 ${i} 的长参数`);
    changed.push(en);
  }
  // 固定完整显示原文集合，而非仅断言命中数。误选同样数量的协议或模型文本也会失败。
  assert.equal(sha(JSON.stringify(changed.sort())), is358
    ? "bb8c9c1ab41cf2c711bb04790591c6728f311edfd25e4a6691844f0bf3427b4a"
    : "2be807a01120db711a23c0d2c7cacb6cb5f580a853fdd907827ef2e0344d0477");
  const [options, args, commands] = sample.titles;
  for (const [i, zh] of [[sample.prompt, "你的提示词"], [options, "选项："], [args, "参数："], [commands, "命令："]]) {
    assert.equal(after.decode(after.cell(i)), zh);
  }
  assert.equal(sha(file), sourceHash);
});

test("2.1.358 保留内置 MCP 例外、插件参数和目录信任范围，同时兼容旧版语义", () => {
  const table = new Map(require("../cli-translations.json").map(({ en, zh }) => [en, zh]));
  for (const suffix of [" in dispatched sessions", ", ignoring all other MCP configurations"]) {
    const old = table.get(`Only use MCP servers from --mcp-config${suffix}`);
    const current = table.get(`Only use built-in MCP servers and those from --mcp-config${suffix}`);
    assert.doesNotMatch(old, /内置/);
    assert.match(current, /内置 MCP 服务器和 --mcp-config/);
    assert.match(current, suffix.startsWith(",") ? /忽略其他所有 MCP 配置/ : /分派会话/);
  }
  assert.match(table.get("Disable all enabled plugins, except built-ins that are on by default"), /默认开启的内置插件除外/);
  assert.match(table.get("Trust every worktree listed in this folder, now or later?"), /所有工作树.*今后新增/);
  assert.match(table.get("Yes, I trust this repository and my home folder"), /此仓库和我的主目录/);
  assert.match(table.get("Files here can run code without asking."), /不经询问.*运行代码/);
  assert.match(table.get("Yes lets it pre-approve tools, add folders and run header commands."), /预先批准工具.*添加文件夹.*请求头/);
  const option = [...table].find(([en]) => en.startsWith("Set a userConfig option declared"))[1];
  for (const token of ["userConfig", ".mcpb", "user_config", "<server>.<key>=<value>", "/plugin configure"]) assert.ok(option.includes(token));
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

test("AOT：整句词表保护协议和分类器，并优先保留完整的参数说明", () => {
  const { translationTable } = require("../scripts/patch-bytecode.js");
  const table = translationTable([
    { en: "[Image #", zh: "图片编号" }, { en: "Permission denied", zh: "拒绝访问" },
    { en: "Thinking…", zh: "思考中…", skipPatch: true }, { en: "Cooked", zh: "处理完毕", skipPatch: true },
    { en: "Waiting…", zh: "正在等待…" },
  ], { preferFull: true });
  for (const key of ["[Image #", "Permission denied", "Thinking…", "Cooked"]) assert.ok(!table.has(key));
  assert.equal(table.get("Waiting…"), "正在等待…");
  assert.equal(table.get("Add an MCP server"), "添加 MCP 服务器");
  assert.equal(translationTable([], { preferFull: true, mainTableOnly: true }).size, 0);
});

test("AOT 专用片段不进入通用主表和旧字节码池，不改变快捷键", () => {
  const { DISPLAY_FRAGMENTS } = require("../scripts/patch-aot.js");
  const { POOL_TRANSLATIONS } = require("../scripts/patch-bytecode.js");
  const main = new Set(require("../cli-translations.json").map(x => x.en));
  const keys = text => text.match(/ctrl\+x (?:tab|c\/f\/s|c\/s|[cfsx])|\/(?:btw|plan)/g);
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
