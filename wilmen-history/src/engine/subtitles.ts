import type { Scene } from './types'

export interface Cue { text: string; start: number; end: number; exact: boolean }

/** Divide una narración en oraciones, cada una con sus líneas de subtítulo (≤ ~7 palabras / 44 caracteres). */
export function splitNarrationDetailed(text: string, maxWords = 7, maxChars = 44): { sentence: string; lines: string[] }[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const sentences = clean.split(/(?<=[.!?…])\s+/)
  return sentences.map(s => {
    const out: string[] = []
    const parts = s.split(/(?<=[,;:—])\s+/)
    let cur: string[] = []
    const flush = () => { if (cur.length) { out.push(cur.join(' ')); cur = [] } }
    for (const part of parts) {
      const words = part.split(' ').filter(Boolean)
      if (words.length > maxWords || words.join(' ').length > maxChars) {
        flush()
        const n = Math.ceil(Math.max(words.length / maxWords, words.join(' ').length / maxChars))
        const size = Math.ceil(words.length / n)
        for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size).join(' '))
        continue
      }
      const joined = [...cur, ...words]
      if (joined.length > maxWords || joined.join(' ').length > maxChars) flush()
      cur.push(...words)
      if (/[,;:—]$/.test(part)) flush()
    }
    flush()
    return { sentence: s, lines: out.filter(Boolean) }
  })
}

export function splitNarration(text: string, maxWords = 7, maxChars = 44): string[] {
  return splitNarrationDetailed(text, maxWords, maxChars).flatMap(x => x.lines)
}

export function sceneSubtitleLines(scene: Pick<Scene, 'subtitles' | 'narration'>): string[] {
  const manual = scene.subtitles.map(s => s.trim()).filter(Boolean)
  return manual.length ? manual : splitNarration(scene.narration)
}

/** Cues de subtítulo relativos al inicio de la escena. `exact` = tiempos medidos de audio real. */
export function computeCues(scene: Scene): Cue[] {
  const lines = sceneSubtitleLines(scene)
  if (!lines.length) return []
  const a = scene.audio
  if (a?.segments && a.source === 'tts' && a.forText === scene.narration && scene.subtitles.length === 0 &&
      a.segments.length === lines.length) {
    return a.segments.map(s => ({ text: s.text, start: s.start, end: s.end, exact: true }))
  }
  const lead = 0.2
  const span = a ? Math.min(scene.duration - 0.1, a.duration + lead) : scene.duration - 0.25
  const total = Math.max(0.5, span - lead)
  const weights = lines.map(l => Math.max(6, l.length))
  const sum = weights.reduce((x, y) => x + y, 0)
  let t = lead
  return lines.map((text, i) => {
    const d = (weights[i] / sum) * total
    const cue = { text, start: t, end: t + d, exact: false }
    t += d
    return cue
  })
}

export function activeCue(cues: Cue[], t: number): Cue | null {
  for (const c of cues) if (t >= c.start && t < c.end) return c
  return null
}
