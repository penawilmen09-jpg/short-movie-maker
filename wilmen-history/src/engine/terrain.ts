// Generador procedural de mapas vistos desde arriba: océano con profundidad, costas iluminadas,
// relieve sombreado, vegetación y regiones con fronteras. Todo determinista por semilla.
import type { Biome, LandPreset, MapSpec, Region } from './types'
import { DESIGN_H, DESIGN_W } from './types'
import { clamp, fbm, hexToRgb, mix, smoothstep, vnoise, mulberry32 } from './rng'

export const WORLD_MARGIN = 1.3
export const WORLD_W = DESIGN_W * WORLD_MARGIN
export const WORLD_H = DESIGN_H * WORLD_MARGIN

/** Convierte una coordenada normalizada de pantalla (0..1) a píxeles del mundo. */
export const toWorldX = (nx: number) => (0.5 + (nx - 0.5) / WORLD_MARGIN) * WORLD_W
export const toWorldY = (ny: number) => (0.5 + (ny - 0.5) / WORLD_MARGIN) * WORLD_H

export type AnyCanvas = HTMLCanvasElement
export function makeCanvas(w: number, h: number): AnyCanvas {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  return c
}

type Blob = [number, number, number, number, number?] // cx, cy, rx, ry, peso (negativo = mar)

const PRESETS: Record<LandPreset, Blob[]> = {
  island: [[0.5, 0.5, 0.36, 0.2], [0.2, 0.74, 0.08, 0.04], [0.82, 0.28, 0.08, 0.035], [0.78, 0.76, 0.05, 0.03]],
  continent: [[0.5, 0.52, 0.72, 0.34], [0.1, 0.18, 0.3, 0.1], [0.9, 0.9, 0.2, 0.08]],
  mediterranean: [
    [0.5, -0.03, 0.78, 0.2], [0.93, 0.3, 0.22, 0.1], [0.5, 1.07, 0.9, 0.24], [0.05, 0.28, 0.17, 0.13],
    [0.45, 0.2, 0.11, 0.1], [0.5, 0.31, 0.09, 0.1], [0.565, 0.43, 0.08, 0.1], [0.63, 0.54, 0.07, 0.09], [0.66, 0.6, 0.05, 0.06],
    [0.79, 0.38, 0.045, 0.1], [0.57, 0.6, 0.04, 0.025], [0.36, 0.46, 0.03, 0.05], [0.385, 0.35, 0.02, 0.03],
    [0.79, 0.66, 0.07, 0.014], [0.9, 0.55, 0.08, 0.05]],
  italy: [
    [0.45, 0.04, 0.5, 0.11], [0.46, 0.22, 0.1, 0.11], [0.53, 0.38, 0.09, 0.12], [0.62, 0.53, 0.075, 0.1],
    [0.7, 0.66, 0.055, 0.09], [0.55, 0.84, 0.1, 0.04], [0.16, 0.56, 0.07, 0.1], [0.17, 0.35, 0.04, 0.06],
    [0.96, 0.38, 0.14, 0.26], [0.8, 0.12, 0.2, 0.12]],
  nile: [[0.5, 0.72, 0.95, 0.62], [0.5, 1.0, 0.9, 0.3], [0.97, 0.52, 0.045, 0.3, -1], [0.05, 0.05, 0.5, 0.06, -0.4]],
  europe: [
    [0.5, 0.28, 0.62, 0.28], [0.17, 0.55, 0.14, 0.2], [0.52, 0.62, 0.09, 0.22], [0.9, 0.55, 0.12, 0.2],
    [0.14, 0.12, 0.07, 0.12], [0.62, 0.02, 0.12, 0.12], [0.5, 0.95, 0.7, 0.1]],
  archipelago: [
    [0.3, 0.3, 0.12, 0.06], [0.65, 0.25, 0.09, 0.05], [0.5, 0.5, 0.15, 0.07], [0.2, 0.62, 0.1, 0.05],
    [0.72, 0.65, 0.13, 0.06], [0.4, 0.8, 0.08, 0.04], [0.85, 0.42, 0.05, 0.03], [0.1, 0.4, 0.05, 0.04]],
  coast: [[-0.15, 0.5, 0.6, 0.75], [1.0, 0.98, 0.25, 0.1]],
  'ice-age': [[0.5, 0.5, 0.78, 0.45], [0.5, 0.08, 0.9, 0.18]],
  eurasia: [[0.5, 0.35, 0.95, 0.3], [0.05, 0.6, 0.2, 0.18], [0.9, 0.78, 0.18, 0.12], [0.2, 0.85, 0.15, 0.08]],
  aegean: [[0.35, 0.04, 0.4, 0.2], [0.3, 0.38, 0.1, 0.3], [0.38, 0.62, 0.07, 0.12], [0.88, 0.45, 0.28, 0.5], [0.58, 0.48, 0.04, 0.05], [0.62, 0.7, 0.07, 0.025], [0.12, 0.45, 0.1, 0.4], [0.45, 1.0, 0.7, 0.12]],
  mexico: [[0.28, 0.12, 0.38, 0.18], [0.35, 0.34, 0.2, 0.2], [0.48, 0.52, 0.18, 0.14], [0.66, 0.64, 0.2, 0.1], [0.86, 0.5, 0.07, 0.12], [0.88, 0.82, 0.3, 0.1], [0.08, 0.5, 0.05, 0.22], [0.5, -0.05, 0.9, 0.1]],
  fertile: [[0.5, 0.58, 0.85, 0.42], [0.5, 1.02, 0.5, 0.12], [0.8, 0.95, 0.35, 0.12, -1], [0.45, 0.05, 0.6, 0.1]]
}

