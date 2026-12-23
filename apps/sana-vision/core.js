// 認識結果の判定。画面にもモデルにも依存しない純粋な計算だけを置く。
export const RULE = Object.freeze({
  scale: 100,        // CLIPの類似度を確率へ直す係数
  sure: 0.80,        // 1位がこれ以上なら名称を確定
  plausible: 0.35,   // 上位3語の合計がこれ未満なら認識不能
  floor: 0.23,       // 類似度そのものがこれ未満なら認識不能
  rare: 0.03         // 拡張語彙は、基本語よりこれだけ余計に似ていなければ採らない
});
export function loadWords(meta, buffer) {
  const count = meta.owner.length, scales = new Float32Array(buffer, 0, count);
  const matrix = new Int8Array(buffer, count * 4);
  if (matrix.length !== count * meta.dim) throw Error('words.bin does not match words.json');
  return {core: meta.core ?? meta.words.length, dim: meta.dim, owner: meta.owner, words: meta.words, scales, matrix};
}
// 1つの語に複数の言い方(mug / coffee mug など)があり、最も近いものを採る。owner=-1は「何も写っていない」。
function similarities(bank, vector, rare) {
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
  for (let i = bank.core; i < out.length; i++) out[i] -= rare;
  return {out, nothing};
}
const best = values => values.reduce((top, value, i) => value > values[top] ? i : top, 0);
export function judge(bank, wide, close, rule = RULE) {
  const mean = wide.map((value, i) => value + close[i]);
  const norm = Math.hypot(...mean);
  const {out, nothing} = similarities(bank, mean.map(value => value / norm), rule.rare);
  const order = [...out.keys()].sort((a, b) => out[b] - out[a]).slice(0, 3);
  const top = out[order[0]];
  let total = 0;
  // 「柴犬」「プードル」のように割れても、まとめて「犬」なら確かなことがある。基本語ごとの合計も数える。
  const family = i => bank.words[i].up ?? i, sums = new Float64Array(bank.core).fill(0);
  for (let i = 0; i < out.length; i++) {
    const weight = Math.exp((out[i] - top) * rule.scale);
    total += weight;
    if (family(i) < bank.core) sums[family(i)] += weight;
  }
  const candidates = order.map(i => ({...bank.words[i], score: Math.exp((out[i] - top) * rule.scale) / total}));
  const mass = candidates.reduce((sum, item) => sum + item.score, 0);
  const a = best(similarities(bank, wide, rule.rare).out), b = best(similarities(bank, close, rule.rare).out);
  const group = best(sums);
  let state = 'candidates';
  if (nothing > top || top < rule.floor) state = 'unknown';
  else if (candidates[0].score >= rule.sure && a === b) state = 'sure';
  else if (sums[group] / total >= rule.sure && family(a) === family(b)) {
    state = 'sure';
    candidates.unshift({...bank.words[group], score: sums[group] / total});
  }
  else if (mass < rule.plausible && candidates[0].score < rule.sure) state = 'unknown';
  return {state, candidates, similarity: top};
}
