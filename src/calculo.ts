/**
 * Contas, mensagem e links do orçamento. Sem DOM: dá para testar no Node (scripts/testar-calculo.mjs).
 */
import { ADICIONAIS, DADOS, MANUTENCAO, PACOTES, PROMO, REGRAS, precoDe, SITE_URL, WA_NUMERO, type ManutId, type PacoteId } from './precos.ts'

export const brl = (n: number) => 'R$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export interface Estado {
  pacote: PacoteId
  extras: Set<string>
  dados: Set<string>
  urgente: boolean
  manut: ManutId
}

export interface Contato {
  nome: string
  negocio: string
  bairro: string
  obs: string
}

export const LIMITES: Record<keyof Contato, number> = { nome: 60, negocio: 80, bairro: 60, obs: 500 }

/** O adicional aparece (e conta) para este pacote? Sem site, não há adicional de site. */
export const extraVale = (id: string, pacote: PacoteId) => {
  const a = ADICIONAIS.find((x) => x.id === id)
  return !!a && pacote !== 'nenhum' && !a.jaInclui?.includes(pacote) && (!a.soEm || a.soEm.includes(pacote))
}

/** `preco` passa a ser o vigente em `agora`; `de` guarda o de lançamento. */
export function calcular(e: Estado, agora = new Date()) {
  const vigente = <T extends { preco: number; promo?: number }>(x: T) => ({ ...x, preco: precoDe(x, agora), de: x.preco })
  const pac = vigente(PACOTES.find((p) => p.id === e.pacote)!)
  const extras = ADICIONAIS.filter((a) => e.extras.has(a.id) && extraVale(a.id, e.pacote)).map(vigente)
  const escolhidos = DADOS.filter((d) => e.dados.has(d.id)).map(vigente)
  const dados = escolhidos.filter((d) => !d.mensal)
  const dadosMensais = escolhidos.filter((d) => d.mensal)
  const soma = (l: { preco: number }[]) => l.reduce((s, x) => s + x.preco, 0)

  const base = pac.preco + soma(extras) + soma(dados)
  const acrescimo = e.urgente ? Math.round(base * REGRAS.urgencia) : 0
  const total = base + acrescimo
  const baseDe = pac.de + [...extras, ...dados].reduce((s, x) => s + x.de, 0)
  const totalDe = baseDe + (e.urgente ? Math.round(baseDe * REGRAS.urgencia) : 0)
  const promo = totalDe > total
  const entrada = Math.round(total * REGRAS.entrada)
  const restante = total - entrada
  /* sem site não existe manutenção de site */
  const manut = MANUTENCAO.find((m) => m.id === (e.pacote === 'nenhum' ? 'nenhuma' : e.manut))!
  const mensal = manut.preco + soma(dadosMensais)
  const ano = total + mensal * REGRAS.mesesAno

  /* os trabalhos correm juntos: vale o prazo mais longo */
  const metade = (n: number) => (e.urgente ? Math.ceil(n / 2) : n)
  const prazos = [pac.dias, ...dados.map((d) => d.dias)]
  const a = metade(Math.max(...prazos.map((p) => p[0])))
  const b = metade(Math.max(...prazos.map((p) => p[1])))
  const prazo = b === 0 ? 'a combinar' : a === b ? `cerca de ${a} dias` : `${a} a ${b} dias`
  const vazio = total === 0 && mensal === 0
  return { pac, extras, dados, dadosMensais, base, acrescimo, total, entrada, restante, manut, mensal, ano, prazo, vazio, totalDe, promo }
}
export type Resultado = ReturnType<typeof calcular>

/** Corta em `max` code points sem partir um emoji (bandeira, tom de pele). */
function cortar(t: string, max: number) {
  const pontos = [...t]
  if (pontos.length <= max) return t
  if (typeof Intl.Segmenter !== 'function') return pontos.slice(0, max).join('')
  let out = ''
  let n = 0
  for (const { segment } of new Intl.Segmenter().segment(t)) {
    n += [...segment].length
    if (n > max) break
    out += segment
  }
  return out
}

