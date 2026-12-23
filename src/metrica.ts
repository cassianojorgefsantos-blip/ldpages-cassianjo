/**
 * Vercel Web Analytics, sem cookies. A URL sai sem query e sem hash (o orçamento montado não vai junto)
 * e nenhum evento leva o que a pessoa digitou.
 */
type Va = (tipo: string, dados?: unknown) => void
const w = window as unknown as { va?: Va; vaq?: unknown[][] }

export function iniciarMetrica() {
  if (!import.meta.env.PROD || location.hostname === 'localhost') return
  w.va = (...a) => void (w.vaq ??= []).push(a)
  w.va('beforeSend', (e: { url: string }) => ({ ...e, url: e.url.split(/[?#]/)[0] }))
  const s = document.createElement('script')
  s.defer = true
  s.src = '/_vercel/insights/script.js'
  document.head.append(s)
}

export const registrar = (nome: 'abrir_whatsapp' | 'copiar_mensagem') => w.va?.('event', { name: nome })
