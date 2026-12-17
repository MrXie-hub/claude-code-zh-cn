#!/usr/bin/env bash
# CI：本平台最高已验证版必须升级后恢复中文。另测上游 latest，不把未知布局当成已适配。
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
platform="$(node -p 'process.platform+"-"+process.arch')"
verified="$(node -e '
  const repo = process.argv[1];
  const { bestNativeVersionForPlatform } = require(repo + "/scripts/zh-cn-doctor.js");
  const version = bestNativeVersionForPlatform(require(repo + "/plugin/support-window.json"), process.argv[2]);
  if (!version) throw new Error("本平台未收录原生版本");
  process.stdout.write(version);
' "$repo" "$platform")"
latest="$(npm view @anthropic-ai/claude-code version)"
binary=claude
[ "$platform" != "win32-x64" ] || binary=claude.exe

fetch_binary() {
    local dir="$work/$1" file
    mkdir "$dir"
    file="$(npm pack "@anthropic-ai/claude-code-${platform}@$2" --ignore-scripts --pack-destination "$dir" --silent)"
    tar -xzf "$dir/$file" -C "$dir"
    if [ -f "$dir/package/$binary" ]; then
        printf '%s' "$dir/package/$binary"
    else
        printf '%s' "$dir/package/bin/$binary"
    fi
}

old="$(fetch_binary old 2.1.265)"
new="$(fetch_binary verified "$verified")"
printf '验证 %s: 2.1.265 → %s（已收录）\n' "$platform" "$verified"
node "$repo/scripts/verify-native-install.js" "$old" "$new"
if [ "$latest" != "$verified" ]; then
    upstream="$(fetch_binary latest "$latest")"
    printf '验证 %s: 2.1.265 → %s（npm latest）\n' "$platform" "$latest"
    node "$repo/scripts/verify-native-install.js" "$old" "$upstream" --check-latest
fi
