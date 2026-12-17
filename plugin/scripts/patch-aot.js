"use strict";

// 仅适用于这个已核对的 macOS arm64 构建。编号是 StringConstants 的下标，
// 不是文件偏移。升级时须重新审计显示用途，不能仅放宽版本或指纹。
const BUILD = {
  version: "2.1.351",
  sha256: "0f19a841eeb28706d4264421655fdf2a456d256ec2f3a154ee7f0bce0171634c",
};

// 按构建圈定终端显示区域，再按词表完整匹配。排除工具返回值、SDK 消息、
// 系统提示、内置技能指令、错误分类等；不能把整个词表套在所有常量上。
const DISPLAY_RANGES = [
  // 状态、菜单、斜杠命令、命令行帮助
  [2234, 2234], [2475, 2481], [3256, 3278], [4249, 4364], [5464, 5464],
  [5613, 5625], [6167, 6167], [6717, 6721], [6897, 7090], [7414, 7414],
  [8544, 8544], [8576, 8876], [9213, 9245], [10100, 10100], [10168, 10168],
  [10828, 10828], [11876, 11880], [12639, 12639], [13245, 13245],
  [13435, 13438], [13468, 13475], [13623, 13695], [13963, 14516],
  [15047, 15047], [15428, 15428], [16226, 16226], [17563, 17563],
  [18216, 18216], [18224, 18224], [18228, 18232], [19765, 20005],
  [20741, 20741], [20751, 20751], [21068, 21169], [23772, 23773],
  [27169, 27178], [28543, 28543], [29225, 29229], [31492, 31529],
  [31602, 31841], [32195, 32558], [34871, 34890], [42754, 42758],
  [46944, 46944], [50907, 50907], [55099, 55101], [60130, 60130],
  [60974, 60974], [61842, 61842], [62247, 62417], [65411, 65411],
  // 设置、历史、帮助标题和操作确认界面
  [66009, 66956], [68315, 68316], [70209, 70222], [70570, 70940],
  [71515, 71515], [75234, 75234], [79517, 79557], [82970, 82970],
  [85055, 85055], [92115, 92121], [92602, 92602], [99067, 99067], [99072, 99074],
  [99646, 99646], [100385, 100385], [102748, 102754], [104221, 104223],
  [104263, 105199], [105286, 105288], [105635, 105726], [105772, 106166],
  [106347, 106672], [107329, 107329], [107947, 108049], [108118, 108258],
  [108384, 108525], [108890, 109253], [109381, 110109], [110237, 110367],
  [110458, 110928], [111205, 111205], [111219, 111230], [112033, 112034],
  [113381, 113484], [113758, 114104], [114199, 114262], [114597, 114669],
  [114954, 114954], [117370, 117371], [117618, 117715], [119583, 119675],
  [121158, 121263], [121345, 121418], [123048, 123068], [123071, 123071], [127662, 127662],
  // 普通常量：长帮助、进度、设置、插件管理。标题只改常量引用，不改同名键。
  [141850, 141887], [144359, 144359], [144839, 144839], [145544, 145580],
  [147410, 147472], [148276, 148276], [151099, 151099], [152376, 152383],
  [153033, 153110], [154332, 154675], [156257, 156257], [158262, 158262],
  [162558, 162608], [163125, 163125], [164038, 164208], [164845, 164845],
  [176070, 176070], [176753, 176753], [178332, 178805], [178809, 178815],
  [180259, 180259], [182088, 182089], [185423, 186269], [186629, 187402],
  [188127, 188181], [188697, 188697], [189379, 189379], [189381, 189381],
  [189388, 189390], [189866, 189906], [190116, 190119], [192394, 192394],
  [193220, 193295], [193576, 193576], [193830, 193830], [193931, 193931],
  [194417, 194949], [196026, 196026], [197245, 197582], [199162, 199162],
  [199636, 199636], [199854, 199854], [200611, 200611], [201562, 201562],
  [201684, 201684], [202929, 203088],
  [204046, 204161], [204869, 204869], [205430, 205430],
];
const TITLES = new Map([[182088, "Options:"], [182089, "Arguments:"], [188697, "Commands:"]]);

