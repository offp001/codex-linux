#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname -- "$0")"
app=${1:?Provide a verified staged runtime}
output=${2:?Provide a destination file}
s=$(mktemp -d "${TMPDIR:?Set TMPDIR to a disk directory}/codexn.XXXXXXXX")
trap 'python3 -c "import shutil, sys; shutil.rmtree(sys.argv[1])" "$s"' EXIT
base=$s/release
mkdir -p "$base/icons"
cp -a --reflink=auto "$app" "$base/app-r2"
# A temporary build report contains source and working paths. Runtime provenance
# is independently included in the packaged build-info and upstream metadata.
rm "$base/app-r2/.codex-linux/patch-report.json"
install -m755 shared-start.sh "$base/start.sh"
install -m755 menu.sh shared-cli.sh "$base/"
install -m644 USAGE.txt defaults.toml COPYING* "$base/"
install -m644 ../LICENSE "$base/LICENSE-community.txt"
src=../community/assets/codex.png
cmp "$src" "$base/app-r2/resources/icon-chatgpt.png"
cmp "$src" "$base/app-r2/.codex-linux/codex-desktop.png"
for n in 16 22 24 32 48 64 96 128; do
  magick "$src" -resize "${n}x${n}" -strip "$base/icons/$n.png"
done
cp "$src" "$base/icons/256.png"
python3 - "$base" <<'PY'
from pathlib import Path
import sys,json
root=Path(sys.argv[1])
info=json.loads((root/'app-r2/resources/codex-linux-build-info.json').read_text())
if info['upstreamLinuxPackage']['signatureVerification']!='verified':
    raise SystemExit('This package requires a verified upstream release')
required={'computer-use-linux','persistent-picker'}
if not required.issubset(info['linuxFeatures']['enabled']):
    raise SystemExit('Required CodexN features were not included')
seen=0
for f in root.rglob('*'):
    assert not f.is_symlink(),f
    assert f.name not in ['auth.json','config.toml','sessions','archived_sessions','history.jsonl','state_5.sqlite','.codex-persistent'],f
    if f.name!='plugin.json' or f.parent.name!='.codex-plugin':continue
    for k,v in (json.loads(f.read_text()).get('interface') or {}).items():
        if k in ['logo','composerIcon','logoDark'] and v:
            assert (f.parents[1]/v).is_file(),(f,v)
            seen+=1
print('Packaged icon references verified',seen,flush=True)
assert seen>=18
for f in [*root.glob('*.sh'),root/'USAGE.txt',root/'defaults.toml']:
    assert f.read_text().isascii(), f
PY
if rg --files-with-matches --hidden --no-ignore -a -F -e "$HOME/" -e '.codex-persistent' "$base"; then
    echo 'Reject local paths' >&2; exit 1
elif [[ $? != 1 ]];then exit 1;fi
tar --sort=name --format=gnu --numeric-owner --owner=0 --group=0 --mtime=@0 -C "$base" -cf - . | zstd -q -T8 -4 > "$s/archive.zst"
hash=$(sha256sum "$s/archive.zst")
python3 - "$s" "${hash%% *}" <<'PY'
from pathlib import Path
import sys,json
p=Path(sys.argv[1])
vals={'digest':sys.argv[2], 'archive_size':str((p/'archive.zst').stat().st_size),'installer':Path('installer.sh').read_text()}
(p/'payload.h').write_text(''.join('static char '+k+'[] = '+json.dumps(v,ensure_ascii=False)+';\n' for k,v in vals.items()))
PY
gcc -I"$s" -std=c17 -D_GNU_SOURCE -Wall -Wextra -Werror -O2 -s -o "$s/CodexN" loader.c
cat "$s/archive.zst" >> "$s/CodexN"
chmod 755 "$s/CodexN"
"$s/CodexN" --verify
python3 publish.py "$s/CodexN" "$output"
ls -lh -- "$output"
