const entry = {
  title: 'TOMORROW WAS TODAY',
  slug: 'tomorrow-was-today',
  description: '実在するAIニュースを着想元に、一日一頁ずつ続く終わりのないSF小説。日本語・英語。現実のニュースとフィクションを明確に区別し、各頁に出典を収録します。',
  appUrl: '/apps/tomorrow-was-today/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/tomorrow-was-today',
  category: 'art-concept', platform: 'web', platforms: ['web','ai'],
  toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-26', tags: ['AI','NOVEL','FICTION']
};
export function ensureTomorrowWasToday(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(tool => tool?.slug === entry.slug || String(tool?.title || '').trim().toUpperCase() === entry.title || String(tool?.appUrl || '').replace(/^https:\/\/masato-lab\.pages\.dev/,'').replace(/\/$/,'') === '/apps/tomorrow-was-today');
  const make = () => ({...entry, platforms:[...entry.platforms], tags:[...entry.tags]});
  return {...data, tools: existing ? items.map(tool => tool === existing ? {...make(), ...tool, slug:entry.slug} : tool) : [...items, make()] };
}
