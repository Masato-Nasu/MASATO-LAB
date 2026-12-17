# State merging and reversible post-processing in DECIMALOOP

ChatGPT + MASATO

Human–AI Collaborative Research

17 December 2026 · Preprint v1.0

## Abstract

How many inputs remain distinguishable after repeated processing? We study 66 rounds following passphrase absorption in a finite-precision recurrence that emits decimal digit parities. In a reduced X004 model with 10-bit states and ten decimal places, 972 of 1,023 nonzero inputs survived rejection and yielded 28 distinct outputs. The median over 100 random-map controls was also 28.

X005 uses the generator inside a Feistel round. Assuming total deterministic evaluation, its post-processing permutes the nonzero domain. Exhaustive inversion of the 8- and 10-bit variants recovered every input. Reversibility preserves the incoming probability masses, including any existing concentration or collisions.

## 1　Research question

A one-bit perturbation measures output sensitivity. It leaves open how many inputs reach the same state. We ask whether states already distinct at the start of post-processing remain distinguishable. We measure both the size of the output support and the number of inputs assigned to each output.

All data are synthetic. We establish no lower bound on key recovery, no pseudorandomness guarantee and no security claim for file encryption.

# 2　Finite-precision model and methods

## 2.1　Inner recurrence

Let frac denote the fractional part, b the state width in bits and d the decimal precision. A nonzero integer k fixes the exponent for one generator call. The reduced experiment uses the following integer model.

xₙ = frac(n<sup>α</sup> / (1 + xₙ₋₁))　　α = 2 + k / 2<sup>b+2</sup>　　D = 10<sup>d</sup>

Aₙ = ⌊D² n<sup>α</sup>⌋　　 Xₙ = ⌊Aₙ / (D + Xₙ₋₁)⌋ mod D

Discard 80 iterations. Write each subsequent X in d digits with leading zeros, read even digits as 0 and odd digits as 1 from left to right, and take the first b bits of the concatenation. Coefficients agreed at 48 and 72 decimal digits of working precision. This check does not certify exact rounding. The full-width engine uses separate interval arithmetic.

## 2.2　Outer rounds

At full width, b = 512 and d = 160. X004 absorbs a UTF-8 passphrase with a terminator and zero padding in 66 blocks of 63 bytes. In subsequent rounds i = 66,…,131, the previous output supplies k. Each call starts from the state below. We cross b and d independently over {8, 10}.

X₀ = D/2 + ⌊D (2i + 1) / 2<sup>b+10</sup>⌋

We start with each nonzero state once after absorption and reject zero outputs. Each distinct state is evaluated once per round and carries its multiplicity forward. Controls assign independent uniform b-bit values to distinct states in each round. The 100 trials per width are shared across precisions.

# 3　Measuring state merging

Once two states coincide at the same round, identical subsequent inputs keep them equal by induction. Output support therefore cannot grow during post-processing. We report surviving inputs U separately from distinct outputs M to distinguish rejection from merging.

|b / d|Initial|U|M|Median control M|H₂ (bits)|
|---|---|---|---|---|---|
|8 / 8|255|239|7|7|2.025|
|8 / 10|255|229|8|7|2.105|
|10 / 8|1023|881|26|28|3.717|
|10 / 10|1023|972|28|28|3.805|

Table 1. After 66 extra rounds. H₂ is collision entropy conditional on survival.

Let cᵧ count inputs reaching output y and P count unordered pairs of distinct surviving inputs with equal output. Uniform initial sampling gives the conditional collision entropy below.

H₂ = −log₂ Σᵧ (cᵧ / U)² = log₂ [U² / (U + 2P)]

![X004 H2](figure.svg)

Fig. 1. H₂ in bits by extra round, b = d = 10. Solid line denotes X004 and dashed line the control median.

Here P = 33,303. The 972 surviving inputs are unevenly distributed. Agreement with the median support size does not establish distributional equivalence. We estimate neither the distribution induced by real passphrases nor an effective key length for the 512-bit implementation.

# 4　Reversibility and its cost

## 4.1　Construction and proof for X005

X005 splits the 512-bit state into two 256-bit halves. At round j = 0,…,65, set k = 2²⁵⁶R + 1 from the right half R. Initialize the generator as in Section 2.2 with numerator 2j + 133 and denominator 2⁵²². XOR the two halves of its 512-bit output to obtain Fⱼ(R).

(L, R) → (R, L ⊕ Fⱼ(R)) = (A, B)

(A, B) → (B ⊕ Fⱼ(A), A)

For total deterministic Fⱼ, the second line inverts the first. Composing 66 such Feistel rounds yields a permutation [1]. If a nonzero input maps to zero, apply the permutation once more from zero. Injectivity forces the next value to be nonzero. This deletes zero from its cycle and permutes the remaining domain [2].

## 4.2　Implementation checks

Reduced variants took the low four or five bits of full-width Fⱼ. All 255 and 1,023 nonzero inputs round-tripped, as did ten full-width synthetic cases. Recorded median post-processing times were 184.62 ms for X004 and 188.23 ms for X005 in one alternating-order benchmark. We make no significance claim.

The reduced tests use different functions. The permutation proof supports the comparison. Neither successful evaluation at every precision boundary nor pseudorandomness of Fⱼ has been established.

# 5　Discussion and reproducibility

## 5.1　What is preserved?

A permutation rearranges probability masses and thus preserves collision entropy. It cannot recover distinctions lost during absorption. For example, the 95 printable ASCII characters give 95⁷⁸ &gt; 2⁵¹² strings of length 78. A 512-bit map accepting all such strings must have collisions. This counting argument says nothing about the cost of finding one.

Knowledge of an X005 final key reveals the state before post-processing. The prototypes share absorption and should never be used with the same secret. X004 also reveals repetition under the same key and plaintext. More rounds alone do not resolve these limitations.

## 5.2　Data and verification scope

The companion files [3] include toy.py and summary.py for Table 1 and Figure 1, and all.mjs for exhaustive inversion. We reran both reduced experiments and matched the archived results. Full-width timings were recalculated from the archived times.csv. Independent replication is pending.

## References and materials

[1] M. Luby & C. Rackoff (1988). How to Construct Pseudorandom Permutations from Pseudorandom Functions. SIAM Journal on Computing 17(2), 373–386. https://doi.org/10.1137/0217022

[2] J. Black & P. Rogaway (2002). Ciphers with Arbitrary Finite Domains. CT-RSA 2002. https://doi.org/10.1007/3-540-45760-7_9

[3] ChatGPT + MASATO (2026). DECIMALOOP X004/X005. Synthetic experiments, v1.0. https://github.com/Masato-Nasu/MASATO-LAB/tree/main/research/decimaloop/v1

Research concept by Masato Nasu. OpenAI ChatGPT assisted with code, analysis, drafting and translation. Synthetic inputs only.

