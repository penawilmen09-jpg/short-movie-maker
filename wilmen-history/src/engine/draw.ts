// Utilidades de dibujo compartidas por elementos, personajes y paisajes.
import { hexToRgb } from './rng'

export interface Lighting {
  mul: [number, number, number]
  fog: [number, number, number]
  night: boolean
}
export interface G {
  ctx: CanvasRenderingContext2D
  t: number
  L: Lighting
  fogK: number
  seed: number
}

/** Color con iluminación del momento del día y neblina atmosférica por profundidad. */
export function col(g: G, hex: string, shade = 1, a = 1): string {
  const [r, gg, b] = hexToRgb(hex)
  const k = g.fogK
  const f = (v: number, m: number, fg: number) => {
    const x = Math.max(0, Math.min(255, v * shade * m))
    return x + (fg - x) * k
  }
  return `rgba(${f(r, g.L.mul[0], g.L.fog[0]) | 0},${f(gg, g.L.mul[1], g.L.fog[1]) | 0},${f(b, g.L.mul[2], g.L.fog[2]) | 0},${a})`
}

export function poly(ctx: CanvasRenderingContext2D, pts: number[][], fill?: string, stroke?: string, lw = 2) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke() }
}

export function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h)
}

export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill()
}

/** Arco de medio punto (puerta/ventana), base en y, centrado en x. */
export function arch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y)
  ctx.lineTo(x - w / 2, y - h + w / 2)
  ctx.arc(x, y - h + w / 2, w / 2, Math.PI, 0)
  ctx.lineTo(x + w / 2, y)
  ctx.closePath()
  ctx.fillStyle = fill; ctx.fill()
}

export function vgrad(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  for (const [o, c] of stops) g.addColorStop(o, c)
  return g
}
export function hgrad(ctx: CanvasRenderingContext2D, x0: number, x1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0)
  for (const [o, c] of stops) g.addColorStop(o, c)
  return g
}

/** Llama animada (emisiva, sin iluminación). */
export function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, seed = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalCompositeOperation = 'lighter'
  const g = ctx.createRadialGradient(0, -s * 0.5, 2, 0, -s * 0.5, s * 3.2)
  g.addColorStop(0, 'rgba(255,170,60,0.55)'); g.addColorStop(1, 'rgba(255,120,30,0)')
  ctx.fillStyle = g; ctx.fillRect(-s * 3.2, -s * 3.7, s * 6.4, s * 6.4)
  ctx.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 3; i++) {
    const k = [1, 0.72, 0.42][i], c = ['#ff6a1a', '#ffb62e', '#fff1a8'][i]
    const sw = Math.sin(t * (7 + i * 2.3) + seed + i) * s * 0.12
    const h = s * 1.7 * k * (1 + 0.14 * Math.sin(t * 9 + seed * 2 + i * 1.7))
    ctx.beginPath()
    ctx.moveTo(-s * 0.5 * k, 0)
    ctx.bezierCurveTo(-s * 0.62 * k, -h * 0.5, sw - s * 0.2 * k, -h * 0.75, sw, -h)
    ctx.bezierCurveTo(sw + s * 0.25 * k, -h * 0.7, s * 0.65 * k, -h * 0.45, s * 0.5 * k, 0)
    ctx.closePath()
    ctx.fillStyle = c; ctx.fill()
  }
  ctx.restore()
}
