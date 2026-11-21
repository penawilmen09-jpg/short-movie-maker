import { describe, it, expect, beforeAll } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'

process.env.WILMEN_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'wh-test-'))

let audio: typeof import('../server/audio')
let util: typeof import('../server/util')
let hasFfmpeg = false, hasTts = false
beforeAll(async () => {
  util = await import('../server/util'); audio = await import('../server/audio')
  hasFfmpeg = !!(await util.which('ffmpeg')); hasTts = (await audio.ttsAvailable()).ok
})

describe('audio real (requiere ffmpeg)', () => {
  it('genera música real no silenciosa para cada estilo', async (ctx) => {
    if (!hasFfmpeg) return ctx.skip()
    for (const m of audio.MUSIC_MOODS) {
      const r = await audio.genMusic(m.id, 10)
      const st = await audio.audioStats(r.file)
      expect(st.meanDb, m.id).not.toBeNull(); expect(st.meanDb!, m.id).toBeGreaterThan(-45)
      expect((await util.probe(r.file)).duration, m.id).toBeGreaterThan(9)
    }
  }, 120_000)
  it('genera efectos reales no silenciosos', async (ctx) => {
    if (!hasFfmpeg) return ctx.skip()
    for (const t of audio.SFX_TAGS) {
      const r = await audio.genSfx(t)
      const st = await audio.audioStats(r.file)
      expect(st.meanDb, t).not.toBeNull(); expect(st.meanDb!, t).toBeGreaterThan(-50)
    }
  }, 120_000)
  it('sintetiza narración con espeak-ng y mide los tiempos reales de cada oración', async (ctx) => {
    if (!hasFfmpeg || !hasTts) return ctx.skip()
    const text = 'Hace casi dos mil años, Roma dominaba el Mediterráneo. Su imperio se extendía desde Britania hasta Egipto.'
    const n = await audio.synthNarration({ text })
    const real = (await util.probe(n.file)).duration
    expect(Math.abs(real - n.duration)).toBeLessThan(0.05)
    expect(n.duration).toBeGreaterThan(4)
    expect((await audio.audioStats(n.file)).meanDb!).toBeGreaterThan(-40)
    expect(n.segments!.length).toBeGreaterThanOrEqual(3)
    for (let i = 1; i < n.segments!.length; i++) expect(n.segments![i].start).toBeGreaterThanOrEqual(n.segments![i - 1].end - 1e-6)
    expect(n.segments![n.segments!.length - 1].end).toBeLessThanOrEqual(n.duration + 0.05)
  }, 60_000)
  it('rechaza texto vacío sin simular audio', async (ctx) => {
    if (!hasTts) return ctx.skip()
    await expect(audio.synthNarration({ text: '   ' })).rejects.toThrow()
  })
})
