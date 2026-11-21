// Paisajes ilustrados con paralaje: cielo, sol/luna, nubes, montañas, mar, terreno, elementos y partículas.
import type { Biome, Prop, Scene, TimeOfDay } from './types'
import { DESIGN_H as H, DESIGN_W as W } from './types'
import { cameraAt } from './camera'
import { clamp, lerp, mulberry32, noise1 } from './rng'
import { type G, type Lighting, col, vgrad, ellipse } from './draw'
import { drawProp } from './elements'

interface Sky { stops: [number, string][]; mul: [number, number, number]; fog: [number, number, number]; cloud: string; sun?: { x: number; y: number; c: string; r: number }; stars?: boolean; moon?: boolean }
const SKY: Record<TimeOfDay, Sky> = {
  day: { stops: [[0, '#3a78c0'], [0.55, '#8cc2e6'], [1, '#d6ecf4']], mul: [1, 1, 1], fog: [205, 228, 240], cloud: '255,255,255', sun: { x: 0.72, y: 0.2, c: '255,245,200', r: 70 } },
  dawn: { stops: [[0, '#47589a'], [0.5, '#d98f93'], [1, '#ffd9a0']], mul: [1, 0.93, 0.88], fog: [246, 204, 176], cloud: '255,214,200', sun: { x: 0.3, y: 0.5, c: '255,226,160', r: 96 } },
  sunset: { stops: [[0, '#2a2a5e'], [0.45, '#b8486a'], [0.85, '#ff9b4f'], [1, '#ffd28a']], mul: [1, 0.8, 0.66], fog: [240, 164, 112], cloud: '255,170,140', sun: { x: 0.64, y: 0.5, c: '255,190,110', r: 120 } },
  night: { stops: [[0, '#040712'], [0.6, '#10193a'], [1, '#26386b']], mul: [0.42, 0.5, 0.8], fog: [34, 48, 92], cloud: '70,86,130', stars: true, moon: true },
  storm: { stops: [[0, '#242a33'], [0.6, '#586270'], [1, '#8d97a3']], mul: [0.72, 0.76, 0.84], fog: [122, 132, 144], cloud: '70,78,90' }
}

const GROUND: Record<Biome, { far: string[]; top: string; bottom: string; mountain: string }> = {
  temperate: { far: ['#6f9658', '#5a8448'], top: '#6e9a4e', bottom: '#355f2d', mountain: '#7d8da0' },
  mediterranean: { far: ['#94a05c', '#83904f'], top: '#a2aa5e', bottom: '#667536', mountain: '#9a8f86' },
  desert: { far: ['#dcba7c', '#cfa866'], top: '#e0be80', bottom: '#b3854a', mountain: '#b99a72' },
  tundra: { far: ['#d4dee6', '#c2cfda'], top: '#eaf0f4', bottom: '#aabccb', mountain: '#9fb2c4' },
  steppe: { far: ['#b8ad66', '#a89c5a'], top: '#bdb166', bottom: '#8a7e42', mountain: '#9b8d78' },
  tropical: { far: ['#4f9a5a', '#3f8a4c'], top: '#4a9a55', bottom: '#256a3a', mountain: '#6f8f86' }
}

const HORIZON = 0.5
const baseY = (depth: number, groundTop: number) => H * (groundTop + 0.012 + (0.9 - groundTop - 0.012) * Math.pow(depth, 1.15))
const depthScale = (depth: number) => lerp(0.5, 1.55, Math.pow(depth, 0.9))

function skyFill(ctx: CanvasRenderingContext2D, sky: Sky, t: number, storm: boolean) {
  ctx.fillStyle = vgrad(ctx, -200, H * HORIZON + 40, sky.stops.map(([o, c]) => [o, c] as [number, string]))
  ctx.fillRect(-400, -400, W + 800, H + 800)
  if (sky.stars) {
    const r = mulberry32(5)
    for (let i = 0; i < 160; i++) {
      const x = r() * (W + 400) - 200, y = r() * H * 0.5, s = r() * 1.8 + 0.5
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.8 + r()) + i))
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, s, s)
    }
    ctx.globalAlpha = 1
  }
  void storm
}

