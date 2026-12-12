import assert from 'node:assert/strict';
import {test} from 'node:test';
import {synthesizeRealtimeSpeech} from '../shared/ai/realtime-speech.mjs';

function fixture(signal = new AbortController().signal) {
  const requests = [];
  let socket;
  class Socket extends EventTarget {
    constructor(url, protocols) {
      super();
      assert.equal(url, 'wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1-mini');
      assert.deepEqual(protocols, ['realtime', 'openai-insecure-api-key.ek_fixture']);
      socket = this;
    }
    send(raw) { requests.push(JSON.parse(raw)); }
    close() { this.closed = true; }
    event(data) { this.dispatchEvent(new MessageEvent('message', {data: JSON.stringify(data)})); }
  }
  const fetcher = async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/realtime/client_secrets');
    assert.equal(options.headers.Authorization, 'Bearer fixture-project-key');
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.referrerPolicy, 'no-referrer');
    const body = JSON.parse(options.body);
    assert.equal(body.expires_after.seconds, 30);
    assert.equal(body.session.audio.input.turn_detection, null);
    assert.equal(body.session.audio.output.format.rate, 24000);
    assert.equal(body.session.audio.output.voice, 'cedar');
    return Response.json({value: 'ek_fixture'});
  };
  const promise = synthesizeRealtimeSpeech({
    input: 'sana ka', instructions: 'Read SANA aloud.', key: 'fixture-project-key', signal
  }, {Socket, fetcher});
  return {promise, requests, ready: async () => {
    await new Promise(resolve => setImmediate(resolve));
    return socket;
  }};
}

test('requests one bounded weather line and returns playable 24 kHz PCM WAV', async () => {
  const {promise, requests, ready} = fixture();
  const socket = await ready();
  socket.event({type: 'session.created'});
  socket.event({type: 'session.created'});
  assert.equal(requests.length, 1);
  assert.equal(requests[0].response.max_output_tokens, 768);
  assert.equal(requests[0].response.input[0].content[0].text, 'sana ka');
  socket.event({type: 'response.created', response: {id: 'voice'}});
  socket.event({type: 'response.output_audio.delta', response_id: 'unrelated', delta: '////'});
  socket.event({type: 'response.output_audio.delta', response_id: 'voice', delta: 'AQIDBA=='});
  socket.event({type: 'response.done', response: {id: 'voice', status: 'completed'}});
  const data = Buffer.from(await promise);
  assert.equal(data.subarray(0, 4).toString(), 'RIFF');
  assert.equal(data.readUInt32LE(24), 24000);
  assert.deepEqual([...data.subarray(44)], [1,2,3,4]);
  assert.equal(socket.closed, true);
});

test('station changes abort generation and close the socket', async () => {
  const controller = new AbortController();
  const {promise, ready} = fixture(controller.signal);
  const rejected = assert.rejects(promise, /unavailable/);
  const socket = await ready();
  controller.abort();
  await rejected;
  assert.equal(socket.closed, true);
});

test('failed or truncated output is discarded for native narration fallback', async () => {
  const {promise, ready} = fixture();
  const rejected = assert.rejects(promise, /unavailable/);
  const socket = await ready();
  socket.event({type: 'session.created'});
  socket.event({type: 'response.created', response: {id: 'voice'}});
  socket.event({type: 'response.output_audio.delta', response_id: 'voice', delta: 'AQI='});
  socket.event({type: 'response.done', response: {id: 'voice', status: 'incomplete'}});
  await rejected;
  assert.equal(socket.closed, true);
});


test('client secret rejection exposes only a fixed message and the HTTP status', async () => {
  const request = {input: 'sana ka', instructions: 'Read SANA aloud.', key: 'fixture-project-key',
    signal: new AbortController().signal};
  await assert.rejects(synthesizeRealtimeSpeech(request, {
    Socket: class { constructor() { assert.fail('socket must not open'); } },
    fetcher: async () => new Response('private raw response', {status: 403})
  }), error => error.code === 'http-403' && error.message === 'Realtime weather audio is unavailable.');
});
