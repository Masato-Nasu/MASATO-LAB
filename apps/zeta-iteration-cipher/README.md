# ZETA ITERATION CIPHER (ZIC)

v0.3.0 — MASATO LAB / Cryptographic experiment

2015年に考案された計算回数による暗号の原理を、2026年にブラウザ実験として再構成。

[Launch the application](https://masato-lab.pages.dev/apps/zeta-iteration-cipher/)

## Method

- Two non-integer zeta partial sums; deterministic 72-decimal fixed-point arithmetic.
- Balance even and odd candidate decimal digits, then select an observation position using secret-key-derived values.
- Encode each UTF-8 bit as the relative number of iterations until a selected matching occurrence.
- Random 256-bit key, per-message nonce, HKDF and HMAC-SHA-256 authentication.
- No AES and no XOR masking. Maximum 256 UTF-8 bytes. Not compatible with earlier versions.
- Runs locally in a browser with Web Crypto; no API key or external transmission by the application.

## Research limitations

**Experimental only. Do not use for confidential communications.** Under independent uniform secret selection from balanced candidate sets, the resulting bits are fair conditional on the candidate sequence. For equal-length messages, the idealized gap distribution is independent of the target bits. The actual implementation relies on the pseudorandomness of its keyed selection, high-entropy keys and nonce uniqueness. This does not prove implementation security or an additional cryptographic contribution from zeta arithmetic. Message length is visible.

Local engine regression tests passed for English, Japanese, emoji, 256 bytes, wrong keys and modified ciphertext fields. Eight test nonces (32,768 bits) produced 16,495 zeros and 16,273 ones. This is limited statistical testing, not a full security audit. Browser interaction tests were blocked in the development environment.

The all-zero demonstration key is public and must not be used as a secret key.
