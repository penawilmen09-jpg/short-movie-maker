// Audio real: narración con voces locales (espeak-ng), música ambiental y efectos sintetizados con FFmpeg.
// Nada se simula: si falta una herramienta se devuelve un error claro.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DIRS, probe, run, which } from './util'
import { splitNarrationDetailed } from '../src/engine/subtitles'
import type { MusicMood, NarrationAudio, SfxTag } from '../src/engine/types'

const SR = 44100

// ---------------- Narración ----------------
export const VOICES = [
  { id: 'es-419', name: 'Español latino · voz grave' },
  { id: 'es-419+m3', name: 'Español latino · voz masculina clara' },
  { id: 'es-419+f2', name: 'Español latino · voz femenina' },
  { id: 'es-419+f4', name: 'Español latino · voz femenina suave' }
]

export async function ttsAvailable(): Promise<{ ok: boolean; bin?: string; version?: string }> {
  const bin = (await which('espeak-ng')) ?? (await which('espeak'))
  if (!bin) return { ok: false }
  const r = await run(bin, ['--version']).catch(() => null)
  return { ok: true, bin, version: r?.stdout.split('\n')[0] }
}

async function synthSentence(bin: string, text: string, voice: string, speed: number, pitch: number, out: string) {
  const raw = out + '.raw.wav'
  const r = await run(bin, ['-v', voice, '-s', String(Math.round(speed)), '-p', String(Math.round(pitch)), '-g', '1', '-w', raw, '--stdin'], { input: text, timeoutMs: 60_000 })
  if (r.code !== 0 || !fs.existsSync(raw)) throw new Error('espeak-ng falló: ' + r.stderr.slice(-300))
  // Voz de documental: filtrado, compresión suave y un poco de cuerpo/reverberación
  const f = await run('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af',
    'highpass=f=80,lowpass=f=8500,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,aecho=0.8:0.55:38:0.18,volume=2.6,alimiter=limit=0.92',
    '-ar', String(SR), '-ac', '1', out], { timeoutMs: 60_000 })
  fs.rmSync(raw, { force: true })
  if (f.code !== 0) throw new Error('ffmpeg (voz) falló: ' + f.stderr.slice(-300))
}

export interface TtsRequest { text: string; voice?: string; speed?: number; pitch?: number }

/**
 * Sintetiza la narración frase por frase. Los tiempos de cada oración son medidos del audio real;
 * dentro de una oración las líneas de subtítulo se reparten por longitud.
 */
export async function synthNarration(req: TtsRequest): Promise<NarrationAudio & { file: string }> {
  const tts = await ttsAvailable()
  if (!tts.ok) throw new Error('No hay un motor de voz local instalado (espeak-ng). Instálalo o importa tu propio audio de narración.')
  const text = req.text.trim()
  if (!text) throw new Error('La narración está vacía.')
  const voice = VOICES.some(v => v.id === req.voice) ? req.voice! : 'es-419'
  const speed = Math.min(220, Math.max(100, req.speed ?? 150)), pitch = Math.min(80, Math.max(10, req.pitch ?? 45))
  const key = crypto.createHash('sha1').update(JSON.stringify([text, voice, speed, pitch, 'v3'])).digest('hex').slice(0, 20)
  const file = path.join(DIRS.media, `tts_${key}.wav`)
  const info = path.join(DIRS.cache, `tts_${key}.json`)
  if (fs.existsSync(file) && fs.existsSync(info)) return { ...JSON.parse(fs.readFileSync(info, 'utf8')), file }

  const tmp = fs.mkdtempSync(path.join(DIRS.tmp, 'tts-'))
  try {
    const sentences = splitNarrationDetailed(text)
    const parts: string[] = [], durs: number[] = []
    for (let i = 0; i < sentences.length; i++) {
      const p = path.join(tmp, `s${i}.wav`)
      await synthSentence(tts.bin!, sentences[i].sentence, voice, speed, pitch, p)
      parts.push(p); durs.push((await probe(p)).duration)
    }
    const gap = 0.16
    const gapFile = path.join(tmp, 'gap.wav')
    await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `anullsrc=r=${SR}:cl=mono`, '-t', String(gap), gapFile])
    const list = parts.flatMap((p, i) => (i < parts.length - 1 ? [`file '${p}'`, `file '${gapFile}'`] : [`file '${p}'`])).join('\n')
    fs.writeFileSync(path.join(tmp, 'list.txt'), list)
    const c = await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-ar', String(SR), '-ac', '1', file])
    if (c.code !== 0) throw new Error('No se pudo unir la narración: ' + c.stderr.slice(-300))
    const total = (await probe(file)).duration
    const segments: NonNullable<NarrationAudio['segments']> = []
    let t = 0
    sentences.forEach((s, i) => {
      const lens = s.lines.map(l => Math.max(4, l.length)), sum = lens.reduce((a, b) => a + b, 0)
      let lt = t
      s.lines.forEach((line, j) => { const d = (lens[j] / sum) * durs[i]; segments.push({ text: line, start: lt, end: lt + d }); lt += d })
      t += durs[i] + gap
    })
    const result = { mediaId: path.basename(file), url: `/media/${path.basename(file)}`, duration: total, source: 'tts' as const, segments, forText: text }
    fs.writeFileSync(info, JSON.stringify(result))
    return { ...result, file }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

