# macOS arm64 · Claude Code 2.1.351

2026-12-17，在 Apple Silicon、macOS 27.2.1、Node.js 26.14.0 和 `node-lief@1.3.2` 上，用插件 `2.26.0` 验证了终端 CLI 的官方副本。**运行通过，中文覆盖为部分（PARTIAL）。** 结果只针对下述 macOS arm64 构建，不适用于 Intel Mac、Windows、Linux、Claude Desktop 或 `2.1.333` 至 `2.1.350`。其他版本见[支持矩阵](./support-matrix.md)。

## 实测结果

| 检查项 | 结果 |
| --- | --- |
| 原生补丁 | `aot` 格式 6；汉化 1013 处；逐一回读 205507 个字符串常量，非翻译项解码结果不变 |
| 写入保护 | 空主表测试拒绝写入，不生成备份；重复补丁返回 `changed: false`，文件哈希不变；`__BUN_CODE` 逐字节一致 |
| 启动与签名 | `--version` 返回 `2.1.351 (Claude Code)`。副本使用本地 ad-hoc 签名，通过 `codesign --verify --strict`；厂商签名保留在原件上 |
| 帮助审计 | 主帮助和 `agents`、`auth`、`auto-mode`、`doctor`、`install`、`mcp`、`plugin`、`setup-token`、`update`、`ultrareview` 的 `--help` 均返回 0；无运行失败，2 条覆盖警告 |
| 额外检查 | `mcp add --help` 的 5 组示例命令保持不变，说明和注释已译。断网伪终端出现中文欢迎语、连接失败标题和网络检查提示；未登录、未提交提示词、未接受目录信任 |
| 安装与卸载 | 隔离用户目录中安装、诊断、重复安装、同版本原件覆盖后的启动修复通过；卸载后原件 SHA-256 一致 |
| 跨版本升级 | 从 [2.1.332](./macos-2.1.332-local-validation.md) 升级至 `2.1.351` 后，启动器在插件启用时自动恢复中文；卸载后恢复的是 **2.1.351** 原件 |
| 显式停用插件 | 独立验证了插件开关为 `false` 且未启用备用 Hook 的情况。启动器不自动改写原件；先用修复器汉化副本再启动，帮助为中文，设置文件保持不变 |

首次运行审计有 79 条英文行警告，补译后剩 2 条，均在主帮助中：`parent_tool_use_id 的 assistant/user` 和 `prompt_suggestion`。这些是需要保留的协议名称。警告是按输出行统计的，不是未译词条数；帮助检查也不代表已遍历全部交互菜单或验证在线模型请求。

## 原件与格式

- `@anthropic-ai/claude-code-darwin-arm64@2.1.351` 的 SHA-512 与 npm `dist.integrity` 一致。解包后的 `claude` 为 329482240 字节，SHA-256 为 `0f19a841eeb28706d4264421655fdf2a456d256ec2f3a154ee7f0bce0171634c`，与 [Anthropic 发布清单](https://downloads.claude.ai/claude-code-releases/2.1.351/manifest.json) 一致。原件通过 Apple 签名、标识符 `com.anthropic.claude-code` 和 Team ID `Q6L2SF6YDW` 校验。
- 旧处理器报 `__bun section not found`。新构建的 `__BUN` 和 `__BUN_DATA` 中各有一个 `__bun_data`，中间的 `__BUN_CODE` 为可执行段，SHA-256 为 `cac90655501d029dbe87b1247ae6ad101cf6eb5cad6d78d166daf582e7b7b961`。入口 `/$bunfs/root/cli` 没有可提取、重打包的 JavaScript 源码。
- `BUNAOT01` 中有 128011 个紧凑单字节记录，不能直接表示中文。`Your prompt` 还与一条更长的提示共享开头，原地覆盖会破坏其他引用。新处理器保留原文和偏移，追加 UTF-16LE 译文，将紧凑记录转换为按原编号查找的普通记录。新记录按实际字符计算哈希，不沿用英文哈希；只重用没有其他引用的可选哈希槽。共享的 `Strings`、标识符内容及 `StringHeaders` 不变。

参考 Bun 开源实现的 [ImageText](https://github.com/oven-sh/WebKit/blob/main/Source/JavaScriptCore/aot/image/AOTImageText.cpp)、[ImageBuilder](https://github.com/oven-sh/WebKit/blob/main/Source/JavaScriptCore/aot/image/AOTImageBuilder.cpp) 和 [ProgramStrings](https://github.com/oven-sh/WebKit/blob/main/Source/JavaScriptCore/aot/runtime/AOTProgramStrings.cpp)。上游开发分支的格式可能更新，不能用其当前版本号替代样本检查。

## 复验

在仓库根目录运行。先准备 `node-lief@1.3.2` 和两份经校验的 arm64 官方原件。`fixtures` 指向含 `2.1.351/package/claude` 和同目录 `package.json` 的夹具根目录，`previous` 指向 `2.1.332` 原件。不要传入日常使用的汉化程序。

```bash
work=$(mktemp -d)
mkdir "$work/home" "$work/tmp"
export FORCE_COLOR=0
node --test tests/patch-aot.test.js tests/bun-binary-io.test.js tests/native-candidate-promotion.test.js

env -i HOME="$work/home" TMPDIR="$work/tmp" PATH="$PATH" SHELL=/bin/zsh \
  FORCE_COLOR=0 DISABLE_AUTOUPDATER=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 ZH_CN_CCSWITCH_SYNC=0 \
  node scripts/verify-upstream-compat.js --baseline 2.1.351 --skip-latest \
    --fixtures-dir "${fixtures:?}" --native-macos-arm64 --fail-on-skip \
    --verify-install --json > "$work/candidate.json"

env -i HOME="$work/home" TMPDIR="$work/tmp" PATH="$PATH" SHELL=/bin/zsh \
  FORCE_COLOR=0 DISABLE_AUTOUPDATER=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 ZH_CN_CCSWITCH_SYNC=0 \
  node scripts/verify-native-install.js "${previous:?}" "$fixtures/2.1.351/package/claude"
```
