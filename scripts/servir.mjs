// Serve uma pasta com os cabeçalhos do vercel.json (CSP real) e o 404.html: node scripts/servir.mjs [pasta] [porta]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const dir = path.resolve(process.argv[2] ?? 'dist'), porta = Number(process.argv[3] ?? 5310)
const cfg = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' }
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  let f = path.join(dir, u), st = 200
  if (!f.startsWith(dir)) f = dir + '/404.html'
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f)) { f = path.join(dir, '404.html'); st = 404 }
  for (const h of cfg.headers) if (new RegExp('^' + h.source + '$').test(u)) for (const x of h.headers) r.setHeader(x.key, x.value.replace('; upgrade-insecure-requests', ''))
  if (!fs.existsSync(f)) return r.writeHead(404).end()
  r.writeHead(st, { 'content-type': tipos[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r)
}).listen(porta, '127.0.0.1', () => console.log('http://localhost:' + porta))
