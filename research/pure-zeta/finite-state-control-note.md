# Finite-state control experiment (2026-12-13)

Reproduce with node research/pure-zeta/finite-state-control.mjs.

Exact integer-state enumeration for decimal precisions 3,4,5, starting at n=100, 128 steps, alpha=2, 2+1/16, 2+1/8, 2+3/16. For rational alpha=2+p/q, compute A=floor((D^(2q)*n^(2q+p))^(1/q)) by exact integer root. Then F_n(s)=floor(A/(D+s)) mod D. This is exactly the floor of the real numerator divided by the integer denominator. It is a reduced-precision mathematical model, not an implementation of all production key derivation or coefficient arithmetic.

For each precision, 32 reproducible seeded xorshift32 control trajectories draw an approximately ideal uniform random mapping on the occupied states at each step, with rejection of modulo bias. These are pseudo-random descriptive controls, not a formal hypothesis test. Each state is assigned one output per step; duplicate outputs coalesce.

## Distinct states remaining after 128 steps
| Decimal precision | Initial states | alpha=2 | alpha=2.0625 | alpha=2.125 | alpha=2.1875 | Control mean | Control observed range |
|---|---:|---:|---:|---:|---:|---:|---:|
| 3 | 1000 | 9 | 16 | 14 | 15 | 15.78125 | 9–21 |
| 4 | 10000 | 142 | 155 | 151 | 156 | 151.71875 | 135–164 |
| 5 | 100000 | 1491 | 1523 | 1529 | 1518 | 1519.84375 | 1481–1561 |

All twelve endpoints fall inside the observed control range. Several intermediate integer-exponent counts are outside the range; e.g. precision 5 at step 32 gives 5587 against control range 5629–5809. This exploratory difference is not a confirmed anomaly: many conditions were examined and no independent holdout or multiplicity correction has been applied.

## Interpretation
At these precisions and schedules, finite-state coalescence broadly resembles a sequence of random mappings. No evidence here of exceptional behavior or cryptographic strength. Do not extrapolate to 40 digits, varying exponent keys, other starting schedules, or the fixed initial state. A useful follow-up is a preregistered held-out schedule and independent stronger PRNG controls with preselected metrics.

## Engineering update
GitHub Actions run 49084177573 passed all eleven complete output comparisons across baseline, compact, delta and cross-product WASM. For the repeated 64 KiB key, same-run timings were 351.86, 340.36, 319.50 and 344.05 ms respectively. Cross-product reuse is slower than delta in this run, so retain delta as the preferred research candidate, not a production release.
