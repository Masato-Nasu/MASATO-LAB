# DECIMAL LOOP desktop research prototype
Node.js 22 or later, Windows / macOS / Linux target. CLI, not GUI or installer. Research only; security of the numeric generator is not proven. Do not use confidential files. Keep the original.

Uses the same PZ49 format and 64 KiB records as the browser research branch. Upper limit 100 GiB, not an actual 100 GB full-size test. One to four workers. JavaScript default; optional local trusted WASM binary, e.g. the existing research engine built using BUILD-STREAM.md. No network access required at runtime. The Linux native process/GMP prototype stays separate.

From the repository root:
```
node research/pure-zeta/desktop/cli.mjs encrypt input.bin encrypted.pz49 2
node research/pure-zeta/desktop/cli.mjs decrypt encrypted.pz49 restored.bin 2
```
Supply a passphrase when prompted; use the same passphrase for decryption. Never pass it in arguments. The PZ49 format does not preserve source filename. For optional WASM, append its local path after the worker count. Only use a reviewed binary: arbitrary WASM is not a trusted engine merely because it validates.

Output path must not exist. Temporary data is written in a private temporary directory on the destination filesystem. Only successful completion publishes via a hardlink (NTFS/APFS/ext4 typically support this; unsupported filesystems fail closed, no overwrite fallback). On abnormal process termination temporary data may remain; this is not secure deletion. Keep enough free disk space. No resume. Do not change source during processing; size/time checks are not a snapshot guarantee. GUI and installer are not built.

Test: node --test tests/decimal-loop-desktop.mjs. The additional CI matrix builds one WASM binary, encrypts a synthetic packet on Linux and uses that exact file for decryption on Windows, macOS and Linux with both WASM and JS. It also checks local roundtrip, wrong password, tampering, cancellation, original file preservation and destination race. CI results must be checked before claiming OS support. No production deployment.
