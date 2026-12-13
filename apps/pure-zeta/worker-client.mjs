export function runPureZeta(bytes, key, progress, signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const worker = new Worker(new URL('./worker.mjs?v=2', import.meta.url), { type: 'module' })
    function finish(callback, value) {
      signal?.removeEventListener('abort', abort)
      worker.terminate()
      callback(value)
    }
    const abort = () => finish(reject, signal.reason)
    signal?.addEventListener('abort', abort, {once:true})
    worker.onmessage = ({ data }) => {
      if (data.error) finish(reject, new Error(data.error))
      else if (data.bytes) finish(resolve, new Uint8Array(data.bytes))
      else progress(data.done, data.total)
    }
    worker.onerror = () => finish(reject, new Error('数値計算を開始できませんでした。'))
    try {
      worker.postMessage({ key: key.toString(), bytes: bytes.buffer }, [bytes.buffer])
    } catch (error) {
      finish(reject, error)
    }
  })
}
