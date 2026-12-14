import { decryptFile, encryptFile, maxFileBytes, maxTextBytes, maxPacketBytes, packetVersion } from './container-core.mjs?v=8'
import { supported as streamSupported, validateSize, suggestedName, runLocalStream } from './browser-stream.mjs?v=10'
import { translate as t } from './language.mjs'

const $ = id => document.getElementById(id)
const form = $('experiment')
const fields = $('controls')
const source = $('source')
const password = $('password')
const output = $('output')
const result = $('result')
const copy = $('copy')
const kind = $('input-kind')
const fileSource = $('file-source')
const fileResult = $('file-result')
const download = $('download')
let downloadUrl
let streamInput, pickingStream = false
const tabs = [$('encrypt-tab'), $('decrypt-tab')]
const drafts = { encrypt: '', decrypt: '' }
const tokenPrefix = /^PZ4[78]\./
const cancel = $('cancel')
const textDecoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
let mode = 'encrypt'
let status = ['', '']
let active

function setStatus(ja, en = ja) {
  status = [ja, en]
  $('status').textContent = t(...status)
}

function updateLanguage() {
  $('source-label').textContent = mode === 'encrypt' ? t('文章', 'Message') : t('暗号文', 'Ciphertext')
  source.placeholder = mode === 'encrypt'
    ? t('ここに文章を入力', 'Type your message')
    : t('暗号文を貼り付け', 'Paste your ciphertext')
  $('file-label').textContent = mode === 'encrypt' ? t('元のファイル', 'Source file') : t('暗号化ファイル', 'Encrypted file')
  $('submit').textContent = mode === 'encrypt' ? t('暗号化', 'Encrypt') : t('復号', 'Decrypt')
  $('status').textContent = t(...status)
}
updateLanguage()
document.addEventListener('pure-zeta-language', updateLanguage)

function encode(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return packetVersion(bytes) + '.' + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function decode(value) {
  const token = value.trim()
  const payload = token.slice(5)
  if (!tokenPrefix.test(token) || payload.length > Math.ceil((maxTextBytes + (maxPacketBytes - maxFileBytes)) * 4 / 3) ||
      !/^[A-Za-z0-9_-]+$/.test(payload) || payload.length % 4 === 1) {
    throw new Error('invalid-token')
  }
  const bytes = Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
  if (encode(bytes) !== token) throw new Error('invalid-token')
  return new File([bytes], 'message.pzexp')
}

function resetOutput() {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl)
  downloadUrl = undefined
  download.removeAttribute('href')
  download.removeAttribute('download')
  fileResult.hidden = true
  result.hidden = true
  output.value = ''
  copy.hidden = true
}