function sunMoon(ctx: CanvasRenderingContext2D, sky: Sky, shiftX: number) {
  if (sky.sun) {
    const x = sky.sun.x * W + shiftX, y = sky.sun.y * H, r = sky.sun.r
    const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 5)
    g.addColorStop(0, `rgba(${sky.sun.c},0.9)`); g.addColorStop(0.2, `rgba(${sky.sun.c},0.35)`); g.addColorStop(1, `rgba(${sky.sun.c},0)`)
    ctx.fillStyle = g; ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10)
    ctx.fillStyle = `rgba(${sky.sun.c},1)`; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill()
  }
  if (sky.moon) {
    const x = 0.7 * W + shiftX, y = 0.16 * H
    const g = ctx.createRadialGradient(x, y, 20, x, y, 260)
    g.addColorStop(0, 'rgba(200,220,255,0.45)'); g.addColorStop(1, 'rgba(200,220,255,0)')
    ctx.fillStyle = g; ctx.fillRect(x - 260, y - 260, 520, 520)
    ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(x, y, 62, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(160,175,205,0.55)'
    for (const [dx, dy, r] of [[-18, -10, 14], [16, 14, 10], [10, -26, 8], [-20, 24, 9]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill() }
  }
}

function clouds(ctx: CanvasRenderingContext2D, sky: Sky, t: number, seed: number, shiftX: number, storm: boolean) {
  const r = mulberry32(seed * 3 + 1)
  const n = storm ? 12 : 8
  for (let i = 0; i < n; i++) {
    const y = H * (0.07 + r() * 0.34), s = 0.7 + r() * 1.1, sp = 5 + r() * 9
    const x = ((r() * (W + 700) + t * sp * (storm ? 2 : 1)) % (W + 700)) - 350 + shiftX * 0.25
    ctx.globalAlpha = storm ? 0.9 : 0.55 + r() * 0.3
    for (let j = 0; j < 6; j++) {
      const dx = (j - 2.5) * 52 * s, dy = Math.sin(j * 1.7) * 14 * s
      ellipse(ctx, x + dx, y + dy, 68 * s, 30 * s, `rgba(${sky.cloud},0.85)`)
    }
    ellipse(ctx, x, y + 22 * s, 190 * s, 20 * s, `rgba(${sky.cloud},0.6)`)
  }
  ctx.globalAlpha = 1
}

function mountains(g: G, shiftX: number, biome: Biome, seed: number, snow: boolean, sky: Sky) {
  const c = g.ctx
  const pal = GROUND[biome].mountain
  const layers = [
    { y: H * (HORIZON - 0.1), amp: 210, sc: 520, depth: 0.06, fog: 0.62, sh: 1.1 },
    { y: H * (HORIZON - 0.045), amp: 170, sc: 420, depth: 0.14, fog: 0.4, sh: 1.0 },
    { y: H * (HORIZON - 0.003), amp: 120, sc: 360, depth: 0.28, fog: 0.22, sh: 0.9 }
  ]
  layers.forEach((L, li) => {
    g.fogK = L.fog
    const sx = shiftX * (0.25 + L.depth)
    const top = (x: number) => L.y - L.amp * Math.pow(noise1((x - sx) / L.sc + 4 + li * 7, seed + li * 31, 4), 1.35) * 1.5
    c.beginPath(); c.moveTo(-200, H);
    for (let x = -200; x <= W + 200; x += 12) c.lineTo(x, top(x))
    c.lineTo(W + 200, H); c.closePath()
    c.fillStyle = vgrad(c, L.y - L.amp * 1.5, L.y + 60, [[0, col(g, snow ? '#f4f8fb' : pal, L.sh * 1.08)], [snow ? 0.3 : 0.5, col(g, pal, L.sh)], [1, col(g, pal, L.sh * 0.85)]])
    c.fill()
    // luz lateral suave sobre las laderas
    c.save(); c.clip()
    const lg = c.createLinearGradient(0, 0, W, 0)
    lg.addColorStop(0, 'rgba(255,255,255,0.10)'); lg.addColorStop(0.6, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(10,15,40,0.16)')
    c.fillStyle = lg; c.fillRect(-200, 0, W + 400, H)
    c.restore()
  })
  g.fogK = 0
  void sky
}

function ground(g: G, shiftX: number, biome: Biome, seed: number, groundTop: number, dunes: boolean) {
  const c = g.ctx, pal = GROUND[biome], gt = groundTop * H
  // colinas lejanas
  pal.far.forEach((hex, i) => {
    g.fogK = 0.35 - i * 0.12
    const base = gt - 22 + i * 26, amp = 60 - i * 18, sc = 300 + i * 120
    c.beginPath(); c.moveTo(-200, H)
    for (let x = -200; x <= W + 200; x += 14) {
      const yy = dunes ? base - Math.abs(Math.sin((x - shiftX * (0.4 + i * 0.2)) / (sc * 0.6) + i * 2)) * amp * 1.2 : base - noise1((x - shiftX * (0.45 + i * 0.2)) / sc + i * 9, seed + 90 + i, 3) * amp
      c.lineTo(x, yy)
    }
    c.lineTo(W + 200, H); c.closePath()
    c.fillStyle = col(g, hex); c.fill()
  })
  g.fogK = 0.12
  c.fillStyle = vgrad(c, gt, H, [[0, col(g, pal.top)], [1, col(g, pal.bottom)]])
  c.fillRect(-200, gt, W + 400, H - gt + 200)
  // franjas de campos / dunas con textura
  g.fogK = 0
  for (let i = 0; i < 9; i++) {
    const k = Math.pow(i / 9, 1.4), y = gt + k * (H - gt)
    c.beginPath(); c.moveTo(-200, y + 400)
    for (let x = -200; x <= W + 200; x += 20) c.lineTo(x, y + Math.sin((x - shiftX * (0.8 + k)) / (260 + i * 60) + i) * (6 + k * 26))
    c.lineTo(W + 200, y + 400); c.closePath()
    c.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)'; c.fill()
  }
}

function foregroundTufts(g: G, shiftX: number, biome: Biome, seed: number) {
  const c = g.ctx, r = mulberry32(seed + 55)
  const pal = GROUND[biome]
  g.fogK = 0
  for (let i = 0; i < 90; i++) {
    const depth = Math.pow(r(), 0.6), x = r() * (W + 400) - 200 + shiftX * (0.9 + depth)
    const y = baseY(depth * 0.8 + 0.2, HORIZON) + r() * 30, s = 10 + depth * 30
    const sw = Math.sin(g.t * 1.6 + i) * s * 0.18
    c.strokeStyle = col(g, pal.bottom, 0.8 + r() * 0.5); c.lineWidth = 2 + depth * 2.5; c.lineCap = 'round'
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * s * 0.18, y); c.quadraticCurveTo(x + k * s * 0.3, y - s * 0.6, x + k * s * 0.6 + sw, y - s); c.stroke() }
  }
}

