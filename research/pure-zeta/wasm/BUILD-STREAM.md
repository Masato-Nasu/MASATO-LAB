# Optional WASM benchmark only
Compile on Linux with clang and wasm-ld:

```sh
cd research/pure-zeta/wasm
clang --target=wasm32 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export-memory -Wl,--export=key_ptr -Wl,--export=result_ptr -Wl,--export=max_bytes -Wl,--export=generate -Wl,--export=clear_private full-engine-cubic.c -o full-engine.wasm
cd ../../..
DECIMAL_LOOP_WASM_PATH=research/pure-zeta/wasm/full-engine.wasm node research/pure-zeta/streaming-benchmark.mjs 1048576 2
```
This is the existing cubic engine from the pinned research revision 92ecccaad376836fe5b31c7e9b86cfa94de5eadd. Its adapter discards uncertified output and falls back to the JS engine. The benchmark records backend use, total time, RSS and restored SHA256. Not integrated into the public app. No speed claim until measured.
