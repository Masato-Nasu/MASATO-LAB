const labels = [...document.querySelectorAll('[data-en]')].map(element => [
  element, element.textContent.trim(), element.dataset.en,
])
const control = document.getElementById('language')
let language = new URLSearchParams(location.search).get('lang')
if (!['ja', 'en'].includes(language)) {
  try { language = localStorage.getItem('pure-zeta-language') } catch {}
}
if (!['ja', 'en'].includes(language)) language = navigator.language?.startsWith('ja') ? 'ja' : 'en'

export const translate = (ja, en) => language === 'ja' ? ja : en

function apply() {
  document.documentElement.lang = language
  for (const [element, ja, en] of labels) element.textContent = translate(ja, en)
  control.textContent = translate('English', '日本語')
  control.lang = translate('en', 'ja')
}

control.addEventListener('click', () => {
  language = translate('en', 'ja')
  try { localStorage.setItem('pure-zeta-language', language) } catch {}
  const url = new URL(location.href)
  url.searchParams.set('lang', language)
  history.replaceState(null, '', url)
  apply()
  document.dispatchEvent(new Event('pure-zeta-language'))
})
apply()

// Keep the chosen language when starting the app from the introduction or tools.
for (const link of document.querySelectorAll('[data-language-link]')) {
  function updateLink() {
    const target = new URL(link.href)
    target.searchParams.set('lang', language)
    link.href = target.href
  }
  updateLink()
  document.addEventListener('pure-zeta-language', updateLink)
}
