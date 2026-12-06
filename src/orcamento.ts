import { ADICIONAIS, MANUTENCAO, PACOTES, REGRAS, WA_NUMERO, type ManutId, type PacoteId } from './precos'

const brl = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

interface Estado {
  pacote: PacoteId
  extras: Set<string>
  urgente: boolean
  manut: ManutId
}

/** Cálculo puro (também usado para conferir as contas à mão). */
export function calcular(e: Estado) {
  const pac = PACOTES.find((p) => p.id === e.pacote)!
  const extras = ADICIONAIS.filter((a) => e.extras.has(a.id) && !a.jaInclui?.includes(e.pacote) && (!a.soEm || a.soEm.includes(e.pacote)))
  const base = pac.preco + extras.reduce((s, a) => s + a.preco, 0)
  const acrescimo = e.urgente ? Math.round(base * REGRAS.urgencia) : 0
  const total = base + acrescimo
  const entrada = Math.round(total * REGRAS.entrada)
  const restante = total - entrada
  const manut = MANUTENCAO.find((m) => m.id === e.manut)!
  const ano = total + manut.preco * REGRAS.mesesAno
  const f = e.urgente ? (n: number) => Math.ceil(n / 2) : (n: number) => n
  const [a, b] = [f(pac.dias[0]), f(pac.dias[1])]
  const prazo = a === b ? `cerca de ${a} dias` : `${a} a ${b} dias`
  return { pac, extras, base, acrescimo, total, entrada, restante, manut, ano, prazo }
}

const PARAM_MANUT: Record<string, ManutId> = { nenhuma: 'nenhuma', basica: 'basica', padrao: 'padrao', completa: 'completa', 'completa-hosp': 'completa-hosp' }

/** Deep link: ?plano=agendamento&extras=seo,galeria&urgente=1&manut=basica (também vale depois do # : #orcamento?plano=...) */
function lerLink(): Partial<Estado> | null {
  const q = new URLSearchParams(location.search)
  const h = location.hash.includes('?') ? new URLSearchParams(location.hash.split('?')[1]) : new URLSearchParams()
  const get = (k: string) => q.get(k) ?? h.get(k)
  const out: Partial<Estado> = {}
  const plano = get('plano')
  if (plano && PACOTES.some((p) => p.id === plano)) out.pacote = plano as PacoteId
  const extras = get('extras')
  if (extras) out.extras = new Set(extras.split(',').map((s) => s.trim()).filter((s) => ADICIONAIS.some((a) => a.id === s)))
  const u = get('urgente') ?? get('urgencia')
  if (u) out.urgente = ['1', 'sim', 'true'].includes(u.toLowerCase())
  const m = get('manut')
  if (m && PARAM_MANUT[m]) out.manut = PARAM_MANUT[m]
  return Object.keys(out).length ? out : null
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (html !== undefined) n.innerHTML = html
  return n
}

