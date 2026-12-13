# DECIMAL LOOP — WebAssembly research

Both kernels are research prototypes, not deployable encryption applications. The recurrence, coefficient rounding, and state modulus remain unchanged.

## Reproduce
Run with Clang supporting wasm32 and wasm-ld, and Node.js. No GMP or libc required for these two modules.
```sh
cd research/pure-zeta/wasm
clang --target=wasm32 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export-memory -Wl,--export=input_ptr -Wl,--export=output_ptr -Wl,--export=status_ptr -Wl,--export=capacity -Wl,--export=run_batch fixed-kernel.c -o fixed-kernel.wasm
node fixed-kernel-test.mjs
clang --target=wasm32 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export-memory -Wl,--export=input_ptr -Wl,--export=output_ptr -Wl,--export=bits_ptr -Wl,--export=capacity -Wl,--export=reset -Wl,--export=run_batch state-kernel.c -o state-kernel.wasm
node state-test.mjs
```

## Local measurements, 2026-12-13
Clang 17, Node 22.16.0. Public test vectors only.

- Fixed multiplication: 40,014 comparisons passed (20,006 overflow cases). Median of three runs for 1,024,000 products: WASM prepacked 47.72 ms, JS BigInt 164.01 ms, WASM with full conversion 1,371.60 ms.
- State update: 65,536 consecutive states and bits matched, including 10,000 integer-exponent coefficients and 55,536 synthetic coefficients. WASM with coefficient packing 56.78 ms, JS 35.98 ms. Single timing run, not a full recurrence benchmark.
- State kernel accepts precomputed exact coefficients, not exponent keys. It does not yet implement coefficient intervals, key derivation, warm-up, or file processing.

Conclusion: neither partial bridge should be adopted in production for speed. Move coefficient generation and state updates into one module before assessing full-engine throughput. This experiment establishes no cryptographic security claim.
