import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const wait = (ms) => new Promise(r => setTimeout(r, ms))
for (const w of [390, 768, 1440]) {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: w < 600 ? 844 : w < 1000 ? 1024 : 900, isMobile: w < 600, hasTouch: w < 600 })
  const errs = []
  p.on('console', m => m.type() === 'error' && errs.push(m.text()))
  p.on('pageerror', e => errs.push(String(e)))
  await p.goto('http://localhost:5301/', { waitUntil: 'load' })
  await wait(2500)
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 350) { await p.evaluate(y => scrollTo(0, y), y); await wait(130) }
  await wait(1500)
  await p.evaluate(() => scrollTo(0, 0)); await wait(600)
  await p.screenshot({ path: `shots/v2/full-${w}.png`, fullPage: true })
  const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
  console.log(w, 'overflowX', o.sw > o.cw, o, 'errors', errs)
  if (w === 390) {
    // simulador no celular: tocar pacote agendamento + SEO + manut completa
    await p.evaluate(() => document.getElementById('orcamento').scrollIntoView()); await wait(800)
    await p.tap('label[data-id="agendamento"]'); await wait(300)
    await p.tap('label[data-id="seo"]'); await wait(300)
    await p.tap('label[data-id="completa"]'); await wait(900)
    console.log('total', await p.$eval('#s-total', e => e.textContent), 'ano', await p.$eval('#s-ano', e => e.textContent), await p.$eval('#s-wa', e => decodeURIComponent(e.href).slice(0, 400)))
    await p.screenshot({ path: 'shots/v2/sim-390.png' })
    await p.evaluate(() => document.getElementById('sim-sum').scrollIntoView()); await wait(600)
    await p.screenshot({ path: 'shots/v2/sim-resumo-390.png' })
    const c = await p.evaluate(() => [{pacote:'agendamento',extras:['seo'],urgente:false,manut:'completa'},{pacote:'catalogo',extras:['dominio-email'],urgente:false,manut:'padrao'},{pacote:'landing',extras:['seo','metricas'],urgente:true,manut:'basica'}].map(e => { const r = window.__calc(e); return [r.total, r.entrada, r.restante, r.manut.preco, r.ano, r.prazo] }))
    console.log(JSON.stringify(c))
    await p.goto('http://localhost:5301/?plano=agendamento&manut=basica&extras=seo&urgente=1', { waitUntil: 'load' }); await wait(1500)
    console.log('deeplink', await p.$eval('#s-total', e => e.textContent), await p.$eval('#s-manut', e => e.textContent))
  }
  await p.close()
}
await b.close()
