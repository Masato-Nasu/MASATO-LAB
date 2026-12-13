// The supplementary catalog is public. Never send it user input or credentials.
let cachedMetadata;
export async function loadMetadata(signal) {
  if (cachedMetadata?.until > Date.now()) return cachedMetadata.models;
  const response = await fetch('https://models.dev/api.json?type=all', {
    signal, credentials: 'omit', redirect: typeof window === 'undefined' ? 'manual' : 'error', cache: 'no-store', referrerPolicy: 'no-referrer'
  });
  if (!response.ok) throw Error('新モデルの仕様と参考料金を取得できません。');
  const models = (await response.json()).openai?.models;
  if (!models || typeof models !== 'object' || Array.isArray(models)) throw Error('新モデルの仕様を読み込めませんでした。');
  cachedMetadata = {models, until: Date.now() + 15 * 60000};
  return models;
}

const costFields = { textInput:'input', textOutput:'output', cachedInput:'cache_read',
  cacheWrite30m:'cache_write', cacheWrite12h:'cache_write_12h', audioOutput:'audio_output' };

function candidatePrice(model, profile) {
  const price = {};
  const units = Object.keys(profile.ceiling);
  if (!units.length || units.some(unit => !Object.hasOwn(costFields,unit) || !Number.isFinite(profile.ceiling[unit]) || profile.ceiling[unit] < 0)) return null;
  for (const unit of units) {
    const value = model.cost?.[costFields[unit]];
    if (!Number.isFinite(value) || value < 0) return null;
    price[unit] = value;
  }
  // Tiered or modality-specific rates need separate review before automatic use.
  const allowed = new Set(units.map(unit => costFields[unit]));
  if (Object.keys(model.cost || {}).some(k => !allowed.has(k))) return null;
  return price;
}

function supports(model, profile) {
  if (!model || typeof model.id !== 'string' || (model.status != null && !['stable','ga','active'].includes(model.status))) return false;
  if (/preview|realtime|transcrib|healthcare|search-preview|codex|embedding|moderation/i.test(model.id)) return false;
  const has = (kind, type) => Array.isArray(model.modalities?.[kind]) && model.modalities[kind].some(s => typeof s === 'string' && (s === type || s.startsWith(type+'/')));
  if (!has('input','text') || !has('output',profile.operation === 'speech' ? 'audio' : 'text')) return false;
  if (profile.operation === 'speech' && !/tts|speech/i.test(model.id+' '+model.name)) return false;
  if (profile.image && !has('input','image')) return false;
  if (profile.structured && model.structured_output !== true) return false;
  if (profile.reasoning && model.reasoning !== true) return false;
  return !profile.minOutput || (Number.isFinite(model.limit?.output) && model.limit.output >= profile.minOutput);
}

export function chooseSuccessor(profile, available, specs) {
  const candidates = [];
  for (const id of available) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(id) || !specs || !Object.hasOwn(specs,id)) continue;
    const spec = specs[id];
    if (profile.approved.includes(id) || spec?.id !== id || !supports(spec, profile)) continue;
    const price = candidatePrice(spec, profile);
    if (!price) continue;
    const within = Object.entries(profile.ceiling).every(([k, limit]) => price[k] <= limit);
    const released = typeof spec.release_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(spec.release_date) ? spec.release_date : '';
    candidates.push({id, price, within, released});
  }
  candidates.sort((a,b) => Number(b.within)-Number(a.within) || Number(!!b.price)-Number(!!a.price)
    || b.released.localeCompare(a.released) || a.id.localeCompare(b.id));
  return candidates[0];
}

export class ModelConsent extends Error {
  constructor(profile, candidate) {
    const costs = candidate.price ? Object.entries(candidate.price).map(([k,v])=>k+' $'+v).join(' / ') : '単価未確認';
    super('新しいモデル '+candidate.id+' に切り替えますか？ 参考料金（100万トークン当たり）: '+costs+'。従来の料金上限を超える可能性があります。'+(candidate.price?'このタブで同じキー・同じ参考単価での生成を許可しますか？':'今回の生成を許可しますか？'));
    this.name = 'ModelConsent';
    this.token = JSON.stringify([profile,candidate.id,candidate.price]);
  }
}
