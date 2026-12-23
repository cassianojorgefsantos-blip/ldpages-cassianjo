import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText)
const root = document.documentElement
const $ = <T extends Element = HTMLElement>(s: string, c: ParentNode = document) => [...c.querySelectorAll<T>(s)]
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches

/* rolagem suave */
const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 })
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((t) => lenis.raf(t * 1000))
gsap.ticker.lagSmoothing(0)
$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href')!
    const el = id.length > 1 ? document.querySelector<HTMLElement>(id) : null
    if (id === '#') {
      e.preventDefault()
      lenis.scrollTo(0)
    } else if (el) {
      e.preventDefault()
      /* destino pela rolagem real da janela: o valor interno do Lenis pode estar atrasado */
      const head = document.getElementById('top')?.offsetHeight ?? 70
      const y = el.getBoundingClientRect().top + scrollY - head - 16
      lenis.scrollTo(scrollY, { immediate: true, force: true })
      lenis.scrollTo(y)
    }
  }),
)

const start = () => {
  /* hero: titulo em linhas com mascara, depois o resto em cascata */
  const h1 = document.querySelector<HTMLElement>('[data-split]')!
  const split = SplitText.create(h1, { type: 'lines,words', mask: 'lines', autoSplit: true })
  gsap.set(h1, { opacity: 1 })
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
  tl.from('.top', { yPercent: -100, opacity: 0, duration: 0.8 }, 0)
    .to('.eyebrow', { opacity: 1, y: 0, duration: 0.7 }, 0.1)
    .from(split.words, { yPercent: 115, rotate: 3, duration: 1.1, stagger: 0.055 }, 0.15)
    .to('.hero__copy [data-hero]:not(.eyebrow)', { opacity: 1, y: 0, duration: 0.9, stagger: 0.12 }, 0.65)
    .to('.stage', { opacity: 1, y: 0, scale: 1, duration: 1.4 }, 0.35)
    .from('.chip', { scale: 0.6, opacity: 0, duration: 0.8, ease: 'back.out(1.8)', stagger: 0.15 }, 1.1)
    .from('.phone', { yPercent: 25, opacity: 0, duration: 1.1 }, 0.8)

  /* parallax leve do mockup */
  $('[data-parallax]').forEach((el) => {
    const f = parseFloat(el.dataset.parallax!)
    gsap.to(el, { y: f * -500, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
  })

  /* revelacoes em lote, em cascata */
  gsap.set('[data-reveal]', { willChange: 'transform,opacity' })
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => {
      els.forEach((e) => e.classList.add('is-in'))
      gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.09, overwrite: true, onComplete: () => void gsap.set(els, { clearProps: 'willChange' }) }) 
    },
  })

  /* titulos de secao: palavras sobem */
  $('.h2').forEach((h) => {
    const s = SplitText.create(h, { type: 'words', mask: 'words' })
    gsap.set(h, { opacity: 1, y: 0 })
    gsap.from(s.words, { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: h, start: 'top 88%', once: true } })
  })

  /* fechamento grande */
  const close = document.querySelector<HTMLElement>('[data-split-close]')
  if (close) {
    const s = SplitText.create(close, { type: 'words', mask: 'words' })
    gsap.from(s.words, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: close, start: 'top 85%', once: true } })
    gsap.from('.btn--mega', { scale: 0.85, opacity: 0, duration: 1, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.btn--mega', start: 'top 92%', once: true } })
  }

  /* linha dos passos desenhada na rolagem */
  const steps = document.querySelector<HTMLElement>('.steps')
  if (steps) {
    const items = $('.step', steps)
    const line = document.querySelector<HTMLElement>('.steps__line')!
    ScrollTrigger.create({
      trigger: steps,
      start: 'top 75%',
      end: 'bottom 60%',
      scrub: 0.4,
      onUpdate: (self) => {
        line.style.setProperty('--p', String(self.progress))
        items.forEach((it, i) => it.classList.toggle('is-on', self.progress >= (i + 0.2) / items.length))
      },
    })
    line.style.setProperty('--p', '0')
    items.forEach((it) => gsap.from(it, { opacity: 0, y: 30, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: it, start: 'top 88%', once: true } }))
  }

  if (fine) interactions()
  ScrollTrigger.refresh()
}

function interactions() {
  /* cursor */
  const cur = document.querySelector<HTMLElement>('.cursor')!
  cur.classList.add('is-on', 'is-hidden')
  const cx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' })
  const cy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' })
  addEventListener('pointermove', (e) => {
    cur.classList.remove('is-hidden')
    cx(e.clientX)
    cy(e.clientY)
  })
  document.addEventListener('pointerleave', () => cur.classList.add('is-hidden'))
  document.addEventListener('pointerover', (e) => cur.classList.toggle('is-link', !!(e.target as Element).closest('a,summary,button')))

  /* botoes magneticos */
  $('[data-magnet]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' })
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' })
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      x((e.clientX - (r.left + r.width / 2)) * 0.28)
      y((e.clientY - (r.top + r.height / 2)) * 0.4)
    })
    el.addEventListener('pointerleave', () => {
      x(0)
      y(0)
    })
  })

  /* tilt 3D nos prints dos projetos */
  $('[data-tilt]').forEach((el) => {
    gsap.set(el, { transformPerspective: 900 })
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3' })
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 9)
      rx(-((e.clientY - r.top) / r.height - 0.5) * 9)
    })
    el.addEventListener('pointerleave', () => {
      rx(0)
      ry(0)
    })
  })
}

if (document.fonts?.ready) document.fonts.ready.then(start)
else start()
addEventListener('load', () => ScrollTrigger.refresh())
/* o simulador muda de altura (grupos que somem): recalcula os gatilhos das secoes de baixo */
let espera = 0
const sim = document.getElementById('sim')
if (sim)
  new ResizeObserver(() => {
    clearTimeout(espera)
    espera = window.setTimeout(() => ScrollTrigger.refresh(), 200)
  }).observe(sim)
root.classList.add('motion-ready')