function sea(g: G, shiftX: number, sky: Sky, groundTop: number) {
  const c = g.ctx, y0 = H * HORIZON, y1 = groundTop * H + 30
  const base = sky.stops[sky.stops.length - 1][1]
  c.fillStyle = vgrad(c, y0, y1, [[0, col(g, '#5c9fc2', 1.0)], [1, col(g, '#1d5f86', 0.95)]])
  c.fillRect(-200, y0, W + 400, y1 - y0)
  c.fillStyle = vgrad(c, y0, y0 + 80, [[0, `rgba(${sky.fog.join(',')},0.7)`], [1, `rgba(${sky.fog.join(',')},0)`]])
  c.fillRect(-200, y0, W + 400, 80)
  // reflejo del sol y olas
  const r = mulberry32(8)
  for (let i = 0; i < 150; i++) {
    const k = Math.pow(r(), 1.2), y = y0 + 6 + k * (y1 - y0 - 10), w = 18 + k * 90
    const x = ((r() * (W + 400) + g.t * (6 + k * 18) * (i % 2 ? 1 : -1)) % (W + 400)) - 200 + shiftX * 0.5
    const a = (0.1 + 0.3 * Math.abs(Math.sin(g.t * 1.5 + i))) * (0.4 + k * 0.6)
    c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x, y, w, 2 + k * 2)
  }
  if (sky.sun) {
    const sx = sky.sun.x * W + shiftX * 0.3
    for (let i = 0; i < 40; i++) {
      const k = i / 40, y = y0 + k * (y1 - y0), w = (30 + k * 120) * (0.6 + 0.4 * Math.sin(g.t * 3 + i))
      c.fillStyle = `rgba(${sky.sun.c},${0.5 * (1 - k * 0.6)})`; c.fillRect(sx - w / 2, y, w, 3)
    }
  }
  void base
}

