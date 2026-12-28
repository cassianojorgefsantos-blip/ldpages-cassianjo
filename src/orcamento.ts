import { brl, calcular, extraVale, lerLink, type Estado, type Resultado } from './calculo.ts'
import { ADICIONAIS, DADOS, MANUTENCAO, PACOTES, PROMO, precoDe, promoAtiva, type ManutId, type PacoteId } from './precos.ts'

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

const estado: Estado = { pacote: 'catalogo', extras: new Set(), dados: new Set(), urgente: false, manut: 'padrao' }
const ouvintes: ((e: Estado) => void)[] = []

/** Chama `f` agora e a cada mudança do orçamento. */
export function aoMudar(f: (e: Estado) => void) {
  ouvintes.push(f)
  f(estado)
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, texto?: string) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (texto !== undefined) n.textContent = texto
  return n
}

/** Preço vigente; na promoção, com o de lançamento riscado e a frase inteira para o leitor de tela. */
function preco(cls: string | undefined, por: number, de: number, antes = '', depois = '', tag: 'span' | 'b' = 'span') {
  const n = el(tag, cls)
  if (de <= por) {
    n.textContent = antes + brl(por) + depois
    return n
  }
  const visual = el('span')
  visual.setAttribute('aria-hidden', 'true')
  visual.append(el('s', undefined, brl(de)), ` ${antes}${brl(por)}${depois}`)
  n.append(el('span', 'sr', antes === 'a partir de ' ? `${antes}${brl(por)}, antes ${brl(de)}` : `${antes}de ${brl(de)} por ${brl(por)}${depois}`), visual)
  return n
}

