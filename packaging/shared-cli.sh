#!/usr/bin/env bash
set -Eeuo pipefail

: "${HOME:?HOME is required}"
: "${CODEX_LINUX_APP_DIR:?CODEX_LINUX_APP_DIR is required}"

canonicalize_existing_dir() {
    local target="$1"
    if [[ -d "$target" ]]; then
        (CDPATH="" cd -P -- "$target" && pwd -P)
    else
        printf "%s\n" "$target"
    fi
}

expected_codex_home="$(canonicalize_existing_dir "$HOME/.codex")"
actual_codex_home="${CODEX_HOME:-}"
if [[ -n "$actual_codex_home" ]]; then
    actual_codex_home="$(canonicalize_existing_dir "$actual_codex_home")"
fi

if [[ "$actual_codex_home" != "$expected_codex_home" ]]; then
    printf "CodexN CLI wrapper refuses CODEX_HOME=%s. Expected %s\n" \
        "${CODEX_HOME:-<unset>}" "$expected_codex_home" >&2
    exit 64
fi

community_bin="$CODEX_LINUX_APP_DIR/resources"
real_codex="$community_bin/codex"

if [[ ! -x "$real_codex" ]]; then
    printf "CodexN CLI wrapper cannot execute Community Codex: %s\n" \
        "$real_codex" >&2
    exit 69
fi

# Desktop can reconstruct PATH after the launcher hook. Reassert Community
# precedence using the actual PATH received by app-server.
case "${PATH:-}" in
    "$community_bin"|"$community_bin":*) ;;
    *) PATH="$community_bin${PATH:+:$PATH}" ;;
esac
export PATH

# Keep the shared profile intact. Read CodexN session defaults from one packaged file.
defaults="$CODEX_LINUX_APP_DIR/../defaults.toml"
key=max_concurrent_threads_per_session
limit=$(sed -n "s/^$key = //p" "$defaults")
if [[ ! $limit =~ ^[1-9][0-9]{0,9}$ ]] || ((limit > 0xfffffffe)); then
    printf 'CodexN cannot load the subagent setting from %s\n' "$defaults" >&2
    exit 78
fi
exec "$real_codex" \
    -c "shell_environment_policy.set.PATH=$PATH" \
    -c "agents.$key=$limit" \
    "$@"
