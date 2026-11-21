import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DIRS, ROOT, isSafeId, probe, run, safeName, which } from './util'
import { MUSIC_MOODS, SFX_TAGS, VOICES, genMusic, genSfx, synthNarration, ttsAvailable } from './audio'
import { cancelExport, findChromium, jobs, startExport } from './export'
import type { MusicMood, Project, SfxTag } from '../src/engine/types'

const PORT = Number(process.env.PORT ?? 8787)
const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '60mb' }))

const wrap = (fn: (req: express.Request, res: express.Response) => Promise<unknown>) =>
  (req: express.Request, res: express.Response) => { fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: String(e?.message ?? e) }) }) }

// ---------- estado del sistema ----------
app.get('/api/health', wrap(async (_req, res) => {
  const ff = await run('ffmpeg', ['-version']).catch(() => null)
  const enc = ff ? await run('ffmpeg', ['-hide_banner', '-encoders']).catch(() => null) : null
  const tts = await ttsAvailable()
  const chrome = findChromium()
  res.json({
    ffmpeg: { ok: !!ff && ff.code === 0, version: ff?.stdout.split('\n')[0], h264: !!enc?.stdout.includes('libx264'), aac: !!enc?.stdout.includes(' aac ') },
    ffprobe: { ok: !!(await which('ffprobe')) },
    tts: { ok: tts.ok, engine: tts.version, voices: VOICES },
    chromium: { ok: !!chrome, path: chrome },
    music: MUSIC_MOODS, sfx: SFX_TAGS,
    node: process.version
  })
}))

// ---------- proyectos (disco local) ----------
const projFile = (id: string) => path.join(DIRS.projects, `${id}.json`)
app.get('/api/projects', wrap(async (_req, res) => {
  const out = fs.readdirSync(DIRS.projects).filter(f => f.endsWith('.json')).map(f => {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(DIRS.projects, f), 'utf8')) as Project
      return { id: p.id, title: p.title, category: p.category, updatedAt: p.updatedAt, scenes: p.scenes.length, duration: p.scenes.reduce((a, s) => a + s.duration, 0) }
    } catch { return null }
  }).filter(Boolean) as { updatedAt: number }[]
  out.sort((a, b) => b.updatedAt - a.updatedAt)
  res.json(out)
}))
app.get('/api/projects/:id', wrap(async (req, res) => {
  const id = String(req.params.id)
  if (!isSafeId(id) || !fs.existsSync(projFile(id))) return void res.status(404).json({ error: 'Proyecto no encontrado' })
  res.json(JSON.parse(fs.readFileSync(projFile(id), 'utf8')))
}))
app.put('/api/projects/:id', wrap(async (req, res) => {
  const id = String(req.params.id), p = req.body as Project
  if (!isSafeId(id) || !p || p.id !== id || !Array.isArray(p.scenes)) return void res.status(400).json({ error: 'Proyecto inválido' })
  p.updatedAt = Date.now()
  fs.writeFileSync(projFile(id) + '.tmp', JSON.stringify(p))
  fs.renameSync(projFile(id) + '.tmp', projFile(id))
  res.json({ ok: true, updatedAt: p.updatedAt })
}))
app.delete('/api/projects/:id', wrap(async (req, res) => {
  const id = String(req.params.id)
  if (!isSafeId(id)) return void res.status(400).json({ error: 'id inválido' })
  fs.rmSync(projFile(id), { force: true }); res.json({ ok: true })
}))

// ---------- biblioteca de escenas del usuario ----------
app.get('/api/library', wrap(async (_req, res) => {
  const out = fs.readdirSync(DIRS.library).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DIRS.library, f), 'utf8')))
  out.sort((a, b) => b.savedAt - a.savedAt); res.json(out)
}))
app.post('/api/library', wrap(async (req, res) => {
  const { scene, name } = req.body ?? {}
  if (!scene?.visual) return void res.status(400).json({ error: 'Escena inválida' })
  const id = 'lib_' + crypto.randomBytes(5).toString('hex')
  const copy = { ...scene, audio: undefined }
  fs.writeFileSync(path.join(DIRS.library, id + '.json'), JSON.stringify({ id, name: String(name || scene.title || 'Escena'), savedAt: Date.now(), scene: copy }))
  res.json({ id })
}))
app.delete('/api/library/:id', wrap(async (req, res) => {
  const id = String(req.params.id)
  if (!isSafeId(id)) return void res.status(400).json({ error: 'id inválido' })
  fs.rmSync(path.join(DIRS.library, id + '.json'), { force: true }); res.json({ ok: true })
}))