function clearStreamInput() {
  streamInput = undefined
  $('stream-name').textContent = ''
}
function updateInputKind() {
  const isFile = kind.value === 'file'
  const isStream = kind.value === 'stream'
  $('file-input').hidden = !isFile
  $('stream-input').hidden = !isStream
  $('text-input').hidden = kind.value !== 'text'
  clearStreamInput()
  $('stream-pick').disabled = !streamSupported()
  $('stream-unsupported').hidden = streamSupported()
  fileSource.accept = mode === 'decrypt' ? '.pzexp' : ''
  resetOutput()
  setStatus('')
}
kind.addEventListener('change', updateInputKind)
$('stream-pick').addEventListener('click', async () => {
  if (fields.disabled || pickingStream || !streamSupported()) return
  pickingStream = true
  const chosenMode = mode
  try {
    const [handle] = await globalThis.showOpenFilePicker({multiple:false})
    const file = await handle.getFile()
    if (mode !== chosenMode || kind.value !== 'stream' || fields.disabled) return
    validateSize(file.size, mode)
    streamInput = {handle,file}
    $('stream-name').textContent = file.name + ' · ' + (file.size / 1e9).toFixed(3) + ' GB'
    setStatus('')
  } catch (error) {
    if (error?.name !== 'AbortError') {
      clearStreamInput()
      reportError(error)
    }
  } finally { pickingStream = false }
})
fileSource.addEventListener('change', () => {
  resetOutput()
  setStatus('')
})
window.addEventListener('pagehide', event => {
  if (!event.persisted && downloadUrl) URL.revokeObjectURL(downloadUrl)
})
function selectTab(next) {
  if (fields.disabled || mode === next) return
  drafts[mode] = source.value
  if (mode === 'encrypt' && !result.hidden && tokenPrefix.test(output.value)) {
    drafts.decrypt = drafts.decrypt || output.value
  }
  mode = next
  clearStreamInput()
  fileSource.value = ''
  fileSource.accept = mode === 'decrypt' ? '.pzexp' : ''
  source.value = drafts[mode]
  const chosen = tabs.find(tab => tab.id === mode + '-tab')
  for (const tab of tabs) {
    tab.setAttribute('aria-selected', String(tab === chosen))
    tab.tabIndex = tab === chosen ? 0 : -1
  }
  $('panel').setAttribute('aria-labelledby', chosen.id)
  resetOutput()
  setStatus('')
  updateLanguage()
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(index ? 'decrypt' : 'encrypt'))
  tab.addEventListener('keydown', event => {
    const next = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[event.key]
    if (!Number.isInteger(next) || fields.disabled) return
    event.preventDefault()
    selectTab(next ? 'decrypt' : 'encrypt')
    tabs[next].focus()
  })
}
function reportError(error) {
  const message = String(error?.message ?? error)
  if (message === 'same-file') {
    setStatus('元ファイルと異なる保存先を選んでください。', 'Choose a different destination from the source.')
  } else if (message === 'destination-not-empty') {
    setStatus('新しいファイル名を選んでください。既存ファイルは上書きしません。', 'Choose a new filename. Existing nonempty files are not overwritten.')
  } else if (message === 'invalid-size' || message === 'invalid-packet-size' || message === 'invalid-packet') {
    setStatus('容量またはPZ49形式が不正です。', 'Invalid size or PZ49 format.')
  } else if (message === 'authentication-failed') {
    setStatus('復号できません。合言葉またはファイルを確認してください。', 'Authentication failed. Check the passphrase and file.')
  } else if (error?.name === 'QuotaExceededError') {
    setStatus('保存先の空き容量を確認してください。', 'Check available disk space.')
  } else if (message === 'invalid-token') {
    setStatus('PZ47. または PZ48. で始まる暗号文を入力してください。', 'Enter ciphertext starting with PZ47. or PZ48.')
  } else if (message === 'input-too-large') {
    if (kind.value === 'file') setStatus('10 MiB以下のファイルを使ってください。', 'Use a file of 10 MiB or less.')
    else setStatus('1 MiB以下の文章を使ってください。', 'Use text of 1 MiB or less.')
  } else if (message.includes('.pzexp')) {
    setStatus('DECIMAL LOOP研究版の暗号データを選んでください。', 'Choose a DECIMAL LOOP research edition packet.')
  } else if (message.includes('復号できません')) {
    setStatus('復号できません。合言葉と暗号データを確認してください。', 'Could not decrypt. Check the passphrase and encrypted data.')
  } else if (error instanceof TypeError && mode === 'decrypt') {
    setStatus('この暗号文を文章として読み込めません。', 'This ciphertext cannot be read as text.')
  } else {
    setStatus('処理に失敗しました。入力を確認してください。', 'Processing failed. Check your input.')
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (fields.disabled || pickingStream) return
  resetOutput()
  if (!globalThis.crypto?.subtle) {
    setStatus('HTTPSで開いてください。', 'Open this page over HTTPS.')
    return
  }
  if (!password.value) {
    setStatus('合言葉を入力してください。', 'Enter a passphrase.')
    return
  }
  active = new AbortController()
  cancel.hidden = false
  fields.disabled = true
  for (const tab of tabs) tab.disabled = true
  setStatus('処理中…', 'Working…')
  const progress = (done, total) => {
    const percentage = Math.floor(100 * done / total)
    setStatus(`処理中… ${percentage}%`, `Working… ${percentage}%`)
  }
  try {
    if (kind.value === 'stream') {
      if (!streamSupported() || !streamInput) {
        setStatus('対応ブラウザーで元ファイルを選択してください。', 'Select a source in a supported browser.')
        return
      }
      const {handle,file}=streamInput
      validateSize(file.size,mode)
      // Invoke the picker directly in the submit gesture, before asynchronous processing.
      const target=await globalThis.showSaveFilePicker({suggestedName:suggestedName(file.name,mode)})
      let last=-Infinity
      const streamProgress=(done,total)=>{
        const now=performance.now()
        if (done===total || now-last>=250) {
          last=now
          const percent=total===0?'100.00':(100*done/total).toFixed(2)
          setStatus('処理中… '+percent+'%','Working… '+percent+'%')
        }
      }
      await runLocalStream({inputHandle:handle,outputHandle:target,input:file,mode,password:password.value,progress:streamProgress,signal:active.signal})
      setStatus('保存が完了しました。','Saved successfully.')
      return
    }
    let input
    const isFile = kind.value === 'file'
    if (isFile) {
      input = fileSource.files[0]
      if (!input) {
        setStatus('ファイルを選んでください。', 'Choose a file.')
        return
      }
      if (mode === 'encrypt' && input.size > maxFileBytes) throw new Error('input-too-large')
    } else if (mode === 'encrypt') {
      if (!source.value) {
        setStatus('文章を入力してください。', 'Enter a message.')
        return
      }
      input = new File([source.value], 'message.txt')
      if (input.size > maxTextBytes) throw new Error('input-too-large')
    } else {
      input = decode(source.value)
    }
    const processed = mode === 'encrypt'
      ? await encryptFile(input, password.value, progress, active.signal)
      : await decryptFile(input, password.value, progress, active.signal)
    active.signal.throwIfAborted()
    if (isFile) {
      downloadUrl = URL.createObjectURL(processed.blob)
      download.href = downloadUrl
      download.download = processed.name
      fileResult.hidden = false
    } else {
      const bytes = new Uint8Array(await processed.blob.arrayBuffer())
      active.signal.throwIfAborted()
      output.value = mode === 'encrypt' ? encode(bytes) : textDecoder.decode(bytes)
      result.hidden = false
      copy.hidden = false
    }
    if (mode === 'encrypt') setStatus('暗号化しました。', 'Encrypted.')
    else setStatus('復号しました。', 'Decrypted.')
    if (isFile) download.focus()
    else output.focus()
  } catch (error) {
    if (active.signal.aborted || error?.name === 'AbortError') setStatus('中止しました。', 'Cancelled.')
    else reportError(error)
  } finally {
    active = undefined
    cancel.hidden = true
    fields.disabled = false
    for (const tab of tabs) tab.disabled = false
  }
})

cancel.addEventListener('click', () => active?.abort())

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.value)
    setStatus('結果をコピーしました。', 'Copied.')
  } catch {
    output.focus()
    output.select()
    setStatus('結果を選択しました。端末のコピー操作を使ってください。', 'Result selected. Use your device’s copy command.')
  }
})

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('DECIMAL LOOP offline setup:', error)
  })
}