// ---------------- Música ambiental sintetizada ----------------
// Notas: frecuencias en Hz. Se generan con aevalsrc (sumas de senoidales con envolventes) + reverb.
const f = (semi: number, base = 440) => +(base * Math.pow(2, semi / 12)).toFixed(2)
const swell = (period: number, ph = 0) => `(0.65+0.35*sin(2*PI*t/${period}+${ph}))`
const pad = (hz: number, amp: number, period = 11, ph = 0) =>
  `${amp}*${swell(period, ph)}*(sin(2*PI*${hz}*t)+0.35*sin(2*PI*${hz * 2.003}*t)+0.15*sin(2*PI*${hz * 3.01}*t))`
const kick = (every: number, offset = 0, amp = 0.5) =>
  `${amp}*sin(2*PI*(48+70*exp(-26*mod(t+${offset},${every})))*mod(t+${offset},${every}))*exp(-7*mod(t+${offset},${every}))`
const bell = (hz: number, every: number, offset: number, amp = 0.12) =>
  `${amp}*exp(-1.6*mod(t+${offset},${every}))*(sin(2*PI*${hz}*t)+0.4*sin(2*PI*${hz * 2.76}*t))`
const pluck = (seq: number[], step: number, amp = 0.16, base = 440) => {
  const n = seq.length
  const sel = seq.map((s, i) => `if(eq(mod(floor(t/${step}),${n}),${i}),${f(s, base)},0)`).reduce((a, b) => `${a}+${b}`)
  return `${amp}*exp(-3.2*mod(t,${step}))*sin(2*PI*(${sel})*t)`
}