/** Número que gira: cada dígito é uma coluna 0-9 que rola até o valor. Alinhado pela direita para os dígitos se manterem. */
function odometro(alvo: HTMLElement) {
  const texto = el('span', 'sr')
  const visual = el('span', 'odo')
  visual.setAttribute('aria-hidden', 'true')
  alvo.replaceChildren(texto, visual)
  return (valor: string) => {
    texto.textContent = valor
    const chars = [...valor]
    while (visual.children.length > chars.length) visual.firstElementChild!.remove()
    for (let i = 0; i < chars.length; i++) {
      const c = chars[chars.length - 1 - i]
      const digito = c >= '0' && c <= '9'
      let n = visual.children[visual.children.length - 1 - i] as HTMLElement | undefined
      if (!n || n.classList.contains('odo__col') !== digito) {
        const novo = el('span', digito ? 'odo__col' : 'odo__fixo')
        if (digito) novo.innerHTML /* molde fixo */ = `<span class="odo__tira">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<span>${d}</span>`).join('')}</span>`
        if (n) n.replaceWith(novo)
        else visual.prepend(novo)
        n = novo
        if (digito) void n.offsetWidth /* parte do zero e rola */
      }
      if (digito) (n.firstElementChild as HTMLElement).style.transform = `translateY(${-10 * Number(c)}%)`
      else n.textContent = c
    }
  }
}

export function iniciarSimulador() {
  const form = document.getElementById('sim-form') as HTMLFormElement | null
  const sum = document.getElementById('sim-sum')
  if (!form || !sum) return

  const link = lerLink(location.search, location.hash)
  Object.assign(estado, link)
  let manutTocada = !!link?.manut

  /* ---------- formulario ---------- */
  const grupo = (titulo: string, dica?: string) => {
    const f = el('fieldset', 'sim__group')
    const legenda = el('legend', 'sim__legend')
    legenda.append(el('span', 'sim__n'), titulo)
    if (dica) legenda.append(el('small', undefined, dica))
    f.append(legenda)
    form.append(f)
    return f
  }
  const card = (type: 'radio' | 'checkbox', name: string, id: string, titulo: string, resumo: string, valor: string | HTMLElement) => {
    const l = el('label', 'opt')
    l.dataset.id = id
    const input = el('input')
    input.setAttribute('type', type)
    input.setAttribute('name', name)
    input.setAttribute('value', id)
    const caixa = el('span', 'opt__box')
    caixa.setAttribute('aria-hidden', 'true')
    const txt = el('span', 'opt__txt')
    txt.append(el('b', undefined, titulo), el('small', undefined, resumo))
    l.append(input, caixa, txt, typeof valor === 'string' ? el('span', 'opt__price', valor) : valor)
    return l
  }

  const g1 = grupo('Que tipo de site você precisa?')
  const l1 = el('div', 'opts opts--pk')
  PACOTES.forEach((p) => l1.append(card('radio', 'pacote', p.id, p.nome, p.resumo, preco('opt__price', precoDe(p), p.preco, p.aPartirDe ? 'a partir de ' : ''))))
  g1.append(l1)

  const g2 = grupo('Quer somar algo ao site?', 'Adicionais, mesmo preço para todos')
  const l2 = el('div', 'opts opts--ad')
  ADICIONAIS.forEach((a) => l2.append(card('checkbox', 'extra', a.id, a.nome, a.resumo, '+ ' + brl(a.preco))))
  g2.append(l2)
  g2.append(el('p', 'sim__hint', 'O que já vem no pacote escolhido não aparece nesta lista.'))

  const g3 = grupo('Precisa de planilha ou dashboard?', 'Preço de projeto, sem site também vale')
  const l3 = el('div', 'opts opts--da')
  DADOS.forEach((d) => l3.append(card('checkbox', 'dado', d.id, d.nome, d.resumo, preco('opt__price', precoDe(d), d.preco, d.mensal ? '' : '+ ', d.mensal ? '/mês' : ''))))
  g3.append(l3)

  const g4 = grupo('Precisa para quando?')
  const l4 = el('div', 'opts')
  l4.append(card('checkbox', 'urgente', 'urgente', 'Urgência: na metade do prazo', 'Eu priorizo o seu projeto e entrego em metade do tempo', '+ 30%'))
  g4.append(l4)

  const g5 = grupo('Quer que eu cuide do site depois?', 'Mensalidade, mínimo de 6 meses')
  const l5 = el('div', 'opts opts--mn')
  MANUTENCAO.forEach((m) => l5.append(card('radio', 'manut', m.id, m.nome, m.resumo, m.preco ? brl(m.preco) + '/mês' : 'R$ 0')))
  g5.append(l5)

  const grupos = [g1, g2, g3, g4, g5]

  /* ---------- resumo ---------- */
  sum.innerHTML = `
    <div class="sum__in">
      <p class="sum__k">Seu orçamento</p>
      <p class="sum__total" aria-live="polite" aria-atomic="true"><small>Total do projeto</small><span class="sum__de" id="s-de" hidden></span><b id="s-total"></b></p>
      <p class="sum__vazio" id="s-vazio" role="status" hidden>Escolha ao menos um item para ver o valor.</p>
      <div class="sum__det" id="s-det">
        <p class="sum__prazo">Prazo estimado: <b id="s-prazo"></b><span id="s-urg"></span></p>
        <ul class="sum__list" id="s-list"></ul>
        <div class="sum__pay">
          <div class="sum__bar" id="s-pbar" aria-hidden="true"><i id="s-barra"></i></div>
          <div class="sum__row" id="s-l-entrada"><span>Entrada (50%), para começar</span><b id="s-entrada"></b></div>
          <div class="sum__row" id="s-l-resto"><span>Restante (50%), na entrega</span><b id="s-resto"></b></div>
          <div class="sum__row sum__row--m" id="s-l-manut"><span id="s-manut-n">Manutenção</span><b id="s-manut"></b></div>
          <div class="sum__row sum__row--m" id="s-l-plan"><span>Manutenção da planilha</span><b id="s-plan"></b></div>
          <div class="sum__row sum__row--y"><span>Valor do 1º ano <small id="s-ano-d"></small></span><b id="s-ano"></b></div>
        </div>
        <a class="btn btn--xl sum__cta" href="#enviar"><span>Enviar este orçamento</span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      </div>
      <p class="sum__fine" id="s-fine"></p>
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
    const passo = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 450))
      n.textContent = fmt(Math.round(de + (para - de) * (1 - Math.pow(1 - k, 4))))
      if (k < 1) tweens.set(id, requestAnimationFrame(passo))
    }
    tweens.set(id, requestAnimationFrame(passo))
  }

  const total = odometro($('s-total'))
  const linha = (nome: string, por: number, de = por, cls?: string) => {
    const li = el('li', cls)
    li.append(el('span', undefined, nome), preco(undefined, por, de, '', '', 'b'))
    return li
  }

  const resumo = (r: Resultado) => {
    const semSite = estado.pacote === 'nenhum'
    const mark = r.pac.aPartirDe ? '*' : ''
    ;($('s-total').parentElement as HTMLElement).classList.toggle('is-vazio', r.vazio)
    $('s-vazio').hidden = !r.vazio
    $('s-det').hidden = r.vazio
    total(brl(r.total) + mark)
    for (const id of ['s-de', 'm-de']) {
      const n = $(id)
      n.hidden = !r.promo || r.vazio
      const risco = el('s', undefined, brl(r.totalDe))
      risco.setAttribute('aria-hidden', 'true')
      n.replaceChildren(el('span', 'sr', `de ${brl(r.totalDe)} por`), risco)
    }
    const mini = $('m-total')
    mini.parentElement!.classList.toggle('is-vazio', r.vazio)
    if (r.vazio) {
      cancelAnimationFrame(tweens.get('m-total') ?? 0)
      delete mini.dataset.v
      mini.textContent = 'Escolha um item'
    } else animaNum('m-total', r.total, (n) => brl(n) + mark)
    animaNum('s-entrada', r.entrada, brl)
    animaNum('s-resto', r.restante, brl)
    animaNum('s-ano', r.ano, brl)
    for (const id of ['s-pbar', 's-l-entrada', 's-l-resto']) $(id).hidden = !r.total
    $('s-l-manut').hidden = semSite
    $('s-manut').textContent = r.manut.preco ? brl(r.manut.preco) + '/mês' : 'sem'
    $('s-manut-n').textContent = r.manut.preco ? `Manutenção do site: ${r.manut.nome}` : 'Manutenção do site'
    $('s-l-plan').hidden = !r.dadosMensais.length
    $('s-plan').textContent = brl(r.dadosMensais.reduce((s, d) => s + d.preco, 0)) + '/mês'
    $('s-ano-d').textContent = r.mensal ? '(projeto + 12 meses de manutenção)' : '(só o projeto)'
    $('s-prazo').textContent = r.prazo
    $('s-urg').textContent = estado.urgente && r.total ? ' (com urgência)' : ''
    ;($('s-barra') as HTMLElement).style.transform = `scaleX(${r.total ? r.entrada / r.total : 0.5})`
    const oferta = promoAtiva()
      ? `${PROMO.nome} até ${PROMO.ate}: o valor riscado é o de lançamento. Manutenção, adicionais e manutenção da planilha não têm desconto. `
      : ''
    $('s-fine').textContent = r.pac.aPartirDe
      ? `* Reforma é "a partir de": o valor final depende do site atual, e eu confirmo antes de você pagar. ${oferta}Entrada de 50%, contrato assinado pelos dois.`
      : `${oferta || 'Valores de lançamento. '}Pode parcelar em até 3x (entrada + 2). Contrato assinado pelos dois antes da entrada.`
  }

  let primeiro = true
  const render = () => {
    const r = calcular(estado)
    const semSite = estado.pacote === 'nenhum'
    g2.hidden = g5.hidden = semSite
    grupos.filter((g) => !g.hidden).forEach((g, i) => (g.querySelector('.sim__n')!.textContent = String(i + 1)))
    l2.querySelectorAll<HTMLElement>('.opt').forEach((o) => (o.hidden = !extraVale(o.dataset.id!, estado.pacote)))
    form.querySelectorAll<HTMLInputElement>('input').forEach((i) => {
      i.checked =
        i.name === 'pacote' ? i.value === estado.pacote
        : i.name === 'manut' ? i.value === estado.manut
        : i.name === 'urgente' ? estado.urgente
        : (i.name === 'dado' ? estado.dados : estado.extras).has(i.value)
      i.closest('.opt')!.classList.toggle('is-on', i.checked)
    })

    const lista = $('s-list')
    const antes = new Set([...lista.children].map((li) => li.firstElementChild!.textContent))
    lista.replaceChildren(
      ...(semSite ? [] : [linha(r.pac.nome, r.pac.preco, r.pac.de)]),
      ...r.extras.map((a) => linha(a.nome, a.preco, a.de)),
      ...r.dados.map((d) => linha(d.nome, d.preco, d.de)),
      ...(r.acrescimo ? [linha('Urgência (+30%)', r.acrescimo, r.acrescimo, 'is-up')] : []),
    )
    if (!reduce && !primeiro)
      [...lista.children]
        .filter((li) => !antes.has(li.firstElementChild!.textContent))
        .forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350, delay: i * 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }))

    resumo(r)
    ouvintes.forEach((f) => f(estado))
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
    else {
      const set = i.name === 'dado' ? estado.dados : estado.extras
      if (i.checked) set.add(i.value)
      else set.delete(i.value)
    }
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
