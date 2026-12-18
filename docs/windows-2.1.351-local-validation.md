# Windows x64 · Claude Code 2.1.351 候选

2026-12-18，插件 `2.27.0` 开发版。**真实 EXE 静态验证通过；Windows x64 运行验收待完成。** 当前 [Windows 已验证版本](./support-matrix.md)仍以 [2.1.332](./windows-2.1.332-local-validation.md) 为上限。这里的结果不适用于 Windows arm64、其他构建、`2.1.333` 至 `2.1.350` 或 Claude Desktop。

## 真实程序的静态检查

在 macOS arm64 上，用 Node.js 26.14.0 和 `node-lief@1.3.2` 读取 `@anthropic-ai/claude-code-win32-x64@2.1.351`。归档 SHA-512 与 npm `dist.integrity` 一致；解包后的 `claude.exe` 为 319077536 字节，SHA-256 为 `75202132ee12f652d018d711092243bbfce75c36b450b3d705ade897f6196f5a`，与 [Anthropic 发布清单](https://downloads.claude.ai/claude-code-releases/2.1.351/manifest.json) 一致。

- 容器：PE32+ AMD64，`probe` 从 `unknown` 变为 `aot`。首个 `.bundata` 包含长度头和只读表；`.buncode` 后还有同名 `.bundata`，其中 Bun trailer 之后的 8 字节、文件对齐填充和 PE 证书不属于 Bun 数据。入口 `B:/~BUN/root/cli` 不含 JS 源码，`sources`、`extract`、`repack` 均拒绝操作。旧版 `2.1.332` 仍识别为 `bytecode`。
- 显示项：按 Windows 自己的常量编号、英文全文和记录类型匹配。1013 处译文中，822 处来自原本只能表示单字节的紧凑记录。其余 306 处虽能匹配词表但不在允许清单内，未翻译。命中数不是覆盖率。
- 完整性：从临时副本重新解析并核对 202226 个字符串常量，其中 201213 个解码结果未变。原始文本、标识符、共享记录及其余表内容不变。带长参数的 59 条译文未增删参数名；`mcp add` 的 5 组示例命令逐行不变。抽查粘贴、图片、截断占位符、错误分类、计划修订和初始化提示均保持原文。
- 文件边界：独立检查了实际生成的副本。文件大小不变，变化仅限字符串表目录、紧凑记录数量及只读字符串区域。4 个 `.text`、`.buncode`、PE 头、末节和证书表逐字节一致。`.buncode` SHA-256 为 `9e75e461e69b32324787503593cd8f5ed9855133a3add22aa7d0692beac41b90`。空主表零命中，重复从同一原件生成的结果一致。
- 签名：原件的 PE 摘要与签名内摘要匹配，**不等于通过 Windows 信任链验证**。修改显示数据后，副本不再匹配原厂 Authenticode 签名。不要绕过设备签名策略，不要分发 EXE、备份或个人配置。

如已有此构建的官方原件，可将 `CCZH_WINDOWS_AOT_EXE` 设为其绝对路径，运行 `node --test tests/patch-aot.test.js`。该项测试只读文件，在内存中重建并核对译文，不启动 EXE，也不能生成运行验收报告。

## Windows x64 运行验收

在 Windows x64 上准备 Node.js 24、npm、PowerShell 7 和 `node-lief@1.3.2`。在本次候选源码根目录运行下列命令。脚本使用隔离目录下载并测试两个固定版本的官方副本，不以日常使用的 CLI 作为测试目标。最后一步只检查报告，不写支持清单。

```powershell
$report = Join-Path $env:TEMP "cczh-windows-2.1.351-$([guid]::NewGuid()).json"
node scripts/verify-upstream-compat.js --baseline 2.1.351 --skip-latest --native-windows-x64 --verify-install --fail-on-skip --json > $report
if ($LASTEXITCODE -ne 0) { throw "运行验收未通过，报告：$report" }
node scripts/promote-native-candidate.js --candidate $report --platform windows
if ($LASTEXITCODE -ne 0) { throw "报告未通过支持边界检查：$report" }
Write-Output $report
```

需要看到两份官方原件的 Authenticode 校验通过、版本正确、主帮助显示中文、11 个帮助入口均正常退出。报告还必须记录空表拒写、重复补丁、代码与镜像外字节不变、安装、诊断、重装、同版覆盖后启动修复，以及 `2.1.332 → 2.1.351` 的 `upgrade: "ok"`。卸载后应恢复 **2.1.351** 官方原件，而不是退回旧版。任一项失败或跳过，都不能据此更新支持矩阵。
