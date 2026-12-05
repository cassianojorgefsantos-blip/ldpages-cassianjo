import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const p = await b.newPage(); await p.setViewport({ width: 1200, height: 630 })
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' })
await new Promise(r => setTimeout(r, 2800))
const buf = await p.screenshot()
await sharp(buf).jpeg({ quality: 84 }).toFile('public/share.jpg')
await b.close()
