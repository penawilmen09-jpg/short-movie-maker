import { describe, it, expect } from 'vitest'
import { generateDocumentary, matchTopic, estimateDuration, sumDuration, regenerateVisual } from '../src/generator/generate'
import { TOPICS, CATEGORIES } from '../src/generator/knowledge'
import { splitNarration, computeCues } from '../src/engine/subtitles'
import { locate } from '../src/engine/render'

describe('base de conocimiento', () => {
  it('cubre las 10 categorías pedidas', () => {
    expect(CATEGORIES.map(c => c.id).sort()).toEqual(
      ['civilizaciones', 'egipto', 'guerras', 'imperios', 'inventos', 'medieval', 'paises', 'prehistoria', 'roma', 'vida-cotidiana'])
    for (const c of CATEGORIES) expect(TOPICS.some(t => t.category === c.id), c.id).toBe(true)
  })
  it('cada guion curado tiene 6–8 escenas y ~60 s', () => {
    for (const t of TOPICS) {
      expect(t.scenes.length, t.id).toBeGreaterThanOrEqual(6)
      expect(t.scenes.length, t.id).toBeLessThanOrEqual(8)
      const p = generateDocumentary(t.title)
      const d = sumDuration(p.scenes)
      expect(d, `${t.id} duración ${d}`).toBeGreaterThan(48)
      expect(d, `${t.id} duración ${d}`).toBeLessThan(72)
      for (const s of p.scenes) {
        expect(s.narration.length).toBeGreaterThan(10)
        expect(s.visualDescription.length).toBeGreaterThan(5)
        expect(s.visual.map || s.visual.landscape).toBeTruthy()
      }
    }
  })
})

describe('generador', () => {
  it('reconoce el tema de ejemplo del enunciado', () => {
    const m = matchTopic('¿Cómo era vivir en la antigua Roma?')
    expect(m.topic?.id).toBe('roma-vida')
    const p = generateDocumentary('¿Cómo era vivir en la antigua Roma?')
    expect(p.scenes.length).toBe(7)
    expect(p.title).toContain('Roma')
    expect(p.settings.width).toBe(1080); expect(p.settings.height).toBe(1920); expect(p.settings.fps).toBe(30)
  })
  it('un tema desconocido genera guion genérico con aviso (sin inventar hechos)', () => {
    const p = generateDocumentary('Los vikingos de Groenlandia')
    expect(p.notice).toBeTruthy()
    expect(p.scenes.length).toBe(7)
  })
  it('es determinista por semilla y regenerar cambia lo visual, no la narración', () => {
    const a = generateDocumentary('Cartago', { seed: 5 }), b = generateDocumentary('Cartago', { seed: 5 })
    expect(a.scenes.map(s => s.visual.seed)).toEqual(b.scenes.map(s => s.visual.seed))
    const r = regenerateVisual(a.scenes[1], 123)
    expect(r.narration).toBe(a.scenes[1].narration)
    expect(r.visual.seed).not.toBe(a.scenes[1].visual.seed)
  })
  it('estimateDuration crece con el texto', () => {
    expect(estimateDuration('uno dos tres')).toBeLessThan(estimateDuration('uno dos tres '.repeat(20)))
  })
})

describe('subtítulos', () => {
  it('divide en líneas cortas', () => {
    const lines = splitNarration('Hace casi dos mil años, Roma dominaba el Mediterráneo. Su imperio se extendía desde Britania hasta Egipto.')
    expect(lines.length).toBeGreaterThanOrEqual(3)
    for (const l of lines) expect(l.split(' ').length).toBeLessThanOrEqual(7)
  })
  it('sin audio reparte proporcionalmente dentro de la duración', () => {
    const p = generateDocumentary('roma')
    const cues = computeCues(p.scenes[0])
    expect(cues.length).toBeGreaterThan(1)
    expect(cues[0].start).toBeGreaterThanOrEqual(0)
    expect(cues[cues.length - 1].end).toBeLessThanOrEqual(p.scenes[0].duration)
    for (let i = 1; i < cues.length; i++) expect(cues[i].start).toBeCloseTo(cues[i - 1].end, 5)
    expect(cues.every(c => !c.exact)).toBe(true)
  })
  it('con segmentos TTS reales usa sus tiempos exactos', () => {
    const p = generateDocumentary('roma')
    const s = p.scenes[0]
    const lines = splitNarration(s.narration)
    s.audio = { mediaId: 'm', url: '/x.wav', duration: 9, source: 'tts', forText: s.narration,
      segments: lines.map((text, i) => ({ text, start: i * 1.5, end: i * 1.5 + 1.4 })) }
    const cues = computeCues(s)
    expect(cues.every(c => c.exact)).toBe(true)
    expect(cues[1].start).toBe(1.5)
  })
})

describe('línea de tiempo', () => {
  it('localiza escena y tiempo local', () => {
    const p = generateDocumentary('roma')
    const first = p.scenes[0].duration
    expect(locate(p, 0).index).toBe(0)
    expect(locate(p, first + 0.5)).toEqual({ index: 1, local: expect.closeTo(0.5, 5) })
  })
})
