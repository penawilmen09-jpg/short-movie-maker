// Renderizador de fotogramas: f(proyecto, t) → píxeles. Se usa tal cual en la vista previa y en la exportación.
import type { Project, Scene } from './types'
import { DESIGN_H, DESIGN_W, sceneStarts, totalDuration } from './types'
import { renderMap } from './mapRender'
import { renderLandscape } from './landscape'
import { computeCues, activeCue } from './subtitles'
import { clamp, easeOut, mulberry32 } from './rng'
import { makeCanvas, type AnyCanvas } from './terrain'

export interface RenderOpts {
  /** 0.5 para vista previa, 1 para exportación */
  quality: number
  /** si false no dibuja subtítulos ni títulos (miniaturas) */
  overlays?: boolean
}

const imgCache = new Map<string, HTMLImageElement>()
export function loadImage(url: string): HTMLImageElement | null {
  let img = imgCache.get(url)
  if (!img) {
    img = new Image(); img.crossOrigin = 'anonymous'; img.src = url
    imgCache.set(url, img)
  }
  return img.complete && img.naturalWidth > 0 ? img : null
}
export function preloadImages(p: Project): Promise<void[]> {
  const urls = p.scenes.map(s => s.visual.background?.url).filter(Boolean) as string[]
  return Promise.all(urls.map(u => new Promise<void>(res => {
    let img = imgCache.get(u)
    if (!img) { img = new Image(); img.crossOrigin = 'anonymous'; imgCache.set(u, img) ; img.src = u }
    if (img.complete) return res()
    img.onload = () => res(); img.onerror = () => res()
  })))
}

let grain: AnyCanvas | null = null
function getGrain(): AnyCanvas {
  if (grain) return grain
  const S = 256
  grain = makeCanvas(S, S)
  const c = grain.getContext('2d')!, d = c.createImageData(S, S), r = mulberry32(99)
  for (let i = 0; i < S * S; i++) { const v = r() * 255; d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255 }
  c.putImageData(d, 0, 0)
  return grain
}

function drawBackgroundImage(ctx: CanvasRenderingContext2D, scene: Scene, p: number, speed: number) {
  const bg = scene.visual.background!
  const img = loadImage(bg.url)
  if (!img) { ctx.fillStyle = '#10151c'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H); return }
  const k = 1.12 + 0.12 * scene.visual.camera.intensity * speed * (scene.visual.camera.move === 'zoom-out' ? 1 - clamp(p) : clamp(p))
  const sc = Math.max(DESIGN_W / img.naturalWidth, DESIGN_H / img.naturalHeight) * k
  const w = img.naturalWidth * sc, h = img.naturalHeight * sc
  const pan = scene.visual.camera.move.startsWith('pan') ? (clamp(p) - 0.5) * 0.06 * DESIGN_W * speed : 0
  ctx.drawImage(img, (DESIGN_W - w) / 2 + pan, (DESIGN_H - h) / 2, w, h)
}

export function sceneProgress(scene: Scene, t: number) { return scene.duration > 0 ? t / scene.duration : 1 }

/** Dibuja solo la imagen de una escena (sin posproceso ni subtítulos). */
export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, t: number, project: Pick<Project, 'settings'>, quality: number) {
  const speed = project.settings.animationSpeed
  const p = sceneProgress(scene, t)
  ctx.save()
  if (scene.visual.background) {
    drawBackgroundImage(ctx, scene, p, speed)
  } else if (scene.visual.kind === 'map' && scene.visual.map) {
    renderMap(ctx, scene, t, p, speed, quality)
  } else if (scene.visual.landscape) {
    renderLandscape(ctx, scene, t, p, speed)
  }
  ctx.restore()
  if (scene.visual.background) {
    // los elementos del paisaje también se superponen a una imagen importada si existen
    if (scene.visual.landscape?.props.length) {
      ctx.save(); renderLandscape(ctx, { ...scene, visual: { ...scene.visual, landscape: { ...scene.visual.landscape, time: 'day' } } }, t, p, speed, true); ctx.restore()
    }
  }
}

