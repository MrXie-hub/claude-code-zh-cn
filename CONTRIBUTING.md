# Contributing

## 快速开始

1. Fork 或创建功能分支
2. 修改代码
3. 跑本地校验
4. 提交 PR

## 本地校验

提交 PR 前跑这一条：

```bash
bash scripts/preflight.sh
```

它串起来的是普通贡献者和 PR 应该跑的本地 preflight。普通贡献者不需要 GitHub CLI、tag 或 GitHub Release：

| 检查 | 本地命令覆盖 |
| --- | --- |
| shell / JavaScript 语法 | `bash -n`、`node --check` |
| payload/source guard | `node scripts/check-payload-sources.js --base origin/main` |
| PR auto-close guard | PR 描述使用 `Related to #123`，不要让 GitHub 在合并 PR 时自动关 issue |
| support-boundary | `node scripts/check-support-boundary.js` |
| 全量 tests | `node --test tests/*.test.js` |
| upstream compat | `node scripts/verify-upstream-compat.js` |
| translation sentinel | npm 拉取当前支持窗口最后一个版本，patch 后跑 `check-translation-sentinels.js` |
| support-matrix drift | 重新生成 `docs/support-matrix.md`，再跑 `git diff --exit-code` |

如果要对齐 GitHub PR 里的 base SHA：

```bash
bash scripts/preflight.sh --base <base-sha>
```

如果只是本地临时验证、没有 PR diff，可以跳过 payload/source guard：

```bash
bash scripts/preflight.sh --skip-payload-source
```

CI 也会显式传 `--skip-release-state`，兼容旧命令写法；release-state 本身默认就是跳过的：

```bash
bash scripts/preflight.sh --base <base-sha> --skip-release-state
```

`push main` 的 CI 因为不是 PR diff，还会用 `--skip-payload-source` 跳过 PR 专用的 payload/source guard。

## payload 文件维护

以下文件在根目录和 `plugin/` 下各保留一份，发布时必须保持一致：

- `patch-cli.sh`
- `patch-cli.js`
- `cli-translations.json`
- `bun-binary-io.js`
- `compute-patch-revision.sh`
- `scripts/patch-bytecode.js` → `plugin/scripts/patch-bytecode.js`

规则：

- 根目录文件是编辑源头，`plugin/` 下同名文件只是安装包 payload 镜像
- 不要单独手改 `plugin/cli-translations.json`、`plugin/patch-cli.js` 等镜像文件
- 要改翻译表，就改根目录 `cli-translations.json`
- 要改 patch 逻辑，就改根目录 `patch-cli.js` / `patch-cli.sh`
- 修改根目录源文件后，运行：

```bash
bash scripts/sync-payload.sh
```

CI 有两道检查：

- `scripts/check-payload-sources.js`：检查 PR 是否只改了 `plugin/` 镜像而没改源文件，或改了源文件但忘记同步镜像；失败时会列出不该手改的文件和应该改哪里
- `tests/plugin-payload.test.js`：检查根目录源文件和 `plugin/` 镜像内容完全一致

这两道检查只影响本地校验和 CI，不改变 `install.sh`、`plugin/hooks/session-start` 或用户现有安装流程。

## 原生安装流程验证

候选版本先运行 `scripts/verify-upstream-compat.js`，通过后更新支持清单。字节码和 AOT 构建都要额外传入 `--verify-install`，在隔离用户目录及官方程序副本上检查完整安装、诊断、重复安装和卸载；未进入 Linux 支持清单的版本不能用此步骤宣称安装成功。

macOS arm64 和 Windows x64 的 `aot` 与旧 `bytecode` 不共用字符串布局。AOT 只接受已核实的原件 SHA-256；更换构建时必须重新核对显示常量的编号、英文全文和引用用途。不要把 `__bun_data` 或跨两个 `.bundata` 节的镜像当作旧单节容器，也不要对 AOT 执行源码提取或重打包。候选报告须包含 `aotTranslations.checkedConstants`、`aotLifecycle.codeUnchanged` 和实际运行结果；静态匹配不能作为推广证据。

`2.1.358` 在 macOS arm64 和 Windows x64 上均须验证 `2.1.351 → 2.1.358`；Windows 的 `2.1.351` 回归仍从 `2.1.332` 开始。`--verify-install` 核对两版原件的 SHA-256 和厂商签名（macOS Developer ID / Windows Authenticode），实测启动器升级并卸载还原新版。使用 `--fixtures-dir` 时须同时提供升级前后两个版本。Windows 另需对照只读镜像外的所有字节；在 `Native Latest Candidate` 选择 `windows_only` 可单独验收而不创建 PR。见 [2.1.358 复验步骤](./docs/cli-2.1.358-validation.md)和 [Windows 2.1.351 验收记录](./docs/windows-2.1.351-local-validation.md)。

`scripts/verify-native-upgrade.sh` 先验证升级到当前平台已收录的最高版本，必须由启动器重新汉化并在卸载后还原原件。若 npm `latest` 不同，再单独跑一次升级。只有清单外且探测为 `unknown` 的构建才检查保留原版：启动器的帮助和版本必须与官方一致，升级和卸载均不得改写新程序。已收录版本和可识别的布局仍须成功汉化，不能用保留原版替代通过。

## 发布状态校验

维护者发布闸门只在发布收尾时显式开启。版本还没打 tag / GitHub Release 的 PR 或发版准备分支，先跑普通 preflight，不要打开这个开关。

发布后用 full preflight 带上 release-state：

```bash
bash scripts/preflight.sh --release-state
```

也可以单独运行：

```bash
node scripts/verify-release-state.js
```

该检查会读取 `plugin/manifest.json` 和 `CHANGELOG.md` 顶部版本，确认两者一致，并确认同名 `vX.Y.Z` Git tag 与 GitHub Release 都存在。它依赖 GitHub CLI：

```bash
gh release view vX.Y.Z --json tagName,url
```

输出中的 `MISSING` 表示对应 tag/release 确实缺失；`ERROR` 表示 GitHub CLI、网络或权限导致状态无法确认，需要修复环境后重跑。

默认从 `origin` 推断发布仓库。如果无法推断，可以显式指定本 fork：

```bash
node scripts/verify-release-state.js --github-repo MrXie-hub/claude-code-zh-cn
```

## 翻译数据规则

- `verbs/zh-CN.json` 是 spinner verbs 的唯一数据源
- `tips/zh-CN.json` 是 spinner tips 的唯一数据源
- `settings-overlay.json` 不重复存储 verbs / tips 的实际内容

改动这三个文件后，运行：

```bash
node scripts/verify-settings-sources.js
```

## 支持矩阵

- `npm` 安装：稳定支持
- `macOS 官方安装器`：实验性支持
- `Linux x64 glibc 原生二进制`：实验性支持已验证的 `2.1.220`、`2.1.242`、`2.1.252`、`2.1.260`、`2.1.263`；完整版本清单以[支持矩阵](./docs/support-matrix.md)为准
- `Linux ARM64 / musl / 其他原生形态`：暂不支持 CLI Patch
