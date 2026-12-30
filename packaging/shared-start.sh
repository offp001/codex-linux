#!/usr/bin/env bash
# CodexN desktop uses the standard desktop profile and the same Codex home as the CLI.
set -Eeuo pipefail
base=$(cd -P -- "$(dirname -- "$(readlink -f -- "${BASH_SOURCE[0]}")")" && pwd -P)
app="$base/app-r2"
config=${XDG_CONFIG_HOME:-"$HOME/.config"}
desktop="$config/Codex"
case ${1:-} in
  --normal|--ayri|--shared) shift ;;
esac
case ${1:-} in
  -h|--help)
    printf '%s\n' 'CodexN [--diagnose | --cli | desktop arguments]' \
      'CodexN uses the local Codex profile in ~/.codex.' \
      '--diagnose checks the installation without opening a window.'
    exit 0 ;;
esac
fail() { printf 'CodexN: %s\n' "$1" >&2; exit 64; }
for arg in "$@"; do
  case $arg in --user-data-dir|--user-data-dir=*|--normal|--ayri|--shared) fail 'The launcher selects the shared profile.' ;; esac
done
[[ -x $app/start.sh && -x $app/ChatGPT && -x $base/shared-cli.sh && -r $base/defaults.toml ]] || fail 'Some CodexN files are missing.'
unset CODEX_LINUX_INSTANCE_ID CODEX_LINUX_CUA_HOST_SOCKET CODEX_LINUX_CUA_HOST_OWNER_TOKEN
export CODEX_LINUX_APP_ID=codexn CODEX_LINUX_APP_DISPLAY_NAME=CodexN CODEX_LINUX_DISABLE_USAGE_REPORTING=1
export CODEX_HOME="$HOME/.codex" CODEX_ELECTRON_USER_DATA_PATH="$desktop"
export CHROME_DESKTOP="$CODEX_LINUX_APP_ID.desktop"
export BAMF_DESKTOP_FILE_HINT="${XDG_DATA_HOME:-$HOME/.local/share}/applications/$CHROME_DESKTOP"
export CODEX_CLI_PATH="$base/shared-cli.sh" PATH="$app/resources:$PATH"
if [[ ${1:-} == --diagnose ]]; then
  for executable in "$app/ChatGPT" "$app/resources/codex" "$app/resources/node"; do
    missing=$(LC_ALL=C ldd "$executable" 2>/dev/null | grep 'not found' || true)
    [[ -z $missing ]] || fail "Missing library for $executable. $missing"
  done
  printf 'Desktop profile  %s\nCodex data       %s\nConfiguration    %s/config.toml\nSkills           %s/skills\n' "$desktop" "$CODEX_HOME" "$CODEX_HOME" "$CODEX_HOME"
  exec "$app/start.sh" --diagnose
fi
# Do not let another version take over the app server, shared state or bridge.
# A stale lock belongs to Electron. Never remove it or signal its owner.
check_owner() {
  local lock="$1/SingletonLock" owner pid
  if [[ ! -e $lock && ! -L $lock ]]; then return; fi
  owner=$(readlink -- "$lock") || fail 'Cannot verify which process owns this window.'
  pid=${owner##*-}
  if [[ ${owner%-*} != "$(</proc/sys/kernel/hostname)" || ! $pid =~ ^[1-9][0-9]*$ ]]; then fail 'Another session is using this profile.'; fi
  [[ -d /proc/$pid ]] || return 0
  if [[ $1 == "$desktop" && /proc/$pid/exe -ef $app/ChatGPT ]]; then return 0; fi
  fail 'Another Codex version is still running. Open CodexN after you exit that version.'
}
check_owner "$desktop"
check_owner "$config/Codex-Persistent"
(umask 077; mkdir -p -- "$CODEX_HOME" "$desktop")
# Seed only an absent file. Existing preferences, providers and credentials stay local.
if [[ ! -e $CODEX_HOME/config.toml && ! -L $CODEX_HOME/config.toml ]]; then
  (
    umask 077
    tmp=$(mktemp "$CODEX_HOME/.codexn-init.XXXXXXXX")
    trap 'rm -f -- "$tmp"' EXIT
    cat "$base/defaults.toml" > "$tmp"
    ln -- "$tmp" "$CODEX_HOME/config.toml" 2>/dev/null || [[ -e $CODEX_HOME/config.toml ]]
  )
fi
if [[ ${1:-} == --cli ]]; then
  shift
  export CODEX_LINUX_APP_DIR="$app"
  exec "$base/shared-cli.sh" "$@"
fi
exec "$app/start.sh" "--user-data-dir=$desktop" "$@"
