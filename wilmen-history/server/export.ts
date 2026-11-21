// Exportación a MP4 real: Chromium headless dibuja cada fotograma con el mismo motor que la vista previa,
// FFmpeg codifica H.264 (yuv420p) y mezcla narración + música + efectos en AAC.
import fs from 'node:fs'
import path from 'node:path'
import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import os from 'node:os'
import { chromium, type Browser } from 'playwright-core'
import { DIRS, mediaPathFromUrl, probe, run, safeName } from './util'
import { genMusic, genSfx } from './audio'
import type { Project } from '../src/engine/types'
import { sceneStarts, totalDuration } from '../src/engine/types'

export interface ExportOptions { width?: number; height?: number; fps?: number; crf?: number; preset?: string; workers?: number; origin: string }
export interface ExportJob {
  id: string
  status: 'queued' | 'audio' | 'rendering' | 'finalizing' | 'done' | 'error' | 'cancelled'
  progress: number
  frame: number
  totalFrames: number
  message: string
  startedAt: number
  finishedAt?: number
  file?: string
  url?: string
  downloadName?: string
  info?: any
  error?: string
  warnings: string[]
}

export const jobs = new Map<string, ExportJob>()
const procs = new Map<string, { ff?: ChildProcess; browser?: Browser; cancelled: boolean }>()

