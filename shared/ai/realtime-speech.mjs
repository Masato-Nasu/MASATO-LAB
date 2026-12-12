// One stateless Realtime response per weather line. The project key is used
// only in the HTTPS Authorization header; the socket receives a short-lived key.
const HOST = 'api.openai.com';
const MODEL = 'gpt-realtime-2.1-mini';
const RATE = 24000;
const MAX_FRAMES = RATE * 30;
const FAILED = 'Realtime weather audio is unavailable.';

class RealtimeSpeechError extends Error {
  constructor(code) {
    super(FAILED);
    this.code = code;
  }
}

function wav(chunks, size) {
  const bytes = new Uint8Array(44 + size);
  const view = new DataView(bytes.buffer);
  for (const [offset, label] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
    bytes.set(new TextEncoder().encode(label), offset);
  view.setUint32(4, size + 36, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(40, size, true);
  let offset = 44;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes.buffer;
}

export async function synthesizeRealtimeSpeech({ input, instructions, key, signal }, {
  fetcher = fetch, Socket = globalThis.WebSocket
} = {}) {
  if (typeof Socket !== 'function' || !key || !input?.trim() || input.length > 600)
    throw Error(FAILED);

  const stop = AbortSignal.any([signal, AbortSignal.timeout(12000)]);
  stop.throwIfAborted();
  const response = await fetcher('https://' + HOST + '/v1/realtime/client_secrets', {
    method: 'POST', redirect: 'error', credentials: 'omit', cache: 'no-store',
    referrerPolicy: 'no-referrer', signal: stop,
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expires_after: { anchor: 'created_at', seconds: 30 }, session: {
      type: 'realtime', model: MODEL, output_modalities: ['audio'],
      audio: {
        input: { turn_detection: null },
        output: { voice: 'cedar', format: { type: 'audio/pcm', rate: RATE } }
      }
    } })
  });
  if (response.redirected) throw new RealtimeSpeechError('connection');
  if (!response.ok) throw new RealtimeSpeechError('http-' + response.status);
  const { value } = await response.json();
  if (typeof value !== 'string' || !/^ek_[A-Za-z0-9_-]{1,512}$/.test(value)) throw Error(FAILED);
  stop.throwIfAborted();

  return new Promise((resolve, reject) => {
    const socket = new Socket('wss://' + HOST + '/v1/realtime?model=' + MODEL, [
      'realtime', 'openai-insecure-api-key.' + value
    ]);
    const chunks = [];
    let size = 0;
    let requested = false;
    let responseId;
    function finish(buffer, code) {
      stop.removeEventListener('abort', fail);
      socket.removeEventListener('message', receive);
      socket.removeEventListener('error', fail);
      socket.removeEventListener('close', fail);
      socket.close();
      if (buffer) resolve(buffer);
      else reject(new RealtimeSpeechError(code));
    }
    function fail() { finish(undefined, stop.aborted ? 'timeout' : 'connection'); }
    function receive(message) {
      try {
        const event = JSON.parse(message.data);
        if (event.type === 'session.created' && !requested) {
          requested = true;
          socket.send(JSON.stringify({ type: 'response.create', response: {
            conversation: 'none', output_modalities: ['audio'],
            max_output_tokens: 768, instructions,
            input: [{ type: 'message', role: 'user', content: [{ type: 'input_text', text: input }] }]
          } }));
        } else if (event.type === 'response.created' && requested) {
          responseId = event.response?.id;
        } else if (event.type === 'response.output_audio.delta' && responseId && event.response_id === responseId) {
          if (typeof event.delta !== 'string' || event.delta.length > Math.ceil(2 * MAX_FRAMES / 3) * 4)
            return fail();
          const chunk = Uint8Array.from(atob(event.delta), char => char.charCodeAt(0));
          size += chunk.length;
          if (size > 2 * MAX_FRAMES) return fail();
          chunks.push(chunk);
        } else if (event.type === 'response.done' && responseId && event.response?.id === responseId) {
          if (event.response.status !== 'completed' || !size || size % 2)
            return finish(undefined, 'audio');
          finish(wav(chunks, size));
        } else if (event.type === 'error') {
          finish(undefined, 'response');
        }
      } catch {
        fail();
      }
    }
    socket.addEventListener('message', receive);
    socket.addEventListener('error', fail);
    socket.addEventListener('close', fail);
    stop.addEventListener('abort', fail, { once: true });
  });
}