const MUSIC: Record<MusicMood, { expr: string; lp: number; echo: string }> = {
  epic: {
    expr: [pad(f(-31), 0.2, 13), pad(f(-24), 0.16, 9, 1), pad(f(-19), 0.12, 11, 2), pad(f(-12), 0.08, 17), kick(1.5, 0, 0.55), kick(1.5, 0.75, 0.25), bell(f(2), 6, 1, 0.07)].join('+'),
    lp: 3800, echo: '0.8:0.75:280|420:0.3|0.22'
  },
  ancient: {
    expr: [pad(f(-31), 0.22, 14), pad(f(-24), 0.16, 12, 1.4), pad(f(-17), 0.1, 10, 0.6), kick(2.4, 0, 0.3), bell(f(-2), 7, 2, 0.06), pluck([-14, -12, -9, -14, -7, -9], 0.8, 0.07, 440)].join('+'),
    lp: 3000, echo: '0.8:0.7:240|380:0.32|0.2'
  },
  mystery: {
    expr: [pad(f(-33), 0.22, 15), pad(f(-21), 0.12, 9, 2), pad(f(-14), 0.07, 7, 1), bell(f(7), 4.7, 0, 0.1), bell(f(1), 6.3, 2.2, 0.07), bell(f(10), 9, 5, 0.05)].join('+'),
    lp: 3400, echo: '0.8:0.8:320|520:0.35|0.25'
  },
  serene: {
    expr: [pad(f(-21), 0.14, 13), pad(f(-17), 0.1, 11, 1), pad(f(-14), 0.08, 9, 2), pluck([-9, -5, -2, -5, 0, -2, -5, -9], 0.5, 0.17, 440), bell(f(14), 8, 1, 0.04)].join('+'),
    lp: 4200, echo: '0.8:0.7:260|400:0.3|0.2'
  },
  war: {
    expr: [pad(f(-31), 0.24, 9), pad(f(-24), 0.12, 7, 1), kick(0.5, 0, 0.5), kick(1, 0.25, 0.3), `0.16*random(0)*exp(-9*mod(t+0.5,1))`, bell(f(-5), 8, 0, 0.06)].join('+'),
    lp: 3200, echo: '0.8:0.7:200|330:0.28|0.18'
  },
  medieval: {
    expr: [pad(f(-31), 0.14, 12), pad(f(-24), 0.1, 14, 1), pluck([-12, -9, -7, -5, -7, -9, -12, -14], 0.45, 0.2, 440), pluck([-24, -24, -19, -24], 0.9, 0.1, 440)].join('+'),
    lp: 3600, echo: '0.8:0.65:220|360:0.28|0.18'
  },
  primal: {
    expr: [pad(f(-36), 0.2, 10), pad(f(-29), 0.12, 8, 2), kick(0.75, 0, 0.55), kick(0.75, 0.2, 0.35), `0.05*random(0)*${swell(6)}`].join('+'),
    lp: 2400, echo: '0.8:0.7:260|440:0.3|0.2'
  }
}

export const MUSIC_MOODS: { id: MusicMood; name: string }[] = [
  { id: 'epic', name: 'Épica' }, { id: 'ancient', name: 'Antigua' }, { id: 'mystery', name: 'Misterio' },
  { id: 'serene', name: 'Serena' }, { id: 'war', name: 'Guerra' }, { id: 'medieval', name: 'Medieval' }, { id: 'primal', name: 'Primitiva' }
]

export async function genMusic(mood: MusicMood, seconds: number): Promise<{ file: string; url: string; duration: number }> {
  const m = MUSIC[mood]
  if (!m) throw new Error('Estilo de música desconocido')
  const dur = Math.max(10, Math.min(300, Math.ceil(seconds / 10) * 10))
  const name = `music_${mood}_${dur}.wav`
  const file = path.join(DIRS.media, name)
  if (!fs.existsSync(file)) {
    const af = `lowpass=f=${m.lp},aecho=${m.echo},afade=t=in:st=0:d=3,afade=t=out:st=${dur - 4}:d=4,volume=1.0,alimiter=limit=0.9`
    const r = await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `aevalsrc='${m.expr}':s=${SR}:d=${dur}:c=mono`, '-af', af, '-ar', String(SR), '-ac', '2', file], { timeoutMs: 120_000 })
    if (r.code !== 0) throw new Error('No se pudo generar la música: ' + r.stderr.slice(-400))
  }
  return { file, url: `/media/${name}`, duration: dur }
}

