let acceptedAccount;
let acceptedQuotes = new Set();
export async function browserQuotes(options) {
  const auth = new Headers(options.headers).get('Authorization') || '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(auth));
  const account = Array.from(new Uint8Array(digest)).join(',');
  if (acceptedAccount !== account) {
    acceptedAccount = account;
    acceptedQuotes = new Set();
  }
  return acceptedQuotes;
}

export function rememberQuote(tokens, token) {
  if (JSON.parse(token)[2] !== null) tokens.add(token);
}

// Only retain hashes while a request is running. Do not store prompts or API keys.
const activeAIRequests = new Set();
export async function withAIRequestGuard(scope, options, operation) {
  if (typeof window === 'undefined' || typeof options.body !== 'string') return operation();
  const headers = new Headers(options.headers);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([
    scope, headers.get('Authorization') || '', (options.method || 'POST').toUpperCase(), options.body
  ])));
  const key = Array.from(new Uint8Array(digest)).join(',');
  if (activeAIRequests.has(key)) throw Error('同じAI処理を実行中です。完了してから再度お試しください。');
  if (options.signal?.aborted) throw options.signal.reason;
  activeAIRequests.add(key);
  try { return await operation(); }
  finally { activeAIRequests.delete(key); }
}

// Retry only a specific pre-generation consent response. Network errors and
// incomplete paid calls are never replayed.
export async function fetchWithModelConsent(url, options) {
  const destination=new URL(url,window.location.href);
  if(destination.origin!==window.location.origin)throw Error('Invalid AI request origin.');
  return withAIRequestGuard('consent:'+destination.href, options, async()=>{
  const quotes = await browserQuotes(options);
  const headers = new Headers(options.headers);
  if (quotes.size) headers.set('X-Model-Consent', encodeURIComponent(JSON.stringify([...quotes])));
  const response = await fetch(destination.href, {...options, headers, redirect:'error', cache:'no-store'});
  if (response.status !== 409) return response;
  const data = await response.clone().json().catch(() => null);
  if (!data?.modelConsent || !window.confirm(data.error)) return response;
  for (const token of data.modelConsent) rememberQuote(quotes, token);
  headers.set('X-Model-Consent', encodeURIComponent(JSON.stringify([...new Set([...quotes,...data.modelConsent])])));
  return fetch(destination.href, {...options, headers, redirect:'error', cache:'no-store'});
  });
}
