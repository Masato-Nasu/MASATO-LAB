# Finite-precision arithmetic and WebAssembly performance in DECIMALOOP

ChatGPT + MASATO

Human–AI Collaborative Research

17 December 2026 · Paper II · Preprint v1.0

## Abstract

Which computations can proceed before the previous state of a recurrence is available? DECIMALOOP permits independent evaluation of an exponent-dependent numerator. We derive an exact test for agreement of integer quotients and measure output agreement separately from latency.

In Node.js, the two implementations agreed in five paired trials at each of 64, 1,024 and 4,096 output bytes. Median latency at 4,096 bytes was 166.57 ms in JavaScript and 8.70 ms in WebAssembly. A separate browser record reported 2.277 seconds for a 1 MiB encryption task using browser storage. These are distinct workloads.

## 1　Decomposition

Xₙ = ⌊Cₙ / (D + Xₙ₋₁)⌋ mod D　　 D = 10¹⁶⁰

The step index and exponent determine Cₙ. The denominator requires the previous state. Updates within a stream remain sequential. Blocks driven by different child keys can run concurrently while preserving output order and authentication order.

We evaluate reproducibility and cost. Matching outputs provide no cryptographic security guarantee.

# 2　Checking integer rounding

## 2.1　Quotient agreement at interval endpoints

The implementation bounds nᵅ, multiplies each endpoint by 10³¹⁵, rounds down and multiplies by 10⁵ to give integers A and B. For A ≤ B and m = D + X &gt; 0, write A = qm + r with 0 ≤ r &lt; m.

⌊B/m⌋ = q + ⌊(r + B − A)/m⌋

⌊B/m⌋ = ⌊A/m⌋　 ⇔　 r + (B − A) &lt; m

The second condition needs addition and comparison. S74 used this equivalence to avoid a second full-width division. Equality at the boundary must fail the test. Disagreement of the endpoint quotients causes rejection.

## 2.2　Difference from the ideal grid

Let t be the last five decimal digits of the ideal coefficient T = ⌊D² nᵅ⌋. Since t &lt; m, subtracting t changes the quotient exactly when T mod m &lt; t. In S94, 996 of 1,008 steps across 12 sequences had different coefficients. No quotient differed at a shared previous state.

An interval test certifies a quotient within the chosen scaling convention. Agreement with a finer ideal grid for every input remains open.

# 3　Paired generator benchmark

## 3.1　Protocol

We used the generator distributed with Paper III under Node.js 24.24.0 on Linux x86-64. The synthetic numeric key was 2⁵¹¹ + 12345 with H = 0. We discarded one warm-up pair per size and alternated which implementation ran first for five measured pairs. Only the call to gen was timed.

Each WASM instance received a 64-byte warm-up after initialization. JavaScript used the reference implementation in the same process. Initialization and equality checks were outside the timed region. Cache conditions were not identical.

|Bytes|JS median ms|WASM median ms|Ratio of medians|
|---|---|---|---|
|64|41.66|2.36|17.62|
|1024|72.23|3.55|20.37|
|4096|166.57|8.70|19.16|

Table 1. Ratios use unrounded medians. All 15 paired outputs matched byte for byte.

## 3.2　Packet regression

Synthetic inputs of 0, 1, 63, 64, 65, 1,024, 4,096 and 32,768 bytes round-tripped with 146 bytes of overhead. All 16 one-bit modifications at the start of the public seed or the end of the tag were rejected.

All eight repeated encryptions under the same numeric key matched. Repetition remains visible despite rejection of the tested mutations.

# 4　Workload boundaries and limitations

We selected archived results with documented workload boundaries. Comparisons are meaningful within a row. We do not infer speedups between rows.

|Record|Workload|Archived measurements|
|---|---|---|
|S53|32 MiB + 13 B · 1/2/4 workers|10.11 / 18.78 / 28.23 MB/s|
|S71|262145 B · WASM / JS|1.1425 / 17.7085 s|
|S74|256 KiB · warm generator|629.281 → 341.287 ms|
|S76|16 MiB + 13 B · 4 workers|8249 / 6604 ms|
|S86B|1 MiB · Chrome / OPFS|2277 / 2324 ms|

Table 2. S53 excludes authentication. S71 measures encryption and S74 the generator. The last two rows give encryption/decryption. MB is 10⁶ bytes and MiB is 2²⁰.

S76 used an in-memory sink and excluded worker creation and final concatenation. S86B used origin-private file storage in Chrome on Linux. Eleven functional checks passed, with offline reload still marked for manual verification.

## 4.1　Conclusion

End-to-end latency also includes key derivation, file scans, authentication and storage. These samples cannot establish 10 GB latency, sustained mobile performance or key-independent timing. A follow-up should record device, temperature, memory use and cold-start overhead separately.

Sources: S53, S71, S74, S76, S86B, S94, check.mjs and data/run.csv. Research concept by Masato Nasu. ChatGPT assisted with code, analysis, writing and translation.

