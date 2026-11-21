import type { Project, Scene } from '../engine/types'
import { DEFAULT_SETTINGS } from '../engine/types'
import type { Prop, VisualSpec } from '../engine/types'
import { CATEGORIES, TOPICS, normalize, type SceneDef, type TopicDef } from './knowledge'
import { mulberry32 } from '../engine/rng'

export const WORDS_PER_SECOND = 2.0

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0
}
/** Duración estimada de la locución (antes de generar audio real). */
export function estimateDuration(text: string): number {
  return Math.max(4.5, Math.round((wordCount(text) / WORDS_PER_SECOND + 0.7) * 10) / 10)
}

export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

export interface Match { topic: TopicDef | null; category: string | null; score: number }

export function matchTopic(input: string, categoryHint?: string): Match {
  const q = ` ${normalize(input)} `
  let best: { t: TopicDef; score: number } | null = null
  for (const t of TOPICS) {
    let score = 0
    for (const k of t.keywords) {
      const nk = normalize(k)
      if (nk && q.includes(` ${nk} `) || (nk.length > 4 && q.includes(nk))) score += 2 + nk.length / 10
    }
    if (normalize(t.title) === normalize(input)) score += 20
    if (categoryHint && t.category === categoryHint) score += 1.5
    if (!best || score > best.score) best = { t, score }
  }
  if (best && best.score >= 2) return { topic: best.t, category: best.t.category, score: best.score }
  // categoría por palabras clave
  let bestCat: { id: string; score: number } | null = null
  for (const c of CATEGORIES) {
    let s = 0
    for (const k of c.keywords) if (q.includes(` ${normalize(k)} `)) s += 1
    if (!bestCat || s > bestCat.score) bestCat = { id: c.id, score: s }
  }
  const cat = categoryHint ?? (bestCat && bestCat.score > 0 ? bestCat.id : null)
  return { topic: null, category: cat, score: 0 }
}

function buildScene(def: SceneDef, seed: number, index: number, topicId: string): Scene {
  const visual: VisualSpec = {
    kind: def.map ? 'map' : 'landscape',
    seed,
    map: def.map ? structuredClone(def.map) : undefined,
    landscape: def.land ? structuredClone(def.land) : undefined,
    camera: { move: def.cam ?? 'zoom-in', intensity: 1 },
    particles: def.part ?? 'none'
  }
  return {
    id: uid('s'), title: def.title, tag: def.tag, narration: def.text, visualDescription: def.desc,
    subtitles: [], duration: estimateDuration(def.text), visual,
    sfx: (def.sfx ?? []).slice(0, 2).map((tag, i) => ({ tag, volume: i === 0 ? 0.5 : 0.35 })),
    origin: { topicId, index }
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const GENERIC_TEXT = (topic: string): string[] => [
  `Hoy viajamos al pasado para descubrir ${topic}.`,
  'Para entenderlo, primero hay que conocer el mundo en el que ocurrió.',
  'Sus protagonistas eran personas comunes, con miedos, oficios y sueños como los nuestros.',
  'La vida diaria giraba en torno al trabajo, la familia y las creencias de su tiempo.',
  'Poco a poco, nuevos acontecimientos transformaron esta historia.',
  'Cada decisión de entonces dejó huellas que todavía podemos encontrar.',
  `Así, ${topic} sigue enseñándonos cómo llegamos hasta aquí.`
]

export interface GenerateOptions { category?: string; seed?: number }

export function generateDocumentary(topicInput: string, opts: GenerateOptions = {}): Project {
  const topic = topicInput.trim() || 'la historia'
  const m = matchTopic(topic, opts.category)
  const baseSeed = opts.seed ?? hashString(topic)
  let def: TopicDef
  let title: string
  let notice: string | undefined
  let scenes: Scene[]

  if (m.topic) {
    def = m.topic
    title = normalize(topic) === normalize(def.title) ? def.title : def.title
    scenes = def.scenes.map((s, i) => buildScene(s, baseSeed + i * 17, i, def.id))
  } else {
    // Guion genérico: estructura narrativa sin datos históricos inventados + visuales de la categoría más cercana
    const cat = m.category ?? 'civilizaciones'
    def = TOPICS.find(t => t.category === cat) ?? TOPICS[0]
    const texts = GENERIC_TEXT(topic.replace(/[¿?]/g, '').replace(/\.$/, ''))
    title = topic.endsWith('?') ? cap(topic) : `${cap(topic.replace(/\.$/, ''))}: lo que debes saber`
    scenes = def.scenes.slice(0, 7).map((s, i) => buildScene({ ...s, text: texts[i], tag: i === 0 ? '' : s.tag, title: ['Introducción', 'El contexto', 'Las personas', 'La vida diaria', 'Los cambios', 'Las huellas', 'El legado'][i] }, baseSeed + i * 17, i, def.id))
    notice = 'Este tema no está en la base de guiones incluida: se creó un guion genérico con imágenes de la categoría más cercana. Revisa y reemplaza la narración con datos verificados antes de exportar.'
  }

  const now = Date.now()
  return {
    id: uid('p'), title, topic, category: def.category, createdAt: now, updatedAt: now,
    settings: { ...DEFAULT_SETTINGS },
    music: { mode: 'generated', mood: def.mood, volume: 0.3 },
    voice: { speed: 160, pitch: 45, variant: 'es-419' },
    scenes, notice
  }
}

/** Duración total de las escenas (útil para avisar si se aleja de 60 s). */
export function sumDuration(scenes: Scene[]): number {
  return Math.round(scenes.reduce((a, s) => a + s.duration, 0) * 10) / 10
}

/** Nueva variación visual de una escena (misma narración): nueva semilla, elementos y cámara ligeramente distintos. */
export function regenerateVisual(scene: Scene, nonce = Date.now()): Scene {
  const r = mulberry32((scene.visual.seed ^ nonce) >>> 0)
  const moves = ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'drift'] as const
  const visual: VisualSpec = structuredClone(scene.visual)
  visual.seed = Math.floor(r() * 1e6)
  visual.camera.move = moves[Math.floor(r() * moves.length)]
  if (visual.landscape) {
    visual.landscape.props = visual.landscape.props.map((p: Prop) => ({
      ...p,
      x: Math.min(0.95, Math.max(0.05, p.x + (r() - 0.5) * 0.12)),
      depth: Math.min(1, Math.max(0.05, p.depth + (r() - 0.5) * 0.06)),
      flip: p.type === 'person' || p.type === 'tree' ? r() > 0.5 : p.flip
    }))
    const times = ['day', 'dawn', 'sunset', 'night'] as const
    if (visual.landscape.time !== 'storm' && r() > 0.5) visual.landscape.time = times[Math.floor(r() * times.length)]
  }
  return { ...scene, visual }
}

export function blankScene(): Scene {
  return {
    id: uid('s'), title: 'Nueva escena', tag: '', narration: 'Escribe aquí la narración de esta escena.',
    visualDescription: 'Paisaje al amanecer.', subtitles: [], duration: 6,
    visual: {
      kind: 'landscape', seed: Math.floor(Math.random() * 1e6), camera: { move: 'pan-right', intensity: 1 }, particles: 'dust',
      landscape: { time: 'dawn', biome: 'temperate', mountains: true, props: [{ type: 'tree', x: 0.2, depth: 0.6 }, { type: 'house', x: 0.7, depth: 0.45 }] }
    },
    sfx: []
  }
}
