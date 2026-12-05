import puppeteer from 'puppeteer-core'
const widths = process.argv.slice(2).map(Number)
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
for (const w of widths) {
  const p = await b.newPage()
  await p.setViewport({ width: w, height: w < 600 ? 844 : w < 1000 ? 1024 : 900, deviceScaleFactor: 1, isMobile: w < 600, hasTouch: w < 600 })
  const errs = []
  p.on('console', m => m.type() === 'error' && errs.push(m.text()))
  p.on('pageerror', e => errs.push(String(e)))
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' })
  await new Promise(r => setTimeout(r, 2500))
  await p.screenshot({ path: `shots/hero-${w}.png` })
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 400) { await p.evaluate(y => scrollTo(0, y), y); await new Promise(r => setTimeout(r, 120)) }
  await new Promise(r => setTimeout(r, 1200))
  await p.evaluate(() => scrollTo(0, 0)); await new Promise(r => setTimeout(r, 600))
  await p.screenshot({ path: `shots/full-${w}.png`, fullPage: true })
  const o = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
  console.log(w, 'H', H, 'overflowX', o.sw > o.cw, o, 'errors', errs)
  await p.close()
}
await b.close()
