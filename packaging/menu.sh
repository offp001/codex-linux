#!/usr/bin/env bash
set -Eeuo pipefail
base=$(cd -P -- "$(dirname -- "$0")" && pwd -P)
data=${XDG_DATA_HOME:-"$HOME/.local/share"}
mkdir -p "$data/applications"
put_file() {
  local target=$1 tmp
  tmp=$(mktemp "$target.XXXXXX")
  cat > "$tmp"
  if cmp -s -- "$tmp" "$target"; then
    rm -f -- "$tmp"
  else
    chmod 644 "$tmp"
    mv -fT -- "$tmp" "$target"
    changed=1
  fi
}
changed=0
for size in 16 22 24 32 48 64 96 128 256; do
  dir="$data/icons/hicolor/${size}x${size}/apps"
  mkdir -p "$dir"
  put_file "$dir/codexn.png" < "$base/icons/$size.png"
done
# Quote the Exec argument for both layers of desktop entry escaping.
launcher=$(printf '%s' "$base/start.sh" | sed -e 's/[%]/%%/g' -e 's/[\\"$`]/\\&/g' -e 's/\\/\\\\/g')
put_file "$data/applications/codexn.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=CodexN
GenericName=AI Coding Assistant
Comment=Code with AI, manage projects, and continue your Codex chats.
Exec="$launcher"
Icon=codexn
Categories=Development;IDE;
Keywords=Codex;OpenAI;ChatGPT;AI;coding;Persistent;
Terminal=false
StartupNotify=true
StartupWMClass=codexn
DESKTOP
if ((changed)); then
  if command -v update-desktop-database >/dev/null; then update-desktop-database "$data/applications" >/dev/null 2>&1 || :; fi
  if command -v gtk-update-icon-cache >/dev/null; then gtk-update-icon-cache -f -t "$data/icons/hicolor" >/dev/null 2>&1 || :; fi
fi
