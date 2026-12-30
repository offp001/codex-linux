# Persistent picker

Local UI extension for ChatGPT Community on Arch Linux. The native slider owns the infinity gesture, motion preferences, service tiers and all settings writes. A manual provider without a default preset can reset to its own advertised effort through the existing model selector. Missing actions get an explanatory control, never a fabricated speed tier. No account, access or policy check is overridden. Nothing is turned on automatically.

Copy this directory to `linux-features/local/persistent-picker/` in the `ilysenko/codex-desktop-linux` checkout (tested at `52c01e85ed06`). Add `persistent-picker` to the enabled feature list for a separate build. Run `node --test linux-features/local/persistent-picker/test.js`. The patch requires the tested UI contract and rejects changed or ambiguous matches. A later package may require review before rebuilding; remove this optional feature for upstream-only behavior.

The CodexN variant also explains missing ChatGPT workspace authentication in the Remote setup dialog. It preserves the native MFA request, admin denial, enrollment, and other errors.