export function iniciarSimulador() {
  const form = document.getElementById('sim-form') as HTMLFormElement | null
  const sum = document.getElementById('sim-sum')
  if (!form || !sum) return

  const link = lerLink()
  const estado: Estado = { pacote: 'catalogo', extras: new Set(), urgente: false, manut: 'padrao', ...link }
  let manutTocada = !!link?.manut

  /* ---------- formulario ---------- */
  const grupo = (n: string, titulo: string, dica?: string) => {
    const f = el('fieldset', 'sim__group')
    f.append(el('legend', 'sim__legend', `<span class="sim__n">${n}</span>${titulo}${dica ? `<small>${dica}</small>` : ''}`))
    form.append(f)
    return f
  }
  const card = (type: 'radio' | 'checkbox', name: string, id: string, titulo: string, resumo: string, preco: string, extraCls = '') => {
    const l = el('label', 'opt ' + extraCls)
    l.dataset.id = id
    l.innerHTML = `<input type="${type}" name="${name}" value="${id}"><span class="opt__box" aria-hidden="true"></span><span class="opt__txt"><b>${titulo}</b><small>${resumo}</small></span><span class="opt__price">${preco}</span>`
    return l
  }

  const g1 = grupo('1', 'Que tipo de site você precisa?')
  const l1 = el('div', 'opts opts--pk')
  PACOTES.forEach((p) => l1.append(card('radio', 'pacote', p.id, p.nome, p.resumo, (p.aPartirDe ? 'a partir de ' : '') + brl(p.preco))))
  g1.append(l1)

  const g2 = grupo('2', 'Quer somar algo?', 'Adicionais, mesmo preço para todos')
  const l2 = el('div', 'opts opts--ad')
  ADICIONAIS.forEach((a) => l2.append(card('checkbox', 'extra', a.id, a.nome, a.resumo, '+ ' + brl(a.preco))))
  g2.append(l2)
  g2.append(el('p', 'sim__hint', 'O que já vem no pacote escolhido não aparece nesta lista.'))

  const g3 = grupo('3', 'Precisa para quando?')
  const l3 = el('div', 'opts')
  l3.append(card('checkbox', 'urgente', 'urgente', 'Urgência: na metade do prazo', 'Eu priorizo o seu site e entrego em metade do tempo', '+ 30%'))
  g3.append(l3)

  const g4 = grupo('4', 'Quer que eu cuide do site depois?', 'Mensalidade, mínimo de 6 meses')
  const l4 = el('div', 'opts opts--mn')
  MANUTENCAO.forEach((m) => l4.append(card('radio', 'manut', m.id, m.nome, m.resumo, m.preco ? brl(m.preco) + '/mês' : 'R$ 0')))
  g4.append(l4)

  /* ---------- resumo ---------- */
  sum.innerHTML = `
    <div class="sum__in">
      <p class="sum__k">Seu orçamento</p>
      <p class="sum__total"><small>Total do site</small><b id="s-total">R$ 0</b></p>
      <p class="sum__prazo" id="s-prazo"></p>
      <ul class="sum__list" id="s-list"></ul>
      <div class="sum__pay">
        <div class="sum__bar" aria-hidden="true"><i id="s-barra"></i></div>
        <div class="sum__row"><span>Entrada (50%), para começar</span><b id="s-entrada"></b></div>
        <div class="sum__row"><span>Restante (50%), na entrega</span><b id="s-resto"></b></div>
        <div class="sum__row sum__row--m"><span id="s-manut-l">Manutenção</span><b id="s-manut"></b></div>
        <div class="sum__row sum__row--y"><span>Valor do 1º ano <small id="s-ano-d"></small></span><b id="s-ano"></b></div>
      </div>
      <a class="btn btn--xl sum__cta" id="s-wa" href="#" target="_blank" rel="noopener"><span>Enviar meu orçamento pelo WhatsApp</span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      <p class="sum__fine" id="s-fine">Valores de lançamento. Pode parcelar em até 3x (entrada + 2). Contrato assinado pelos dois antes da entrada.</p>
    </div>`
  const $ = (id: string) => document.getElementById(id)!

  const tweens = new Map<string, number>()
  const animaNum = (id: string, para: number, fmt: (n: number) => string) => {
    const n = $(id)
    const de = Number(n.dataset.v ?? para)
    n.dataset.v = String(para)
    cancelAnimationFrame(tweens.get(id) ?? 0)
    if (reduce || de === para) return void (n.textContent = fmt(para))
    const t0 = performance.now()
    const dur = 450
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / dur)
      const e = 1 - Math.pow(1 - k, 4)
      n.textContent = fmt(Math.round(de + (para - de) * e))
      if (k < 1) tweens.set(id, requestAnimationFrame(passo))
    }
    tweens.set(id, requestAnimationFrame(passo))
  }

  const mensagem = (r: ReturnType<typeof calcular>) => {
    const L: string[] = ['Oi, Cassiano! Montei meu orçamento no seu site:', '']
    L.push(`Site: ${r.pac.nome} (${r.pac.aPartirDe ? 'a partir de ' : ''}${brl(r.pac.preco)})`)
    if (r.extras.length) L.push('Adicionais: ' + r.extras.map((a) => `${a.nome} (${brl(a.preco)})`).join(', '))
    if (estado.urgente) L.push(`Urgência: sim, entrega em metade do prazo (+30%: ${brl(r.acrescimo)})`)
    L.push(`Total do site: ${brl(r.total)}${r.pac.aPartirDe ? ' (a partir de)' : ''}`)
    L.push(`Entrada de 50%: ${brl(r.entrada)}`)
    L.push(`Restante na entrega: ${brl(r.restante)}`)
    L.push(r.manut.preco ? `Manutenção: ${r.manut.nome}, ${brl(r.manut.preco)}/mês` : 'Manutenção: não quero por enquanto')
    L.push(`Valor do 1º ano: ${brl(r.ano)}`)
    L.push(`Prazo estimado: ${r.prazo}`, '', 'Podemos conversar para fechar?')
    return L.join('\n')
  }

  let primeiro = true
  const render = () => {
    const r = calcular(estado)
    /* visibilidade dos adicionais */
    l2.querySelectorAll<HTMLElement>('.opt').forEach((o) => {
      const a = ADICIONAIS.find((x) => x.id === o.dataset.id)!
      const some = a.jaInclui?.includes(estado.pacote) || (a.soEm && !a.soEm.includes(estado.pacote))
      o.hidden = !!some
    })
    /* estado dos controles */
    form.querySelectorAll<HTMLInputElement>('input').forEach((i) => {
      i.checked = i.name === 'pacote' ? i.value === estado.pacote : i.name === 'manut' ? i.value === estado.manut : i.name === 'urgente' ? estado.urgente : estado.extras.has(i.value)
      i.closest('.opt')!.classList.toggle('is-on', i.checked)
    })
    animaNum('s-total', r.total, (n) => brl(n) + (r.pac.aPartirDe ? '*' : ''))
    animaNum('m-total', r.total, (n) => brl(n) + (r.pac.aPartirDe ? '*' : ''))
    animaNum('s-entrada', r.entrada, brl)
    animaNum('s-resto', r.restante, brl)
    animaNum('s-ano', r.ano, brl)
    $('s-manut').textContent = r.manut.preco ? brl(r.manut.preco) + '/mês' : 'sem'
    $('s-manut-l').textContent = r.manut.preco ? `Manutenção ${r.manut.nome}` : 'Manutenção'
    $('s-ano-d').textContent = r.manut.preco ? `(site + 12 meses de manutenção)` : '(só o site)'
    $('s-prazo').innerHTML = `Prazo estimado: <b>${r.prazo}</b>${estado.urgente ? ' (com urgência)' : ''}`
    const itens = [`<li><span>${r.pac.nome}</span><b>${brl(r.pac.preco)}</b></li>`, ...r.extras.map((a) => `<li><span>${a.nome}</span><b>${brl(a.preco)}</b></li>`)]
    if (r.acrescimo) itens.push(`<li class="is-up"><span>Urgência (+30%)</span><b>${brl(r.acrescimo)}</b></li>`)
    const lista = $('s-list')
    const antes = lista.children.length
    lista.innerHTML = itens.join('')
    if (!reduce && !primeiro) [...lista.children].slice(Math.max(0, antes - 1)).forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350, delay: i * 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }))
    ;($('s-barra') as HTMLElement).style.transform = `scaleX(${r.total ? r.entrada / r.total : 0.5})`
    $('s-fine').textContent = r.pac.aPartirDe
      ? '* Reforma é "a partir de": o valor final depende do site atual, e eu confirmo antes de você pagar. Entrada de 50%, contrato assinado pelos dois.'
      : 'Valores de lançamento. Pode parcelar em até 3x (entrada + 2). Contrato assinado pelos dois antes da entrada.'
    ;($('s-wa') as HTMLAnchorElement).href = `https://wa.me/${WA_NUMERO}?text=${encodeURIComponent(mensagem(r))}`
    primeiro = false
  }

  form.addEventListener('change', (ev) => {
    const i = ev.target as HTMLInputElement
    if (i.name === 'pacote') {
      estado.pacote = i.value as PacoteId
      if (!manutTocada) estado.manut = PACOTES.find((p) => p.id === estado.pacote)!.manutSugerida
    } else if (i.name === 'manut') {
      estado.manut = i.value as ManutId
      manutTocada = true
    } else if (i.name === 'urgente') estado.urgente = i.checked
    else if (i.checked) estado.extras.add(i.value)
    else estado.extras.delete(i.value)
    render()
  })
  form.addEventListener('submit', (e) => e.preventDefault())
  render()

  /* link vindo pronto (atendente, WhatsApp, Instagram): leva direto ao simulador */
  if (link) {
    const alvo = document.getElementById('orcamento')
    addEventListener('load', () => setTimeout(() => alvo?.scrollIntoView(), 300), { once: true })
  }
}

/* mesmo cálculo exposto para conferência no console: window.__calc({pacote:'agendamento',extras:['seo'],urgente:false,manut:'completa'}) */
;(window as unknown as { __calc: (e: Omit<Estado, 'extras'> & { extras: string[] }) => ReturnType<typeof calcular> }).__calc = (e) => calcular({ ...e, extras: new Set(e.extras) })
