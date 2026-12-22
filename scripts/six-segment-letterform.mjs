#!/usr/bin/env node
// SVGの中の6SEG文字を、正しい字形(6本が離れた独立の棒)へ直す。
//   node scripts/six-segment-letterform.mjs [ファイルまたはフォルダ ...]   省略時は apps/sana-encyclopaedia
// 外枠・線の太さ・文字の位置は変えず、線の長さだけを直す。直し済みの文字と挿絵には触れないので、何度実行してもよい。
import {readFileSync, writeFileSync, readdirSync, statSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const DIAGONAL = 27.68 / 32, BAR = 30.33 / 44;         // 新しい長さ ÷ 旧い長さ
const OLD_DIAGONAL = 32 / 8.5, OLD_BAR = 44 / 8.5;      // 旧字形の 長さ ÷ 線の太さ
const near = (value, target) => Math.abs(value / target - 1) < 0.035;
const line = /M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g;
export function convert(svg) {
  let changed = 0;
  const out = svg.replace(/<path\b[^>]*>/g, tag => {
    const d = tag.match(/\sd="((?:M-?[\d.]+ -?[\d.]+L-?[\d.]+ -?[\d.]+)+)"/), width = Number(tag.match(/stroke-width="([\d.]+)"/)?.[1]);
    if (!d || !width || !tag.includes('stroke-linecap="round"') && !/^<path d="[^"]*"\/>$/.test(tag)) return tag;
    let ok = true, count = 0;
    const next = d[1].replace(line, (all, ...v) => {
      const [x1, y1, x2, y2] = v.slice(0, 4).map(Number), dx = x2 - x1, dy = y2 - y1;
      const digits = v[0].split('.')[1]?.length || 0, put = (a, b, c, e) => `M${a.toFixed(digits)} ${b.toFixed(digits)}L${c.toFixed(digits)} ${e.toFixed(digits)}`;
      if (dy === 0 && near(Math.abs(dx) / width, OLD_BAR)) { count++; const cut = dx * (1 - BAR) / 2; return put(x1 + cut, y1, x2 - cut, y2); }
      if (near(Math.abs(dx) / width, OLD_DIAGONAL) && near(Math.abs(dy) / width, OLD_DIAGONAL)) { count++; return put(x1, y1, x1 + dx * DIAGONAL, y1 + dy * DIAGONAL); }
      ok = false; return all;
    });
    if (!ok || !count) return tag;
    changed += count;
    return tag.replace(d[1], next);
  });
  return {svg: out, changed};
}
export function* svgFiles(path) {
  if (statSync(path).isDirectory()) for (const name of readdirSync(path).sort()) yield* svgFiles(join(path, name));
  else if (path.endsWith('.svg')) yield path;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const targets = process.argv.length > 2 ? process.argv.slice(2) : [join(dirname(fileURLToPath(import.meta.url)), '../apps/sana-encyclopaedia')];
  let files = 0, lines = 0;
  for (const target of targets) for (const file of svgFiles(target)) {
    const {svg, changed} = convert(readFileSync(file, 'utf8'));
    if (changed) { writeFileSync(file, svg); files++; lines += changed; }
  }
  console.log(`${files} files, ${lines} strokes corrected`);
}
