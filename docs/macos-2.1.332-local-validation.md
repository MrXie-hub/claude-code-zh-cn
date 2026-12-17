# macOS arm64 · Claude Code 2.1.332

2026-11-28，在 Apple Silicon、macOS 27.2.1、Node.js 26.13.1 和 `node-lief@1.3.2` 上验证了插件 `v2.25.0`。样本取自 `@anthropic-ai/claude-code-darwin-arm64@2.1.332`，下载包的 SHA-512 与 npm 官方 registry 的 `dist.integrity` 一致。解包后的 `claude` 与本机官方安装器的原件具有相同的 SHA-256：`5b8214f8f082f3187420b27b4063b9b4f4d9412cd66ea436d6d1966ad582700f`。所有补丁和安装测试均在副本上进行。

| 检查项 | 实测结果 |
| --- | --- |
| 通用字节码补丁 | 1118 处替换；无需 macOS 专用译表 |
| 补丁后的程序 | `codesign --verify --strict` 通过；`--version` 仍为 `2.1.332 (Claude Code)` |
| 帮助审计 | 11 / 11 个入口以状态码 0 退出；有 103 条英文行警告 |
| 安装与恢复 | 安装、诊断、重复安装、同版本原件覆盖后的启动修复均通过；卸载后 SHA-256 与原件一致 |

在实际 `claude --help` 输出中确认了 Windows 版新增的五处中文说明：`--name`、`--restricted`、`--fallback-model`、`--from-pr` 和 `--resume`。103 条警告按帮助输出的行统计，不是未翻译词条数，也不是覆盖率。本次没有验证全部交互菜单、Intel Mac 或 `2.1.296` 至 `2.1.331` 的完整安装流程。

**升级验证：** 在隔离用户目录安装已收录的 `2.1.295` 后，用官方 `2.1.332` 原件替换旧程序。无需重装插件，通过启动器打开帮助即可恢复中文；卸载后恢复的是 `2.1.332` 的原件，而非旧版本。

**复验：** 在 macOS arm64 的仓库根目录运行以下命令。依赖装入临时目录，验证器会下载指定版本并在临时副本上测试，不会安装到当前用户的 Claude Code 中。

```bash
work=$(mktemp -d)
npm install --prefix "$work/deps" --no-audit --no-fund node-lief@1.3.2 &&
  NODE_PATH="$work/deps/node_modules" FORCE_COLOR=0 node scripts/verify-upstream-compat.js \
    --baseline 2.1.332 --skip-latest --native-macos-arm64 --fail-on-skip \
    --verify-install --json > "$work/macos-2.1.332.json"
```

如需复验跨版本升级，将两份官方 arm64 原件的路径分别作为旧版和新版参数传给 `node scripts/verify-native-install.js`（同样设置 `NODE_PATH`）。其他平台的结论见[支持矩阵](./support-matrix.md)和 [Windows x64 的独立验证](./windows-2.1.332-local-validation.md)。
