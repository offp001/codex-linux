#!/usr/bin/env bash
set -Eeuo pipefail
src=$(cd -P -- "$(dirname -- "$0")" && pwd -P)
out=$(realpath -ms -- "${CODEXN_OUTPUT:-$src/../codex-linux-universal-executable}")
if [[ $# -gt 1 || ${1:-} == --help ]]; then
    printf '%s\n' 'Usage  ./build.sh [signed-upstream.deb]' 'Optional environment settings include CODEXN_OUTPUT, CODEXN_BUILD_DIR and CODEX_ASAR_BIN.'
    exit 0
fi
[[ $(uname -m) == x86_64 ]] || { echo 'This build targets x86_64 Linux.' >&2; exit 1; }
for exe in cargo gcc gpgv curl dpkg-deb node python3 rg zstd tar magick flock; do
    command -v "$exe" >/dev/null || { printf 'Missing build tool %s\n' "$exe" >&2; exit 1; }
done
args=()
if [[ -n ${1:-} ]]; then args+=("$(realpath -- "$1")"); fi
work=$(realpath -m -- "${CODEXN_BUILD_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/codexn-build}")
[[ $work != "$src" && $work != "$src/"* ]] || { echo 'Choose a build directory outside this source tree.' >&2; exit 1; }
mkdir -p -- "$work"
exec 9>"$work/build.lock"
flock -n 9 || { echo 'A CodexN build is already using this directory.' >&2; exit 1; }
export TMPDIR="$work/tmp" REBUILD_REPORT_DIR="$work/reports"
mkdir -p "$TMPDIR"
stage=$(mktemp -d "$work/build.XXXXXXXX")
trap 'python3 -c "import shutil, sys; shutil.rmtree(sys.argv[1])" "$stage"' EXIT
mkdir -p "$stage/community"
tar -C "$src/community" --exclude=target --exclude=.git --exclude=dist-next -cf - . | tar -xf - -C "$stage/community"
export CODEX_INSTALL_DIR="$stage/runtime" CODEX_LINUX_DISABLE_USAGE_REPORTING=1 CODEXN_PLAIN_ICON=1
export CODEX_LINUX_FEATURES_CONFIG="$stage/community/linux-features/features.json"
export CODEX_LINUX_SOURCE_COMMIT=52c01e85ed062a1faa7a0a232a64f3baebf09263
export CODEX_LINUX_SOURCE_REMOTE=https://github.com/ilysenko/codex-desktop-linux.git
export CODEX_LINUX_SOURCE_DESCRIBE=52c01e8-codexn
if [[ -z ${CODEX_ASAR_BIN:-} ]]; then
    CODEX_ASAR_BIN=$(npx --yes --package=@electron/asar@4.3.4 -- sh -c 'command -v asar')
    export CODEX_ASAR_BIN
fi
export RUSTFLAGS="${RUSTFLAGS:-} --remap-path-prefix=$HOME=/build --remap-path-prefix=$work=/source"
export CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS:-6}
unset CARGO_TARGET_DIR
(
    cd "$stage/community"
    for part in . linux-features/pet-overlay/kwin-helper linux-features/mcp-helper-reaper/reaper; do
        mkdir -p -- "$work/cargo/$part"
        ln -s -- "$work/cargo/$part" "$part/target"
    done
    cargo build --locked --release -p codex-computer-use-linux -p codex-record-replay-linux -p codex-read-aloud-linux
    cargo build --locked --release --manifest-path linux-features/pet-overlay/kwin-helper/Cargo.toml
    cargo build --locked --release --manifest-path linux-features/mcp-helper-reaper/reaper/Cargo.toml
    ./install.sh "${args[@]}"
)
"$src/packaging/package.sh" "$CODEX_INSTALL_DIR" "$out"
