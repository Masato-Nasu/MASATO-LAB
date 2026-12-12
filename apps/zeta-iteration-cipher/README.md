# ZETA ITERATION CIPHER — PURE ZETA v0.4.0

2015年に考案された計算回数による暗号の研究。2026年にブラウザ実験として再構成。

[Launch](https://masato-lab.pages.dev/apps/zeta-iteration-cipher/)

- Two non-integer zeta partial sums, A and B, using deterministic 72-decimal fixed-point arithmetic.
- Read decimal digits 24–28 of B as an integer c; observe digit 17 + (c mod 32) of A. Its parity supplies the bit directly.
- No HMAC counter stream, balancing, XOR mask, or AES. HKDF-SHA-256 derives the two secret exponents and a separate HMAC authentication key from a random 256-bit master key and public 128-bit nonce. HKDF internally uses HMAC; HMAC is not used for per-iteration selection.
- Exponents lie strictly between 1 and 2, with 24 fractional digits each (about 159.5 bits of parameter space, not a security-strength estimate).
- Transmit relative iteration counts, nonce and HMAC-SHA-256 authentication tag. Verify before decoding. Up to 256 UTF-8 bytes. ZIC4 is incompatible with earlier formats.
- Analysis compares the variable-digit sequence with the fixed 17th decimal digit. No network requests or API keys by the application.

## Limitations

**Research only; do not use for confidential communication.** The unpredictability of the zeta sequence is unproven. Removing the keyed selector removes the previous idealized fair-selection argument; bias, correlations, parameter inference and known-plaintext attacks require investigation. Message length leaks. Replay and side channels are not addressed. Fixed-point arithmetic is an approximation. The public demo key is not secret.

Local Node.js engine checks: English, Japanese/emoji and 256-byte round trips, wrong key and changed authentication tag rejection, repeatable streams. Four 4,096-iteration samples using the public demo key gave 8,256 zeros and 8,128 ones. Lag-17 agreement ranged from 49.74% to 51.97%. These are limited statistics, not a security proof. Browser UI and production deployment are not covered by these engine tests.