// 这些拆分出来的标签和模板段只在上述构建的显示区域内整串匹配。
// 不放入通用主表或旧字节码池，以免替换其他版本的提示词、示例或错误分类。
const DISPLAY_FRAGMENTS = [
  ["choices: ", "可选："], ["default: ", "默认："], ["preset: ", "预设："],
  ["Add an MCP server", "添加 MCP 服务器"],
  ["view artifacts", "查看作品"], ["deep in thought", "深入思考中"],
  ["Initializing…", "正在初始化…"], ["Thinking…", "思考中…"], ["Waiting…", "等待中…"],
  ["Accessing workspace:", "正在访问工作区："],
  ["This directory is part of the repository at", "此目录属于以下仓库："],
  [". Trusting it trusts that whole repository, including its other worktrees and subdirectories.", "。信任此目录即表示信任整个仓库，包括其他工作树和子目录。"],
  ["Welcome to Claude Code for ", "欢迎使用 Claude Code for "],
  ["A proxy is configured via ", "已通过以下设置配置代理："],
  [". Check that it allows connections to the host above.", "。请检查代理是否允许连接到上述主机。"],
  ["Enter to submit", "按 Enter 提交"], ["Escape to cancel", "按 Esc 取消"],
  ["esc to cancel", "按 Esc 取消"], ["enter to close", "按 Enter 关闭"],
  ["↑/↓ to move", "按 ↑/↓ 移动"], ["→ to comment", "按 → 评论"],
  ["esc to go back", "按 Esc 返回"], ["→ for plan", "按 → 查看计划"],
  [" · ctrl+x f to fork", " · ctrl+x f 分叉"],
  [" · ctrl+x c/s to copy/send", " · ctrl+x c/s 复制或发送"],
  [" · ctrl+x s to send to the main prompt · ctrl+x x to close", " · ctrl+x s 发送至主输入框 · ctrl+x x 关闭"],
  ["ctrl+x tab to type here · /btw to hide", "ctrl+x tab 在此输入 · /btw 隐藏"],
  ["esc to go back · ctrl+x x to close", "Esc 返回 · ctrl+x x 关闭"],
];

// JavaScriptCore AOTImageFormat / AOTImageText（本样本 format 6，位置无关）。
const LONG = 12, TEXT = 13, IDENTIFIERS = 14, CONSTANTS = 15, HEADERS = 17;
const WIDE = 0x01000000, ATOM = 0x02000000, IDENTIFIER = 0x04000000;
const LISTED = 0x08000000, HAS_TEXT = 0x10000000, HASH = 0x20000000, SHORT = 0x40000000;
const MASK = 0xffffff;
const align = n => Math.ceil(n / 16) * 16;
function check(ok, detail) {
  if (!ok) throw new Error(`Bun AOT ${detail}，未改动程序`);
}