function postFx(ctx: CanvasRenderingContext2D, project: Project, frameIdx: number) {
  const g = project.settings.grade
  if (g !== 'none') {
    ctx.save()
    ctx.globalCompositeOperation = 'soft-light'
    ctx.fillStyle = g === 'warm' ? 'rgba(255,170,90,0.22)' : g === 'cold' ? 'rgba(90,150,255,0.2)' : 'rgba(255,196,130,0.12)'
    ctx.fillRect(0, 0, DESIGN_W, DESIGN_H)
    ctx.restore()
  }
  // grano de película
  const gr = getGrain()
  ctx.save()
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.055
  const r = mulberry32(Math.floor(frameIdx / 3) * 31 + 7)
  const ox = -r() * 512, oy = -r() * 512
  for (let x = ox; x < DESIGN_W; x += 512) for (let y = oy; y < DESIGN_H; y += 512) ctx.drawImage(gr, x, y, 512, 512)
  ctx.restore()
  // viñeta
  const v = ctx.createRadialGradient(DESIGN_W / 2, DESIGN_H / 2, DESIGN_H * 0.28, DESIGN_W / 2, DESIGN_H / 2, DESIGN_H * 0.72)
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)')
  ctx.fillStyle = v; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H)
}

function greedyWrap(ctx: CanvasRenderingContext2D, words: string[], maxW: number): string[] {
  const lines: string[] = []; let cur = ''
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w } else cur = test
  }
  if (cur) lines.push(cur)
  return lines
}

