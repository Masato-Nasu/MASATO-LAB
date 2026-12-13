import { decryptFile, encryptFile } from './container-core.mjs'

const $ = id => document.getElementById(id)
const form = $('experiment')
const fields = $('controls')
const source = $('source')
const password = $('password')
const output = $('output')
const result = $('result')
const status = $('status')
const file = $('file')
const download = $('download')
const copy = $('copy')
const maxPacket = 6 + 32 + 2 + 4096 + 64 * 1024 + 32
const prefix = 'PZ47.'
const textDecoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
let downloadUrl

function encode(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return prefix + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function decode(value) {
  const token = value.trim()
  const payload = token.slice(prefix.length)
  if (!token.startsWith(prefix) || payload.length > Math.ceil(maxPacket * 4 / 3) ||
      !/^[A-Za-z0-9_-]+$/.test(payload) || payload.length % 4 === 1) {
    throw new Error('PZ47. で始まる暗号文を貼り付けてください。')
  }
  const bytes = Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
  if (encode(bytes) !== token) throw new Error('暗号文の形式が正しくありません。')
  return new File([bytes], 'message.pzexp')
}

function resetOutput() {
  result.hidden = true
  output.value = ''
  download.hidden = true
  copy.hidden = true
  if (downloadUrl) URL.revokeObjectURL(downloadUrl)
  downloadUrl = undefined
  download.removeAttribute('href')
}
const type = () => form.elements.inputType.value
form.addEventListener('change', event => {
  if (event.target.name !== 'inputType') return
  $('text-input').hidden = type() !== 'text'
  $('file-input').hidden = type() !== 'file'
  resetOutput()
  status.textContent = ''
})

form.addEventListener('submit', async event => {
  event.preventDefault()
  const mode = type()
  const operation = event.submitter?.value || 'encrypt'
  if (fields.disabled) return
  resetOutput()
  if (!globalThis.crypto?.subtle) {
    status.textContent = 'HTTPSで開いてください。'
    return
  }
  fields.disabled = true
  status.textContent = '処理中…'
  const progress = (done, total) => { status.textContent = `処理中… ${Math.floor(100 * done / total)}%` }
  try {
    if (!password.value) throw new Error('合言葉を入力してください。')
    let input
    if (mode === 'file') {
      input = file.files[0]
      if (!input) throw new Error('ファイルを選んでください。')
    } else if (operation === 'encrypt') {
      if (!source.value) throw new Error('文章を入力してください。')
      input = new File([source.value], 'message.txt')
    } else {
      input = decode(source.value)
    }
    const processed = operation === 'encrypt'
      ? await encryptFile(input, password.value, progress)
      : await decryptFile(input, password.value, progress)
    if (mode === 'file') {
      downloadUrl = URL.createObjectURL(processed.blob)
      download.href = downloadUrl
      download.download = processed.name
      download.hidden = false
      status.textContent = operation === 'encrypt' ? '暗号化ファイルを保存できます。' : '復号したファイルを保存できます。'
    } else {
      const bytes = new Uint8Array(await processed.blob.arrayBuffer())
      output.value = operation === 'encrypt' ? encode(bytes) : textDecoder.decode(bytes)
      result.hidden = false
      copy.hidden = false
      status.textContent = operation === 'encrypt' ? '暗号化しました。' : '復号しました。'
      output.focus()
    }
  } catch (error) {
    status.textContent = error instanceof TypeError && mode === 'text' && operation === 'decrypt'
      ? '復号結果を文字として読めません。元がファイルの場合は「ファイル」を選んでください。'
      : error.message
  } finally {
    fields.disabled = false
  }
})

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.value)
    status.textContent = '結果をコピーしました。'
  } catch {
    output.focus()
    output.select()
    status.textContent = '結果を選択しました。端末のコピー操作を使ってください。'
  }
})
window.addEventListener('pagehide', () => { if (downloadUrl) resetOutput() })