type Ramp = { low: string; mid: string; high: string; peak: string; sea: string; deep: string; glow: string }
const RAMPS: Record<Biome, Ramp> = {
  temperate: { low: '#4f7d3f', mid: '#6f8f4a', high: '#8b8466', peak: '#e5e1d6', sea: '#2a7ea0', deep: '#0a2b47', glow: '#8ff0ff' },
  mediterranean: { low: '#78914c', mid: '#b3a461', high: '#8e7b62', peak: '#d9d2c3', sea: '#2480a4', deep: '#082945', glow: '#8ff0ff' },
  desert: { low: '#c9a45f', mid: '#d6b273', high: '#a37f55', peak: '#e9d7ab', sea: '#2a86a6', deep: '#0b2d48', glow: '#a0f0ff' },
  tundra: { low: '#9fb09a', mid: '#c6d2cc', high: '#e0e8ec', peak: '#ffffff', sea: '#3a7fa2', deep: '#0b2a46', glow: '#c8f4ff' },
  steppe: { low: '#a09b55', mid: '#bfb06b', high: '#8f7c5c', peak: '#d8cfba', sea: '#2a7ea0', deep: '#0a2b47', glow: '#8ff0ff' },
  tropical: { low: '#2f7a48', mid: '#4a9150', high: '#7b8160', peak: '#dcdccf', sea: '#1f94ad', deep: '#07304a', glow: '#90fff0' }
}

export interface Terrain {
  color: AnyCanvas
  land: AnyCanvas
  caustics: AnyCanvas
  clouds: AnyCanvas
  regions: { region: Region; fill: AnyCanvas; borders: AnyCanvas[]; x: number; y: number; w: number; h: number; cx: number; cy: number; rpx: number }[]
  scale: number
}

function blobField(blobs: Blob[], nx: number, ny: number): number {
  let best = 0, neg = 0
  for (const [cx, cy, rx, ry, w = 1] of blobs) {
    const dx = (nx - cx) / rx, dy = (ny - cy) / ry
    const d = Math.sqrt(dx * dx + dy * dy)
    const f = clamp(1 - d)
    if (w < 0) neg = Math.max(neg, f * -w)
    else best = Math.max(best, f * w)
  }
  return clamp(best - neg * 1.4, -1, 1)
}

/** Polígono irregular cerrado para una región (coordenadas de mundo). */
export function regionPolygon(r: Region, n = 64): [number, number][] {
  const seed = r.seed ?? 7
  const pts: [number, number][] = []
  const cx = toWorldX(r.cx), cy = toWorldY(r.cy)
  const rad = r.r * WORLD_W / WORLD_MARGIN
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const k = 0.72 + 0.6 * vnoise(Math.cos(a) * 1.6 + 10, Math.sin(a) * 1.6 + 10, seed)
    pts.push([cx + Math.cos(a) * rad * k * (r.sx ?? 1), cy + Math.sin(a) * rad * k * (r.sy ?? 1.15)])
  }
  return pts
}

