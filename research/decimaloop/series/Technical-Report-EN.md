# DECIMALOOP technical report

ChatGPT + MASATO

Human–AI Collaborative Research

S01–S94 / X001–X005 · 17 December 2026 · Public edition v1.0

## 1　Assessment

DECIMALOOP began as a numerical experiment in which a fractional state determines the next divisor. It expanded into finite-precision implementation, file processing and passphrase-based key derivation. This report connects three papers while keeping their evidence separate.

|Document|Focus|What the reader can check|
|---|---|---|
|I|Recurrence|Grid and inverse intervals|
|II|Implementation|Paired measurements|
|III|Post-processing|State counts and reversibility|

## Three evaluation questions

1. Can implementations agree? We specify rounding conditions and operation order and compare output bytes.

2. How far does an input change propagate? A one-bit suffix change could alter many final bits while affecting only the last round.

3. Do distinct inputs stay distinct? The X005 post-processing is invertible under stated assumptions. Collisions before that boundary persist.

Keep X004 as an experimental baseline and X005 as a separate comparison model. Neither is recommended for confidential data.

# 2　From recurrence to file format

## S01–S17　States and numerical error

Early 128-bit experiments studied key differences, near-integer coefficients and state merging. Choosing a state freely does not establish reachability from the prescribed initial state. S11–S13 examined when coefficient error changes an integer quotient and how to follow states backward.

## S18–S38　Designs set aside

S18–S22 compared file layouts, independent keys and deterministic expansion. S23–S25 studied parent-derived block keys and identifier allocation. S28 documented a known-key merger in the S27 decimal-parity construction. It does not transfer directly to the later file format.

S29 recorded a polynomial design and an unresolved patent question. S30–S33 separated XOR, authentication and role allocation. S34–S38 compared public identifiers with plaintext-derived initialization. A prefix rule misses differences after a shared 16-byte header. A byte sum misses permutations.

The subsequent design processes every byte and the length. Reading the entire input does not make compression collision-free.

# 3　Role separation and implementation limits

## S39–S58　Implementation and capacity correction

S39–S46 examined memory clearing, allocations, division and timing variation. Revised S47 accounted for the authentication slot. For 10 GB defined as 10¹⁰ bytes and 262,144-byte blocks, the required allocation is

⌈10¹⁰ / 262144⌉ + 1 = 38,148

Testing the parent allocation does not exercise a 10 GB payload. S48–S56 covered low-degree relations, parallel execution, authentication and independence assumptions. After S57 integration, a correction withdrew the S58 proposal for externally supplied per-file keys.

## S59–S69　Avoiding persistent counters

S59 and S60 studied public initial conditions and session-local numbering. Uniqueness across restarts and devices requires separate guarantees. S61–S67 explored plaintext-derived initialization. S68 integrated candidate B from S66. The ideal assumptions of S69 do not establish independence in software.

## S70–S86B　Execution environments

S70–S79 covered streaming, WASM, workers and division schedules. S80 identified verification of guesses given known plaintext. S81–S84 studied inverse images and intervals. S85–S86B recorded a release candidate and browser tests.

# 4　What replication established

## S87–S88　Separating observation models

The S87 replication isolated a unique predecessor in 120 transitions with a known exponent and terminal state. S88 added 24 transitions at 160 digits. With the terminal state hidden, the analysis separated filtering cost from avoided warm-up work. Faster evaluation at one digit left the number of keys visited unchanged.

## S89–S92　Successive filters

|Condition|S91 group count|S92 fresh sample|
|---|---|---|
|All|93888|6096|
|Interval|93867|6096|
|Discrete|86624|5274|
|Same key|61455|3187|
|Fixed start|8026|288|

Table 1. Rows progressively constrain the same observations. S92 uses only pairs of 8-bit keys. The two columns have different sampling designs.

Intervals include intermediate values that no key realizes. Allowing a different key at each step also admits paths that no single key follows. Fixing the initial condition completes the model used in the experiment.

## S93–S94　Two meanings of repeatability

S93 reproduced identical ciphertexts for repeated inputs. S94 reproduced outputs across implementations. The former limits privacy while the latter supports interoperability.

# 5　Prototype decisions and scope

X001 reintroduced the identifier-management problem of S25 and S60. X002 restored file-derived initialization and processed passphrases in 63-byte blocks. X002-B measured a timing step at the boundary. X002-C equalized the round count, but work discarded after the final key could be skipped.

X003 chained 66 rounds, yet a change at byte 4,096 reached only the final round. X004 added 66 rounds after absorption. All eight tested pairs differed throughout that suffix. X005 preserves distinctions, but its output reveals the state at the end of absorption to anyone holding the final key. Do not share secrets across the two prototypes.

## Reading the evidence

S01–S46 are covered by a consolidated record. S63 is a proposal referenced by S64. S72 and S73 rely on later references. The 105 entries in the public index include variants and controls. They do not represent 105 independent trials.

Next decisions concern repetition privacy, independent review and device-scale testing. Security, novelty and freedom to operate remain unestablished.

Companion materials: index.csv, data and Papers I–III. Concept by Masato Nasu. ChatGPT assisted with implementation, analysis, writing and translation. The private archive is excluded.