// ---------- medios importados ----------
const AUDIO_EXT = new Set(['wav', 'mp3', 'm4a', 'ogg', 'aac', 'flac', 'opus'])
const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif'])
app.post('/api/media', express.raw({ type: () => true, limit: '300mb' }), wrap(async (req, res) => {
  const name = String(req.query.name ?? 'archivo')
  const ext = (name.split('.').pop() ?? '').toLowerCase()
  const kind = AUDIO_EXT.has(ext) ? 'audio' : IMAGE_EXT.has(ext) ? 'image' : null
  if (!kind) return void res.status(400).json({ error: 'Formato no admitido. Audio: wav, mp3, m4a, ogg, aac, flac. Imagen: png, jpg, webp, gif.' })
  const body = req.body as Buffer
  if (!Buffer.isBuffer(body) || !body.length) return void res.status(400).json({ error: 'Archivo vacío' })
  const hash = crypto.createHash('sha1').update(body).digest('hex').slice(0, 10)
  const file = `up_${hash}_${safeName(name.replace(/\.[^.]+$/, ''))}.${ext}`
  const full = path.join(DIRS.media, file)
  fs.writeFileSync(full, body)
  let duration: number | undefined
  try {
    const pr = await probe(full)
    if (kind === 'audio' && !pr.audio) throw new Error('El archivo no contiene audio')
    if (kind === 'image' && !pr.video) throw new Error('No es una imagen válida')
    if (kind === 'audio') duration = pr.duration
  } catch (e: any) { fs.rmSync(full, { force: true }); return void res.status(400).json({ error: 'Archivo corrupto o no reconocido: ' + e.message }) }
  res.json({ mediaId: file, url: `/media/${file}`, kind, duration, name })
}))

// ---------- audio generado ----------
app.post('/api/tts', wrap(async (req, res) => {
  const { text, voice, speed, pitch } = req.body ?? {}
  try { res.json(await synthNarration({ text: String(text ?? ''), voice, speed, pitch })) }
  catch (e: any) { res.status(e.message?.includes('espeak') ? 501 : 400).json({ error: e.message }) }
}))
app.post('/api/music', wrap(async (req, res) => {
  const mood = String(req.body?.mood) as MusicMood
  if (!MUSIC_MOODS.some(m => m.id === mood)) return void res.status(400).json({ error: 'Estilo desconocido' })
  const r = await genMusic(mood, Number(req.body?.seconds ?? 60))
  res.json({ url: r.url, duration: r.duration })
}))
app.post('/api/sfx', wrap(async (req, res) => {
  const tag = String(req.body?.tag) as SfxTag
  if (!SFX_TAGS.includes(tag)) return void res.status(400).json({ error: 'Efecto desconocido' })
  res.json({ url: (await genSfx(tag)).url })
}))

// ---------- exportación ----------
const origin = () => process.env.EXPORT_ORIGIN ?? `http://127.0.0.1:${PORT}`
app.post('/api/export', wrap(async (req, res) => {
  const { project, options } = req.body ?? {}
  if (!project || !Array.isArray(project.scenes) || !project.scenes.length) return void res.status(400).json({ error: 'Proyecto inválido o sin escenas' })
  const dist = path.join(ROOT, 'dist', 'render.html')
  if (!process.env.EXPORT_ORIGIN && !fs.existsSync(dist)) return void res.status(500).json({ error: 'Falta compilar la aplicación (npm run build) para poder renderizar.' })
  const job = startExport(project, { ...(options ?? {}), origin: origin() })
  res.json({ id: job.id })
}))
app.get('/api/export/:id', wrap(async (req, res) => {
  const job = jobs.get(String(req.params.id))
  if (!job) return void res.status(404).json({ error: 'Trabajo no encontrado' })
  res.json(job)
}))
app.delete('/api/export/:id', wrap(async (req, res) => { res.json({ ok: cancelExport(String(req.params.id)) }) }))

// ---------- archivos ----------
app.use('/media', express.static(DIRS.media, { acceptRanges: true, fallthrough: false }))
app.get('/exports/:file', (req, res) => {
  const f = String(req.params.file)
  if (!/^[a-z0-9]+\.mp4$/.test(f) || !fs.existsSync(path.join(DIRS.exports, f))) return void res.status(404).end()
  const name = typeof req.query.name === 'string' ? safeName(req.query.name) : ''
  if (req.query.download) res.setHeader('Content-Disposition', `attachment; filename="${name || 'documental'}.mp4"`)
  res.sendFile(path.join(DIRS.exports, f))
})

const dist = path.join(ROOT, 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^\/(?!api|media|exports).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

app.listen(PORT, '127.0.0.1', () => console.log(`WILMEN HISTORY · http://127.0.0.1:${PORT}  (datos en ${DIRS.projects.replace(/projects$/, '')})`))
