# CodexN, self-contained Arch Linux desktop payload. No system package changes.
set -Eeuo pipefail
image=$1 bytes=$2 sha=$3
shift 3
die() { printf 'CodexN: %s\n' "$*" >&2; exit 1; }
read_payload() { /usr/bin/tail -c "$bytes" "$image"; }
verify() {
  local value
  value=$(read_payload | /usr/bin/sha256sum)
  [[ ${value%% *} == "$sha" ]] || die 'The archive is incomplete or damaged. Copy the file again.'
}
case ${1:-} in
  --verify) verify; printf 'OK  %s\n' "$sha"; exit ;;
  -h|--help) printf '%s\n' 'CodexN for Linux x86_64' 'Run to install for this user and open CodexN. Uses ~/.codex.' '--install   Install and register in the apps menu without opening a window.' '--diagnose  Check the runtime without launching the desktop.' '--verify    Verify the embedded archive.'; exit ;;
esac
[[ $HOME == /* && $HOME != / ]] || die 'HOME is unavailable.'
data=${XDG_DATA_HOME:-"$HOME/.local/share"}
[[ $data == /* && $data != *$'\n'* && $data != *$'\r'* ]] || die 'Invalid XDG_DATA_HOME'
root="$data/codexn"
dest="$root/releases/${sha:0:20}"
(
  umask 077
  mkdir -p -- "$root/releases"
  [[ -O "$root" && -O "$root/releases" && ! -L "$root" && ! -L "$root/releases" ]] || die 'Check ownership of the CodexN install directory.'
  exec {lockfd}>"$root/.install.lock"
  /usr/bin/flock "$lockfd"
  if [[ ! -e "$dest" && ! -L "$dest" ]]; then
    verify
    stage=$(mktemp -d "$root/releases/.stage.XXXXXXXX")
    trap 'rm -rf -- "$stage"' EXIT
    read_payload | /usr/bin/bsdtar --no-same-owner -xf - -C "$stage"
    [[ -x $stage/start.sh && -x $stage/app-r2/ChatGPT && -x $stage/app-r2/resources/codex && -e $stage/app-r2/resources/webview.asar ]] || die 'Incomplete package.'
    printf '%s\n' "$sha" > "$stage/.complete"
    mv -T -- "$stage" "$dest"
    trap - EXIT
  fi
  [[ -d $dest && -O $dest && ! -L $dest && -x $dest/start.sh && -f $dest/.complete && $(<"$dest/.complete") == "$sha" ]] || die "Incomplete installation at $dest"
  if [[ ${1:-} != --diagnose && ${1:-} != --cli ]]; then
    "$dest/menu.sh"
  fi
)
if [[ ${1:-} == --install ]]; then
  printf '%s\n' "$dest"
  exit
fi
fd=${image##*/}
exec {fd}<&-
exec "$dest/start.sh" "$@"