export function riverPath(): [number, number][] {
  // El Nilo: de sur (abajo) a norte (arriba), con delta.
  return [[0.47, 1.06], [0.52, 0.9], [0.45, 0.78], [0.55, 0.64], [0.48, 0.5], [0.52, 0.38], [0.5, 0.28], [0.5, 0.2]]
}

function smoothPath(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my)
  }
  const l = pts[pts.length - 1]
  ctx.lineTo(l[0], l[1])
}
export { smoothPath }

export function buildTerrain(spec: MapSpec, seed: number, scale = 0.5): Terrain {
  const W = Math.round(WORLD_W * scale), H = Math.round(WORLD_H * scale)
  const ramp = RAMPS[spec.biome]
  const blobs = PRESETS[spec.land]
  const SEA = 0.2
  const hgt = new Float32Array(W * H)
  const seedA = seed * 7 + 3, seedB = seed * 13 + 5
  const iceAge = spec.land === 'ice-age'
  const snowy = spec.biome === 'tundra'

  // Río (máscara de fertilidad)
  let fertile: Uint8ClampedArray | null = null
  if (spec.rivers) {
    const rc = makeCanvas(W, H), rctx = rc.getContext('2d')!
    rctx.scale(scale, scale)
    rctx.filter = 'blur(' + Math.round(22 * 1) + 'px)'
    rctx.strokeStyle = '#fff'; rctx.lineWidth = 46; rctx.lineCap = 'round'
    smoothPath(rctx, riverPath().map(([x, y]) => [toWorldX(x), toWorldY(y)] as [number, number]))
    rctx.stroke()
    fertile = rctx.getImageData(0, 0, W, H).data
  }

  // 1) Mapa de alturas (con deformación de dominio para costas orgánicas) y relieve para colorear
  const elev = new Float32Array(W * H)
  for (let y = 0; y < H; y++) {
    const ny0 = ((y / H - 0.5) * WORLD_MARGIN) + 0.5
    for (let x = 0; x < W; x++) {
      const nx0 = ((x / W - 0.5) * WORLD_MARGIN) + 0.5
      const wx = nx0 + (fbm(nx0 * 2.6, ny0 * 2.6, seedA + 5, 3) - 0.5) * 0.16
      const wy = ny0 + (fbm(nx0 * 2.6 + 9, ny0 * 2.6, seedA + 6, 3) - 0.5) * 0.16
      const f = blobField(blobs, wx, wy)
      const bs = smoothstep(0, 0.42, f)
      const n = fbm(wx * 4.2, wy * 4.2 * 1.15, seedA, 5)
      const coast = (fbm(nx0 * 14, ny0 * 16, seedA + 21, 3) - 0.5) * 0.08
      let h = 0.06 + bs * 0.52 + (n - 0.5) * 0.34 + coast
      if (f <= 0) h = Math.min(h, SEA - 0.02)
      hgt[y * W + x] = h
      const m = fbm(nx0 * 5.5, ny0 * 6.5, seedB, 5)
      elev[y * W + x] = clamp((m - 0.48) * 1.9 + 0.12) * smoothstep(0.05, 0.5, bs) + 0.03
    }
  }
  // máscara de tierra + versiones desenfocadas para brillo costero y profundidad del mar
  const maskC = makeCanvas(W, H), mctx = maskC.getContext('2d')!
  {
    const d = mctx.createImageData(W, H)
    for (let i = 0; i < W * H; i++) { d.data[i * 4 + 3] = hgt[i] >= SEA ? 255 : 0; d.data[i * 4] = 255; d.data[i * 4 + 1] = 255; d.data[i * 4 + 2] = 255 }
    mctx.putImageData(d, 0, 0)
  }
  const blurAlpha = (px: number) => {
    const c = makeCanvas(W, H), cx = c.getContext('2d')!
    cx.filter = `blur(${Math.max(1, px * scale)}px)`; cx.drawImage(maskC, 0, 0)
    const d = cx.getImageData(0, 0, W, H).data
    const a = new Float32Array(W * H)
    for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] / 255
    return a
  }
  const b1 = blurAlpha(10), b2 = blurAlpha(34), b3 = blurAlpha(110)

  // 2) Color, relieve, vegetación y brillo costero
  const img = new ImageData(W, H)
  const landImg = new ImageData(W, H)
  const low = hexToRgb(ramp.low), mid = hexToRgb(ramp.mid), high = hexToRgb(ramp.high), peak = hexToRgb(ramp.peak)
  const sea = hexToRgb(ramp.sea), deep = hexToRgb(ramp.deep), glow = hexToRgb(ramp.glow)
  for (let y = 0; y < H; y++) {
    const ny = ((y / H - 0.5) * WORLD_MARGIN) + 0.5
    for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4
      const h = hgt[i]
      const nx = ((x / W - 0.5) * WORLD_MARGIN) + 0.5
      let c: [number, number, number]
      if (h < SEA) {
        const depth = clamp(1 - b3[i] * 2.1)
        const n = fbm(nx * 6, ny * 7, seedB + 40, 3)
        c = mix(sea, deep, smoothstep(0.05, 0.95, depth * (0.8 + n * 0.4)))
        const g = clamp(b1[i] * 1.5) * 0.55 + clamp(b2[i] * 1.2) * 0.42
        c = mix(c, glow, clamp(g) * 0.78)
        // línea de costa brillante
        const line = clamp((b1[i] - 0.36) * 4) * clamp((0.5 - b1[i]) * 6 + 0.2)
        c = mix(c, [255, 255, 255], line * 0.5)
      } else {
        const e = elev[i]
        const veg = fbm(nx * 22, ny * 26, seedA + 9, 2)
        const rg = 1 - Math.abs(2 * fbm(nx * 11, ny * 13, seedB + 2, 3) - 1)
        if (e < 0.25) c = mix(low, mid, smoothstep(0, 0.25, e) * 0.7 + (veg - 0.5) * 0.5)
        else if (e < 0.55) c = mix(mid, high, smoothstep(0.25, 0.55, e))
        else c = mix(high, peak, smoothstep(0.55, 0.95, e))
        // textura de vegetación: motas oscuras en tierras bajas
        if (e < 0.4) c = mix(c, [24, 62, 30], clamp((veg - 0.52) * 1.6) * (0.4 - e) * 1.3)
        // crestas de montañas
        if (e > 0.25) c = mix(c, [64, 52, 44], clamp((rg - 0.6) * 2.4) * smoothstep(0.25, 0.55, e) * 0.5)
        if (iceAge || snowy) {
          const lat = iceAge ? 1 - clamp(ny / 0.42) : 0
          c = mix(c, [236, 244, 248], clamp(lat * 1.1 + (e - 0.4) * 1.2 - (1 - veg) * 0.2) * (iceAge ? 0.92 : 0.5))
        }
        if (fertile) c = mix(c, [70, 125, 55], clamp((fertile[o + 3] / 255) * 1.15) * 0.75)
        // sombreado del relieve (hillshade) solo a partir de elevación
        const l = elev[i - (x > 0 ? 1 : 0)], r = elev[i + (x < W - 1 ? 1 : 0)]
        const u = elev[i - (y > 0 ? W : 0)], d = elev[i + (y < H - 1 ? W : 0)]
        const sh = ((r - l) * -1 + (d - u) * -1) * 5.5
        const k = clamp(1 + sh, 0.6, 1.45)
        c = [c[0] * k, c[1] * k, c[2] * k]
        // espuma de costa
        const edge = clamp((0.62 - b1[i]) * 3.2) * clamp((b1[i] - 0.3) * 6)
        c = mix(c, [236, 248, 246], edge * 0.5)
        landImg.data[o] = 255; landImg.data[o + 1] = 255; landImg.data[o + 2] = 255
        landImg.data[o + 3] = 255
      }
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255
    }
  }
  const color = makeCanvas(W, H)
  const cctx = color.getContext('2d')!
  cctx.putImageData(img, 0, 0)
  const land = makeCanvas(W, H)
  land.getContext('2d')!.putImageData(landImg, 0, 0)

  // Río (azul brillante sobre el terreno)
  if (spec.rivers) {
    cctx.save(); cctx.scale(scale, scale)
    const pts = riverPath().map(([x, y]) => [toWorldX(x), toWorldY(y)] as [number, number])
    cctx.lineCap = 'round'; cctx.lineJoin = 'round'
    cctx.strokeStyle = 'rgba(120,225,255,0.35)'; cctx.lineWidth = 26; smoothPath(cctx, pts); cctx.stroke()
    cctx.strokeStyle = '#3aa8d8'; cctx.lineWidth = 11; smoothPath(cctx, pts); cctx.stroke()
    cctx.strokeStyle = '#a8ecff'; cctx.lineWidth = 3; smoothPath(cctx, pts); cctx.stroke()
    cctx.restore()
  }

  // 3) Regiones: relleno translúcido + frontera discontinua con varias fases (para animar el avance de la línea),
  //    recortadas a la tierra y limitadas a su caja envolvente para ahorrar memoria.
  const regions: Terrain['regions'] = []
  const PHASES = 4, DASH = [16, 9]
  for (const region of spec.regions) {
    const poly = regionPolygon(region)
    const pad = 30
    const minx = Math.max(0, Math.min(...poly.map(p => p[0])) - pad), maxx = Math.min(WORLD_W, Math.max(...poly.map(p => p[0])) + pad)
    const miny = Math.max(0, Math.min(...poly.map(p => p[1])) - pad), maxy = Math.min(WORLD_H, Math.max(...poly.map(p => p[1])) + pad)
    const bw = Math.max(2, Math.round((maxx - minx) * scale)), bh = Math.max(2, Math.round((maxy - miny) * scale))
    const trace = (c: CanvasRenderingContext2D) => { c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath() }
    const clipToLand = (c: CanvasRenderingContext2D) => {
      c.globalCompositeOperation = 'destination-in'
      c.drawImage(land, minx * scale, miny * scale, bw, bh, 0, 0, bw, bh)
    }
    const fill = makeCanvas(bw, bh), fctx = fill.getContext('2d')!
    fctx.save(); fctx.scale(scale, scale); fctx.translate(-minx, -miny)
    trace(fctx); fctx.fillStyle = region.color; fctx.globalAlpha = 0.3; fctx.fill(); fctx.restore()
    clipToLand(fctx)
    const borders: AnyCanvas[] = []
    for (let k = 0; k < PHASES; k++) {
      const b = makeCanvas(bw, bh), bctx = b.getContext('2d')!
      bctx.save(); bctx.scale(scale, scale); bctx.translate(-minx, -miny)
      trace(bctx)
      bctx.shadowColor = region.color; bctx.shadowBlur = 18
      bctx.strokeStyle = 'rgba(255,244,214,0.96)'; bctx.lineWidth = 4.5
      bctx.setLineDash(DASH); bctx.lineDashOffset = -(k * (DASH[0] + DASH[1])) / PHASES
      bctx.stroke(); bctx.restore()
      clipToLand(bctx)
      borders.push(b)
    }
    regions.push({ region, fill, borders, x: minx, y: miny, w: maxx - minx, h: maxy - miny, cx: toWorldX(region.cx), cy: toWorldY(region.cy), rpx: region.r * (WORLD_W / WORLD_MARGIN) * 1.9 })
  }

  // 4) Texturas animables: cáusticas del mar y sombras de nubes (periódicas → desplazamiento sin costuras)
  const CS = 384
  const caustics = makeCanvas(CS, CS)
  {
    const cx2 = caustics.getContext('2d')!, d = cx2.createImageData(CS, CS), P = 6
    for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) {
      const n = fbm((x / CS) * P, (y / CS) * P, seedA + 31, 3, P)
      const v = Math.pow(1 - Math.abs(2 * n - 1), 7)
      const o = (y * CS + x) * 4
      d.data[o] = 255; d.data[o + 1] = 255; d.data[o + 2] = 255; d.data[o + 3] = v * 255
    }
    cx2.putImageData(d, 0, 0)
  }
  const clouds = makeCanvas(CS, CS)
  {
    const cx2 = clouds.getContext('2d')!, d = cx2.createImageData(CS, CS), P = 3
    for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) {
      const n = fbm((x / CS) * P, (y / CS) * P, seedB + 77, 4, P)
      const v = smoothstep(0.5, 0.75, n)
      const o = (y * CS + x) * 4
      d.data[o] = 0; d.data[o + 1] = 8; d.data[o + 2] = 20; d.data[o + 3] = v * 120
    }
    cx2.putImageData(d, 0, 0)
  }
  void mulberry32
  return { color, land, caustics, clouds, regions, scale }
}
