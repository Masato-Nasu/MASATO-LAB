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

## Full-engine prototype (next phase)
`full-engine.c` generates coefficients, certifies the quotient using outward-rounded 224-bit intervals, updates the state and emits bits in the WASM module. Only the public logarithm, exponential and factor tables are reused. The input is a public test key and the output is one block. Positive status means an unresolved step, negative status means an invalid input or overflow; partial output must never be used. An actual application must discard it and invoke the established higher-precision reference or report failure.

```sh
clang --target=wasm32 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export-memory -Wl,--export=key_ptr -Wl,--export=result_ptr -Wl,--export=max_bytes -Wl,--export=generate full-engine.c -o full-engine.wasm
node full-engine-test.mjs
```

Local Clang 17/Node 22.16 test: eight consecutive comparisons (seven distinct key/bit/size cases, one repeated) against the older 320-bit-start GMP reference passed byte-for-byte. With the remainder-boundary optimization, representative generation times were 1149 ms cold for 65536 bytes, 460 ms for 69634 bytes, 502 ms and 495 ms for warm 65536-byte cases. These are single measurements, not production browser or file throughput. Current JS comparison on CI is separately pending at the time of writing.

No browser integration, end-to-end file benchmark, or security assurance is claimed. The research WASM linear memory retains working arrays; production integration requires worker isolation, lifecycle cleanup, fallback and browser tests.
