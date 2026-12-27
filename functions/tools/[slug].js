import {publicDomainRedirect} from '../../lib/public-domain-redirect.mjs';
import {applyFixedClassifications} from '../_catalogue.js';
import {sameSitePath} from '../../lib/site-domain.mjs';
import {ensureDubRacer} from '../_dub-racer.js';
import {ensureTomorrowWasToday} from '../_tomorrow-was-today.js';
import {ensureZic} from '../_zic.js';
import {safeLink} from '../../lib/safe-link.mjs';
import {ensureSanaTime} from '../_sana-time.js';
import {ensureSanaVision} from '../_sana-vision.js';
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
import {ensureAppIntroPages} from '../_app-intro-pages.js';
import {isMainTool} from '../../tools-selection.js';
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
  const p = sameSitePath(String(path || '').trim());
  if (!p) return '';
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  if (p.startsWith('/')) return p;
  return '/' + p.replace(/^\.\//, '');
}

function isVault(item) {
  return String(item?.slug || '').toLowerCase() === 'one-time-vault' ||
    /^ONE[\s_-]+TIME[\s_-]+VAULT$/i.test(String(item?.title || '').normalize('NFKC').trim()) ||
    /^https:\/\/github\.com\/Masato-Nasu\/ONE-TIME-VAULT(?:\/|$)/i.test(String(item?.repoUrl || ''));
}

const vaultRelease = 'https://github.com/Masato-Nasu/ONE-TIME-VAULT/releases';
function vaultPhaseTwo(item) {
  if (!isVault(item)) return '';
  return `<section class="release-update" aria-labelledby="phase-ii-title">
    <div class="kicker">PHASE II · 2026.12.10 · v0.1.13</div>
    <h3 id="phase-ii-title">ONE-TIME VAULT — PHASE II</h3>
    <p class="release-subtitle">Security &amp; Integrity Update</p>
    <p>第1弾では、暗号化データと鍵を物理的に分離する仕組みを実現しました。第2弾では、復号した内容を確定する前に、実際に読み込んだデータの完全性を再検証します。</p>
    <ul>
      <li>ファイル・フォルダの復元直前に改ざん検証を追加</li>
      <li>128 MiBのファイルとフォルダによる新旧双方向の互換性検証</li>
      <li>既存の暗号ファイル（.otv）とUSB鍵（.otk）の形式を維持</li>
      <li>暗号化・復号は無料・オフラインで動作</li>
    </ul>
    <div class="actions">
      <a class="btn primary" href="${vaultRelease}/download/v0.1.13/ONE-TIME-VAULT-DESKTOP-v0.1.13.zip" target="_blank" rel="noopener noreferrer">DOWNLOAD v0.1.13</a>
      <a class="btn" href="${vaultRelease}/download/v0.1.13/ONE-TIME-VAULT-DESKTOP-v0.1.13.zip.sha256" target="_blank" rel="noopener noreferrer">SHA-256</a>
      <a class="btn" href="${vaultRelease}/tag/v0.1.13" target="_blank" rel="noopener noreferrer">RELEASE NOTES</a>
      <a class="btn" href="${vaultRelease}/tag/v0.1.12" target="_blank" rel="noopener noreferrer">PHASE I / v0.1.12</a>
    </div>
    <p class="release-note">実験的なデスクトップアプリです。独立した暗号監査は未実施です。新版の実USBメモリ・Windows・macOSでの動作は未確認です。インストール時は旧版を終了し、既存の鍵と暗号データは削除せず、安全な別媒体にも鍵を保管してください。</p>
  </section>`;
}

