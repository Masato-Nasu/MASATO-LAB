# DECIMAL LOOP: elementary properties of the ideal real-valued map

Research note, 2026-12-13. These are elementary deductions, not a novelty claim, not a cryptographic proof, and not a theorem about the fixed-point implementation.

Let F_n(x) = frac(n^alpha/(1+x)), 0 <= x < 1, 2 <= alpha < 2.25. The braces mean fractional part.

## Local expansion, increasing with n

On any continuity branch (the same integer part is subtracted), with A=n^alpha,

F_n'(x) = -A/(1+x)^2.

Consequently A/4 <= |F_n'(x)| <= A. For n>=3 this is strictly expanding on each branch. For two points x,y on the same branch, the exact distance is A*|x-y|/((1+x)(1+y)). Along an itinerary avoiding all discontinuities the absolute derivative of F_N composed with ... composed with F_1 is bounded below by (N!)^alpha/4^N and above by (N!)^alpha. The log derivative per step consequently grows as alpha*log(N)+O(1) for such ideal-real itineraries (by the chain rule and Stirling's estimate).

The branch cuts occur at x=A/j-1 for integers j in the relevant interval. There are about A/2 cuts, so the number of folds grows with n as well. This is local expansion, not a global distance bound: different branches can map to the same output. It is not a proof of mixing, independent bits, key sensitivity, resistance to inversion, or cryptographic security. The real-valued map is time-dependent; the usual autonomous-map conclusions must not be assumed.

## One-step uniform-input density (conditional observation)

If X is exactly uniform on [0,1), T=A/(1+X) has density g(t)=A/t^2 on [A/2,A], zero elsewhere. The fractional part Y has density p(y)=sum over integers j of g(j+y) for almost every y in [0,1).

For each y, compare the sum to the integral of g by partitioning the real line into unit intervals starting at j+y. The difference on each interval is bounded by the variation of g on that interval. The total variation of the extended g is 2*g(A/2)=8/A. Since integral g=1, |p(y)-1| <= 8/A almost everywhere. The total variation distance of this single-step output law from the uniform law is at most min(1,4/A).

This bound assumes a uniform input independently of the deterministic recurrence. It does not prove that the actual orbit starting at 0.5, the key ensemble, or quantized output bits are uniform or independent. In particular the fixed-point state has finitely many possible values, and distinct trajectories can collide.

## Context

Piecewise fractional-linear expanding maps, notably the Gauss and backward continued-fraction maps, are well studied. The time-dependent coefficient n^alpha distinguishes the present formulation from those examples, but an exhaustive prior-art search has not been done.

- https://londmathsoc.onlinelibrary.wiley.com/doi/full/10.1112/plms.12485 (Gauss map context)
- https://geodesic.mathdoc.fr/articles/10.4153/CMB-2002-011-4/ (fractional parts of Möbius transformations)

## Next research

Compare fixed-point sensitivity against real-valued local bounds; investigate finite-state collisions and distribution of branch itineraries, with held-out keys and appropriate controls. Do not infer cipher security from these results.
