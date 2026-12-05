import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 })
// congela os temporizadores do carrossel (4800 ms e 1000 ms) para fotografar instantes exatos
await p.evaluateOnNewDocument(() => { const st = window.setTimeout, si = window.setInterval; window.setTimeout = (f, d, ...a) => (st(f, d, ...a)); window.setInterval = (f, d, ...a) => (d === 4800 ? 0 : si(f, d, ...a)) })
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' })
await new Promise(r => setTimeout(r, 2500))
const box = await (await p.$('.laptop')).boundingBox()
// dispara a troca para o slide da hamburgueria, pausando as animacoes para capturar instantes exatos
await p.evaluate(() => document.querySelectorAll('.dots i')[2].click())
await p.evaluate(() => document.getAnimations().forEach(a => a.animationName === 'wipe' && a.pause()))
const anims = () => p.evaluate(t => document.getAnimations().filter(a => a.animationName === 'wipe').forEach(a => { a.pause(); a.currentTime = t }), 0)
for (const [i, t] of [[1, 150], [2, 450], [3, 800]]) {
  await p.evaluate(t => document.getAnimations().filter(a => a.animationName === 'wipe').forEach(a => { a.pause(); a.currentTime = t }), t)
  await p.screenshot({ path: `shots/transicao-${i}.png`, clip: box })
}
await b.close()
