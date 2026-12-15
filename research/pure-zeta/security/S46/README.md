# MULTIPLY DECIMAL LOOP — S46
2026-12-16 JST. Experimental research only. Simplicity is noble.

## Source and change
Verified all 16 entries of the S45 SHA256SUMS. Copied S45 s44.cpp unchanged. S46 adds a full 64-byte OR reduction for each supplied key, and rejects an all-zero key at each public generator entry point (dl_generate, dl_batch, mdl_parent_expand). All batch lanes are checked before entering the generator; rejection leaves the output untouched. Existing public length/digit/mode restrictions are retained. Internal scalar fallback inherits the validated key. Dummy internal SIMD lanes remain permitted. dl_wipe_stats is a diagnostic counter API, not a generator. The key scan has no explicit early exit, but generated assembly and constant-time behavior were not assessed. This is policy consistency, not a demonstration of an attack against the all-zero key or a cryptographic security proof.

## Reproduction
On Linux x86-64 with AVX512F/IFMA, g++, GMP/GMPXX and Python 3: ./run.sh. It builds fresh shared objects for both versions. The seeded PRNG is used only for public synthetic test keys. SHA256 is only used for research artifact integrity, not added to MDL.

## Results
271 tests passed: 186 invalid-input rejections (including mixed batches with a zero key in every possible position across counts 1..8, both modes, both digit settings, all-zero batches, scalar and parent zero keys, null keys); all confirmed return -1 and untouched output. 85 nonzero-key compatibility tests, including k=1, k=2^512-1, six synthetic keys, both 120/160-digit modes, multiple batch counts, and full 38,147-slot parent material (2,441,408 bytes) for one key. All compared byte-for-byte to a fresh S44 build. These are limited test samples. No new performance measurements; no full-file 10GB trial. The parent output may theoretically contain a zero child; the caller must fail safely rather than replace it with a constant or silently reuse a key. No end-to-end integration was made.

## Completion gates
Research engine: retain S46 as validation candidate; S44 is the numerical baseline. Before an experimental file-format release, define a unique per-file input or independent external key, explicitly state the necessary uniqueness/entropy assumptions, integrate authentication with separated secret material and fail-closed verification, run 10GB round-trip and corruption/truncation tests and measure performance. Do not claim practical security from these functional tests. Unknown-key recovery resistance, nonce reuse, authentication assumptions, independent cryptanalysis, side channels and formal patent FTO remain open. No date for secure release can be established. No public deployment or GitHub modification.
