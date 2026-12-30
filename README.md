# codex-linux

Build a single executable for the Codex desktop app on Linux. The launcher registers CodexN in the applications menu and uses the existing Codex profile, including its language preference, chats and skills.

**Even Skydive, Persistent effort, faster mode works**

This is an independent community project. The repository contains the build scripts, Linux integration code and tests. The build downloads the desktop runtime and verifies it against signed upstream package metadata. The resulting executable is an unofficial build.

## Build

The packaging script targets x86_64 Linux. Install Node.js 24 with npm, Rust with Cargo, GCC, Python 3.11 or later, GnuPG, curl, dpkg, ripgrep, zstd, ImageMagick, GNU tar and util-linux. See the [community build guide](community/README.md) for native dependencies.

```sh
./build.sh
```

The default output is one directory above the checkout. To supply a local upstream package, run `./build.sh /path/to/package.deb`. Verification still requires network access. Set `CODEXN_OUTPUT` to choose another destination.

## Run

```sh
../codex-linux-universal-executable --verify
../codex-linux-universal-executable --diagnose
../codex-linux-universal-executable
```

Use `--install` to register the desktop entry without opening a window. The launcher requires Bash and bsdtar with zstd support. Allow about 2 GiB for each unpacked version.

## Defaults

New profiles use Persistent effort. Fast mode depends on model and account support. The launcher applies a high concurrent subagent limit to existing profiles as well. Review [the defaults](packaging/defaults.toml) before building. Concurrent work can use substantial memory and account quota.

## Tests

```sh
python3 -B tests/test_publish.py
node --test community/linux-features/local/persistent-picker/test.js
python3 -B tests/offline.py ../codex-linux-universal-executable --gui --existing
```

The desktop test uses Bubblewrap, KWin, D-Bus and desktop-file-utils in an isolated session. Some picker checks require upstream fixtures.

## Credits and license

Based on [codex-desktop-linux](https://github.com/ilysenko/codex-desktop-linux) at revision `52c01e85ed062a1faa7a0a232a64f3baebf09263`. See the [MIT license](LICENSE) and [third-party notices](packaging/USAGE.txt). Upstream runtime components retain their own terms.