// ---------------- Efectos de sonido sintetizados ----------------
const SFX_DEF: Record<SfxTag, { src: string; af: string }> = {
  wind: { src: 'anoisesrc=c=pink:r=44100:a=0.9', af: "bandpass=f=420:w=2,lowpass=f=1400,volume='0.55+0.45*sin(2*PI*t/7)':eval=frame" },
  waves: { src: 'anoisesrc=c=brown:r=44100:a=1', af: "lowpass=f=700,volume='0.35+0.65*pow(sin(PI*t/6.5),2)':eval=frame,volume=2.2" },
  fire: { src: "aevalsrc='0.35*(random(0)-0.5)*exp(-0*t)+if(gt(random(1),0.9988),(random(2)-0.5)*3,0)':s=44100", af: 'highpass=f=500,lowpass=f=6000,volume=1.4' },
  birds: { src: "aevalsrc='0.35*sin(2*PI*(3200+900*sin(2*PI*14*t))*t)*(lt(mod(t,3.1),0.22)*sin(PI*mod(t,3.1)/0.22))+0.25*sin(2*PI*(4200+700*sin(2*PI*22*t))*t)*(lt(mod(t+1.3,4.7),0.15)*sin(PI*mod(t+1.3,4.7)/0.15))':s=44100", af: 'highpass=f=1500,aecho=0.8:0.5:60:0.3' },
  drums: { src: "aevalsrc='0.9*sin(2*PI*(55+90*exp(-24*mod(t,0.9)))*mod(t,0.9))*exp(-5*mod(t,0.9))+0.5*sin(2*PI*(60+80*exp(-24*mod(t+0.45,1.8)))*mod(t+0.45,1.8))*exp(-6*mod(t+0.45,1.8))':s=44100", af: 'lowpass=f=900,aecho=0.8:0.6:180:0.3' },
  bell: { src: "aevalsrc='0.4*exp(-0.9*mod(t,6))*(sin(2*PI*392*t)+0.5*sin(2*PI*392*2.76*t)+0.25*sin(2*PI*392*5.4*t))':s=44100", af: 'aecho=0.8:0.7:300:0.35' },
  crowd: { src: 'anoisesrc=c=pink:r=44100:a=0.9', af: "bandpass=f=900:w=1.6,volume='0.5+0.5*abs(sin(2*PI*t*0.37)*sin(2*PI*t*0.91))':eval=frame,volume=1.6" },
  rain: { src: 'anoisesrc=c=white:r=44100:a=0.5', af: 'highpass=f=1800,lowpass=f=9000,volume=0.9' },
  horn: { src: "aevalsrc='0.4*(lt(mod(t,9),2.4)*sin(PI*mod(t,9)/2.4))*(sin(2*PI*130*t)+0.5*sin(2*PI*260*t)+0.3*sin(2*PI*390*t)+0.2*sin(2*PI*520*t))':s=44100", af: 'lowpass=f=1800,aecho=0.8:0.6:240:0.3' },
  steps: { src: "aevalsrc='0.9*(random(0)-0.5)*exp(-30*mod(t,0.62))*lt(mod(t,0.62),0.12)':s=44100", af: 'lowpass=f=1200,volume=2.2' }
}

export const SFX_TAGS = Object.keys(SFX_DEF) as SfxTag[]

export async function genSfx(tag: SfxTag): Promise<{ file: string; url: string }> {
  const d = SFX_DEF[tag]
  if (!d) throw new Error('Efecto desconocido')
  const name = `sfx_${tag}.wav`
  const file = path.join(DIRS.media, name)
  if (!fs.existsSync(file)) {
    const r = await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `${d.src}`, '-t', '24', '-af', `${d.af},alimiter=limit=0.9`, '-ar', String(SR), '-ac', '2', file], { timeoutMs: 60_000 })
    if (r.code !== 0) throw new Error(`No se pudo generar el efecto ${tag}: ` + r.stderr.slice(-300))
  }
  return { file, url: `/media/${name}` }
}

export async function audioStats(file: string): Promise<{ meanDb: number | null; maxDb: number | null }> {
  const r = await run('ffmpeg', ['-v', 'info', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'])
  const mean = /mean_volume: (-?[\d.]+|-inf) dB/.exec(r.stderr), max = /max_volume: (-?[\d.]+|-inf) dB/.exec(r.stderr)
  const n = (m: RegExpExecArray | null) => (m && m[1] !== '-inf' ? Number(m[1]) : null)
  return { meanDb: n(mean), maxDb: n(max) }
}
