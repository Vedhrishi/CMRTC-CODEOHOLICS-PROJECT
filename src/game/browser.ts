/**
 * Apps like Instagram open links in a small browser of their own, and Google refuses to sign people in there.
 * Returns the app's name, 'app' when it can't be told, or '' for a normal browser.
 */
export function insideApp(agent: string) {
  const named = agent.match(/(Instagram|WhatsApp|Snapchat|LinkedIn|Telegram)/i)
  if (named) return named[1]
  if (/FBAN|FBAV|FB_IAB/.test(agent)) return 'Facebook'
  if (/Android/.test(agent)) return /; wv\)|Version\/[\d.]+ Chrome\//.test(agent) ? 'app' : ''
  return /iPhone|iPad|iPod/.test(agent) && !/Safari\//.test(agent) ? 'app' : ''
}
/** An address that Android opens in Chrome. */
export const inChrome = (href: string) => {
  const at = new URL(href)
  return `intent://${at.host}${at.pathname}#Intent;scheme=https;package=com.android.chrome;end`
}
