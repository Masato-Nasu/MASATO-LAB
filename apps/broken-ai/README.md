# BROKEN AI · CNI-01
A fictional dialogue device by ADMIRAL INDUSTRIES.

## Run
Serve this directory on HTTPS or localhost. For a local desktop preview:
```sh
python3 -m http.server 8000
```
Open http://localhost:8000/ in a WebGPU-capable browser. Select the standard 1.5B model or the lighter 0.5B model and click **Prepare model**. Initialization downloads the runtime, model files and WebAssembly from their original providers and uses browser caching. The model download is roughly 880 MB (standard) or 300 MB (light), plus runtime/quantization variants. A capable WebGPU adapter and free memory are required. The legacy CNI grammar engine remains an explicit option, without any download.

All conversation generation runs in a dedicated device-local worker. No remote inference API or account is required. The WebLLM 0.2.89 runtime is pinned and integrity-checked against the official npm artifact. Model artifacts are downloaded from the WebLLM model repositories. The application never calls a network chat endpoint. The local LLM is a fictional malfunction simulation, not a reliable information source. It is instructed to keep the topic and make only one subtle logical slip (at high damage, at most two). Model adherence and Japanese fluency depend on model capability. The fault percentage is simulated, not a measurement of model quality. History and extracted topics are stored in localStorage; the model is cached by WebLLM. Clearing browser storage removes persisted data and may require a new download. No automatic model download occurs.

## Tests
```sh
node test.cjs
node dom-test.cjs
node llm-test.cjs
# optional real Chromium UI + mocked local-worker integration:
# npm install -D playwright
# npx playwright install chromium
node browser-v2-test.cjs
```
Set CHROMIUM_PATH if using an existing Chromium binary. The browser test uses mock inference, not a real model response. Test WebGPU inference on a real supported device before public release.

### Real model smoke test (requires WebGPU and network)
After installing Playwright, run `node real-model-test.cjs`. This downloads the official light model, initializes WebGPU and checks a real streamed reply. Set `CNI_MODEL=standard` to test the 1.5B model instead. Set `HEADLESS=0` or `CHROMIUM_PATH` for a supported browser; software WebGPU (opt-in `WEBGPU_SOFTWARE=1`) can be too slow for meaningful generation tests. Model initialization does not prove generation success. The test intentionally reports failure on timeouts and does not turn off TLS verification. For restricted test environments, optional `CNI_MODEL_FIXTURES` (directory of original 0.5B q4f32_1 files including model.wasm) and `CNI_RUNTIME_FIXTURE` (official pinned runtime file) let it run against localhost, while keeping the runtime SHA-256 check intact. This fixture mode does not validate live downloads.
