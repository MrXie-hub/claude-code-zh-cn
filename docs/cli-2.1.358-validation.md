# Claude Code CLI 2.1.358 · 简体中文验收

2026-12-24，插件 `2.28.0` 开发版。**macOS arm64 运行与升级验收通过，中文覆盖为部分（PARTIAL）。Windows x64 仅完成静态检查。** 本次不纳入 `2.1.352` 至 `2.1.357`、其他架构或 Claude Desktop。参见[支持矩阵](./support-matrix.md)。

## 原件和显示项

两个平台均从 npm 官方包提取 CLI 原件，核对 `dist.integrity`（SHA-512）、[官方发布清单](https://downloads.claude.ai/claude-code-releases/2.1.358/manifest.json)中的大小和 SHA-256。两份程序使用 Bun AOT 格式 6，显示常量编号不同。

| 平台 | 原件字节数 | 原件 SHA-256 | 常量回读 | 汉化 | 解码不变 |
| --- | ---: | --- | ---: | ---: | ---: |
| macOS arm64 | 339743312 | `82c0947e258f28cc8531d6d37fb367f06f2731c9bc06368a54038250c34b8d89` | 211263 | 1123 | 210140 |
| Windows x64 | 328540832 | `3aa9da6362ba934b2fd096415918aab8281aa8c9d0fd03341477de9fbfaf5454` | 208023 | 1123 | 206900 |

从 [2.1.351](./macos-2.1.351-local-validation.md) 的 1013 个实测翻译项中，在两个新构建各找到 987 个英文全文唯一、类型一致的对应项。未沿用失配的 26 个编号。另核对并加入 106 条完整文案和 30 个 AOT 专用片段，涵盖工作区信任、登录、插件管理、快捷键和进度显示。`--strict-mcp-config` 的两处说明均明确包含内置 MCP 服务器，旧版原文和译文保留。匹配数不代表总覆盖率。

## macOS arm64 运行结果

在 Apple Silicon、macOS 27.2.1、Node.js 26.15.1、`node-lief@1.3.2` 上，用临时用户目录和程序副本检查。

- `2.1.351` 与 `2.1.358` 官方原件均通过 Apple Developer ID、标识符 `com.anthropic.claude-code` 和 Team ID `Q6L2SF6YDW` 校验。汉化副本使用本地 ad-hoc 签名，通过 `codesign --verify --strict`。`__BUN_CODE` 原样保留，SHA-256 为 `ee2f3b273655cf60aef72c4610275d39cb4435c06c1dd57b433b1f25da9cbda6`。
- `--version` 返回 `2.1.358 (Claude Code)`。主帮助和 `agents`、`auth`、`auto-mode`、`doctor`、`install`、`mcp`、`plugin`、`setup-token`、`update`、`ultrareview` 的帮助均退出 0。两条覆盖警告来自主帮助中的协议标识 `parent_tool_use_id`、`assistant/user` 和 `prompt_suggestion`。不将协议名翻译成中文。
- 加上 `auth`、`mcp` 和 `plugin` 的下级命令，共对照 29 个帮助入口，每个入口的长参数集合都与原版一致，共 129 个不同的长参数。`mcp add` 的 5 条示例命令保持原样。未发起在线模型请求，也未逐一操作全部交互菜单。
- 空主表拒绝写入，重复补丁不改文件。安装、诊断、重装、同版本覆盖后的启动修复通过。另将 `2.1.351` 换成 `2.1.358` 官方副本，不重装插件，启用的启动器可恢复中文；卸载后 SHA-256 与新版官方原件一致。用新引擎重建的 `2.1.351` 中文程序与此前已验收副本逐字节相同。

## Windows x64 验证边界

`2.1.358` 的 PE 末节在 Bun trailer 和 8 字节附加数据之间多了 3 个零字节。解析器按长度头定位 trailer，只允许补齐 4 字节边界所需的零填充，不将附加数据、文件对齐填充或证书当作 Bun 数据。在内存中核对了全部显示项和未改变的常量，没有运行 EXE。Windows 的最高实测版本仍为 [2.1.351](./windows-2.1.351-local-validation.md)。修改副本不再具有有效的原厂签名，不能将静态验证等同于 Authenticode 验签或安装通过。

## 复验

在对应平台的仓库根目录安装 `node-lief@1.3.2` 后运行。默认下载该平台的两版程序；使用 `--fixtures-dir` 时准备 `2.1.351/package/` 和 `2.1.358/package/`，各自放入相应官方原件。不要传入日常使用的汉化副本。

```bash
node scripts/verify-upstream-compat.js --baseline 2.1.358 --skip-latest --native-macos-arm64 --fail-on-skip --verify-install --json
```

Windows x64 采用相同命令，将平台参数改为 `--native-windows-x64`。验收必须包括两份官方签名、全部帮助、`upgradeFrom: "2.1.351"`、`upgrade: "ok"` 和卸载还原。在对应平台通过实际验收并经 `scripts/promote-native-candidate.js` 校验后，才可更新支持清单。

静态回归使用 `node --test tests/patch-aot.test.js`。环境变量 `CCZH_MACOS_AOT_351`、`CCZH_MACOS_AOT_358`、`CCZH_WINDOWS_AOT_EXE`（351）和 `CCZH_WINDOWS_AOT_358` 分别指定四份原件路径。不设置时跳过对应样本，不执行其中的程序。
