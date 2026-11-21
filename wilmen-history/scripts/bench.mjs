import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import fs from 'node:fs'
const project = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const server = await createServer({ server: { port: 5198 }, logLevel: 'error', root: '/home/user/short-movie-maker/wilmen-history' }); await server.listen()
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] })
const page = await browser.newPage(); await page.goto('http://127.0.0.1:5198/render.html'); await page.waitForFunction(() => window.whRender)
await page.evaluate(([p]) => window.whRender.load(p, 1080, 1920, 1), [project])
for (const t of [1, 1.1, 1.2, 12, 12.1, 12.2, 30, 30.1, 30.2]) console.log(t, JSON.stringify(await page.evaluate(t => window.whRender.bench(t), t)))
await browser.close(); await server.close()
