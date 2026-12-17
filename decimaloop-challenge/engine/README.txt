DECIMALOOP CHALLENGE 001 — fixed reference
Source: MASATO-LAB commit b7262521f34032afec1cc3c77d4599b211301fc7,
apps/pure-zeta/s72. Core, streaming transform, loader and WASM payload are
copied from that revision. decrypt.mjs is a Node.js 22+ wrapper.

Direct 512-bit key mode: MDL68 packet (8-byte magic, 8-byte big-endian
plaintext length, 64-byte seed, ciphertext, 66-byte authentication tag).
256 KiB blocks. No X004 passphrase prefix or derivation is used.
The encrypted plaintext is a deflated ZIP archive containing the STEP
and PROOF.txt. See ../manifest.json for byte counts and SHA-256 checksums.
Private key is withheld.

To test with the PUBLIC control key:
  python3 -c 'print("0"*127+"1")' | node decrypt.mjs control.dcml control-restored.txt
  cmp control.txt control-restored.txt

For the actual challenge, supply your recovered 128-hex-digit key on
standard input instead. Output destination must not already exist.
The wrapper buffers output and writes only after authentication checks.
The experimental cipher is not validated for confidential data.
