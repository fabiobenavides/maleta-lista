// Keep the language preference separate from the saved trips.
const key = 'maleta-lista-language';
const url = globalThis.location ? new URL(globalThis.location.href) : null;
const requested = url?.searchParams.get('lang');
function readLanguage() {
  if (requested === 'en' || requested === 'es') {
    try { globalThis.localStorage?.setItem(key, requested); } catch {}
    return requested;
  }
  try { return globalThis.localStorage?.getItem(key) === 'en' ? 'en' : 'es'; } catch { return 'es'; }
}
export const language = readLanguage();
export const locale = language === 'en' ? 'en-US' : 'es-CR';
export const tx = (es, en) => language === 'en' ? en : es;
export function languageUrl(value) {
  const target = new URL(url);
  target.searchParams.set('lang', value);
  return target.href;
}

