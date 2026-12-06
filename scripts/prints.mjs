import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
const sites = [
  ['burger', 'https://burger.cassianjo.com.br/'],
  ['clinica', process.env.CLINICA_URL || 'https://clinica.cassianjo.com.br/'],
]
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const [name, url] of sites) {
  const p = await b.newPage()
  await p.setViewport({ width: 1280, height: 800 })
  try {
    const r = await p.goto(url, { waitUntil: 'load', timeout: 45000 })
    if (!r || r.status() >= 400) throw new Error('status ' + r?.status())
    await new Promise(r => setTimeout(r, 6000))
    const buf = await p.screenshot()
    await sharp(buf).webp({ quality: 80 }).toFile(`public/img/${name}-home.webp`)
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
    await p.goto(url, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 3500))
    await sharp(await p.screenshot()).resize(420).webp({ quality: 80 }).toFile(`public/img/${name}-phone.webp`)
    console.log('ok', name)
  } catch (e) { console.log('falhou', name, String(e).slice(0, 100)) }
  await p.close()
}
await b.close()
