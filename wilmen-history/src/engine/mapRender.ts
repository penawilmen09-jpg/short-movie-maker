import type { Scene, MapSpec } from './types'
import { DESIGN_H, DESIGN_W } from './types'
import { buildTerrain, WORLD_H, WORLD_W, toWorldX, toWorldY, type Terrain } from './terrain'
import { cameraAt } from './camera'
import { clamp, easeOut } from './rng'

const cache = new Map<string, Terrain>()
export function getTerrain(spec: MapSpec, seed: number, scale: number): Terrain {
  const key = JSON.stringify([spec.land, spec.biome, spec.rivers, spec.regions, seed, scale])
  let t = cache.get(key)
  if (!t) {
    t = buildTerrain(spec, seed, scale)
    cache.set(key, t)
    if (cache.size > 8) cache.delete(cache.keys().next().value as string)
  }
  return t
}

function samplePath(pts: [number, number][], per = 14): [number, number][] {
  if (pts.length < 3) return pts
  const out: [number, number][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
      ])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

function textWithStroke(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, stroke = 'rgba(0,0,0,0.75)', lw = 6) {
  ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = lw
  ctx.strokeText(text, x, y); ctx.fillText(text, x, y)
}

export function renderMap(ctx: CanvasRenderingContext2D, scene: Scene, t: number, p: number, speed: number, quality: number) {
  const spec = scene.visual.map!
  const terrain = getTerrain(spec, scene.visual.seed, quality)
  const cam = cameraAt(scene.visual.camera.move, p, scene.visual.camera.intensity * speed)
  const ta = t * speed
  ctx.save()
  ctx.translate(DESIGN_W / 2 + cam.px * DESIGN_W, DESIGN_H / 2 + cam.py * DESIGN_H)
  ctx.scale(cam.zoom, cam.zoom)
  ctx.translate(-WORLD_W / 2, -WORLD_H / 2)
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(terrain.color, 0, 0, WORLD_W, WORLD_H)

  // Cáusticas del mar y sombras de nubes en movimiento
  const cs = 560
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, WORLD_W, WORLD_H); ctx.clip()
  ctx.globalCompositeOperation = 'soft-light'
  for (const [dir, sc, al] of [[1, 1, 0.5], [-0.7, 1.45, 0.38]] as const) {
    ctx.globalAlpha = al * (0.75 + 0.25 * Math.sin(ta * 0.9 * dir + sc))
    const ox = (ta * 22 * dir) % (cs * sc), oy = (ta * 9 * dir) % (cs * sc)
    for (let x = -cs * sc + ox; x < WORLD_W; x += cs * sc) for (let y = -cs * sc + oy; y < WORLD_H; y += cs * sc)
      ctx.drawImage(terrain.caustics, x, y, cs * sc, cs * sc)
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 0.75
  const cw = 1500, cox = (ta * 14) % cw, coy = (ta * 5) % cw
  for (let x = -cw + cox; x < WORLD_W; x += cw) for (let y = -cw + coy; y < WORLD_H; y += cw)
    ctx.drawImage(terrain.clouds, x, y, cw, cw)
  ctx.restore()

  // Regiones que se expanden con frontera iluminada
  for (const r of terrain.regions) {
    const rp = clamp((p - (r.region.start ?? 0.05)) / 0.28)
    if (rp <= 0) continue
    const rad = r.rpx * easeOut(rp)
    ctx.save()
    ctx.beginPath(); ctx.arc(r.cx, r.cy, rad, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(r.fill, r.x, r.y, r.w, r.h)
    ctx.globalAlpha = 0.9 + 0.1 * Math.sin(ta * 2.4)
    ctx.drawImage(r.borders[Math.floor(ta * 8) % r.borders.length], r.x, r.y, r.w, r.h)
    ctx.restore()
  }

  // Rutas animadas (comercio / marcha / expansión)
  for (const route of spec.routes) {
    const rp = clamp((p - (route.start ?? 0.2)) / 0.4)
    if (rp <= 0) continue
    const pts = samplePath(route.points.map(([x, y]) => [toWorldX(x), toWorldY(y)] as [number, number]))
    const n = Math.max(2, Math.floor(pts.length * easeOut(rp)))
    const col = route.color ?? '#ffd479'
    ctx.save()
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 12; ctx.setLineDash([]); ctx.stroke()
    ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineWidth = 6.5
    ctx.setLineDash([22, 14]); ctx.lineDashOffset = -ta * 60; ctx.stroke()
    if (route.arrow !== false && n > 3) {
      const [x1, y1] = pts[n - 1], [x0, y0] = pts[Math.max(0, n - 4)]
      const a = Math.atan2(y1 - y0, x1 - x0)
      ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.fillStyle = col
      ctx.translate(x1, y1); ctx.rotate(a)
      ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-12, -18); ctx.lineTo(-4, 0); ctx.lineTo(-12, 18); ctx.closePath(); ctx.fill()
    }
    ctx.restore()
  }

  // Marcadores
  for (const m of spec.markers) {
    const mp = clamp((p - (m.start ?? 0.1)) / 0.12)
    if (mp <= 0) continue
    const x = toWorldX(m.x), y = toWorldY(m.y), s = easeOut(mp)
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = s
    const col = m.kind === 'battle' ? '#ff6a5c' : '#ffe08a'
    const ph = (ta * 0.7) % 1
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.globalAlpha = s * (1 - ph) * 0.9
    ctx.beginPath(); ctx.arc(0, 0, 16 + ph * 46, 0, Math.PI * 2); ctx.stroke()
    ctx.globalAlpha = s
    ctx.fillStyle = '#fff'; ctx.strokeStyle = col; ctx.lineWidth = 6
    ctx.beginPath(); ctx.arc(0, 0, 13 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.font = '700 38px Montserrat, "Liberation Sans", sans-serif'; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'
    ctx.letterSpacing = '1px'
    textWithStroke(ctx, m.name, 28, -2, 'rgba(0,0,0,0.85)', 8)
    ctx.restore()
  }

  // Etiquetas
  for (const l of spec.labels) {
    const lp = clamp((p - (l.start ?? 0)) / 0.15)
    if (lp <= 0) continue
    ctx.save(); ctx.globalAlpha = easeOut(lp); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const x = toWorldX(l.x), y = toWorldY(l.y), size = l.size ?? 44
    if (l.kind === 'sea') {
      ctx.font = `italic 500 ${size}px Montserrat, "Liberation Sans", sans-serif`; ctx.letterSpacing = `${size * 0.3}px`
      ctx.fillStyle = 'rgba(200,235,255,0.62)'; ctx.fillText(l.text, x, y)
    } else {
      ctx.font = `800 ${size}px Montserrat, "Liberation Sans", sans-serif`; ctx.letterSpacing = `${size * 0.16}px`
      ctx.fillStyle = 'rgba(255,248,226,0.96)'; textWithStroke(ctx, l.text.toUpperCase(), x, y, 'rgba(20,12,0,0.72)', size * 0.2)
    }
    ctx.restore()
  }
  ctx.restore()
}
