// PZ49 experimental bounded-memory container. Not a proven secure cipher.
// The source is a Blob/File; sink must commit on close and discard on abort
// (e.g. FileSystemWritableFileStream with keepExistingData:false).
// The filename is deliberately not stored. Size and salt are public.
import { createPureZetaSession } from '../../apps/pure-zeta/worker-client.mjs?v=4'

const encoder = new TextEncoder()
const magic = encoder.encode('PZ49\0\x01')
export const blockBytes = 65536
export const maxStreamBytes = 100 * 1024 ** 3
const saltBytes = 32
const tagBytes = 32
const sizeOffset = magic.length + saltBytes
const headerBytes = sizeOffset + 8
const prefixBytes = headerBytes + tagBytes

function join(...arrays) {
  const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0))
  let offset = 0
  for (const a of arrays) { out.set(a, offset); offset += a.length }
  return out
}
function uint64(n) {
  const out = new Uint8Array(8)
  new DataView(out.buffer).setBigUint64(0, BigInt(n))
  return out
}
export function streamPlan(size) {
  if (!Number.isSafeInteger(size) || size < 0 || size > maxStreamBytes) throw Error('invalid-size')
  const count = Math.ceil(size / blockBytes)
  const packetBytes = prefixBytes + size + count * tagBytes
  function block(index) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= count) throw Error('invalid-index')
    const offset = index * blockBytes
    return {offset, length:Math.min(blockBytes,size-offset), packetOffset:prefixBytes+offset+index*tagBytes}
  }
  return {size,count,packetBytes,block}
}
async function read(source, offset, length) {
  const out = new Uint8Array(await source.slice(offset, offset+length).arrayBuffer())
  if (out.length !== length) throw Error('truncated-input')
  return out
}
async function derive(password, salt) {
  const secret = encoder.encode(password)
  let master
  try {
    const pk = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveBits'])
    master = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},pk,256))
    const root = await crypto.subtle.importKey('raw',master,'HKDF',false,['deriveKey','deriveBits'])
    const params = label => ({name:'HKDF',salt,hash:'SHA-256',info:encoder.encode(label)})
    const auth = await crypto.subtle.deriveKey(params('PZ49:record-auth'),root,{name:'HMAC',hash:'SHA-256',length:256},false,['sign','verify'])
    const numeric = async index => {
      const bytes = new Uint8Array(await crypto.subtle.deriveBits(params('PZ49:numeric:'+index),root,128))
      let key=0n
      for(const byte of bytes) key=(key<<8n)|BigInt(byte)
      bytes.fill(0)
      return key
    }
    return {auth,numeric}
  } finally { secret.fill(0); master?.fill(0) }
}
const headerMessage = header => join(encoder.encode('PZ49:header:'),header)
const recordMessage = (headerTag,index,ciphertext) => join(encoder.encode('PZ49:block:'),headerTag,uint64(index),uint64(ciphertext.length),ciphertext)
const sign = async (key,message) => new Uint8Array(await crypto.subtle.sign('HMAC',key,message))
const verify = async (key,tag,message) => {
  if (!await crypto.subtle.verify('HMAC',key,tag,message)) throw Error('authentication-failed')
}
async function transactional(sink, signal, operation) {
  try {
    signal?.throwIfAborted()
    const result = await operation()
    signal?.throwIfAborted()
    await sink.close()
    return result
  } catch (error) {
    try { await sink.abort(error) } catch (abortError) { throw new AggregateError([error,abortError],'output-abort-failed') }
    throw error
  }
}

export async function encryptStream(source, sink, password, progress=()=>{}, signal) {
  return transactional(sink,signal,async()=>{
    const plan = streamPlan(source.size)
    const salt = crypto.getRandomValues(new Uint8Array(saltBytes))
    const header = join(magic,salt,uint64(plan.size))
    const {auth,numeric} = await derive(password,salt)
    const headerTag = await sign(auth,headerMessage(header))
    signal?.throwIfAborted()
    await sink.write(join(header,headerTag))
    const session = createPureZetaSession()
    try {
    for(let index=0;index<plan.count;index++){
      signal?.throwIfAborted()
      const b = plan.block(index)
      const key = await numeric(index)
      const input = await read(source,b.offset,b.length)
      let ciphertext
      try {
        signal?.throwIfAborted()
        ciphertext = await session.run(input,key,()=>{},signal)
        const tag = await sign(auth,recordMessage(headerTag,index,ciphertext))
        signal?.throwIfAborted()
        await sink.write(join(ciphertext,tag))
      } finally {
        if(input.byteLength) input.fill(0)
        ciphertext?.fill(0)
      }
      progress(b.offset+b.length,plan.size)
    }
    } finally { session.close() }
    return {bytes:plan.packetBytes}
  })
}

export async function decryptStream(source, sink, password, progress=()=>{}, signal) {
  return transactional(sink,signal,async()=>{
    if(source.size<prefixBytes || source.size>streamPlan(maxStreamBytes).packetBytes) throw Error('invalid-packet')
    const prefix = await read(source,0,prefixBytes)
    const header = prefix.subarray(0,headerBytes)
    if(!magic.every((v,i)=>v===header[i])) throw Error('invalid-packet')
    const size = new DataView(header.buffer,header.byteOffset,header.byteLength).getBigUint64(sizeOffset)
    if(size>BigInt(maxStreamBytes)) throw Error('invalid-packet')
    const plan = streamPlan(Number(size))
    if(source.size!==plan.packetBytes) throw Error('invalid-packet-size')
    const {auth,numeric} = await derive(password,header.slice(magic.length,sizeOffset))
    const headerTag = prefix.subarray(headerBytes)
    await verify(auth,headerTag,headerMessage(header))
    const session = createPureZetaSession()
    try {
    for(let index=0;index<plan.count;index++){
      signal?.throwIfAborted()
      const b=plan.block(index)
      const record=await read(source,b.packetOffset,b.length+tagBytes)
      const ciphertext=record.slice(0,b.length)
      let clear
      try {
        await verify(auth,record.subarray(b.length),recordMessage(headerTag,index,ciphertext))
        const key=await numeric(index)
        signal?.throwIfAborted()
        clear=await session.run(ciphertext,key,()=>{},signal)
        signal?.throwIfAborted()
        await sink.write(clear)
      } finally {
        if(ciphertext.byteLength) ciphertext.fill(0)
        clear?.fill(0)
      }
      progress(b.offset+b.length,plan.size)
    }
    } finally { session.close() }
    return {bytes:plan.size}
  })
}
