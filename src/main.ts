import './style.css'
import { iniciarEnvio } from './enviar'
import { iniciarMetrica, registrar } from './metrica'
import { iniciarSimulador } from './orcamento'
import { carnavalAtivo, promoAtiva } from './precos'

/* o HTML sai com a promoção; aqui fica só o que vale hoje (antes do movimento, que mede os blocos) */
if (promoAtiva()) document.querySelectorAll('[data-lanc]').forEach((n) => n.remove())
else {
  document.querySelectorAll('[data-promo]').forEach((n) => n.remove())
  document.querySelectorAll<HTMLElement>('[data-lanc]').forEach((n) => (n.hidden = false))
}
if (!carnavalAtivo()) document.querySelectorAll('[data-carnaval]').forEach((n) => n.remove())

iniciarSimulador()
iniciarEnvio({ abrir: () => registrar('abrir_whatsapp'), copiar: () => registrar('copiar_mensagem') })
iniciarMetrica()

const root = document.documentElement
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

/* imagens dos modelos (se o arquivo ainda nao existe, fica o placeholder) */
document.querySelectorAll<HTMLElement>('[data-burger-slot],[data-slot]').forEach((slot) => {
  if (!slot.dataset.src) return
  const img = new Image()
  img.alt = slot.dataset.alt ?? 'Modelo de site'
  img.decoding = 'async'
  img.onload = () => slot.appendChild(img)
  img.src = slot.dataset.src
})

/* topo e botao fixo */
const top = document.getElementById('top')!
const fab = document.querySelector('.fab')
const orc = document.getElementById('orcamento')
const mini = document.getElementById('sim-mini')
const envio = document.getElementById('enviar')
const onScroll = () => {
  const y = scrollY
  top.classList.toggle('is-stuck', y > 24)
  const r = orc?.getBoundingClientRect()
  const noSim = !!r && r.top < innerHeight && r.bottom > innerHeight * 0.4
  const e = envio?.getBoundingClientRect()
  /* o botao fixo ocupa a faixa de baixo: some enquanto ela for da secao de envio */
  const noEnvio = !!e && e.top < innerHeight && e.bottom > innerHeight - 100
  const sr = document.getElementById('sim-sum')?.getBoundingClientRect()
  const fr = document.getElementById('sim-form')?.getBoundingClientRect()
  const comMini = !!sr && !!fr && fr.top < innerHeight * 0.5 && fr.bottom > innerHeight * 0.3 && sr.top > innerHeight * 0.7
  mini?.classList.toggle('is-on', comMini)
  fab?.classList.toggle('is-on', y > innerHeight * 0.7 && !noSim && !noEnvio && !comMini)
}
addEventListener('scroll', onScroll, { passive: true })
onScroll()

/* mockup do hero: troca entre os projetos */
const slides = [...document.querySelectorAll<HTMLElement>('.slide')]
const dots = [...document.querySelectorAll<HTMLElement>('.dots i')]
const url = document.querySelector<HTMLElement>('[data-url]')
let cur = 0
let timer = 0
const show = (n: number) => {
  const prev = cur
  cur = (n + slides.length) % slides.length
  if (cur === prev) return
  slides.forEach((s, i) => {
    s.classList.toggle('is-prev', i === prev)
    s.classList.toggle('is-on', i === cur)
    s.classList.toggle('wipe', i === cur)
  })
  slides[cur].addEventListener('animationend', (e) => e.animationName === 'wipe' && slides[prev].classList.remove('is-prev'), { once: true })
  dots.forEach((d, i) => d.classList.toggle('is-on', i === cur))
  if (url) url.textContent = slides[cur].dataset.urlText ?? ''
}
const play = () => {
  clearInterval(timer)
  if (!reduce) timer = window.setInterval(() => show(cur + 1), 4800)
}
dots.forEach((d, i) =>
  d.addEventListener('click', () => {
    show(i)
    play()
  }),
)
const stage = document.querySelector('.stage')
stage?.addEventListener('pointerenter', () => clearInterval(timer))
stage?.addEventListener('pointerleave', play)
document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : play()))
play()

/* movimento pesado so quando permitido; carregado em arquivo separado para manter o JS inicial pequeno */
if (!reduce) {
  root.classList.add('anim')
  import('./motion').catch(() => root.classList.add('no-motion'))
}
