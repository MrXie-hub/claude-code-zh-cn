"use strict";

// 编号是各构建自己的 StringConstants 下标，不是文件偏移。按显示区域和英文
// 全文双重筛选，排除工具返回值、SDK 消息、系统提示、内置技能指令、错误分类等。
// 升级时须重新审计显示用途，不能仅放宽版本或指纹。
const MAC_DISPLAY_RANGES = [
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

// Windows x64：按完整英文和记录类型逐条对照，复核顺序变化项。只收录唯一
// 匹配的显示常量，不把它们之间的空隙或其他平台的编号纳入翻译范围。
const WINDOWS_DISPLAY_IDS = [
  // 状态、菜单与斜杠命令
  2179, 2420, 2422, 2424, 2426, 3180, 3185, 3186, 3189, 3190, 3193, 3199, 3200, 3201, 3202, 4161, 4163, 4171,
  4172, 4187, 4276, 5006, 5204, 5208, 5385, 5401, 5402, 5405, 5410, 5415, 5420, 5422, 5445, 5446, 5447, 5449,
  5451, 5459, 5460, 5463, 5465, 5466, 5470, 5472, 5473, 5474, 5476, 5479, 5482, 5483, 5484, 5486, 5487, 5489,
  5490, 5492, 5497, 5500, 5501, 5502, 5504, 5509, 5512, 5513, 5514, 5516, 5523, 5525, 5528, 5533, 5534, 5536,
  5537, 5545, 5546, 5547, 5548, 5551, 5555, 5556, 5565, 5568, 5570, 5571, 5572, 5574, 5575, 5895,
  // 命令行参数、帮助与子命令
  6982, 7013, 7016, 7017, 7018, 7020, 7021, 7022, 7025, 7029, 7030, 7031, 7032, 7034, 7035, 7036, 7037, 7038,
  7039, 7042, 7045, 7046, 7049, 7051, 7052, 7053, 7055, 7057, 7059, 7061, 7062, 7063, 7067, 7068, 7069, 7070,
  7071, 7078, 7085, 7088, 7090, 7095, 7100, 7102, 7103, 7105, 7107, 7108, 7109, 7110, 7114, 7115, 7119, 7120,
  7121, 7122, 7127, 7135, 7136, 7138, 7140, 7141, 7142, 7145, 7148, 7149, 7151, 7152, 7155, 7157, 7158, 7159,
  7162, 7164, 7169, 7170, 7171, 7175, 7177, 7179, 7186, 7192, 7193, 7194, 7195, 7198, 7200, 7207, 7210, 7218,
  7220, 7222, 7223, 7224, 7232, 7233, 7234, 7235, 7237, 7244, 7249, 7253, 7255, 7257, 7259, 7262, 7263, 7265,
  7268, 7276, 7278, 7282, 7288, 7291, 7294, 7297, 7303, 7307, 7310, 7312, 7313, 7647, 7679, 8505, 8573, 9108,
  9786, 9787, 9790,
  // 进度、模式切换、操作确认与用量
  10841, 11031, 11034, 11061, 11062, 11063, 11064, 11065, 11068, 11216, 11220, 11222, 11245, 11286, 11288,
  11538, 11629, 11702, 11705, 11706, 11708, 11710, 11711, 11730, 11733, 11734, 11738, 11739, 11743, 11867,
  11871, 11927, 11943, 12005, 12017, 12020, 12021, 12064, 12562, 12854, 13371, 14122, 14732, 14740, 14744,
  14745, 14747, 14748, 15503, 15763, 15773, 15936, 16033, 16034, 18246, 18247, 22618, 22622, 24572, 24591,
  24653, 24654, 24656, 24658, 24659, 24664, 24667, 24786, 24788, 24799, 24859, 25140, 25141, 25145, 25153,
  25178, 25217, 25222, 25238, 25249, 25319, 25326, 25327, 25328, 25330, 25331, 25332, 25334, 25341, 25396,
  25429, 27398, 27417, 35407, 35410, 35411, 39805, 43818, 48076, 48077, 48078, 52106, 53502, 54412, 54879,
  55049, 58113, 58716, 58803, 59485, 59487, 59581, 59582, 59583, 59584, 59585, 59594, 59596, 59599, 59602,
  59603, 59604, 59609, 59613, 59619, 59622, 59626, 59627, 59631, 59635, 59643, 59645, 59650, 59651, 59653,
  59657, 59658, 59662, 59664, 59672, 61049, 61050, 62957, 62970, 63343, 63496, 63498, 63499, 63501, 63685,
  63715, 63716, 63717, 63718, 64293, 65054, 65575, 70965, 71110, 71346, 71347, 71350, 71351, 71354, 71355,
  77981, 78013, 78014, 78021, 81438, 83523, 90620, 90621, 90623, 90625, 90626, 91108, 97572, 97577, 97579,
  98152, 98896, 101242, 101248,
  // 设置、权限、信任与交互界面
  102730, 102732, 102772, 102778, 102779, 102784, 102801, 102802, 102840, 102843, 102908, 102918, 102923,
  102924, 102925, 102927, 102932, 102941, 102943, 102944, 102945, 102946, 102952, 102953, 102955, 102956,
  102957, 102960, 102961, 102975, 102984, 102985, 102999, 103029, 103042, 103043, 103054, 103220, 103221,
  103257, 103261, 103263, 103270, 103319, 103320, 103339, 103437, 103438, 103445, 103449, 103451, 103454,
  103455, 103456, 103457, 103460, 103461, 103465, 103492, 103523, 103533, 103537, 103548, 103555, 103557,
  103560, 103563, 103564, 103565, 103566, 103567, 103576, 103577, 103581, 103584, 103585, 103589, 103592,
  103593, 103608, 103612, 103631, 103663, 103667, 103699, 103705, 103711, 103712, 103799, 103801, 104138,
  104141, 104142, 104143, 104153, 104169, 104230, 104276, 104320, 104347, 104378, 104392, 104394, 104417,
  104476, 104479, 104480, 104486, 104547, 104578, 104581, 104584, 104589, 104590, 104594, 104595, 104596,
  104598, 104600, 104605, 104611, 104613, 104640, 104643, 104645, 104658, 104659, 104662, 104664, 104665,
  104669, 104670, 104851, 104852, 104853, 104854, 104864, 104882, 104885, 104896, 105029, 105037, 105082,
  105083, 105137, 105138, 105141, 105155, 105156, 105169, 105173, 105174, 105175, 105824, 106442, 106501,
  106504, 106521, 106533, 106536, 106537, 106538, 106541, 106545, 106614, 106635, 106637, 106661, 106682,
  106683, 106684, 106691, 106695, 106707, 106710, 106711, 106712, 106713, 106714, 106715, 106744, 106749,
  106750, 106754, 106880, 106881, 106913, 106919, 106941, 107008, 107010, 107021, 107386, 107390, 107392,
  107395, 107414, 107502, 107509, 107510, 107511, 107514, 107542, 107545, 107572, 107575, 107576, 107581,
  107582, 107584, 107587, 107609, 107613, 107616, 107620, 107692, 107712, 107739, 107742, 107744, 107748,
  107749, 107877, 107918, 107935, 107941, 107954, 107957, 107961, 107965, 108018, 108019, 108130, 108215,
  108307, 108324, 108363, 108364, 108442, 108520, 108524, 108541, 108552, 108563, 108571, 108574, 108594,
  108604, 108610, 108738, 108771, 108777, 108834, 108868, 108958, 109002, 109003, 109005, 109008, 109009,
  109013, 109018, 109019, 109053, 109079, 109134, 109160, 109208, 109216, 109219, 109221, 109222, 109223,
  109244, 109259, 109264, 109266, 109291, 109292, 109293, 109294, 109295, 109297, 109298, 109299, 109314,
  109318, 109321, 109325, 109327, 109329, 109330, 109336, 109381, 109382, 109383, 109384, 109386, 109387,
  109389, 109391, 109392, 109406, 109422, 109427, 109428, 109705, 109719, 109730, 110533, 110534, 111878,
  111903, 111981, 112255, 112256, 112258, 112463, 112474, 112475, 112484, 112500, 112553, 112556, 112602,
  112697, 112727, 112729, 112731, 112756, 112761, 113096, 113097, 113098, 113099, 113120, 113126, 113165,
  113168, 113453,
  // 帮助模板、MCP、插件和仓库操作
  115880, 115881, 116128, 116131, 116132, 116133, 116138, 116139, 116216, 117931, 117932, 117933, 117935,
  117937, 117939, 117940, 117941, 117942, 118006, 118008, 118010, 118013, 118014, 118015, 118017, 118018,
  118021, 118022, 118023, 119505, 119508, 119512, 119513, 119521, 119522, 119523, 119528, 119530, 119532,
  119534, 119539, 119543, 119544, 119546, 119548, 119551, 119552, 119556, 119564, 119566, 119571, 119572,
  119574, 119575, 119577, 119582, 119585, 119589, 119592, 119597, 119601, 119604, 119610, 119692, 119693,
  119695, 119697, 119698, 119725, 119726, 119764, 121396, 121398, 121400, 121401, 121402, 121405, 121413,
  121416, 121419, 125994,
  // 普通长常量、进度和设置
  139973, 139976, 139981, 139990, 139992, 139995, 140010, 141979, 142017, 143875, 143882, 143883, 143884,
  143886, 143887, 143888, 143891, 143892, 143896, 143897, 143898, 143903, 143907, 143908, 143909, 143910,
  143911, 143914, 143917, 143919, 143924, 144738, 147558, 148688, 148689, 148690, 148691, 148692, 148693,
  148694, 148695, 149315, 149332, 149403, 150131, 150176, 150658, 151016, 152222, 153727, 157787, 157832,
  157834, 158304, 159227, 159228, 159350, 159363, 159380, 159383, 159397, 171233, 171932, 174983, 175227,
  175455, 175456, 175457, 175458, 175462, 175463, 175464, 175465, 175466, 175467, 175468, 176914,
  // 标题、交互提示、MCP 和插件帮助
  178771, 178772, 182116, 182194, 182207, 182356, 182359, 182369, 182455, 182456, 182457, 182462, 182472,
  182477, 182482, 182588, 182597, 182598, 182607, 182610, 182622, 182656, 182679, 182813, 182921, 182926,
  182937, 182938, 182962, 182964, 182965, 183327, 183332, 183333, 183334, 183364, 183365, 183377, 183379,
  183381, 183382, 183383, 183445, 183449, 183539, 183566, 183569, 183614, 183741, 183878, 183880, 183952,
  183953, 183994, 184004, 184096, 184824, 184857, 184864, 184878, 185398, 186003, 186005, 186012, 186013,
  186014, 186494, 186497, 186499, 186500, 186501, 186504, 186505, 186507, 186508, 186509, 186510, 186513,
  186515, 186516, 186534, 186747, 186748, 186749, 186750, 189047, 189873, 189911, 189948, 190214, 190470,
  190571, 191063, 191340, 191568, 191578, 191585, 192668, 193883, 193955, 194215, 195818, 196302, 196524,
  197296, 198253, 198375, 199632, 199794, 200756, 200843, 200868, 201571, 202143,
];

const BUILDS = [
  {
    format: "MachO", version: "2.1.351",
    sha256: "0f19a841eeb28706d4264421655fdf2a456d256ec2f3a154ee7f0bce0171634c",
    count: 205507, placed: 128011, ranges: MAC_DISPLAY_RANGES,
    titles: new Map([[182088, "Options:"], [182089, "Arguments:"], [188697, "Commands:"]]),
  },
  {
    format: "PE", version: "2.1.351",
    sha256: "75202132ee12f652d018d711092243bbfce75c36b450b3d705ade897f6196f5a",
    count: 202226, placed: 126343, displayIds: WINDOWS_DISPLAY_IDS,
    titles: new Map([[178771, "Options:"], [178772, "Arguments:"], [185398, "Commands:"]]),
  },
];

function findAotBuild(format, version) {
  return BUILDS.find(b => b.format === format && b.version === version);
}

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

function* displayIds(build) {
  if (build.displayIds) {
    yield* build.displayIds;
    return;
  }
  for (const [first, last] of build.ranges) {
    for (let i = first; i <= last; i++) yield i;
  }
}

function patchAot(image, table, { format, version, sourceHash }) {
  const build = findAotBuild(format, version);
  check(build && build.sha256 === sourceHash, "构建指纹未验证");
  const source = readTables(image), translations = new Map(), found = new Set();
  // 确认原始长表的所有字都有已知用途，避免漏掉新类型的引用。
  check(source.count === build.count && source.placed === build.placed && source.uses.every(n => n > 0), "构建常量表不匹配");
  for (const i of displayIds(build)) {
    const record = source.cell(i), en = source.decode(record), zh = table.get(en);
    if (!zh || zh === en || !/\p{Script=Han}/u.test(zh)) continue;
    if ((record.flags & (ATOM | IDENTIFIER)) && build.titles.get(i) !== en) continue;
    if (/^(?:--?\w|\[Pasted text|\[Image|\[\.\.\.Truncated text)/.test(en)) continue;
    found.add(en);
    translations.set(i, zh);
  }
  const data = translations.size ? rebuild(image, source, translations) : image;
  return { data, summary: { patched: translations.size, notFound: table.size - found.size, tooLong: 0, aotFormat: 6, checkedConstants: source.count } };
}

module.exports = { patchAot, findAotBuild, readTables, rebuild, DISPLAY_FRAGMENTS };
