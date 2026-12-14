import { generatePureZeta } from './recurrence.mjs?v=8'

self.onmessage = ({data}) => {
  const bytes = new Uint8Array(data.bytes)
  try {
    const stream = generatePureZeta(BigInt(data.key),128,8*bytes.length,40,
      (done,total) => self.postMessage({done,total}))
    for (let i = 0; i < bytes.length; i++) bytes[i] ^= stream[i]
    stream.fill(0)
    self.postMessage({bytes:bytes.buffer},[bytes.buffer])
  } catch (error) {
    bytes.fill(0)
    self.postMessage({error:error.message})
  }
}
