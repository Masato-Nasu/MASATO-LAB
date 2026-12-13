import { createPureZetaSession } from './worker-client.mjs?v=4'

const encoder = new TextEncoder()
const textDecoder = new TextDecoder('utf-8', { fatal: true })
const versions = {
  PZ47: encoder.encode('PZ47\0\x01'),
  PZ48: encoder.encode('PZ48\0\x01'),
}
const saltSize = 32
const headerSize = versions.PZ47.length + saltSize
const iterations = 600000
const tagSize = 32
const maxName = 4096
const chunkSize = 64 * 1024
export const maxTextBytes = 1024 * 1024
export const maxFileBytes = 10 * 1024 * 1024
export const maxPacketBytes = headerSize + tagSize + 2 + maxName + maxFileBytes

function join(...arrays) {
  const result = new Uint8Array(arrays.reduce((size, bytes) => size + bytes.length, 0))
  let offset = 0
  for (const bytes of arrays) {
    result.set(bytes, offset)
    offset += bytes.length
  }
  return result
}

function safeName(name) {
  const clean = name.replace(/[\u0000-\u001f\u007f\/\\<>:"|?*\u202a-\u202e\u2066-\u2069]/gu, '_')
    .replace(/[. ]+$/u, '')
  if (!clean) return 'restored-file'
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(clean) ? '_' + clean : clean
}

export function packetVersion(bytes) {
  return Object.keys(versions).find(version => versions[version].every((value, index) => bytes[index] === value))
}

async function derive(password, salt, version, operation) {
  const secret = encoder.encode(password)
  let master
  try {
    const passwordKey = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveBits'])
    master = new Uint8Array(await crypto.subtle.deriveBits(
      { name:'PBKDF2', salt, iterations, hash:'SHA-256' }, passwordKey, 256,
    ))
    const root = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveBits','deriveKey'])
    const parameters = label => ({ name:'HKDF', salt, hash:'SHA-256', info:encoder.encode(label) })
    const authKey = await crypto.subtle.deriveKey(
      parameters(version + ':outer-authentication'), root, {name:'HMAC', hash:'SHA-256', length:256},
      false, [operation],
    )
    async function numericKey(index) {
      const label = version === 'PZ47' ? 'PZ47:numeric-key' : `PZ48:numeric-key:${index}`
      const numeric = new Uint8Array(await crypto.subtle.deriveBits(parameters(label), root, 128))
      let key = 0n
      for (const byte of numeric) key = (key << 8n) | BigInt(byte)
      numeric.fill(0)
      return key
    }
    return { numericKey, authKey }
  } finally {
    secret.fill(0)
    if (master) master.fill(0)
  }
}

// At most two full-size recurrence workers: their BigInt tables consume memory.
function parallelism() {
  const cores = globalThis.navigator?.hardwareConcurrency ?? 2
  const memory = globalThis.navigator?.deviceMemory
  return cores >= 4 && (memory === undefined || memory >= 4) ? 2 : 1
}

async function transform(bytes, version, numericKey, progress, signal) {
  const result = new Uint8Array(bytes.length)
  const step = version === 'PZ47' ? bytes.length : chunkSize
  const count = Math.ceil(bytes.length / step)
  const total = bytes.length * 8
  const controller = new AbortController()
  const abort = () => controller.abort(signal.reason)
  signal?.addEventListener('abort', abort, {once:true})
  if (signal?.aborted) abort()
  const workerSignal = controller.signal
  const completed = new Uint32Array(count)
  let reported = 0
  let next = 0
  let firstError
  async function lane() {
    let session
    try {
      session = createPureZetaSession()
      while (next < count) {
        workerSignal.throwIfAborted()
        const index = next++
        const offset = index * step
        const key = await numericKey(index)
        workerSignal.throwIfAborted()
        const chunk = bytes.slice(offset, offset + step)
        const chunkBits = chunk.length * 8
        const report = done => {
          const current = Math.min(chunkBits, Math.max(0, done - 40))
          if (current > completed[index]) {
            reported += current - completed[index]
            completed[index] = current
            progress(reported, total)
          }
        }
        const transformed = await session.run(chunk, key, report, workerSignal)
        try {
          workerSignal.throwIfAborted()
          result.set(transformed, offset)
          report(chunkBits + 40)
        } finally {
          transformed.fill(0)
        }
      }
    } catch (error) {
      firstError ??= error
      controller.abort(error)
      throw error
    } finally {
      session?.close()
    }
  }
  try {
    await Promise.allSettled(Array.from({length: Math.min(count, parallelism())}, lane))
    if (firstError) throw firstError
    workerSignal.throwIfAborted()
    return result
  } catch (error) {
    result.fill(0)
    throw error
  } finally {
    signal?.removeEventListener('abort', abort)
    bytes.fill(0)
  }
}

export async function encryptFile(file, password, progress = () => {}, signal) {
  if (file.size > maxFileBytes) throw new Error('input-too-large')
  const name = encoder.encode(safeName(file.name))
  if (name.length > maxName) throw new Error('ファイル名が長すぎます。')
  const version = file.size <= chunkSize ? 'PZ47' : 'PZ48'
  const length = new Uint8Array(2)
  new DataView(length.buffer).setUint16(0, name.length)
  const salt = crypto.getRandomValues(new Uint8Array(saltSize))
  const header = join(versions[version], salt)
  const {numericKey, authKey} = await derive(password, salt, version, 'sign')
  signal?.throwIfAborted()
  const source = new Uint8Array(await file.arrayBuffer())
  const clear = join(length, name, source)
  source.fill(0)
  const ciphertext = await transform(clear, version, numericKey, progress, signal)
  const authenticated = join(header, ciphertext)
  const tag = await crypto.subtle.sign('HMAC', authKey, authenticated)
  signal?.throwIfAborted()
  return { blob:new Blob([authenticated, tag]), name:'pure-zeta.pzexp' }
}

export async function decryptFile(file, password, progress = () => {}, signal) {
  const formatError = 'PURE ZETA研究版で作った .pzexp ファイルを選んでください。'
  if (file.size < headerSize + tagSize + 2 || file.size > maxPacketBytes) throw new Error(formatError)
  const packet = new Uint8Array(await file.arrayBuffer())
  const version = packetVersion(packet)
  const maxPayload = version === 'PZ47' ? chunkSize : maxFileBytes
  if (!version || file.size > headerSize + tagSize + 2 + maxName + maxPayload) throw new Error(formatError)
  signal?.throwIfAborted()
  const salt = packet.slice(versions[version].length, headerSize)
  const {numericKey, authKey} = await derive(password, salt, version, 'verify')
  const authenticated = packet.subarray(0, packet.length - tagSize)
  const tag = packet.subarray(packet.length - tagSize)
  if (!await crypto.subtle.verify('HMAC', authKey, tag, authenticated)) {
    throw new Error('復号できません。パスフレーズまたはファイルの内容を確認してください。')
  }
  signal?.throwIfAborted()
  const clear = await transform(authenticated.slice(headerSize), version, numericKey, progress, signal)
  try {
    const size = new DataView(clear.buffer).getUint16(0)
    if (size > maxName || size + 2 > clear.length || clear.length - size - 2 > maxPayload) {
      throw new Error('復号したファイルの形式が不正です。')
    }
    const name = safeName(textDecoder.decode(clear.subarray(2,size+2)))
    return { blob:new Blob([clear.subarray(size+2)]), name }
  } finally {
    clear.fill(0)
  }
}