function readTables(image) {
  check(image.length >= 592 && image.toString("latin1", 0, 8) === "BUNAOT01" && image.readUInt32LE(72) === 6 &&
    image.readBigUInt64LE(40) === BigInt(image.length) && image.readBigUInt64LE(56) === 0n, "镜像格式不匹配");
  let end = 592;
  const sections = Array.from({ length: 28 }, (_, i) => {
    const offset = image.readUInt32LE(112 + i * 8), size = image.readUInt32LE(116 + i * 8);
    check(offset % 16 === 0 && offset >= end && offset + size <= image.length, `表 ${i} 越界或重叠`);
    end = offset + size;
    return { offset, bytes: image.subarray(offset, end) };
  });
  const listed = sections[LONG].bytes, text = sections[TEXT].bytes, headers = sections[HEADERS].bytes;
  const constants = sections[CONSTANTS].bytes, program = sections[22].bytes;
  const placed = image.readUInt32LE(580), words = image.readUInt32LE(572);
  const identifiers = image.readUInt32LE(564), headerCount = image.readUInt32LE(568);
  check(program.length >= 16 && program.toString("latin1", 0, 4) === "CYPD", "程序表错误");
  const count = program.readUInt32LE(12);
  check(placed <= count && (count + placed) * 4 === constants.length && listed.length % 4 === 0 &&
    headerCount * 8 === headers.length && identifiers <= headerCount && identifiers <= sections[IDENTIFIERS].bytes.length &&
    words * 4 <= sections[11].bytes.length, "字符串表尺寸错误");

  // 统计所有 LongStrings 引用（含不属于常量的字符串和间接 header）。
  // 共享记录的可选哈希也不得挪用。已编码文本位于 Strings 的后半段，原样保留。
  const uses = new Uint32Array(listed.length / 4);
  function range(offset, length, flags) {
    const wide = Boolean(flags & WIDE), end = offset + length * (wide ? 2 : 1);
    check((!wide || offset % 2 === 0) && end <= text.length, "文本越界或未对齐");
    return { offset, length, end, wide, flags };
  }
  function longRange(index, flags, mark) {
    check(index < uses.length, "长表索引越界");
    const first = listed.readUInt32LE(index * 4), compact = Boolean(first & 255);
    const next = index + (compact ? 1 : 3), limit = next + (flags & HASH ? 1 : 0);
    check(limit <= uses.length && (compact || first === 0), "长表记录不完整");
    if (mark) for (let j = index; j < limit; j++) uses[j]++;
    const record = compact ? range(first >>> 8, first & 255, flags)
      : range(listed.readUInt32LE(index * 4 + 4), listed.readUInt32LE(index * 4 + 8), flags);
    if (flags & HASH) {
      const hash = listed.readUInt32LE(next * 4);
      check(hash > 0 && hash <= MASK, "无效的预存哈希");
      record.hashSlot = next;
    }
    return record;
  }
  function header(index, mark) {
    check(index < headerCount, "字符串头越界");
    const first = headers.readUInt32LE(index * 8), flags = headers.readUInt32LE(index * 8 + 4);
    if (!flags) return range(0, 0, 0);
    return first & 255 ? range(first >>> 8, first & 255, flags) : longRange(first >>> 8, flags, mark);
  }
  function word(value, mark) {
    check((value & HAS_TEXT) && !(value >>> 31), "未知字符串类型");
    if (value & LISTED) return longRange(value & MASK, value, mark);
    const record = header(value & MASK, false);
    record.flags |= value;
    return record;
  }
  function cell(index, mark = false) {
    check(index < count, "常量索引越界");
    const value = constants.readUInt32LE(index * 4);
    if (index >= placed) return word(value, mark);
    check((value & 127) >= 2 && (value >>> 7) <= MASK, "短常量不能无损转存");
    return range(value >>> 7, value & 127, 0);
  }
  for (let i = 0; i < headerCount; i++) header(i, true);
  for (let i = 0; i < words; i++) word(sections[11].bytes.readUInt32LE(i * 4), true);
  for (let i = 0; i < count; i++) cell(i, true);
  const decode = r => text.toString(r.wide ? "utf16le" : "latin1", r.offset, r.end);
  return { sections, listed, text, constants, placed, count, cell, decode, uses };
}

