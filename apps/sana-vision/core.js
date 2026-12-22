// 認識結果の判定。画面にもモデルにも依存しない純粋な計算だけを置く。
export const RULE = Object.freeze({
  scale: 100,        // CLIPの類似度を確率へ直す係数
  sure: 0.80,        // 1位がこれ以上なら名称を確定
  plausible: 0.45,   // 上位3語の合計がこれ未満なら認識不能
  floor: 0.23        // 類似度そのものがこれ未満なら認識不能
});
export function loadWords(meta, buffer) {
  const count = meta.owner.length, scales = new Float32Array(buffer, 0, count);
  const matrix = new Int8Array(buffer, count * 4);
  if (matrix.length !== count * meta.dim) throw Error('words.bin does not match words.json');
  return {dim: meta.dim, owner: meta.owner, words: meta.words, scales, matrix};
}
// 1つの語に複数の言い方(mug / coffee mug など)があり、最も近いものを採る。owner=-1は「何も写っていない」。
function similarities(bank, vector) {
  const out = new Float32Array(bank.words.length).fill(-1);
  let nothing = -1;
  for (let row = 0, at = 0; row < bank.owner.length; row++) {
    let sum = 0;
    for (let i = 0; i < bank.dim; i++) sum += bank.matrix[at++] * vector[i];
    sum *= bank.scales[row];
    const owner = bank.owner[row];
    if (owner < 0) nothing = Math.max(nothing, sum);
    else if (sum > out[owner]) out[owner] = sum;
  }
  return {out, nothing};
}
const best = values => values.reduce((top, value, i) => value > values[top] ? i : top, 0);
export function judge(bank, wide, close, rule = RULE) {
  const mean = wide.map((value, i) => value + close[i]);
  const norm = Math.hypot(...mean);
  const {out, nothing} = similarities(bank, mean.map(value => value / norm));
  const order = [...out.keys()].sort((a, b) => out[b] - out[a]).slice(0, 3);
  const top = out[order[0]];
  let total = 0;
  for (const value of out) total += Math.exp((value - top) * rule.scale);
  const candidates = order.map(i => ({...bank.words[i], score: Math.exp((out[i] - top) * rule.scale) / total}));
  const mass = candidates.reduce((sum, item) => sum + item.score, 0);
  const agree = best(similarities(bank, wide).out) === best(similarities(bank, close).out);
  let state = 'candidates';
  if (nothing > top || top < rule.floor) state = 'unknown';
  else if (candidates[0].score >= rule.sure && agree) state = 'sure';
  else if (mass < rule.plausible && candidates[0].score < rule.sure) state = 'unknown';
  return {state, candidates, similarity: top};
}