/** Ajuste de línea equilibrado: mismo número de líneas que el ajuste normal pero sin palabras huérfanas. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ').filter(Boolean)
  const base = greedyWrap(ctx, words, maxW)
  if (base.length < 2) return base
  let lo = Math.max(...words.map(w => ctx.measureText(w).width)), hi = maxW
  while (hi - lo > 4) {
    const mid = (lo + hi) / 2
    if (greedyWrap(ctx, words, mid).length <= base.length) hi = mid; else lo = mid
  }
  return greedyWrap(ctx, words, hi)
}

export function drawSubtitle(ctx: CanvasRenderingContext2D, text: string, project: Pick<Project, 'settings'>, age: number, remaining: number) {
  const size = project.settings.subtitleSize
  ctx.save()
  ctx.font = `800 ${size}px Montserrat, "Liberation Sans", "DejaVu Sans", Arial, sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '0px'
  const lines = wrapText(ctx, text, DESIGN_W - 170)
  const lh = size * 1.22
  const a = clamp(Math.min(age / 0.14, remaining / 0.1))
  const pop = 0.94 + 0.06 * easeOut(clamp(age / 0.18))
  const cy = DESIGN_H * project.settings.subtitlePosition
  ctx.globalAlpha = a
  ctx.translate(DESIGN_W / 2, cy); ctx.scale(pop, pop)
  lines.forEach((ln, i) => {
    const y = (i - (lines.length - 1) / 2) * lh
    ctx.lineJoin = 'round'; ctx.miterLimit = 2
    ctx.strokeStyle = '#000'; ctx.lineWidth = size * 0.2
    ctx.strokeText(ln, 0, y)
    ctx.fillStyle = '#fff'; ctx.fillText(ln, 0, y)
  })
  ctx.restore()
}

function drawTitleCard(ctx: CanvasRenderingContext2D, title: string, t: number) {
  const a = clamp(Math.min(t / 0.7, (3.6 - t) / 0.6))
  if (a <= 0) return
  ctx.save()
  ctx.globalAlpha = a
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = '700 84px Cinzel, "DejaVu Serif", Georgia, serif'
  const lines = wrapText(ctx, title, DESIGN_W - 150)
  const lh = 104, y0 = DESIGN_H * 0.15
  const bandH = lines.length * lh + 90
  const g = ctx.createLinearGradient(0, y0 - 80, 0, y0 + bandH)
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, y0 - 100, DESIGN_W, bandH + 120)
  lines.forEach((ln, i) => {
    const y = y0 + i * lh
    ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 18
    ctx.fillStyle = '#fff7e0'; ctx.fillText(ln, DESIGN_W / 2, y)
  })
  ctx.shadowBlur = 0
  const w = 220 * easeOut(clamp(t / 1.2))
  ctx.fillStyle = '#e8c36a'; ctx.fillRect(DESIGN_W / 2 - w / 2, y0 + lines.length * lh - 30, w, 4)
  ctx.font = '600 30px Montserrat, "Liberation Sans", sans-serif'; ctx.letterSpacing = '8px'
  ctx.fillStyle = '#e8c36a'; ctx.fillText('WILMEN HISTORY', DESIGN_W / 2, y0 + lines.length * lh + 18)
  ctx.restore()
}

function drawTag(ctx: CanvasRenderingContext2D, tag: string, t: number, dur: number) {
  const a = clamp(Math.min((t - 0.3) / 0.5, (dur - t) / 0.4))
  if (a <= 0) return
  ctx.save(); ctx.globalAlpha = a
  ctx.font = '700 34px Montserrat, "Liberation Sans", sans-serif'; ctx.letterSpacing = '4px'
  const txt = tag.toUpperCase(), w = ctx.measureText(txt).width + 56
  const x = 52 - (1 - easeOut(a)) * 40, y = 112
  ctx.fillStyle = 'rgba(8,10,14,0.62)'
  ctx.beginPath(); ctx.roundRect(x, y - 30, w, 60, 8); ctx.fill()
  ctx.fillStyle = '#e8c36a'; ctx.fillRect(x, y - 30, 6, 60)
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + 30, y + 2)
  ctx.restore()
}

export function locate(project: Pick<Project, 'scenes'>, t: number): { index: number; local: number } {
  const starts = sceneStarts(project)
  const total = totalDuration(project)
  const tt = clamp(t, 0, Math.max(0, total - 1e-6))
  let idx = 0
  for (let i = 0; i < starts.length; i++) if (tt >= starts[i]) idx = i
  return { index: idx, local: tt - (starts[idx] ?? 0) }
}

export function renderFrame(ctx: CanvasRenderingContext2D, project: Project, t: number, opts: RenderOpts) {
  const { index, local } = locate(project, t)
  const scene = project.scenes[index]
  const W = ctx.canvas.width, H = ctx.canvas.height
  ctx.save()
  ctx.setTransform(W / DESIGN_W, 0, 0, H / DESIGN_H, 0, 0)
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, DESIGN_W, DESIGN_H)
  if (!scene) { ctx.restore(); return }

  const tr = project.settings.transitionDuration
  const prev = project.scenes[index - 1]
  if (prev && local < tr && project.settings.transition !== undefined) {
    const k = clamp(local / tr)
    drawScene(ctx, prev, prev.duration + local, project, opts.quality)
    ctx.save()
    const type = project.settings.transition
    if (type === 'wipe') {
      ctx.beginPath(); ctx.rect(0, 0, DESIGN_W * easeOut(k), DESIGN_H); ctx.clip()
    } else if (type === 'zoom') {
      ctx.globalAlpha = easeOut(k)
      const z = 1.12 - 0.12 * easeOut(k)
      ctx.translate(DESIGN_W / 2, DESIGN_H / 2); ctx.scale(z, z); ctx.translate(-DESIGN_W / 2, -DESIGN_H / 2)
    } else {
      ctx.globalAlpha = k * k * (3 - 2 * k)
    }
    drawScene(ctx, scene, local, project, opts.quality)
    ctx.restore()
  } else {
    drawScene(ctx, scene, local, project, opts.quality)
  }

  postFx(ctx, project, Math.round(t * project.settings.fps))
  if (opts.overlays !== false) {
    if (scene.tag && !(index === 0 && project.settings.showTitleCard && local < 3.8)) drawTag(ctx, scene.tag, local, scene.duration)
    if (index === 0 && project.settings.showTitleCard) drawTitleCard(ctx, project.title, local)
    const cues = computeCues(scene)
    const cue = activeCue(cues, local)
    if (cue) drawSubtitle(ctx, cue.text, project, local - cue.start, cue.end - local)
  }
  ctx.restore()
}