export function findChromium(): string | null {
  const cands = [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe']
  for (const c of cands) if (c && fs.existsSync(c) && fs.statSync(c).isFile()) return c
  try { const p = chromium.executablePath(); if (p && fs.existsSync(p)) return p } catch { /* sin navegador de playwright */ }
  return null
}

const ms = (s: number) => Math.max(0, Math.round(s * 1000))

/** Construye el audio mezclado del documental (AAC en .m4a). Devuelve null solo si no hay nada que mezclar y se usa silencio. */
export async function buildAudio(project: Project, outFile: string, warnings: string[]): Promise<{ narrationClips: number; music: boolean; sfx: number }> {
  const total = totalDuration(project)
  const starts = sceneStarts(project)
  const args: string[] = ['-y', '-v', 'error']
  const filters: string[] = []
  let n = 0
  const input = (file: string, loop = false) => { if (loop) args.push('-stream_loop', '-1'); args.push('-i', file); return n++ }
  const norm = 'aformat=sample_rates=44100:channel_layouts=stereo'

  // base de silencio para garantizar duración exacta y pista de audio
  args.push('-f', 'lavfi', '-t', String(total), '-i', 'anullsrc=r=44100:cl=stereo'); const baseIdx = n++
  filters.push(`[${baseIdx}:a]${norm}[base]`)

  // narración
  const narr: string[] = []
  project.scenes.forEach((s, i) => {
    if (!s.audio) return
    const p = mediaPathFromUrl(s.audio.url)
    if (!p) { warnings.push(`Escena ${i + 1}: falta el archivo de narración, se omite.`); return }
    const idx = input(p)
    const lbl = `nar${i}`
    filters.push(`[${idx}:a]${norm},atrim=0:${s.duration.toFixed(3)},adelay=${ms(starts[i] + 0.05)}|${ms(starts[i] + 0.05)},volume=${project.settings.narrationVolume}[${lbl}]`)
    narr.push(`[${lbl}]`)
  })
  let narrBus: string | null = null
  if (narr.length) {
    filters.push(`${narr.join('')}amix=inputs=${narr.length}:normalize=0:duration=longest[narrmix]`)
    narrBus = 'narrmix'
  }

  // música
  let musicLabel: string | null = null
  const mu = project.music
  if (mu.mode !== 'none') {
    let file: string | null = null
    if (mu.mode === 'generated') file = (await genMusic(mu.mood, total + 6)).file
    else if (mu.url) { file = mediaPathFromUrl(mu.url); if (!file) warnings.push('No se encontró la música importada; se exporta sin música.') }
    if (file) {
      const idx = input(file, true)
      filters.push(`[${idx}:a]${norm},atrim=0:${total.toFixed(3)},afade=t=in:st=0:d=2,afade=t=out:st=${Math.max(0, total - 2.5).toFixed(3)}:d=2.5,volume=${mu.volume}[music0]`)
      musicLabel = 'music0'
    }
  }
  if (musicLabel && narrBus) {
    filters.push(`[${narrBus}]asplit=2[narrA][narrSC]`)
    filters.push(`[${musicLabel}][narrSC]sidechaincompress=threshold=0.02:ratio=9:attack=25:release=500:makeup=1[musicduck]`)
    narrBus = 'narrA'; musicLabel = 'musicduck'
  }

  // efectos de ambiente por escena
  const sfx: string[] = []
  for (let i = 0; i < project.scenes.length; i++) {
    const s = project.scenes[i]
    for (let j = 0; j < s.sfx.length; j++) {
      const fx = await genSfx(s.sfx[j].tag)
      const idx = input(fx.file, true)
      const dur = s.duration + project.settings.transitionDuration
      const lbl = `sfx${i}_${j}`
      filters.push(`[${idx}:a]${norm},atrim=0:${dur.toFixed(3)},afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0, dur - 0.8).toFixed(3)}:d=0.8,adelay=${ms(starts[i])}|${ms(starts[i])},volume=${s.sfx[j].volume * 0.8}[${lbl}]`)
      sfx.push(`[${lbl}]`)
    }
  }

  const mixIn = ['[base]', ...(narrBus ? [`[${narrBus}]`] : []), ...(musicLabel ? [`[${musicLabel}]`] : []), ...sfx]
  filters.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11,atrim=0:${total.toFixed(3)}[out]`)

  args.push('-filter_complex', filters.join(';'), '-map', '[out]', '-ar', '44100', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', outFile)
  const r = await run('ffmpeg', args, { timeoutMs: 15 * 60_000 })
  if (r.code !== 0) throw new Error('Falló la mezcla de audio: ' + r.stderr.slice(-600))
  return { narrationClips: narr.length, music: !!musicLabel, sfx: sfx.length }
}

export function startExport(project: Project, opts: ExportOptions): ExportJob {
  const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
  const W = opts.width ?? project.settings.width, H = opts.height ?? project.settings.height, fps = opts.fps ?? project.settings.fps
  const total = totalDuration(project)
  const job: ExportJob = { id, status: 'queued', progress: 0, frame: 0, totalFrames: Math.round(total * fps), message: 'En cola', startedAt: Date.now(), warnings: [] }
  jobs.set(id, job)
  procs.set(id, { cancelled: false })
  void runExport(job, project, { ...opts, width: W, height: H, fps }).catch(e => {
    job.status = procs.get(id)?.cancelled ? 'cancelled' : 'error'
    job.error = procs.get(id)?.cancelled ? 'Exportación cancelada' : String(e?.message ?? e)
    job.finishedAt = Date.now()
  })
  return job
}

export function cancelExport(id: string) {
  const p = procs.get(id)
  if (!p) return false
  p.cancelled = true
  p.ff?.kill('SIGKILL'); void p.browser?.close().catch(() => {})
  return true
}

async function runExport(job: ExportJob, project: Project, o: Required<Pick<ExportOptions, 'width' | 'height' | 'fps'>> & ExportOptions) {
  const ctl = procs.get(job.id)!
  const total = totalDuration(project)
  if (!project.scenes.length || total <= 0) throw new Error('El documental no tiene escenas.')
  const chrome = findChromium()
  if (!chrome) throw new Error('No se encontró Chromium/Chrome para dibujar los fotogramas. Instálalo (npx playwright install chromium) o define CHROMIUM_PATH.')
  const work = fs.mkdtempSync(path.join(DIRS.tmp, 'exp-'))
  const out = path.join(DIRS.exports, `${job.id}.mp4`)
  try {
    job.status = 'audio'; job.message = 'Mezclando narración, música y efectos…'
    const audioFile = path.join(work, 'audio.m4a')
    const a = await buildAudio(project, audioFile, job.warnings)
    if (!a.narrationClips) job.warnings.push('Ninguna escena tiene narración con audio real: el video se exporta sin voz (solo música/efectos y subtítulos).')
    if (ctl.cancelled) throw new Error('cancelado')

    job.status = 'rendering'; job.message = 'Renderizando fotogramas…'
    const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'] })
    ctl.browser = browser
    const workers = Math.max(1, Math.min(o.workers ?? 3, Math.max(1, os.cpus().length - 1)))
    const quality = o.width / 1080
    const pages = await Promise.all(Array.from({ length: workers }, async () => {
      const page = await browser.newPage({ viewport: { width: 400, height: 300 } })
      page.on('pageerror', e => { if (job.warnings.length < 5) job.warnings.push('Error en la página de render: ' + e.message) })
      await page.goto(`${o.origin}/render.html`, { waitUntil: 'load' })
      await page.waitForFunction(() => (window as any).whRender, null, { timeout: 30_000 })
      await page.evaluate(([p, w, h, q]) => (window as any).whRender.load(p, w, h, q), [project, o.width, o.height, quality] as const)
      return page
    }))

    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(o.fps), '-c:v', 'mjpeg', '-i', '-', '-i', audioFile,
      '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', o.preset ?? 'veryfast', '-crf', String(o.crf ?? 20), '-maxrate', '14M', '-bufsize', '28M', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
      '-r', String(o.fps), '-c:a', 'copy', '-t', total.toFixed(3), '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'pipe'] })
    ctl.ff = ff
    let ffErr = ''
    ff.stderr.on('data', d => { ffErr += d; if (ffErr.length > 20000) ffErr = ffErr.slice(-10000) })
    const closed = new Promise<number>(res => ff.on('close', c => res(c ?? -1)))
    ff.stdin.on('error', () => { /* se informa por el código de salida */ })

    const frames = job.totalFrames
    const ready = new Map<number, Buffer>()
    let nextToRender = 0, nextToWrite = 0, wake: (() => void) | null = null, failure: Error | null = null
    const signal = () => { const w = wake; wake = null; w?.() }
    const renderLoop = async (page: (typeof pages)[number]) => {
      for (;;) {
        if (failure || ctl.cancelled) return
        if (nextToRender >= frames) return
        // limitar el adelanto para no acumular fotogramas en memoria
        if (nextToRender - nextToWrite >= workers * 3) { await new Promise<void>(r => { wake = r; setTimeout(r, 50) }); continue }
        const i = nextToRender++
        try {
          const b64: string = await page.evaluate(t => (window as any).whRender.frame(t, 'jpeg', 0.93), i / o.fps)
          ready.set(i, Buffer.from(b64, 'base64'))
        } catch (e: any) { failure = e; }
        signal()
      }
    }
    const loops = pages.map(p => renderLoop(p))
    while (nextToWrite < frames) {
      if (ctl.cancelled) throw new Error('cancelado')
      if (failure) throw failure
      const buf = ready.get(nextToWrite)
      if (!buf) { await new Promise<void>(r => { wake = r; setTimeout(r, 100) }); continue }
      ready.delete(nextToWrite)
      if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain')
      nextToWrite++
      job.frame = nextToWrite; job.progress = nextToWrite / frames
      const el = (Date.now() - job.startedAt) / 1000
      job.message = `Fotograma ${nextToWrite}/${frames} · ${(el / nextToWrite * (frames - nextToWrite)).toFixed(0)} s restantes`
      signal()
    }
    await Promise.all(loops)
    ff.stdin.end()
    job.status = 'finalizing'; job.message = 'Finalizando MP4…'
    const code = await closed
    await browser.close().catch(() => {}); ctl.browser = undefined
    if (code !== 0) throw new Error('FFmpeg terminó con error: ' + ffErr.slice(-600))

    const info = await probe(out)
    job.info = {
      container: info.format?.format_name, duration: info.duration, size: fs.statSync(out).size,
      video: info.video && { codec: info.video.codec_name, profile: info.video.profile, width: info.video.width, height: info.video.height, fps: info.video.r_frame_rate, pix_fmt: info.video.pix_fmt, frames: info.video.nb_frames },
      audio: info.audio && { codec: info.audio.codec_name, sample_rate: info.audio.sample_rate, channels: info.audio.channels },
      mix: a
    }
    job.file = out
    job.url = `/exports/${job.id}.mp4`
    job.downloadName = `${safeName(project.title)}.mp4`
    job.status = 'done'; job.progress = 1; job.message = 'Listo'; job.finishedAt = Date.now()
  } finally {
    ctl.ff = undefined
    await ctl.browser?.close().catch(() => {})
    fs.rmSync(work, { recursive: true, force: true })
    if (job.status !== 'done') fs.rmSync(out, { force: true })
  }
}
