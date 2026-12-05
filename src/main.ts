import './style.css'

// Quando a imagem demo-burger.jpg for colocada em public/img/, trocar para true.
const BURGER_IMG_READY = true

const root = document.documentElement
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

/* imagem da demo (placeholder elegante enquanto nao existe) */
if (BURGER_IMG_READY) {
  document.querySelectorAll<HTMLElement>('[data-burger-slot]').forEach((slot) => {
    if (!slot.dataset.src) return
    const img = new Image()
    img.alt = 'Demo de hamburgueria com cardápio online'
    img.decoding = 'async'
    img.onload = () => slot.appendChild(img)
    img.src = slot.dataset.src
  })
}

/* topo e botao fixo */
const top = document.getElementById('top')!
const fab = document.querySelector('.fab')
const onScroll = () => {
  const y = scrollY
  top.classList.toggle('is-stuck', y > 24)
  fab?.classList.toggle('is-on', y > innerHeight * 0.7)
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
