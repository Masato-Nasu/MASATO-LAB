# Finite-state distribution and coalescence (2026-12-13)

Run: node research/pure-zeta/finite-state-distribution.mjs

Exact enumeration of all 100,000 initial states, at decimal precision 5 and alpha=2. The integer map is F_n(s)=floor(D^2*n^2/(D+s)) mod D with D=100000. State calculations use BigInt; only descriptive statistics use floating point. Counts retain multiplicities of initial states.

## Results
At n=100, the image contains 63,199 states. A fresh uniform random mapping on D states has expected image size D*(1-(1-1/D)^D)=63,212.24. The fraction of colliding distinct input pairs is 1.00073e-5; the random-map expectation is 1e-5. Coarse decimal-digit total variation from uniform is 0.00163.

Start at n=100 and compose successive maps:

| Steps | Distinct states | Mean-field random-map occupancy approximation |
|---:|---:|---:|
| 0 | 100000 | 100000 |
| 1 | 63199 | 63212.24 |
| 2 | 46701 | 46853.91 |
| 4 | 31057 | 31208.31 |
| 8 | 18813 | 18905.37 |
| 16 | 10565 | 10654.19 |
| 32 | 5587 | 5717.76 |
| 64 | 2967 | 2976.68 |
| 128 | 1491 | 1522.28 |

At step 128, the weighted state entropy is 9.89157 bits (initial log2(100000)=16.60964); the maximum multiplicity is 2272 and digit TV is 0.04513. The random-map recurrence is a mean-field approximation, not an exact expected trajectory or a significance test.

## Elementary observation
For fixed exponent and a deterministic finite-state schedule, the number of distinct reachable states cannot increase: |F_n(S)| <= |S|. If two states meet at the same n, their future states agree. The Shannon entropy of the state distribution also cannot increase under deterministic mapping. A coarse marginal can become more uniform while full-state entropy decreases. This is compatible with real-valued local expansion on individual branches and with many-to-one folding.

## Interpretation and limitations
The late-n toy model's occupancy resembles the elementary random mapping comparator, so state coalescence alone is not evidence of a special new mathematical phenomenon or a cryptographic weakness beyond what is common to finite deterministic maps. The 40-decimal-digit production model, varying exponent keys and fixed initial state have not been evaluated by this experiment. Neither uniformity nor security is established; no production changes.

Next: repeat using several precisions, different rational exponents with certified coefficient intervals, independent random map control replicates and held-out schedules.