function particles(ctx: CanvasRenderingContext2D, kind: string, t: number, seed: number, storm: boolean) {
  const r = mulberry32(seed + 700)
  if (kind === 'dust' || kind === 'none') {
    if (kind === 'none') return
    for (let i = 0; i < 40; i++) {
      const x = ((r() * W + t * (14 + r() * 20)) % (W + 40)) - 20, y = r() * H * 0.9 + Math.sin(t * 0.8 + i) * 18
      ctx.fillStyle = `rgba(255,240,200,${0.15 + r() * 0.3})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + r() * 2.5, 0, Math.PI * 2); ctx.fill()
    }
  } else if (kind === 'snow') {
    for (let i = 0; i < 120; i++) {
      const sp = 60 + r() * 90, x = ((r() * W + Math.sin(t + i) * 30) % W + W) % W, y = (r() * H + t * sp) % H
      ctx.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`; ctx.beginPath(); ctx.arc(x, y, 2 + r() * 3.5, 0, Math.PI * 2); ctx.fill()
    }
  } else if (kind === 'embers') {
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 50; i++) {
      const sp = 40 + r() * 80, x = r() * W + Math.sin(t * 1.5 + i) * 24, y = H - ((r() * H + t * sp) % H)
      ctx.fillStyle = `rgba(255,${130 + r() * 90},60,${0.35 + r() * 0.5})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + r() * 2.5, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  } else if (kind === 'birds') {
    ctx.strokeStyle = 'rgba(20,20,30,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'
    for (let i = 0; i < 7; i++) {
      const x = ((r() * W + t * (60 + r() * 30)) % (W + 200)) - 100, y = H * (0.12 + r() * 0.25) + Math.sin(t * 0.7 + i) * 24
      const f = Math.sin(t * 9 + i * 2) * 12
      ctx.beginPath(); ctx.moveTo(x - 18, y - f * 0.5); ctx.quadraticCurveTo(x - 8, y - 6 - f, x, y); ctx.quadraticCurveTo(x + 8, y - 6 - f, x + 18, y - f * 0.5); ctx.stroke()
    }
  } else if (kind === 'leaves') {
    for (let i = 0; i < 26; i++) {
      const x = ((r() * W + t * 40 + Math.sin(t + i) * 40) % (W + 60)) - 30, y = (r() * H + t * (60 + r() * 40)) % H
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i)
      ctx.fillStyle = ['#c2823a', '#a65f2a', '#d9a441'][i % 3]; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore()
    }
  }
  if (storm) {
    ctx.strokeStyle = 'rgba(200,215,235,0.45)'; ctx.lineWidth = 2
    for (let i = 0; i < 160; i++) {
      const x = r() * (W + 200), y = (r() * H + t * 1400) % H
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 44); ctx.stroke()
    }
    const f = Math.max(0, Math.sin(t * 1.3) * Math.sin(t * 7.1) - 0.8) * 5
    if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, f)})`; ctx.fillRect(0, 0, W, H) }
  }
}

