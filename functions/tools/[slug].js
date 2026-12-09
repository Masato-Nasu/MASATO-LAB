import {safeLink} from '../../lib/safe-link.mjs';
import {ensureSanaTime} from '../_sana-time.js';
import {ensureSanaSearch} from '../_sana-search.js';
import {ensureElevator} from '../_elevator.js';
import {ensureSequenceMicroscope} from '../_sequence-microscope.js';
import {ensureOmikuji} from '../_omikuji.js';
import {ensureUnnecessaryBeing} from '../_unnecessary-being.js';
import {migratedTool} from '../_migrated-tool.js';
import {ensurePhiCode} from '../_phi-code.js';
import {ensureAdmiralIndustries} from '../_admiral-industries.js';
import {ensureSanaRadio} from '../_sana-radio.js';
import {ensureTotoNippo} from '../_toto-nippo.js';
import {isMainTool} from '../../tools-selection.js';
import {relatedReferences} from '../_world-references.js';
function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(value = '') {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function buildSlugs(items) {
  const used = new Map();
  return items.map((item, index) => {
    const base = slugify(item.slug || item.title || `item-${index + 1}`);
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  });
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.filter(Boolean).map(String);
  if (typeof tags === 'string') return tags.split(',').map(s => s.trim()).filter(Boolean);
  return [];
}

function resolveImage(path = '') {
  const p = String(path || '').trim();
  if (!p) return '';
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  if (p.startsWith('/')) return p;
  return '/' + p.replace(/^\.\//, '');
}

function renderPage(site, item, items = [], slugs = []) {
  const backUrl = isMainTool(item) ? '/tools' : '/tools-other';
  const backLabel = isMainTool(item) ? 'BACK TO TOOLS' : 'その他に戻る';
  const siteName = escapeHtml(site?.name || 'MASATO NASU');
  const tagline = escapeHtml(site?.tagline || 'Product Design · Computational Experiments · Personal Lab');
  const title = escapeHtml(item.title || 'Untitled');
  // The CODE 904 GitHub app now uses BYOK instead of a shared passphrase.
  // Keep legacy KV-authored descriptions accurate without rewriting unrelated tool entries.
  let descriptionText = String(item.description || '');
  if (/^CODE\s*904\b/i.test(String(item.title || ''))) {
    descriptionText = descriptionText
      .replace(/パスワード制限付きで安全に運用されています。/g, 'BYOK方式で公開しています。利用者が自分のOpenAI APIキーを入力して使用します。')
      .replace(/パスワード制限アクセス/g, 'BYOK：利用者ごとのOpenAI APIキーで利用')
      .replace(/OpenAI APIキーはサーバー側で安全管理/g, 'APIキーはCloudflare Functions経由でOpenAIへ中継。サーバー側には保存しません')
      .replace(/Cloudflare Secrets \+ Password Auth/g, 'BYOK + HTTPS')
      .replace(/パスワード入力/g, '自分のOpenAI APIキーを入力')
      .replace(/限定共有用途を想定しています/g, '利用には各自のOpenAI APIキーが必要です');
    if (!descriptionText.includes('BYOK')) {
      descriptionText = 'BYOK対応：ご自身のOpenAI APIキーを入力して利用できます。\n\n' + descriptionText;
    }
  }
  if (item.appUrl?.replace(/\/$/, '') === 'https://masato-nasu.github.io/horoscope-100pct' &&
      descriptionText.includes('今日をつくっている4つの要素')) {
    descriptionText = `生まれた日の星と、今日の星。その位置関係から、恋愛運・仕事運・金運・対人運をそれぞれ％で表示します。数字の下には、その日を過ごすヒントを一言ずつ添えました。「星の理由」を開くと、今日のひと言に影響した天体と角度が分かります。

初回は生年月日と出生地を選ぶだけ。出生時刻も分かれば入力できます。時刻が分からないときは、生まれた土地の一日を約1時間刻みで調べ、どの時点にも共通する星の配置を使います。

％は星の配置をもとに計算した運勢のスコアです。同じ条件で占えば、同じ結果になります。入力内容はブラウザに保存され、次からは開くだけで今日の占いが読めます。`;
  }
  const description = escapeHtml(descriptionText);
  const image = String(item.title || '').normalize('NFKC').trim().toUpperCase() === 'PHI CODE' ? "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20512%20512%22%3E%3Crect%20width%3D%22512%22%20height%3D%22512%22%20rx%3D%2264%22%20fill%3D%22%23141619%22%2F%3E%3Ccircle%20cx%3D%22256%22%20cy%3D%22256%22%20r%3D%22174%22%20fill%3D%22none%22%20stroke%3D%22%23b9e1d6%22%20stroke-width%3D%226%22%2F%3E%3Cellipse%20cx%3D%22256%22%20cy%3D%22256%22%20rx%3D%2291%22%20ry%3D%2277%22%20fill%3D%22none%22%20stroke%3D%22%23b9e1d6%22%20stroke-width%3D%2222%22%2F%3E%3Cpath%20d%3D%22M205%20372%20L307%20140%22%20stroke%3D%22%23b9e1d6%22%20stroke-width%3D%2222%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E" : resolveImage(item.image || '');
  const fit = item.imageFit === 'cover' ? 'cover' : 'contain';
  const tags = normalizeTags(item.tags).filter(tag => !/^\s*(category|genre|platform)\s*:/i.test(tag));
  const appUrl = safeLink(migratedTool(item).appUrl);
  const repoUrl = safeLink(item.repoUrl);

  const media = image ? `<figure class="media"><img src="${escapeHtml(image)}" alt="${title}" style="object-fit:${fit}"></figure>` : '';
  const tagsHtml = tags.length ? `<div class="tags">${tags.map(tag => `<span class="tag">#${escapeHtml(tag)}</span>`).join('')}</div>` : '';
  const links = [
    appUrl ? `<a class="btn primary" href="${escapeHtml(appUrl)}" target="_blank" rel="noopener noreferrer">OPEN APP</a>` : '',
    repoUrl ? `<a class="btn" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">GITHUB</a>` : '',
    `<a class="btn" href="${backUrl}">${backLabel}</a>`,
    `<a class="btn" href="/apps/sana-search/#search=${encodeURIComponent(String(item.title||""))}">SANA SEARCH</a>`
  ].filter(Boolean).join('');

  const related = relatedReferences(item,items,slugs).map(({label,url})=>`<li><a href="${escapeHtml(url)}">${escapeHtml(label)} ↗</a></li>`).join('');
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} / ${siteName}</title>
  <style>
    :root{--bg:#f5f5f3;--text:#111;--muted:#6b7280;--line:#d9d9d4;--card:#fff}
    *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,"Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif}a{color:inherit;text-decoration:none}
    .wrap{max-width:1180px;margin:0 auto;padding:28px 20px 72px}.site-title{font-size:64px;line-height:.95;font-weight:800;letter-spacing:-.03em;margin:0 0 18px}.nav{display:flex;gap:22px;flex-wrap:wrap;margin:0 0 30px}.nav a{font-size:18px}.nav a.active{font-weight:700}.eyebrow{display:inline-flex;align-items:center;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:#fafaf7;color:var(--muted);font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:26px}
    .back{display:inline-flex;align-items:center;min-height:38px;margin:0 0 28px;color:#444;font-size:13px;font-weight:700;letter-spacing:.03em}.detail{background:var(--card);border:1px solid var(--line);border-radius:30px;padding:34px;box-shadow:0 2px 12px rgba(0,0,0,.035)}.kicker{font-size:11px;color:var(--muted);font-weight:750;letter-spacing:.12em;margin-bottom:10px}.detail h2{font-size:clamp(38px,6vw,72px);line-height:.96;letter-spacing:-.045em;margin:0 0 26px}.media{margin:0 0 30px;background:#f0f0ed;border:1px solid var(--line);border-radius:22px;overflow:hidden;display:flex;align-items:center;justify-content:center;aspect-ratio:16/10}.media img{width:100%;height:100%;display:block}.description{font-size:18px;line-height:1.95;white-space:pre-wrap;word-break:break-word;margin:0 0 26px;max-width:900px}.tags{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:24px}.tag{font-size:12px;padding:8px 10px;border-radius:999px;border:1px solid var(--line);background:#fafaf8;color:#444}.actions{display:flex;gap:10px;flex-wrap:wrap}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:13px;font-weight:700}.btn.primary{background:#111;color:#fff;border-color:#111}
    @media(max-width:640px){.wrap{padding:18px 12px 44px}.site-title{font-size:40px}.nav{gap:14px;margin-bottom:20px}.nav a{font-size:15px}.detail{padding:20px;border-radius:22px}.description{font-size:16px;line-height:1.85}.media{border-radius:16px}}
  </style><link rel="stylesheet" href="/assets/site-frame.css?v=1">
</head>
<body>
  <div class="wrap">
    <h1 class="site-title">${siteName}</h1>
    <nav class="nav" aria-label="Main navigation"><a href="/">Home</a><a href="/portfolio.html">Portfolio</a><a href="/memory.html">Peripheral Memory</a><a href="/tools.html" class="active">Tools</a><a href="/dummism/">DUMMISM</a><a href="/about.html">About</a></nav>
    <div class="eyebrow">${tagline}</div><br>
    <a class="back" href="${backUrl}">← ${backLabel}</a>
    <article class="detail"><div class="kicker">TOOLS</div><h2>${title}</h2>${media}${description ? `<div class="description">${description}</div>` : ''}${tagsHtml}<div class="actions">${links}</div><section aria-label="関連資料" style="margin-top:28px;border-top:1px solid var(--line);padding-top:18px"><div class="kicker">RELATED REFERENCES / 関連資料</div><ul style="margin:0;padding-left:1.2em;font-size:14px;line-height:2.1;overflow-wrap:anywhere">${related}</ul></section></article>
  </div>
</body>
</html>`;
}

export async function onRequestGet(context) {
  let data = null;
  try {
    const raw = await context.env.SITE_DATA.get('site-data');
    if (raw) data = JSON.parse(raw);
  } catch (error) {
    console.error('Tools KV read failed', error);
  }

  if (!data) {
    try {
      const url = new URL('/api/data', context.request.url);
      const res = await fetch(url.toString());
      if (res.ok) data = await res.json();
    } catch (error) {
      console.error('Tools API fallback failed', error);
    }
  }

  data = ensureOmikuji(data);
  data = ensureSequenceMicroscope(data);
  data = ensureSanaTime(ensureSanaSearch(ensureElevator(data)));
  data = ensurePhiCode(ensureAdmiralIndustries(ensureSanaRadio(ensureUnnecessaryBeing(ensureTotoNippo(data)))));
  const items = Array.isArray(data?.tools) ? data.tools : [];
  // The public listing appends the hosted DUB RIDDIM launch item on API reads.
  // Add it here as well, since detail pages normally load KV directly.
  if (!items.some(tool => /^dub[\s_-]*riddim\b/i.test(String(tool?.title || '')))) {
    items.push({
      title: 'DUB RIDDIM',
      description: 'DUB RIDDIMは、ドラム、ベース、スカンク、バブルなど6パートの音をステップとピアノロールで編集し、パターンを組み合わせて一曲作れるDUB専用リズムマシーン。AIR HORN、DUB SPACE、REWIND、THUNDERを演奏中に操作でき、録音やWAV書き出しにも対応。',
      appUrl: 'https://masato-lab.pages.dev/apps/dub-riddim/',
      repoUrl: 'https://github.com/Masato-Nasu/DUB-RIDDIM',
      image: 'https://raw.githubusercontent.com/Masato-Nasu/DUB-RIDDIM/main/icon-512.png',
      category: 'music-sound',
      platform: 'web',
      toolsPlacement: 'main',
      tags: ['DUB', 'MUSIC', 'PIANO ROLL', 'PWA']
    });
  }
  const slugs = buildSlugs(items);
  let requested = String(context.params.slug || '');
  try { requested = decodeURIComponent(requested); } catch (_) {}
  // Give DUB RIDDIM a stable public detail URL even if a KV entry has a
  // different slug, or if the request arrives with a trailing slash.
  if (requested === 'dub-riddim' || requested === 'dub-riddim/') {
    const storedDubRiddim = items.find(tool => /^dub[\s_-]*riddim\b/i.test(String(tool?.title || '')) || String(tool?.slug || '').toLowerCase() === 'dub-riddim' || /(?:^|\/)DUB-RIDDIM(?:\/|$)/i.test(String(tool?.repoUrl || '')));
    const dubRiddim = storedDubRiddim || {
      title: 'DUB RIDDIM',
      description: 'DUB RIDDIMは、ドラム、ベース、スカンク、バブルなど6パートの音をステップとピアノロールで編集し、パターンを組み合わせて一曲作れるDUB専用リズムマシーン。AIR HORN、DUB SPACE、REWIND、THUNDERを演奏中に操作でき、録音やWAV書き出しにも対応。',
      appUrl: 'https://masato-lab.pages.dev/apps/dub-riddim/',
      repoUrl: 'https://github.com/Masato-Nasu/DUB-RIDDIM',
      image: 'https://raw.githubusercontent.com/Masato-Nasu/DUB-RIDDIM/main/icon-512.png',
      imageFit: 'contain',
      category: 'music-sound',
      platform: 'web',
      toolsPlacement: 'main',
      tags: ['DUB', 'MUSIC', 'PIANO ROLL', 'PWA']
    };
    return new Response(renderPage(data?.site || {}, dubRiddim, items, slugs), {
      headers: {'content-type':'text/html; charset=utf-8','cache-control':'no-store'}
    });
  }
  const index = slugs.indexOf(requested);

  if (index < 0) {
    return new Response('Tool not found', {status:404, headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}});
  }

  return new Response(renderPage(data?.site || {}, items[index], items, slugs), {
    headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}
  });
}