/** Tira caracteres de controle, invisíveis, surrogates soltos e os que formatam texto no WhatsApp; corta no limite. */
export function limpar(campo: keyof Contato, v: string) {
  let t = v.replace(/\p{Surrogate}/gu, '').replace(/[\u2028\u2029]/g, '\n').normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
  t = campo === 'obs' ? t.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, ' ').replace(/\n{3,}/g, '\n\n') : t.replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
  t = t.replace(/[*_~`]/g, '').replace(/ {2,}/g, ' ').trim()
  return cortar(t, LIMITES[campo]).trimEnd()
}

/** Link que remonta o mesmo orçamento. Só ids da tabela: nenhum dado pessoal. */
export function linkConferir(e: Estado) {
  const r = calcular(e)
  const q = [`plano=${e.pacote}`]
  if (r.extras.length) q.push('extras=' + r.extras.map((x) => x.id).join(','))
  const d = [...r.dados, ...r.dadosMensais]
  if (d.length) q.push('dados=' + d.map((x) => x.id).join(','))
  if (e.urgente) q.push('urgente=1')
  q.push('manut=' + r.manut.id)
  return `${SITE_URL}/?${q.join('&')}`
}

/** Lê ?plano=...&extras=...&dados=...&urgente=1&manut=... (ou depois do #orcamento?). Aceita só valores da tabela. */
export function lerLink(search: string, hash: string): Partial<Estado> | null {
  const q = new URLSearchParams(search)
  const h = new URLSearchParams(hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '')
  const get = (k: string) => q.get(k) ?? h.get(k)
  const lista = (v: string, ids: { id: string }[]) => new Set(v.split(',').map((s) => s.trim()).filter((s) => ids.some((x) => x.id === s)))
  const out: Partial<Estado> = {}
  const plano = PACOTES.find((p) => p.id === get('plano'))
  if (plano) out.pacote = plano.id
  const extras = get('extras')
  if (extras) out.extras = lista(extras, ADICIONAIS)
  const dados = get('dados')
  if (dados) out.dados = lista(dados, DADOS)
  const u = get('urgente') ?? get('urgencia')
  if (u) out.urgente = ['1', 'sim', 'true'].includes(u.toLowerCase())
  const m = MANUTENCAO.find((x) => x.id === get('manut'))
  if (m) out.manut = m.id
  return Object.keys(out).length ? out : null
}

/** Mensagem em blocos: `rotulo` sai em negrito (no WhatsApp, entre asteriscos). Na tela, usar textContent, nunca innerHTML. */
export interface Linha {
  rotulo?: string
  texto: string
}

export function linhasMensagem(e: Estado, contato: Contato, agora = new Date()): Linha[] {
  const r = calcular(e, agora)
  const c = { nome: limpar('nome', contato.nome), negocio: limpar('negocio', contato.negocio), bairro: limpar('bairro', contato.bairro), obs: limpar('obs', contato.obs) }
  /* "a partir de" (reforma) não combina com "de X por Y": vira "a partir de Y (antes X)" */
  const valor = (x: { preco: number; de?: number }, aPartir = '') => {
    if (!x.de || x.de <= x.preco) return aPartir + brl(x.preco)
    return aPartir ? `${aPartir}${brl(x.preco)} (antes ${brl(x.de)})` : `de ${brl(x.de)} por ${brl(x.preco)}`
  }
  const itens = (l: { nome: string; preco: number; de?: number }[], fim = '') => l.map((x) => `${x.nome} (${valor(x)}${fim})`).join(', ')
  const L: Linha[] = [{ texto: 'Oi, Cassiano! Montei meu orçamento no seu site.' }, { texto: '' }]
  const add = (rotulo: string, texto: string) => texto && L.push({ rotulo, texto })
  add('Nome', c.nome)
  add('Negócio', c.negocio)
  add('Bairro ou cidade', c.bairro)
  if (c.nome || c.negocio || c.bairro) L.push({ texto: '' })

  const aPartir = r.pac.aPartirDe ? 'a partir de ' : ''
  if (e.pacote !== 'nenhum') add('Site', `${r.pac.nome}${aPartir ? ', ' : ' ('}${valor(r.pac, aPartir)}${aPartir ? '' : ')'}`)
  add('Adicionais', itens(r.extras))
  add('Planilhas e dashboards', itens(r.dados))
  if (r.acrescimo) add('Urgência', `metade do prazo (+30%, ${brl(r.acrescimo)})`)
  if (r.total) {
    add('Total do projeto', valor({ preco: r.total, de: r.totalDe }, aPartir))
    add('Entrada de 50%', brl(r.entrada))
    add('Restante na entrega', brl(r.restante))
  }
  if (e.pacote !== 'nenhum') add('Manutenção do site', r.manut.preco ? `${r.manut.nome}, ${brl(r.manut.preco)}/mês` : 'não quero por enquanto')
  add('Mensal', itens(r.dadosMensais, '/mês'))
  if (r.mensal) add('Valor do 1º ano', brl(r.ano))
  add('Prazo estimado', r.prazo)
  if (r.promo) add(PROMO.nome, `válida até ${PROMO.ate}`)
  /* cada linha digitada sai citada ("> "): não se confunde com as linhas do orçamento */
  if (c.obs) L.push({ texto: '' }, { rotulo: 'Observação', texto: '' }, { texto: c.obs.replace(/^/gm, '> ') })
  L.push({ texto: '' }, { texto: 'Conferir: ' + linkConferir(e) })
  return L
}

export const textoWhatsApp = (l: Linha[]) => l.map((x) => (x.rotulo ? `*${x.rotulo}:*${x.texto && ' ' + x.texto}` : x.texto)).join('\n')
export const linkWhatsApp = (l: Linha[]) => `https://wa.me/${WA_NUMERO}?text=${encodeURIComponent(textoWhatsApp(l))}`