// 将窄字符专用的 placed 前缀转为普通 listed 引用，编号和原文偏移保持不变。
// 每个短串用一个范围字，正好抵消原来每串一个的独立哈希字。无 HASH 标记时
// JSC 从实际字符计算哈希，中文不能沿用英文哈希。其余空间来自非共享的可选
// 哈希槽：仅把该槽改存另一个短串的范围，绝不挪用文本、页间隙或代码段。
function rebuild(image, source, translations) {
  const { sections, listed, text, constants, placed, count, cell, uses } = source;
  const output = Buffer.from(image);
  const ids = sections[IDENTIFIERS].bytes;
  const cells = Buffer.from(constants.subarray(0, count * 4));
  const extra = new Map();
  let size = text.length + text.length % 2;
  for (const zh of translations.values()) {
    if (extra.has(zh)) continue;
    extra.set(zh, size);
    size += zh.length * 2;
  }
  const base = sections[LONG].offset;
  const room = sections[16].offset - base - align(size) - align(ids.length) - align(cells.length);
  check(room >= listed.length && room / 4 <= MASK + 1, "译文空间不足");
  const ranges = Buffer.alloc(room);
  listed.copy(ranges);
  let next = listed.length / 4, donor = placed;
  function allocate(length) {
    if (next + length <= room / 4) {
      next += length;
      return next - length;
    }
    check(length === 1, "扩展记录空间不足");
    while (donor < count) {
      const i = donor++, value = cells.readUInt32LE(i * 4);
      if ((value >>> 24) !== 0x38 && (value >>> 24) !== 0x39) continue;
      const slot = cell(i).hashSlot;
      if (uses[slot] !== 1) continue;
      cells.writeUInt32LE(value & ~HASH, i * 4);
      return slot;
    }
    throw new Error("Bun AOT 没有足够的独占可选哈希槽，未改动程序");
  }
  function store(i, offset, length, wide) {
    const compact = offset <= MASK && length <= 255;
    const index = allocate(compact ? 1 : 3);
    if (compact) ranges.writeUInt32LE(offset * 256 + length, index * 4);
    else {
      ranges.writeUInt32LE(offset, index * 4 + 4);
      ranges.writeUInt32LE(length, index * 4 + 8);
    }
    const flags = HAS_TEXT | LISTED | (wide ? WIDE : 0) | (length < 2 ? SHORT : 0);
    cells.writeUInt32LE(flags | index, i * 4);
  }
  // 先分配中文，保证长译文可使用连续的三个字；最后才分配单字的原短串。
  for (const [i, zh] of translations) store(i, extra.get(zh), zh.length, true);
  for (let i = 0; i < placed; i++) {
    if (translations.has(i)) continue;
    const r = cell(i);
    store(i, r.offset, r.length, false);
  }
  let cursor = base;
  function write(index, bytes) {
    check(cursor + bytes.length <= sections[16].offset, "重排超出字符串表");
    output.writeUInt32LE(cursor, 112 + 8 * index);
    output.writeUInt32LE(bytes.length, 116 + 8 * index);
    bytes.copy(output, cursor);
    cursor += align(bytes.length);
  }
  const extended = Buffer.alloc(size);
  text.copy(extended);
  for (const [zh, offset] of extra) extended.write(zh, offset, "utf16le");
  write(LONG, ranges.subarray(0, next * 4));
  write(TEXT, extended);
  write(IDENTIFIERS, ids);
  write(CONSTANTS, cells);
  output.writeUInt32LE(0, 580);

  // 全量回读，验证共用子串和未翻译常量没有改变，避免仅凭能启动就接受补丁。
  const after = readTables(output);
  check(after.count === count && after.text.subarray(0, text.length).equals(text), "原始文本漂移");
  for (let i = 0; i < count; i++) {
    const expected = translations.get(i) ?? source.decode(cell(i));
    check(after.decode(after.cell(i)) === expected, `常量 ${i} 校验不一致`);
  }
  return output;
}

function patchAot(image, table, { version, sourceHash }) {
  check(version === BUILD.version && sourceHash === BUILD.sha256, "构建指纹未验证");
  const source = readTables(image), translations = new Map(), found = new Set();
  // 确认原始长表的所有字都有已知用途，避免漏掉新类型的引用。
  check(source.count === 205507 && source.placed === 128011 && source.uses.every(n => n > 0), "构建常量表不匹配");
  for (const [first, last] of DISPLAY_RANGES) {
    for (let i = first; i <= last; i++) {
      const record = source.cell(i), en = source.decode(record), zh = table.get(en);
      if (!zh || zh === en || !/\p{Script=Han}/u.test(zh)) continue;
      if ((record.flags & (ATOM | IDENTIFIER)) && TITLES.get(i) !== en) continue;
      if (/^(?:--?\w|\[Pasted text|\[Image|\[\.\.\.Truncated text)/.test(en)) continue;
      found.add(en);
      translations.set(i, zh);
    }
  }
  const data = translations.size ? rebuild(image, source, translations) : image;
  return { data, summary: { patched: translations.size, notFound: table.size - found.size, tooLong: 0, aotFormat: 6, checkedConstants: source.count } };
}

module.exports = { patchAot, readTables, rebuild, DISPLAY_FRAGMENTS };
