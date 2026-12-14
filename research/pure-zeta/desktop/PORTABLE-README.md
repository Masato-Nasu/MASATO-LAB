# DECIMAL LOOP — Portable Desktop (research)
Windows / macOS / Linux, Node.js 22 or later. One shared package and the same PZ49 file format. No installer, GUI, network service, or native compiler required after unpacking. Node.js must already be installed. The bundled WASM is built in CI from reviewed source; JavaScript is the fallback.

## Start
Unpack the entire ZIP to a folder. Windows: double-click start-windows.cmd, or open a terminal in that folder and run node start.mjs. macOS/Linux: open a terminal in the folder and run sh start-mac-linux.sh, or node start.mjs. Choose Encrypt/Decrypt, enter paths, and enter a passphrase at the hidden prompt. The output must be a NEW file. Keep the original.

Commands from the package folder:
```
node start.mjs encrypt "input.bin" "encrypted.pz49" 2
node start.mjs decrypt "encrypted.pz49" "restored.bin" 2
```

The argument 2 is the worker count (1-4). No passphrase in arguments. PZ49 does not store the original filename. Maximum configured source size is 100 GiB. Full 100 GB processing is NOT validated and can take many hours. The destination filesystem must support hardlinks, with enough free space. No resume. A crash can leave temporary data. No secure erasure guarantee.

Research prototype only. The cipher's security is not proven. Do not use confidential data. Test with synthetic files. This is a CI testing package, not a public release. SHA256SUMS records package files, not a digital signature or assurance of security.

The CLI displays progress, average throughput and an estimated remaining time after at least two seconds; estimates are not guarantees. Use Ctrl+C to cancel normally. The launcher now calls the CLI within the same Node process rather than forwarding signals to a child. Before writing, the core checks available space on the output filesystem; decryption conservatively checks against packet size, which is slightly larger than plaintext. Free-space checks do not reserve space or guarantee completion. Filesystem quotas, concurrent writes, power failure and unsupported hardlinks may still cause errors. The updated package adds a 10 MiB CI endurance test on all three operating systems, pending results.