function lightOverlay(ctx: CanvasRenderingContext2D, time: TimeOfDay, sky: Sky, shiftX: number, t: number) {
  ctx.save()
  if (time === 'sunset' || time === 'dawn') {
    ctx.globalCompositeOperation = 'soft-light'
    ctx.fillStyle = vgrad(ctx, 0, H, [[0, 'rgba(255,120,80,0)'], [0.55, 'rgba(255,140,70,0.55)'], [1, 'rgba(255,100,40,0.15)']])
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'lighter'
    const sx = (sky.sun?.x ?? 0.5) * W + shiftX, sy = (sky.sun?.y ?? 0.5) * H
    for (let i = 0; i < 9; i++) {
      const a = -0.2 + i * 0.28 + Math.sin(t * 0.25 + i) * 0.04
      const g = ctx.createLinearGradient(sx, sy, sx + Math.sin(a) * 1800, sy + Math.cos(a) * 1800)
      g.addColorStop(0, 'rgba(255,200,120,0.07)'); g.addColorStop(1, 'rgba(255,200,120,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy)
      ctx.lineTo(sx + Math.sin(a - 0.06) * 2000, sy + Math.cos(a - 0.06) * 2000); ctx.lineTo(sx + Math.sin(a + 0.06) * 2000, sy + Math.cos(a + 0.06) * 2000); ctx.fill()
    }
  } else if (time === 'night') {
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = 'rgba(60,80,170,0.25)'; ctx.fillRect(0, 0, W, H)
  } else if (time === 'day') {
    ctx.globalCompositeOperation = 'soft-light'
    ctx.fillStyle = vgrad(ctx, 0, H, [[0, 'rgba(255,255,255,0.18)'], [1, 'rgba(0,0,30,0.1)']]); ctx.fillRect(0, 0, W, H)
  }
  ctx.restore()
}

export function renderLandscape(ctx: CanvasRenderingContext2D, scene: Scene, t: number, p: number, speed: number, overlayOnly = false) {
  const spec = scene.visual.landscape!
  const sky = SKY[spec.time]
  const seed = scene.visual.seed
  const cam = cameraAt(scene.visual.camera.move, p, scene.visual.camera.intensity * speed)
  const L: Lighting = { mul: sky.mul, fog: sky.fog, night: spec.time === 'night' }
  const g: G = { ctx, t: t * speed, L, fogK: 0, seed }
  const groundTop = spec.sea ? HORIZON + 0.2 : HORIZON
  const shiftX = cam.px * W

  ctx.save()
  ctx.translate(W / 2 + cam.px * W * 0.5, H * 0.62 + cam.py * H)
  ctx.scale(cam.zoom, cam.zoom)
  ctx.translate(-W / 2, -H * 0.62)

  if (!overlayOnly) {
    skyFill(ctx, sky, g.t, spec.time === 'storm')
    sunMoon(ctx, sky, shiftX * 0.1)
    clouds(ctx, sky, g.t, seed, shiftX, spec.time === 'storm')
    if (spec.mountains) mountains(g, shiftX, spec.biome, seed, !!spec.snow, sky)
    if (spec.sea) sea(g, shiftX, sky, groundTop)
    ground(g, shiftX, spec.biome, seed, groundTop, !!spec.dunes)
    // neblina de horizonte
    ctx.fillStyle = vgrad(ctx, H * HORIZON - 60, H * HORIZON + 50, [[0, `rgba(${sky.fog.join(',')},0)`], [0.5, `rgba(${sky.fog.join(',')},0.38)`], [1, `rgba(${sky.fog.join(',')},0)`]])
    ctx.fillRect(-300, H * HORIZON - 60, W + 600, 110)
  }

  // elementos ordenados por profundidad (lejos → cerca)
  const props: Prop[] = [...spec.props].sort((a, b) => a.depth - b.depth)
  for (const pr of props) {
    const onSea = spec.sea && (pr.type === 'ship' || pr.type === 'trireme' || pr.type === 'felucca')
    const y = onSea ? H * (HORIZON + 0.035 + pr.depth * (groundTop - HORIZON - 0.04)) : baseY(pr.depth, groundTop)
    const sc = (onSea ? lerp(0.45, 1.05, pr.depth) : depthScale(pr.depth)) * (pr.scale ?? 1)
    const x = pr.x * W + shiftX * (0.15 + pr.depth * 1.0)
    g.fogK = overlayOnly ? 0 : clamp((1 - pr.depth) * 0.45 - 0.08, 0, 0.5)
    ctx.save()
    ctx.translate(x, y)
    // sombra de contacto
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 3, 110 * sc, 12 * sc, 0, 0, Math.PI * 2); ctx.fill()
    ctx.scale((pr.flip ? -1 : 1) * sc, sc)
    drawProp(g, pr)
    ctx.restore()
  }
  g.fogK = 0
  if (!overlayOnly) {
    foregroundTufts(g, shiftX, spec.biome, seed)
    lightOverlay(ctx, spec.time, sky, shiftX * 0.1, g.t)
  }
  ctx.restore()
  if (!overlayOnly) particles(ctx, scene.visual.particles, g.t, seed, spec.time === 'storm')
}
