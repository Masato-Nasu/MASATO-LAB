import { runPureZeta } from './worker-client.mjs'

const encoder = new TextEncoder()
const textDecoder = new TextDecoder('utf-8', { fatal: true })
const magic = encoder.encode('PZ47\0\x01')
const saltSize = 32
const headerSize = magic.length + saltSize
const iterations = 600000
const tagSize = 32
const maxName = 4096
const maxFileBytes = 64 * 1024
const defaultOutputName = 'restored-file'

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
  if (!clean) return defaultOutputName
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(clean) ? '_' + clean : clean
}

async function derive(password, salt, operation) {
  const secret = encoder.encode(password)
  let master
  try {
    const passwordKey = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveBits'])
    master = new Uint8Array(await crypto.subtle.deriveBits(
      { name:'PBKDF2', salt, iterations, hash:'SHA-256' }, passwordKey, 256,
    ))
    const root = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveBits','deriveKey'])
    const parameters = label => ({ name:'HKDF', salt, hash:'SHA-256', info:encoder.encode(label) })
    const numeric = new Uint8Array(await crypto.subtle.deriveBits(parameters('PZ47:numeric-key'), root, 128))
    let key = 0n
    for (const byte of numeric) key = (key << 8n) | BigInt(byte)
    numeric.fill(0)
    const authKey = await crypto.subtle.deriveKey(
      parameters('PZ47:outer-authentication'), root, {name:'HMAC', hash:'SHA-256', length:256},
      false, [operation],
    )
    return { key, authKey }
  } finally {
    secret.fill(0)
    if (master) master.fill(0)
  }
}

export async function encryptFile(file, password, progress = () => {}) {
  if (file.size > maxFileBytes) throw new Error('研究版では64 KiB以下のファイルを選んでください。')
  const name = encoder.encode(safeName(file.name))
  if (name.length > maxName) throw new Error('ファイル名が長すぎます。')
  const length = new Uint8Array(2)
  new DataView(length.buffer).setUint16(0, name.length)
  const salt = crypto.getRandomValues(new Uint8Array(saltSize))
  const header = join(magic, salt)
  const {key, authKey} = await derive(password, salt, 'sign')
  const source = new Uint8Array(await file.arrayBuffer())
  const clear = join(length, name, source)
  source.fill(0)
  const ciphertext = await runPureZeta(clear, key, progress)
  const authenticated = join(header, ciphertext)
  const tag = await crypto.subtle.sign('HMAC', authKey, authenticated)
  return { blob:new Blob([authenticated, tag]), name:'pure-zeta.pzexp' }
}

export async function decryptFile(file, password, progress = () => {}) {
  const size = file.size
  if (size < headerSize + tagSize + 2 || size > headerSize + tagSize + 2 + maxName + maxFileBytes) {
    throw new Error('PURE ZETA研究版で作った .pzexp ファイルを選んでください。')
  }
  const packet = new Uint8Array(await file.arrayBuffer())
  if (!magic.every((value, index) => packet[index] === value)) {
    throw new Error('PURE ZETA研究版で作った .pzexp ファイルを選んでください。')
  }
  const salt = packet.slice(magic.length, headerSize)
  const {key, authKey} = await derive(password, salt, 'verify')
  const authenticated = packet.subarray(0, packet.length - tagSize)
  const tag = packet.subarray(packet.length - tagSize)
  if (!await crypto.subtle.verify('HMAC', authKey, tag, authenticated)) {
    throw new Error('復号できません。パスフレーズまたはファイルの内容を確認してください。')
  }
  const clear = await runPureZeta(authenticated.slice(headerSize),key,progress)
  try {
    const size = new DataView(clear.buffer).getUint16(0)
    if (size > maxName || size + 2 > clear.length || clear.length-size-2 > maxFileBytes) {
      throw new Error('復号したファイルの形式が不正です。')
    }
    const name = safeName(textDecoder.decode(clear.subarray(2,size+2)))
    return { blob:new Blob([clear.subarray(size+2)]), name }
  } finally {
    clear.fill(0)
  }
}
