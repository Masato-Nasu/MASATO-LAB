// One worker per lane, reused only within a single operation.
export function createPureZetaSession(workerURL = new URL('./worker.mjs?v=2', import.meta.url)) {
  const worker = new Worker(workerURL, { type: 'module' })
  let pending, closed = false
  function finish(error, value) {
    const task = pending
    if (!task) return
    pending = undefined
    task.signal?.removeEventListener('abort', task.abort)
    if (error) task.reject(error)
    else task.resolve(value)
  }
  function close(reason = new Error('worker-closed')) {
    if (closed) return
    closed = true
    worker.terminate()
    finish(reason)
  }
  worker.onmessage = ({data}) => {
    if (!pending) return
    if (data.error) close(new Error(data.error))
    else if (data.bytes) finish(null, new Uint8Array(data.bytes))
    else {
      try { pending.progress(data.done, data.total) }
      catch(error) { close(error) }
    }
  }
  worker.onerror = () => close(new Error('数値計算を開始できませんでした。'))
  worker.onmessageerror = () => close(new Error('worker-message-error'))
  function run(bytes, key, progress = ()=>{}, signal) {
    return new Promise((resolve,reject)=>{
      signal?.throwIfAborted()
      if (closed || pending) throw new Error('worker-unavailable')
      const abort = () => close(signal.reason)
      pending = {resolve,reject,progress,signal,abort}
      signal?.addEventListener('abort',abort,{once:true})
      try { worker.postMessage({key:key.toString(),bytes:bytes.buffer},[bytes.buffer]) }
      catch(error) { close(error) }
    })
  }
  return {run,close}
}
export async function runPureZeta(bytes,key,progress,signal) {
  signal?.throwIfAborted()
  const session = createPureZetaSession()
  try { return await session.run(bytes,key,progress,signal) }
  finally { session.close() }
}
