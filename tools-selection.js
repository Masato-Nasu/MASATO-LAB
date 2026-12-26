// Unspecified and newly added tools default to the other tools page.
export function toolKey(value = '') {
  return String(value).normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]/g, '');
}
const selected = ['JIJI FIGHTER', 'TANGO-CHO2', 'DATA BOTTLE', 'SANA LANGUAGE', 'EphemeralCypher / エフェメラルサイファー', 'KUSUDAMA'].map(toolKey);
export function selectedToolRank(tool) {
  return selected.indexOf(toolKey(tool.title));
}
export function isMainTool(tool) {
  // An editor-saved placement always wins, including for featured tools.
  // The marker keeps the old DUB SIREN / GS VISUALIZER defaults intact
  // for entries which have not been edited since this fix.
  if (tool?.toolsPlacementEdited === true) {
    if (tool.toolsPlacement === 'main') return true;
    if (tool.toolsPlacement === 'other') return false;
  }
  const key = toolKey(tool?.title);
  if (key.startsWith('gsvisualizer') || key.startsWith('grayscottvisualizer')) return false;
  if (key.startsWith('dubsiren')) return true;
  if (tool?.toolsPlacement === 'main') return true;
  if (tool?.toolsPlacement === 'other') return false;
  return selectedToolRank(tool) >= 0;
}

// One visibility rule for the catalogue, About stats and editor counts.
// Archives stay editable and directly accessible. They are not active tools.
export function isPublicTool(tool) {
  if (!tool || typeof tool !== 'object') return false;
  const title=String(tool.title||'').normalize('NFKC').trim();
  if (/^DUMMISM(?:\s|$|[—–-])/i.test(title) || tool.slug==='zeta-iteration-cipher' || toolKey(title)==='zetaiterationcipher') return false;
  for(const value of [tool.appUrl,tool.url]) {
    if(typeof value!=='string'||!value)continue;
    try {
      const u=new URL(value,'https://masato-lab.com/');
      if(['https://masato-lab.com','https://masato-lab.pages.dev'].includes(u.origin) &&
        /^\/(?:dummism|memory\/dummism|apps\/zeta-iteration-cipher)\/?$/i.test(u.pathname)) return false;
    } catch {}
  }
  return true;
}
export function publicToolCounts(items) {
  const visible=(Array.isArray(items)?items:[]).filter(isPublicTool);
  const main=visible.filter(isMainTool).length;
  return {total:visible.length,main,other:visible.length-main};
}
