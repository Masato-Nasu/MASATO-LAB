import {publicDomainRedirect} from '../../lib/public-domain-redirect.mjs';
import {dummismHtml} from '../_dummism-memory.js';
import {safeLink} from '../../lib/safe-link.mjs';
import {escapeHtml, buildSlugs} from '../../lib/memory-render.mjs';
import {readMemory, unavailable} from '../../lib/memory-data.js';
function normalizeTags(tags){if(Array.isArray(tags))return tags.filter(Boolean).map(String);if(typeof tags==='string')return tags.split(',').map(s=>s.trim()).filter(Boolean);return[];}
function normalizeUrls(item={}){const raw=Array.isArray(item.urls)&&item.urls.length?item.urls:[item.url||''];return raw.map(safeLink).filter(Boolean).slice(0,3);}
function resolveImage(path=''){const p=String(path||'').trim();if(!p)return'';if(/^(https?:|data:|blob:)/i.test(p))return p;if(p.startsWith('/'))return p;return'/'+p.replace(/^\.\//,'');}
function ratioOf(item){const r=String(item.imageRatio||'').trim();return['1:1','4:3','3:4','2:3','16:9'].includes(r)?r:'4:3';}

function renderRichMarkdown(raw){
  const inline = value => escapeHtml(value).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  const blocks=String(raw||'').replace(/\r\n?/g,'\n').split(/\n{2,}/).filter(Boolean);
  const start=blocks.indexOf('創作者');
  if(start!==-1 && blocks.slice(start,start+6).map(x=>x.replace(/\*\*/g,'')).join('|')==='創作者|無意識の知覚|意識化|創作・表現|作品を介したコミュニケーション|他者の無意識への働きかけ'){
    blocks.splice(start,6,'@@COMMUNICATION_FLOW@@');
  }
  return blocks.map(b=>{
    const t=b.trim();
    if(t==='@@COMMUNICATION_FLOW@@')return '<div class="communication-flow" aria-label="創作者から他者へのコミュニケーション"><span>創作者</span><b>無意識の知覚</b><b>意識化</b><b>創作・表現</b><span>作品を介したコミュニケーション</span><b>他者の無意識への働きかけ</b></div>';
    if(t.startsWith('### '))return '<h3>'+inline(t.slice(4))+'</h3>';
    if(t.startsWith('## '))return '<h2>'+inline(t.slice(3))+'</h2>';
    return '<p>'+inline(t).replace(/\n/g,'<br>')+'</p>';
  }).join('\n');
}

function renderPage(site,item,slug){const title=escapeHtml(item.title||'Untitled');const date=escapeHtml(item.date||'');const comment=item.richMarkdown===true?renderRichMarkdown(item.comment||''):escapeHtml(item.comment||'');const image=resolveImage(item.image||'');const fit=item.imageFit==='cover'?'cover':'contain';const ratio=ratioOf(item);const tags=normalizeTags(item.tags);const urls=normalizeUrls(item);const siteName=escapeHtml(site?.name||'MASATO NASU');const tagline=escapeHtml(site?.tagline||'Product Design · Computational Experiments · Personal Lab');const tagsHtml=tags.length?`<div class="tags">${tags.map(tag=>`<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>`:'';const linksHtml=`<div class="actions">${urls.map((url,i)=>`<a class="btn${i===0?' primary':''}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${i===0?'OPEN LINK':`LINK ${i+1}`}</a>`).join('')}<a class="btn" href="/memory.html">BACK TO PERIPHERAL MEMORY</a></div>`;const media=image?`<figure class="media" data-ratio="${escapeHtml(ratio)}"><img src="${escapeHtml(image)}" alt="${title}" style="object-fit:${fit}"></figure>`:'';return`<!doctype html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${title} / ${siteName}</title><link rel="canonical" href="https://masato-lab.com/memory/${encodeURIComponent(slug)}"><style>:root{--bg:#f5f5f2;--card:#fff;--text:#111;--muted:#666;--line:#d8d8d2}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif}a{color:inherit;text-decoration:none}.wrap{max-width:1180px;margin:0 auto;padding:28px 20px 72px}.site-title{font-size:64px;line-height:.95;font-weight:800;letter-spacing:-.03em;margin:0 0 18px}.nav{display:flex;gap:22px;flex-wrap:wrap;margin:0 0 30px}.nav a{font-size:18px}.nav a.active{font-weight:700}.eyebrow{display:inline-flex;align-items:center;min-height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:#fafaf7;color:var(--muted);font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:26px}.back{display:inline-flex;align-items:center;min-height:38px;margin:0 0 28px;color:#444;font-size:13px;font-weight:700}.memory{background:var(--card);border:1px solid var(--line);border-radius:30px;padding:34px;box-shadow:0 2px 12px rgba(0,0,0,.035)}.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;margin-bottom:26px}.kicker{font-size:11px;color:var(--muted);font-weight:750;letter-spacing:.12em;margin-bottom:9px}.memory h2{font-size:clamp(36px,6vw,68px);line-height:1;letter-spacing:-.04em;margin:0}.date{flex:0 0 auto;border:1px solid var(--line);background:#fafaf8;border-radius:999px;padding:9px 14px;color:var(--muted);font-size:14px}.media{margin:0 0 30px;background:#ecece8;border:1px solid var(--line);border-radius:22px;overflow:hidden;display:flex;align-items:center;justify-content:center;min-height:300px}.media[data-ratio="1:1"]{aspect-ratio:1/1}.media[data-ratio="4:3"]{aspect-ratio:4/3}.media[data-ratio="3:4"]{aspect-ratio:3/4}.media[data-ratio="2:3"]{aspect-ratio:2/3}.media[data-ratio="16:9"]{aspect-ratio:16/9}.media img{width:100%;height:100%;display:block}.comment{font-size:18px;line-height:1.95;white-space:pre-wrap;word-break:break-word;margin:0 0 26px;max-width:900px}.comment.rich{white-space:normal;max-width:900px}.comment.rich p{margin:0 0 1.4em}.comment.rich h3{font-size:clamp(23px,3vw,31px);margin:2.2em 0 .85em;line-height:1.35;letter-spacing:-.02em}.comment.rich h2{font-size:clamp(25px,3vw,34px);margin:2.2em 0 .85em;line-height:1.35}.communication-flow{max-width:560px;border:1px solid var(--line);background:#f9fafb;border-radius:22px;margin:1.6em 0 2.2em;padding:22px 20px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}.communication-flow>*{display:block}.communication-flow>b{font-size:17px}.communication-flow>*:not(:last-child):after{content:'↓';display:block;color:#8798a6;font-weight:400;font-size:19px;padding-top:7px}.communication-flow span{font-size:13px;color:#606978}.tags{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:24px}.tag{font-size:12px;padding:8px 10px;border-radius:999px;border:1px solid var(--line);background:#fafaf8;color:#444}.actions{display:flex;gap:10px;flex-wrap:wrap}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:13px;font-weight:700}.btn.primary{background:#111;color:#fff;border-color:#111}@media(max-width:640px){.wrap{padding:18px 12px 44px}.site-title{font-size:40px}.nav{gap:14px;margin-bottom:20px}.nav a{font-size:15px}.memory{padding:20px;border-radius:22px}.head{flex-direction:column;gap:14px}.date{align-self:flex-start}.comment{font-size:16px;line-height:1.85}.media{min-height:220px;border-radius:16px}}</style><link rel="stylesheet" href="/assets/site-frame.css?v=1"></head><body><div class="wrap"><h1 class="site-title">${siteName}</h1><nav class="nav"><a href="/">Home</a><a href="/portfolio.html">Portfolio</a><a href="/memory.html" class="active">Peripheral Memory</a><a href="/tools.html">Tools</a><a href="/about.html">About</a></nav><div class="eyebrow">${tagline}</div><br><a class="back" href="/memory.html">← BACK TO PERIPHERAL MEMORY</a><article class="memory"><div class="head"><div><div class="kicker">PERIPHERAL MEMORY</div><h2>${title}</h2></div>${date?`<div class="date">${date}</div>`:''}</div>${media}${comment?`<div class="comment${item.richMarkdown===true?' rich':''}">${comment}</div>`:''}${tagsHtml}${linksHtml}</article></div></body></html>`;}

export async function onRequestGet(context) {
  let data;
  try { data = await readMemory(context.env); }
  catch { return unavailable(); }
  const slugs = buildSlugs(data.memory);
  let slug = String(context.params.slug || '');
  try { slug = decodeURIComponent(slug); } catch {}
  const index = slugs.indexOf(slug);
  if (index < 0) return new Response('Memory item not found', {status: 404});
  const moved = publicDomainRedirect(context.request, 'memory');
  if (moved) return moved;
  return new Response(slug === 'dummism' ? dummismHtml : renderPage(data.site, data.memory[index], slug), {
    headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'}
  });
}
