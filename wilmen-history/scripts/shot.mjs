// Uso: node scripts/shot.mjs proyecto.json t1,t2,... salidaPrefijo [ancho]
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import fs from 'node:fs'

const [,, projFile, times, prefix, widthArg] = process.argv
const project = JSON.parse(fs.readFileSync(projFile, 'utf8'))
const width = Number(widthArg || 540), height = Math.round(width * 16 / 9)
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] })
const page = await browser.newPage()
page.on('console', m => console.log('[page]', m.text()))
page.on('pageerror', e => console.log('[pageerror]', e.message))
await page.goto('http://127.0.0.1:5199/render.html')
await page.waitForFunction(() => window.whRender)
const t0 = Date.now()
await page.evaluate(([p, w, h]) => window.whRender.load(p, w, h, w / 1080), [project, width, height])
console.log('load ms', Date.now() - t0)
for (const t of times.split(',').map(Number)) {
  const t1 = Date.now()
  const b64 = await page.evaluate(t => window.whRender.frame(t, 'jpeg', 0.92), t)
  fs.writeFileSync(`${prefix}_${t}.jpg`, Buffer.from(b64, 'base64'))
  console.log('frame', t, Date.now() - t1, 'ms')
}
await browser.close(); await server.close()
