import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '../engine/types'
import { totalDuration, sceneStarts } from '../engine/types'
import { locate, preloadImages, renderFrame } from '../engine/render'
import { getTerrain } from '../engine/mapRender'
import { api } from '../api'

export const PREVIEW_W = 540, PREVIEW_H = 960

/** Reproductor: dibuja con el mismo motor que la exportación y sincroniza audio real (narración, música, efectos). */
export function usePlayer(project: Project) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const projectRef = useRef(project); projectRef.current = project
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const tRef = useRef(0)
  const playingRef = useRef(false)
  const lastIdx = useRef(-1)
  const [musicUrl, setMusicUrl] = useState<string | null>(null)
  const [musicBusy, setMusicBusy] = useState(false)
  const [musicErr, setMusicErr] = useState<string | null>(null)
  const audio = useRef<{ narr: HTMLAudioElement; music: HTMLAudioElement; sfx: Map<string, HTMLAudioElement> } | null>(null)
  const sfxUrls = useRef(new Map<string, string>())

  const duration = totalDuration(project)

  if (!audio.current && typeof Audio !== 'undefined') {
    const music = new Audio(); music.loop = true
    audio.current = { narr: new Audio(), music, sfx: new Map() }
  }

  const draw = useCallback(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d', { alpha: false })!
    renderFrame(ctx, projectRef.current, tRef.current, { quality: PREVIEW_W / 1080 })
  }, [])

  // música generada / importada
  const music = project.music
  const musicKey = `${music.mode}:${music.mood}:${music.url}:${Math.ceil((duration + 6) / 10)}`
  useEffect(() => {
    let dead = false
    setMusicErr(null)
    if (music.mode === 'none') { setMusicUrl(null); return }
    if (music.mode === 'imported') { setMusicUrl(music.url ?? null); return }
    setMusicBusy(true)
    api.music(music.mood, duration + 6).then(r => { if (!dead) setMusicUrl(r.url) }).catch(e => { if (!dead) { setMusicUrl(null); setMusicErr(e.message) } }).finally(() => { if (!dead) setMusicBusy(false) })
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicKey])

  const syncAudio = useCallback((force: boolean) => {
    const a = audio.current; if (!a) return
    const p = projectRef.current
    const { index, local } = locate(p, tRef.current)
    const scene = p.scenes[index]
    const playingNow = playingRef.current
    const changed = index !== lastIdx.current
    lastIdx.current = index
    // narración
    if (scene?.audio) {
      a.narr.volume = Math.min(1, p.settings.narrationVolume)
      if (!a.narr.src.endsWith(scene.audio.url)) a.narr.src = scene.audio.url
      if (playingNow) {
        const target = Math.max(0, local - 0.05)
        if (force || changed || a.narr.paused || Math.abs(a.narr.currentTime - target) > 0.35) {
          if (local < 0.05) { a.narr.pause(); a.narr.currentTime = 0; setTimeout(() => { if (playingRef.current && locate(projectRef.current, tRef.current).index === index) a.narr.play().catch(() => {}) }, (0.05 - local) * 1000) }
          else { try { a.narr.currentTime = target } catch { /* aún sin metadatos */ } a.narr.play().catch(() => {}) }
        }
      } else a.narr.pause()
    } else a.narr.pause()
    // música
    a.music.volume = Math.min(1, p.music.volume)
    if (musicUrlRef.current) {
      if (!a.music.src.endsWith(musicUrlRef.current)) a.music.src = musicUrlRef.current
      if (playingNow) {
        if (force || a.music.paused) { try { a.music.currentTime = a.music.duration ? tRef.current % a.music.duration : tRef.current } catch { /* */ } a.music.play().catch(() => {}) }
      } else a.music.pause()
    } else a.music.pause()
    // efectos ambientales
    const want = new Set<string>((scene?.sfx ?? []).map(s => s.tag))
    for (const [tag, el] of a.sfx) if (!want.has(tag) || !playingNow) el.pause()
    if (playingNow) for (const s of scene?.sfx ?? []) {
      let el = a.sfx.get(s.tag)
      if (!el) { el = new Audio(); el.loop = true; a.sfx.set(s.tag, el) }
      el.volume = Math.min(1, s.volume * 0.8)
      const url = sfxUrls.current.get(s.tag)
      if (!url) { api.sfx(s.tag).then(r => { sfxUrls.current.set(s.tag, r.url); if (playingRef.current) syncAudio(true) }).catch(() => {}); continue }
      if (!el.src.endsWith(url)) el.src = url
      if (el.paused) el.play().catch(() => {})
    }
  }, [])
  const musicUrlRef = useRef<string | null>(null); musicUrlRef.current = musicUrl
  useEffect(() => { syncAudio(true) }, [musicUrl, syncAudio])

  const seek = useCallback((time: number) => {
    const d = totalDuration(projectRef.current)
    tRef.current = Math.max(0, Math.min(d - 0.001, time))
    setT(tRef.current)
    draw(); syncAudio(true)
  }, [draw, syncAudio])

  const pause = useCallback(() => { playingRef.current = false; setPlaying(false); syncAudio(true) }, [syncAudio])
  const play = useCallback(() => {
    const d = totalDuration(projectRef.current)
    if (tRef.current >= d - 0.05) tRef.current = 0
    playingRef.current = true; setPlaying(true); syncAudio(true)
  }, [syncAudio])
  const toggle = useCallback(() => (playingRef.current ? pause() : play()), [pause, play])

  // bucle de animación
  useEffect(() => {
    let raf = 0, last = performance.now(), uiTick = 0
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now
      if (playingRef.current) {
        const d = totalDuration(projectRef.current)
        tRef.current += dt
        if (tRef.current >= d) { tRef.current = d - 0.001; playingRef.current = false; setPlaying(false); syncAudio(true) }
        else if (locate(projectRef.current, tRef.current).index !== lastIdx.current) syncAudio(false)
        draw()
        if (now - uiTick > 60) { uiTick = now; setT(tRef.current) }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [draw, syncAudio])

  // redibujar cuando cambia el proyecto (edición en pausa) y precargar texturas
  const sig = JSON.stringify(project.scenes.map(s => [s.visual, s.duration, s.narration, s.subtitles, s.tag, s.audio?.url])) + JSON.stringify(project.settings) + project.title
  useEffect(() => {
    let dead = false
    preloadImages(project).then(() => { if (!dead) draw() })
    draw()
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, draw])

  // calentar terrenos de mapas en segundo plano (evita tirones al reproducir)
  useEffect(() => {
    const maps = project.scenes.filter(s => s.visual.kind === 'map' && s.visual.map && !s.visual.background)
    let i = 0, dead = false
    const step = () => { if (dead || i >= maps.length) return; const s = maps[i++]; try { getTerrain(s.visual.map!, s.visual.seed, PREVIEW_W / 1080) } catch { /* */ } setTimeout(step, 30) }
    const id = setTimeout(step, 200)
    return () => { dead = true; clearTimeout(id) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])

  useEffect(() => () => { const a = audio.current; if (a) { a.narr.pause(); a.music.pause(); a.sfx.forEach(e => e.pause()) } }, [])

  const starts = sceneStarts(project)
  const current = locate(project, t)
  return { canvasRef, t, playing, play, pause, toggle, seek, duration, starts, current, musicBusy, musicErr, musicUrl, redraw: draw }
}