function renderPage(site, item, items = [], slugs = []) {
  const backUrl = isMainTool(item) ? '/tools' : '/tools-other';
  const backLabel = isMainTool(item) ? 'BACK TO TOOLS' : 'その他に戻る';
  const siteName = escapeHtml(site?.name || 'MASATO NASU');
  const tagline = escapeHtml(site?.tagline || 'Product Design · Computational Experiments · Personal Lab');
  const title = escapeHtml(item.title || 'Untitled');
  const isZicArchive = String(item.slug || '').toLowerCase() === 'zeta-iteration-cipher' || String(item.title || '').trim().toUpperCase() === 'ZETA ITERATION CIPHER';
  const archiveNote = isZicArchive ? '<p>旧研究版です。この記事は、ゼータ関数を使って計算回数を暗号文にする方式の記録です。</p>' : '';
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
  const legacyUrl = safeLink(item.legacyAppUrl);

  const media = image ? `<figure class="media"><img src="${escapeHtml(image)}" alt="${title}" style="object-fit:${fit}"></figure>` : '';
  const tagsHtml = tags.length ? `<div class="tags">${tags.map(tag => `<span class="tag">#${escapeHtml(tag)}</span>`).join('')}</div>` : '';
  const releaseUpdate = vaultPhaseTwo(item);
  const links = [
    isZicArchive ? '<a class="btn primary" href="/pure-zeta/">DECIMAL LOOP の紹介を読む</a>' : '',
    appUrl ? `<a class="btn${isZicArchive ? '' : ' primary'}" href="${escapeHtml(appUrl)}" target="_blank" rel="noopener noreferrer">${isZicArchive ? '旧研究版を開く' : isVault(item) ? 'PROJECT SITE' : 'OPEN APP'}</a>` : '',
    legacyUrl && legacyUrl !== appUrl ? `<a class="btn" href="${escapeHtml(legacyUrl)}" target="_blank" rel="noopener noreferrer" title="以前の端末内保存データを使う場合はこちら">旧URL（保存データ）</a>` : '',
    repoUrl ? `<a class="btn" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">GITHUB</a>` : '',
    `<a class="btn" href="${backUrl}">${backLabel}</a>`,
    `<a class="btn" href="/apps/sana-search/#search=${encodeURIComponent(String(item.title||""))}">SANA SEARCH</a>`
  ].filter(Boolean).join('');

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
    .release-update{border-top:1px solid var(--line);margin:32px 0 28px;padding:28px 0 0;max-width:900px}.release-update h3{font-size:clamp(24px,4vw,38px);line-height:1.12;margin:10px 0;letter-spacing:-.035em}.release-update p,.release-update li{font-size:16px;line-height:1.85;overflow-wrap:anywhere}.release-subtitle{font-weight:700;color:#444}.release-update ul{padding-left:1.25em;margin:16px 0 24px}.release-update .release-note{font-size:13px;color:var(--muted);margin:18px 0 0}
    @media(max-width:640px){.wrap{padding:18px 12px 44px}.site-title{font-size:40px}.nav{gap:14px;margin-bottom:20px}.nav a{font-size:15px}.detail{padding:20px;border-radius:22px}.description{font-size:16px;line-height:1.85}.media{border-radius:16px}}
  </style><link rel="stylesheet" href="/assets/site-frame.css?v=1">
</head>
<body>
  <div class="wrap">
    <h1 class="site-title">${siteName}</h1>
    <nav class="nav" aria-label="Main navigation"><a href="/">Home</a><a href="/portfolio.html">Portfolio</a><a href="/memory.html">Peripheral Memory</a><a href="/tools.html" class="active">Tools</a><a href="/about.html">About</a></nav>
    <div class="eyebrow">${tagline}</div><br>
    <a class="back" href="${backUrl}">← ${backLabel}</a>
    <article class="detail"><div class="kicker">${isZicArchive ? '旧研究版' : 'TOOLS'}</div><h2>${title}</h2>${archiveNote}${media}${description ? `<div class="description">${description}</div>` : ''}${tagsHtml}${releaseUpdate}<div class="actions">${links}</div></article>
  </div>
</body>
</html>`;
}

export async function onRequestGet(context) {
  if (context.params?.slug === 'pure-zeta') {
    const intro = new URL('/pure-zeta/', context.request.url);
    intro.search = new URL(context.request.url).search;
    return Response.redirect(intro, 302);
  }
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

  data = ensureAppIntroPages(applyFixedClassifications(data || {}));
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
  if (requested === 'one-time-vault' || requested === 'one-time-vault/') {
    const vault = items.find(isVault);
    if (vault) return publicDomainRedirect(context.request, 'tools') || new Response(renderPage(data?.site || {}, vault, items, slugs), {
      headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}
    });
  }
  const index = slugs.indexOf(requested);

  if (index < 0) {
    return new Response('Tool not found', {status:404, headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}});
  }

  const moved = publicDomainRedirect(context.request, 'tools');
  if (moved) return moved;
  return new Response(renderPage(data?.site || {}, items[index], items, slugs), {
    headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}
  });
}

