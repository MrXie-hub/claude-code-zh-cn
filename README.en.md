<div align="center">

# claude-code-zh-cn

**Simplified Chinese Localization Plugin for Claude Code CLI**

This fork supports only the terminal `claude` command. It does not modify, localize, or test the **Claude Desktop** app. References to Desktop in CLI help describe terminal options, not desktop app support.

[English](./README.en.md) · [简体中文](./README.md) · [Website](https://taekchef.github.io/claude-code-zh-cn/) · [Codex Chinese Edition](https://github.com/taekchef/codex-code-zh-cn)

187 hilarious spinner verbs, 41 tips, localized duration readouts, and 2,000+ UI string patches.

[![GitHub](https://img.shields.io/badge/GitHub-MrXie--hub%2Fclaude--code--zh--cn-blue?logo=github)](https://github.com/MrXie-hub/claude-code-zh-cn)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![npm](https://img.shields.io/badge/npm-2.1.92--2.1.112-green)](./docs/support-matrix.md)
[![macOS arm64 2.1.351](https://img.shields.io/badge/macos%20arm64-2.1.351%20partial-green)](./docs/macos-2.1.351-local-validation.md)
[![Linux native](https://img.shields.io/badge/linux%20native-2.1.220--2.1.285-green)](./docs/support-matrix.md)
[![Windows x64 2.1.351](https://img.shields.io/badge/windows%20x64-2.1.351%20partial-green)](./docs/windows-2.1.351-local-validation.md)
[![Version](https://img.shields.io/github/v/release/MrXie-hub/claude-code-zh-cn?label=Version&color=blue)](https://github.com/MrXie-hub/claude-code-zh-cn/releases)

**macOS · Linux · WSL · Windows**

**One-line remote install · Self-healing on update · Zero-token in-session language toggle**

</div>

---

> **[macOS arm64 · Claude Code `2.1.351`](./docs/macos-2.1.351-local-validation.md):** The published plugin `2.26.0` translates 1,013 display strings in the official CLI build. All 11 help commands exited successfully. Coverage is partial. Versions `2.1.333` through `2.1.350` were not verified. Earlier `2.1.332` results: [macOS arm64](./docs/macos-2.1.332-local-validation.md) · [Windows x64](./docs/windows-2.1.332-local-validation.md).
>
> **[Windows x64 · Claude Code `2.1.351`](./docs/windows-2.1.351-local-validation.md):** The `2.27.0` development build translated 1,013 display strings on Windows Server 2022. All 11 help commands exited successfully. Coverage is partial. The PowerShell launcher restored Chinese after upgrading from `2.1.332`, and uninstalling restored the original `2.1.351` executable. The [support matrix](./docs/support-matrix.md) excludes the intervening versions. The published `v2.26.0` does not include this Windows change.
>
> **Installing the macOS `2.1.351` translations:** Use the remote installer for the published plugin or run `bash install.sh` from the `v2.26.0` checkout. For verified Windows builds, use this fork’s `install.ps1` as described below.

## 📢 Sponsor

<div align="center">

<a href="https://www.infistar.cc/register?aff=J9HHJWNL&ref_source=link"><img src="./docs/assets/infistar-banner-en.png" alt="Get started with Infistar.cc’s global LLM API platform" /></a>

</div>

**claude-code-zh-cn × [Infistar.cc](https://www.infistar.cc/register?aff=J9HHJWNL&ref_source=link)**

Running autonomous coding agents drains tokens fast and often hits rate limits or payment barriers 💸.

We recommend Infistar's API proxy service:
- ⚙️ **Zero Setup Friction**: Just configure `ANTHROPIC_BASE_URL` and run immediately.
- 🏷️ **Unbeatable Rates**: Up to 90%+ discount compared to official rates, with crystal clear multipliers.
- 💳 **No Foreign Cards Needed**: Multiple convenient payment methods, transparent model verification.
- 🎁 **Exclusive Bonus**: Sign up via the [exclusive link](https://www.infistar.cc/register?aff=J9HHJWNL&ref_source=link) to claim **$5 free trial credits** to benchmark your long coding sessions 🚀!

---

## 🧐 Why build this?

Claude Code CLI stores its interface text in different formats across releases, including JavaScript source, Bun bytecode and Bun AOT images. A new binary layout needs separate validation; see the [support matrix](./docs/support-matrix.md) for tested builds.

Writing code is painful enough — why should you stare at cold English loading messages while waiting for an agent?

So we built this plugin. **One command turns your terminal interface, wait spinners, elapsed time meters, and notifications into natural, expressive Chinese — complete with the cheeky spirit of the original quirks!**

---

## 👀 Visual Preview

https://github.com/user-attachments/assets/ff572893-f927-402c-9217-f68f04f4c9d5

Instead of the plain old `Photosynthesizing...`:

```text
⠙ 光合作用中...
💡 按 Shift+Tab 在默认模式、自动接受编辑模式和 Plan 模式之间切换
```

And plenty more down-to-earth developer mood indicators:

```text
⠙ 蹦迪中...          ⠙ 七荤八素中...         ⠙ 搞事情中...
⠙ 瞎忙活中...        ⠙ 花里胡哨中...         ⠙ 变魔术中...

  琢磨了 1分23秒
```

---

## ⚡ Quick Install

The macOS arm64 Claude Code `2.1.296` display modules use `using` declarations. Run the UI patch with **Node.js 24+**. Older Node versions reject it during syntax validation and preserve the current binary and backup; spinner settings remain available.

### Option A: The One-Liner (Recommended)

**macOS / Linux / WSL**:

```bash
curl -fsSL https://github.com/MrXie-hub/claude-code-zh-cn/releases/latest/download/install-remote.sh | bash
```

**Windows:** Close all Claude Code windows. To test CLI `2.1.351`, use the `2.27.0` plugin source that includes this change, not `v2.26.0` or earlier. For published versions, download **Source code (zip)** for the matching tag from [this fork's Releases](https://github.com/MrXie-hub/claude-code-zh-cn/releases/latest). Extract it and open PowerShell in the directory containing `install.ps1`:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
claude --version
claude --help
```

With Git, clone `https://github.com/MrXie-hub/claude-code-zh-cn.git` once. In a clean checkout, run `git fetch origin --tags`, then `git switch --detach <plugin-tag-or-commit>` with the actual plugin tag or commit hash in place of the placeholder. Use the same revision on each device and run the installer locally. Do not copy a patched executable or its backup between devices.

### Option B: Via Official Claude Code Plugin Marketplace

If you already use the native Claude Code plugin ecosystem:

```bash
claude plugin marketplace add --scope user https://github.com/MrXie-hub/claude-code-zh-cn
claude plugin install claude-code-zh-cn@claude-code-zh-cn --scope user
```

Restart `claude`, and when you see "光合作用中" (Photosynthesizing) or "思考中" (Thinking), you're all set!

---

## 🔄 Instant Language Toggle (0 Tokens Used!)

Need to check English docs, paste an error message upstream, or collaborate with international peers? **No need to uninstall anything.**

Just type right inside your Claude Code session:

| Command | Action |
|---|---|
| `/english` (or `/en`) | Instantly drops back to raw, untranslated English UI |
| `/chinese` (or `/zh`) | Snaps right back to Chinese mode |

Intercepted instantly by a prompt hook before hitting LLMs — **zero tokens consumed**, near-zero latency.

---

## 🎭 187 Hilarious Spinner Verbs

Claude Code's creators packed the loading spinner with hilarious verbs (`Flibbertigibbeting`, `Photosynthesizing`, `Canoodling`...). We didn't just translate them — we localized their unhinged developer spirit:

| English Original | Localized Chinese | | English Original | Localized Chinese |
|---|---|---|---|---|
| `Thinking` | 思考中 *(Thinking)* | | `Moonwalking` | 太空步中 *(Moonwalking)* |
| `Photosynthesizing` | 光合作用中 *(Photosynthesizing)* | | `Flibbertigibbeting` | 叽里呱啦中 *(Chattering)* |
| `Discombobulating` | 七荤八素中 *(Dazed & Confused)* | | `Whatchamacalliting` | 那个啊来着中 *(Whatchamacallit)* |
| `Shenaniganing` | 搞事情中 *(Making Shenanigans)* | | `Razzmatazzing` | 花里胡哨中 *(Razzmatazzing)* |
| `Boondoggling` | 瞎忙活中 *(Wasting Time)* | | `Prestidigitating` | 变魔术中 *(Conjuring Magic)* |
| `Clauding` | 克劳丁中 *(Clauding)* | | `Boogieing` | 蹦迪中 *(Boogieing/Clubbing)* |
| `Canoodling` | 腻歪中 *(Flirting)* | | `Spelunking` | 探洞中 *(Caving)* |

> See all 187 verbs in [verbs/zh-CN.json](./verbs/zh-CN.json).

---

## 🛠️ Under the Hood: Non-Destructive Architecture

The plugin separates user preferences from version-specific UI translations:

1. **Layer 1: Native Settings** (`settings.json`): Configures spinner verbs, tips, and language preferences. Survives upstream updates.
2. **Layer 2: Hook System**: Intercepts notifications and session initialization.
3. **Layer 3: Official Plugin System**: Delivers Chinese output styles natively.
4. **Layer 4: Build-specific UI patching**:
   - Selects a source, bytecode or AOT handler. macOS arm64 and Windows x64 use separate AOT build hashes and display constant IDs. Shared text, identifier data and executable code stay unchanged.
   - Creates a candidate from the original and checks the CLI version and Chinese help before replacement. On macOS the modified copy is signed locally. On Windows, the vendor’s Authenticode signature is no longer valid on the modified copy. Keep the official executable if your device requires a valid vendor signature.
   - Refuses to patch unknown AOT builds. A matching string count is not a translation coverage percentage.

---

## ❓ FAQ

<details>
<summary><b>Will upstream Claude Code updates break this?</b></summary>

Layers 1–3 are separate from the binary patch. A CLI update can restore the English interface. With the launcher enabled, the plugin tries compatible patches on a copy and checks it before replacing the executable. Unknown AOT builds are left untouched until their original hash and display constants have been verified.
</details>

<details>
<summary><b>How do I completely uninstall?</b></summary>

- macOS / Linux / WSL:
  ```bash
  curl -fsSL https://github.com/MrXie-hub/claude-code-zh-cn/releases/latest/download/uninstall-remote.sh | bash
  ```
- Windows: Run `uninstall.ps1` from the cloned repo.
All changes are cleanly reversed using your original backups.
</details>

<details>
<summary><b>I'm seeing 403 or network errors — did the plugin cause this?</b></summary>

No. This plugin only touches visual presentation strings. It does not tamper with authentication, API requests, proxies, or endpoints. Connection issues are typically related to Anthropic account status or network proxies. Run `./doctor.sh` to diagnose.
</details>

<details>
<summary><b>Can I customize my own verbs or tips?</b></summary>

Absolutely! Edit `verbs/zh-CN.json` or `tips/zh-CN.json`, then run `./install.sh` again. Feel free to submit PRs with your favorite jokes!
</details>


---

## 🔗 Sister Projects & Links

- [**codex-code-zh-cn**](https://github.com/taekchef/codex-code-zh-cn) — Simplified Chinese localization for the Codex CLI with `/chinese` & `/english` instant switching.
- [Linux.do](https://linux.do)

## 🙏 Acknowledgements

- [@hjkl950217](https://github.com/hjkl950217) for bytecode constant-pool patching and validation.
- Inspired by [zstings/claude-code-zh-cn](https://github.com/zstings/claude-code-zh-cn) (VS Code extension Chinese localization).

## 📄 License

[MIT](./LICENSE)

---

*This project is an independent open-source tool and is not affiliated with Anthropic. Claude Code is a trademark of Anthropic Inc.*
