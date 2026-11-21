// Prueba de interfaz de extremo a extremo con un navegador real contra el servidor en marcha.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
const BASE = process.env.BASE ?? 'http://127.0.0.1:8787'
const OUT = process.env.OUT ?? '/tmp/wh-ui'
fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
const step = async (name, fn) => { try { await fn(); console.log('✓', name) } catch (e) { console.log('✗', name, '-', e.message.split('\n')[0]); await page.screenshot({ path: `${OUT}/FAIL_${name.replace(/\W+/g, '_')}.png` }); process.exitCode = 1 } }

await page.addInitScript(() => {
  window.__plays = []
  const orig = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () { window.__plays.push(this.src); return orig.call(this) }
})
await page.goto(BASE)
await step('home', async () => { await page.getByText('Crear nuevo documental').first().waitFor(); await page.screenshot({ path: `${OUT}/01_home.png` }) })
await step('estado del sistema', async () => { await page.getByText(/FFmpeg \(H.264/).waitFor({ timeout: 5000 }) })
await step('nuevo documental', async () => {
  await page.getByRole('button', { name: /Crear nuevo documental/ }).first().click()
  await page.getByPlaceholder('¿Cómo era vivir en la antigua Roma?').fill('¿Cómo era vivir en la antigua Roma?')
  await page.screenshot({ path: `${OUT}/02_new.png` })
  await page.getByRole('button', { name: 'Generar documental' }).click()
  await page.locator('.scene').first().waitFor()
  const n = await page.locator('.scene').count()
  if (n < 6 || n > 8) throw new Error('escenas: ' + n)
})
await step('vista previa dibuja', async () => {
  await page.waitForTimeout(1500)
  const stats = await page.evaluate(() => { const c = document.querySelector('.phone canvas'); const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; let nz = 0; for (let i = 0; i < d.length; i += 400) if (d[i] + d[i + 1] + d[i + 2] > 30) nz++; return nz / (d.length / 400) })
  if (stats < 0.3) throw new Error('canvas casi negro: ' + stats)
  await page.screenshot({ path: `${OUT}/03_editor.png` })
})
await step('reproducir y pausar avanza el tiempo', async () => {
  const t0 = await page.locator('.time').innerText()
  await page.getByRole('button', { name: 'Reproducir' }).click(); await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Pausar' }).click()
  const t1 = await page.locator('.time').innerText()
  if (t0 === t1) throw new Error('el tiempo no avanzó ' + t0)
})
await step('editar narración y duración', async () => {
  await page.locator('.scene').nth(1).locator('.t').click()
  const ta = page.locator('textarea').first()
  await ta.fill('Texto editado por el usuario para comprobar el cambio. Segunda oración.')
  await page.waitForTimeout(300)
  const lines = await page.getByRole('button', { name: 'Subtítulos', exact: true }).click().then(() => page.locator('.cue').count())
  if (lines < 2) throw new Error('subtítulos no derivados: ' + lines)
  await page.getByRole('button', { name: 'Narración', exact: true }).click()
  await page.locator('input[type=range]').nth(0).fill('9')
})
await step('generar voz local real', async () => {
  await page.getByRole('button', { name: /Generar voz local|Regenerar voz/ }).click()
  await page.locator('audio').first().waitFor({ timeout: 20000 })
  const dur = await page.evaluate(() => new Promise(r => { const a = document.querySelector('audio'); if (a.readyState >= 1) r(a.duration); else a.onloadedmetadata = () => r(a.duration) }))
  if (!(dur > 2)) throw new Error('duración de audio ' + dur)
})
await step('generar voz de todas las escenas', async () => {
  await page.getByRole('button', { name: 'Generar voz de todas las escenas' }).click()
  await page.getByText('🔇 sin voz').first().waitFor({ state: 'detached', timeout: 60000 })
  await page.getByText(/todas las escenas tienen voz/).waitFor({ timeout: 5000 })
})
await step('la reproducción sincroniza narración y música reales', async () => {
  await page.locator('.scene').first().locator('.t').click()
  await page.evaluate(() => { window.__plays.length = 0 })
  await page.getByRole('button', { name: 'Reproducir' }).click(); await page.waitForTimeout(2500)
  const plays = await page.evaluate(() => window.__plays)
  await page.getByRole('button', { name: 'Pausar' }).click()
  if (!plays.some(u => u.includes('/media/tts_'))) throw new Error('no se reprodujo la narración: ' + JSON.stringify(plays))
  if (!plays.some(u => u.includes('/media/music_'))) throw new Error('no se reprodujo la música: ' + JSON.stringify(plays))
})
await step('visual: regenerar y cambiar cámara', async () => {
  await page.getByRole('button', { name: 'Visual', exact: true }).click()
  await page.getByRole('button', { name: /Regenerar escena/ }).click()
  await page.locator('select').filter({ hasText: 'Acercamiento' }).first().selectOption('pan-left')
  await page.screenshot({ path: `${OUT}/04_visual.png` })
})
await step('audio: música y efectos', async () => {
  await page.getByRole('button', { name: 'Audio', exact: true }).click()
  await page.locator('select').nth(1).selectOption('mystery')
  await page.getByRole('button', { name: 'Viento' }).click()
  await page.screenshot({ path: `${OUT}/05_audio.png` })
})
await step('proyecto: velocidad de animación', async () => {
  await page.getByRole('button', { name: 'Proyecto', exact: true }).click()
  await page.getByText(/Velocidad de las animaciones/).waitFor()
  await page.screenshot({ path: `${OUT}/06_project.png` })
})
await step('biblioteca: añadir escena', async () => {
  const before = await page.locator('.scene').count()
  await page.getByRole('button', { name: /Biblioteca de escenas/ }).click()
  await page.locator('.lib').first().waitFor(); await page.waitForTimeout(2500)
  await page.screenshot({ path: `${OUT}/07_library.png` })
  await page.locator('.lib').nth(3).getByRole('button', { name: 'Añadir' }).click()
  await page.getByRole('button', { name: /Editor de video/ }).click()
  const after = await page.locator('.scene').count()
  if (after !== before + 1) throw new Error(`escenas ${before} -> ${after}`)
})
await step('proyectos: aparece guardado', async () => {
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: /Mis proyectos/ }).click()
  await page.getByRole('button', { name: 'Abrir' }).first().waitFor()
  await page.screenshot({ path: `${OUT}/08_projects.png` })
})
await step('configuración', async () => { await page.getByRole('button', { name: /Configuración/ }).click(); await page.getByText('Estado de las herramientas').waitFor(); await page.screenshot({ path: `${OUT}/09_settings.png` }) })
await step('exportar MP4 borrador', async () => {
  await page.getByRole('button', { name: /Exportar documental/ }).click()
  await page.locator('select').first().selectOption('draft')
  await page.screenshot({ path: `${OUT}/10_export.png` })
  await page.getByRole('button', { name: /Exportar MP4/ }).click()
  await page.getByText(/Descargar/).waitFor({ timeout: 240000 })
  await page.screenshot({ path: `${OUT}/11_export_done.png` })
  const href = await page.locator('a:has-text("Descargar")').getAttribute('href')
  const res = await fetch(BASE + href.split('?')[0])
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(`${OUT}/final.mp4`, buf)
  if (buf.length < 100000) throw new Error('mp4 muy pequeño ' + buf.length)
})
console.log('errores de página:', errors.length ? errors : 'ninguno')
await browser.close()
