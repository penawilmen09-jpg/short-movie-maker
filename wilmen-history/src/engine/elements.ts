// Biblioteca de elementos ilustrados reutilizables. Origen (0,0) = base centrada en el suelo; y negativo = arriba.
import type { Prop, PropType } from './types'
import { type G, col, poly, rect, ellipse, arch, vgrad, hgrad, flame } from './draw'
import { drawPerson } from './people'
import { mulberry32 } from './rng'

type Drawer = (g: G, p: Prop) => void

const stoneRow = (g: G, x: number, y: number, w: number, h: number, base: string, n = 4, seed = 1) => {
  const c = g.ctx, r = mulberry32(seed)
  rect(c, x, y, w, h, col(g, base))
  for (let i = 1; i < n; i++) rect(c, x, y + (h / n) * i, w, 1.5, col(g, base, 0.8))
  for (let i = 0; i < n; i++) for (let j = 0; j < w / 34; j++) rect(c, x + j * 34 + r() * 20, y + (h / n) * i, 1.5, h / n, col(g, base, 0.85))
}

const column = (g: G, x: number, h: number, w = 26, base = '#e8dfca') => {
  const c = g.ctx
  c.fillStyle = hgrad(c, x - w / 2, x + w / 2, [[0, col(g, base, 1.05)], [0.55, col(g, base, 0.98)], [1, col(g, base, 0.7)]])
  c.fillRect(x - w / 2, -h, w, h)
  for (let i = -2; i <= 2; i++) rect(c, x + i * (w / 5.5), -h + 8, 1.4, h - 14, col(g, base, 0.78))
  rect(c, x - w / 2 - 4, -h - 8, w + 8, 10, col(g, base, 1.05))
  rect(c, x - w / 2 - 5, -8, w + 10, 8, col(g, base, 0.92))
}

const DRAW: Record<PropType, Drawer> = {
  colosseum(g) {
    const c = g.ctx, W = 560, H = 210
    c.fillStyle = hgrad(c, -W / 2, W / 2, [[0, col(g, '#e0c999')], [0.55, col(g, '#cfb383')], [1, col(g, '#8f7a58')]])
    // fachada elíptica en perspectiva
    c.beginPath(); c.moveTo(-W / 2, 0); c.lineTo(-W / 2, -H + 12); c.quadraticCurveTo(0, -H - 14, W / 2, -H + 12); c.lineTo(W / 2, 0)
    c.quadraticCurveTo(0, 18, -W / 2, 0); c.closePath(); c.fill()
    const dark = col(g, '#3a2c1d')
    const tiers = 3, th = (H - 40) / tiers
    for (let t = 0; t < tiers; t++) {
      const y = -t * th - 6
      const n = 16
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + 22 + i * ((W - 44) / (n - 1))
        const shade = 1 - Math.abs(x) / W * 0.2
        arch(c, x, y + (Math.abs(x) / W) * 8 * (t === 0 ? 1.6 : 0.8) * 0 - (Math.abs(x) / (W / 2)) ** 2 * 5 * 0, 15, th - 12, col(g, '#2f2418', shade))
      }
      rect(c, -W / 2, y - th + 4, W, 3.5, col(g, '#a58b60'))
    }
    // ático con ventanas
    for (let i = 0; i < 24; i++) rect(c, -W / 2 + 14 + i * ((W - 36) / 23), -H + 10 + (Math.abs(-W / 2 + 14 + i * ((W - 36) / 23)) / (W / 2)) ** 2 * 8, 8, 12, dark)
    c.fillStyle = hgrad(c, W / 2 - 110, W / 2, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,0,0.35)']]); c.fillRect(W / 2 - 110, -H, 110, H)
  },
  temple(g) {
    const c = g.ctx
    rect(c, -190, -22, 380, 22, col(g, '#d9cfb8', 0.9)); rect(c, -176, -42, 352, 20, col(g, '#e3d9c1'))
    for (let i = 0; i < 6; i++) column(g, -140 + i * 56, 170, 30, '#ece3cf')
    rect(c, -190, -232, 380, 22, col(g, '#e6dcc4')); rect(c, -190, -212, 380, 8, col(g, '#cdbf9f'))
    poly(c, [[-200, -232], [200, -232], [0, -306]], col(g, '#efe6d2'))
    poly(c, [[-160, -238], [160, -238], [0, -292]], col(g, '#d4c7a8'))
    for (let i = 0; i < 16; i++) poly(c, [[-198 + i * 26, -232], [-186 + i * 26, -232], [-186 + i * 26, -243], [-198 + i * 26, -243]], col(g, '#b5573a'))
  },
  aqueduct(g) {
    const c = g.ctx, W = 760
    for (let tier = 0; tier < 2; tier++) {
      const y0 = -tier * 130, h = 130, n = tier === 0 ? 8 : 16, w = W / n
      stoneRow(g, -W / 2, y0 - h, W, h, '#c9ad7d', 5, 3 + tier)
      for (let i = 0; i < n; i++) arch(c, -W / 2 + w * (i + 0.5), y0, w * 0.62, h * 0.78, col(g, '#2e2518', 0.9))
      rect(c, -W / 2, y0 - h - 4, W, 6, col(g, '#a98f62'))
    }
    rect(c, -W / 2, -274, W, 14, col(g, '#b09667'))
    rect(c, -W / 2 + 6, -262, W - 12, 5, col(g, '#4aa1c8', 1))
  },
  columns(g, p) {
    const v = p.variant ?? 0
    for (let i = 0; i < 5; i++) {
      const h = i === 2 && v ? 90 : 150 + (i % 2) * 26
      column(g, -150 + i * 75, h, 28)
    }
    rect(g.ctx, -190, -176 + 150 - 140, 0, 0, '#000')
    rect(g.ctx, -190, -26, 380, 26, col(g, '#cdbf9f'))
    rect(g.ctx, -178, -8, 356, 8, col(g, '#bdb08f'))
    if (!v) rect(g.ctx, -176, -194, 352, 16, col(g, '#e3d9c1'))
  },
  forum(g, p) { DRAW.columns(g, { ...p, variant: 0 }) },
  domus(g, p) {
    const c = g.ctx, v = p.variant ?? 0
    rect(c, -120, -140, 240, 140, col(g, v ? '#e2c9a2' : '#efe3cc'))
    rect(c, 70, -140, 50, 140, col(g, '#000', 1, 0.14))
    poly(c, [[-140, -140], [140, -140], [100, -196], [-100, -196]], col(g, '#b8553a'))
    for (let i = 0; i < 9; i++) rect(c, -130 + i * 30, -190 + (i % 2), 3, 48, col(g, '#8f3d28'))
    arch(c, -30, 0, 50, 90, col(g, '#2a1d12'))
    arch(c, 50, -50, 28, 46, col(g, '#2a1d12'))
    rect(c, -120, -12, 240, 12, col(g, '#b9a581'))
  },
  pyramid(g, p) {
    const c = g.ctx, W = 600 * (p.variant ? 0.7 : 1), H = 400 * (p.variant ? 0.7 : 1)
    poly(c, [[-W / 2, 0], [0, -H], [W * 0.1, 0]], col(g, '#e6c485'))
    poly(c, [[W * 0.1, 0], [0, -H], [W / 2, 0]], col(g, '#b88c4d'))
    for (let i = 1; i < 14; i++) {
      const y = -i * (H / 14), k = 1 - i / 14
      rect(c, -W / 2 * k + W * 0.02 * (i / 14), y, W * k * 0.99, 1.4, col(g, '#8b6a38', 1, 0.45))
    }
    poly(c, [[-W / 2, 0], [0, -H], [-W * 0.03, -H * 0.2]], col(g, '#fff', 1, 0.07))
  },
  sphinx(g) {
    const c = g.ctx
    c.fillStyle = vgrad(c, -170, 0, [[0, col(g, '#e6c585')], [1, col(g, '#b88f4f')]])
    c.beginPath(); c.moveTo(-200, 0); c.quadraticCurveTo(-215, -96, -130, -108); c.quadraticCurveTo(-30, -122, 30, -104)
    c.quadraticCurveTo(66, -122, 70, -170); c.lineTo(112, -170); c.quadraticCurveTo(122, -110, 128, -72); c.lineTo(230, -58); c.lineTo(230, 0); c.closePath(); c.fill()
    rect(c, 120, -46, 110, 4, col(g, '#8f6c34', 1, 0.5))
    // cabeza con nemes y rostro
    poly(c, [[48, -176], [62, -278], [126, -278], [142, -176], [118, -164], [60, -168]], col(g, '#c9a15a'))
    poly(c, [[70, -272], [118, -272], [124, -196], [76, -196]], col(g, '#dcb673'))
    rect(c, 104, -246, 9, 5, col(g, '#4a3418')); rect(c, 112, -226, 12, 4, col(g, '#8c6a36'))
    for (let i = 0; i < 3; i++) rect(c, 52 + i * 3, -270 + i * 30, 12, 3, col(g, '#8f6c34', 1, 0.6))
    ellipse(c, 126, -176, 10, 8, col(g, '#cfa862'))
  },
  obelisk(g) {
    const c = g.ctx
    c.fillStyle = hgrad(c, -22, 22, [[0, col(g, '#d9b97c')], [1, col(g, '#9c7a45')]])
    poly(c, [[-26, 0], [26, 0], [16, -330], [-16, -330]], undefined)
    c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.lineTo(16, -330); c.lineTo(-16, -330); c.closePath(); c.fill()
    poly(c, [[-16, -330], [16, -330], [0, -372]], col(g, '#f0d78a'))
    for (let i = 0; i < 8; i++) rect(c, -4, -300 + i * 34, 8, 14, col(g, '#6a4c26', 1, 0.5))
  },
  palm(g, p) {
    const c = g.ctx, sway = Math.sin(g.t * 1.1 + (p.x || 0) * 9) * 0.05
    c.save(); c.rotate(sway)
    c.strokeStyle = col(g, '#7a5a35'); c.lineWidth = 14; c.lineCap = 'round'
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -120, 6, -250); c.stroke()
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.95 + i * (Math.PI * 0.95 / 8) * 1.05 + Math.sin(g.t * 1.7 + i) * 0.04
      c.save(); c.translate(6, -250); c.rotate(a * 0.0);
      c.strokeStyle = col(g, '#3f7d3a', i % 2 ? 0.9 : 1.1); c.lineWidth = 7
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * 60, Math.sin(a) * 60 - 30, Math.cos(a) * 110, Math.sin(a) * 90 + 28); c.stroke()
      c.restore()
    }
    ellipse(c, 6, -246, 8, 8, col(g, '#6a4a2a'))
    c.restore()
  },
  'egypt-temple'(g) {
    const c = g.ctx
    for (const s of [-1, 1]) {
      poly(c, [[s * 40, 0], [s * 160, 0], [s * 148, -250], [s * 52, -250]], col(g, s > 0 ? '#c29a5a' : '#dcb878'))
      rect(c, s * 100 - 38, -250, 76, 12, col(g, '#a57d41'))
      for (let i = 0; i < 4; i++) rect(c, s * 100 - 24, -200 + i * 36, 48, 10, col(g, i % 2 ? '#2f7fa8' : '#b5543a', 1, 0.85))
    }
    rect(c, -52, -170, 104, 170, col(g, '#2a1d12', 1, 0.9))
    rect(c, -62, -184, 124, 18, col(g, '#d4aa68'))
    for (const s of [-1, 1]) { rect(c, s * 100 - 2, -330, 4, 80, col(g, '#6a4c26')); poly(c, [[s * 100 + 2, -330], [s * 100 + 2 + 30, -318 + Math.sin(g.t * 3 + s) * 3], [s * 100 + 2, -304]], col(g, '#c0392b')) }
  },
  felucca(g) {
    const c = g.ctx, bob = Math.sin(g.t * 1.6) * 3
    c.save(); c.translate(0, bob)
    poly(c, [[-90, -22], [100, -22], [70, 6], [-70, 6]], col(g, '#6a4a2c'))
    rect(c, -90, -26, 190, 6, col(g, '#8d6a40'))
    rect(c, -4, -190, 6, 168, col(g, '#4f3a22'))
    poly(c, [[-2, -186], [-2, -34], [-118, -34]], col(g, '#f3ecda'))
    poly(c, [[3, -186], [3, -34], [88, -34]], col(g, '#e2d8c0'))
    c.restore()
  },
  castle(g) {
    const c = g.ctx
    const tower = (x: number, w: number, h: number, roof: string) => {
      c.fillStyle = hgrad(c, x - w / 2, x + w / 2, [[0, col(g, '#c9c3b6')], [1, col(g, '#8d877b')]]); c.fillRect(x - w / 2, -h, w, h)
      for (let i = 0; i < 5; i++) rect(c, x - w / 2 + i * (w / 5), -h - 14, w / 9, 16, col(g, '#b3ad9f'))
      stoneRow(g, x - w / 2, -h + 20, w, h - 20, '#b9b3a5', 8, Math.floor(w))
      poly(c, [[x - w / 2 - 8, -h - 14], [x + w / 2 + 8, -h - 14], [x, -h - 90]], col(g, roof))
      arch(c, x, -h * 0.55, 14, 34, col(g, '#241a10'))
    }
    stoneRow(g, -250, -150, 500, 150, '#b9b3a5', 6, 9)
    for (let i = 0; i < 16; i++) rect(c, -250 + i * 31.5, -168, 20, 20, col(g, '#a9a395'))
    arch(c, 0, 0, 80, 110, col(g, '#2a1d12'))
    for (let i = -3; i <= 3; i++) rect(c, i * 10 - 2, -108, 3, 108, col(g, '#4f4f4f', 1, 0.8))
    tower(-230, 84, 280, '#8d2f2f'); tower(230, 84, 280, '#8d2f2f'); tower(0, 120, 340, '#2f4f8d')
    // banderas
    for (const [x, y, k] of [[-230, -370, 0], [230, -370, 1.4], [0, -430, 0.7]] as const) {
      rect(c, x - 1.5, y, 3, 60, col(g, '#3a3a3a'))
      c.beginPath(); c.moveTo(x + 1.5, y + 2)
      for (let i = 0; i <= 8; i++) c.lineTo(x + 1.5 + i * 6, y + 2 + Math.sin(g.t * 5 + i * 0.7 + k) * 4)
      for (let i = 8; i >= 0; i--) c.lineTo(x + 1.5 + i * 6, y + 26 + Math.sin(g.t * 5 + i * 0.7 + k) * 4)
      c.closePath(); c.fillStyle = col(g, k > 1 ? '#e0b53d' : '#c0392b'); c.fill()
    }
  },
  house(g, p) {
    const c = g.ctx, v = p.variant ?? 0
    rect(c, -90, -110, 180, 110, col(g, v ? '#d9c9a8' : '#e7dcc0'))
    for (const x of [-90, -30, 30, 88]) rect(c, x - 3, -110, 6, 110, col(g, '#4f3822'))
    rect(c, -90, -112, 180, 6, col(g, '#4f3822')); rect(c, -90, -56, 180, 5, col(g, '#4f3822'))
    poly(c, [[-112, -108], [112, -108], [58, -190], [-58, -190]], col(g, v ? '#7a4a2c' : '#8a6a3c'))
    for (let i = 0; i < 6; i++) rect(c, -100 + i * 36, -108 - (i % 2) * 2, 2, -0.1, '#000')
    rect(c, -16, -62, 32, 62, col(g, '#3a2616')); rect(c, 38, -88, 28, 26, col(g, '#e6c15a', 1, g.L.night ? 1 : 0.5))
    rect(c, 50, -208, 22, 40, col(g, '#8d8478'))
    for (let i = 0; i < 4; i++) {
      const a = (g.t * 0.5 + i * 0.25) % 1
      g.ctx.globalAlpha = (1 - a) * 0.5
      ellipse(c, 61 + a * 18 + Math.sin(a * 6) * 4, -216 - a * 70, 10 + a * 14, 8 + a * 10, col(g, '#cfd2d6'))
    }
    g.ctx.globalAlpha = 1
  },
  windmill(g) {
    const c = g.ctx
    poly(c, [[-48, 0], [48, 0], [30, -190], [-30, -190]], col(g, '#dcd3bd'))
    poly(c, [[-34, -190], [34, -190], [0, -250]], col(g, '#7a4a2c'))
    arch(c, 0, 0, 28, 46, col(g, '#2a1d12'))
    c.save(); c.translate(0, -205); c.rotate(g.t * 0.6)
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate((i * Math.PI) / 2)
      rect(c, -3, -150, 6, 150, col(g, '#5a3f26'))
      rect(c, 6, -146, 28, 100, col(g, '#efe7d2'))
      for (let j = 0; j < 5; j++) rect(c, 6, -140 + j * 20, 28, 1.5, col(g, '#7a5a38'))
      c.restore()
    }
    ellipse(c, 0, 0, 8, 8, col(g, '#3a2a1a'))
    c.restore()
  },
  church(g) {
    const c = g.ctx
    stoneRow(g, -150, -150, 220, 150, '#d3ccbd', 6, 4)
    poly(c, [[-160, -150], [80, -150], [40, -210], [-120, -210]], col(g, '#6c5a48'))
    stoneRow(g, 70, -280, 70, 280, '#c8c1b1', 9, 6)
    poly(c, [[62, -280], [148, -280], [105, -390]], col(g, '#4f6a8a'))
    rect(c, 103, -420, 4, 32, col(g, '#e1b93c')); rect(c, 95, -410, 20, 4, col(g, '#e1b93c'))
    arch(c, 105, -220, 26, 60, col(g, '#241a10'))
    arch(c, -50, 0, 44, 90, col(g, '#2a1d12'))
    for (const x of [-100, 0]) { arch(c, x, -70, 20, 50, col(g, '#2f5f8f')); rect(c, x - 1, -118, 2, 48, col(g, '#e8e1cf')) }
  },
  tower(g) {
    const c = g.ctx
    c.fillStyle = hgrad(c, -45, 45, [[0, col(g, '#cfc8b8')], [1, col(g, '#8a8478')]]); c.fillRect(-45, -260, 90, 260)
    stoneRow(g, -45, -250, 90, 250, '#bdb6a6', 9, 5)
    for (let i = 0; i < 4; i++) rect(c, -45 + i * 24, -280, 16, 22, col(g, '#a9a395'))
    arch(c, 0, -120, 14, 40, col(g, '#241a10'))
  },
  tent(g, p) {
    const c = g.ctx, v = p.variant ?? 0
    const colA = ['#c0392b', '#d9a441', '#3b6ea5'][v % 3]
    poly(c, [[-110, 0], [0, -150], [110, 0]], col(g, colA))
    poly(c, [[0, -150], [110, 0], [20, 0]], col(g, colA, 0.75))
    poly(c, [[-24, 0], [0, -70], [24, 0]], col(g, '#2a1d12'))
    for (let i = 0; i < 3; i++) poly(c, [[-100 + i * 14, -10 - i * 14], [100 - i * 14, -10 - i * 14], [98 - i * 14, -18 - i * 14], [-98 + i * 14, -18 - i * 14]], col(g, '#f0e6cd', 1, 0.7))
    rect(c, -1.5, -190, 3, 44, col(g, '#4a3524'))
  },
  cave(g) {
    const c = g.ctx
    c.fillStyle = vgrad(c, -300, 0, [[0, col(g, '#8a8378')], [1, col(g, '#5c564d')]])
    c.beginPath(); c.moveTo(-300, 0); c.lineTo(-280, -140); c.quadraticCurveTo(-220, -290, -60, -300); c.quadraticCurveTo(120, -320, 230, -220); c.quadraticCurveTo(310, -120, 300, 0); c.closePath(); c.fill()
    c.fillStyle = col(g, '#0e0a07')
    c.beginPath(); c.moveTo(-110, 0); c.quadraticCurveTo(-120, -150, -10, -170); c.quadraticCurveTo(110, -150, 110, 0); c.closePath(); c.fill()
    const gl = c.createRadialGradient(0, -40, 4, 0, -40, 120)
    gl.addColorStop(0, `rgba(255,150,50,${0.55 + Math.sin(g.t * 9) * 0.08})`); gl.addColorStop(1, 'rgba(255,120,30,0)')
    c.fillStyle = gl; c.fillRect(-120, -170, 240, 170)
    flame(c, 0, -6, 20, g.t, 3)
    for (let i = 0; i < 9; i++) ellipse(c, -280 + i * 70, -20 - (i % 3) * 22, 40, 20, col(g, '#6d675c', 0.9 + (i % 3) * 0.1))
  },
  hut(g) {
    const c = g.ctx
    rect(c, -70, -80, 140, 80, col(g, '#9c7c4f'))
    for (let i = 0; i < 7; i++) rect(c, -70 + i * 20, -80, 2, 80, col(g, '#6a4c2a'))
    poly(c, [[-92, -76], [92, -76], [0, -178]], col(g, '#c4a54d'))
    for (let i = 0; i < 8; i++) poly(c, [[-92 + i * 26, -76], [-80 + i * 26, -76], [-4 + i * 1.5, -170]], col(g, '#a2842e', 1, 0.5))
    arch(c, 0, 0, 36, 58, col(g, '#1c130b'))
  },
  campfire(g) {
    const c = g.ctx
    for (const a of [-0.5, 0.5, 0]) { c.save(); c.rotate(a); rect(c, -42, -10, 84, 12, col(g, '#4a3220')); c.restore() }
    for (let i = 0; i < 7; i++) ellipse(c, -50 + i * 17, 2, 11, 8, col(g, '#6d675c', 0.8 + (i % 3) * 0.1))
    flame(c, 0, -8, 34, g.t, 1)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 8; i++) {
      const a = (g.t * 0.35 + i / 8) % 1
      c.fillStyle = `rgba(255,${150 + i * 10},60,${(1 - a) * 0.9})`
      c.beginPath(); c.arc(Math.sin(a * 9 + i) * 26, -40 - a * 190, 2.8, 0, Math.PI * 2); c.fill()
    }
    c.globalCompositeOperation = 'source-over'
  },
  tree(g, p) {
    const c = g.ctx, v = p.variant ?? 0, sway = Math.sin(g.t * 0.9 + (p.x || 0) * 7) * 0.02
    rect(c, -11, -120, 22, 120, col(g, '#6b4a2b')); rect(c, 2, -120, 9, 120, col(g, '#4f3820'))
    c.save(); c.rotate(sway); c.translate(0, -125)
    const greens = v ? ['#a08a3a', '#b8a043', '#8a7430'] : ['#3f7a3b', '#4f8f45', '#2f6a30']
    for (const [x, y, r, k] of [[-46, 10, 52, 2], [48, 12, 50, 2], [0, -34, 64, 0], [-30, -62, 44, 1], [32, -56, 46, 1], [0, -92, 40, 0]] as const)
      ellipse(c, x, y, r, r * 0.85, col(g, greens[k]))
    ellipse(c, 14, -54, 28, 20, col(g, '#fff', 1, 0.08))
    c.restore()
  },
  pine(g) {
    const c = g.ctx
    rect(c, -8, -60, 16, 60, col(g, '#5a3f26'))
    for (let i = 0; i < 5; i++) {
      const y = -50 - i * 52, w = 110 - i * 18
      poly(c, [[-w, y], [w, y], [0, y - 90]], col(g, '#2f5f3a', 1 + i * 0.04))
      poly(c, [[0, y - 90], [w, y], [w * 0.2, y]], col(g, '#244a2d'))
    }
  },
  rocks(g, p) {
    const c = g.ctx, r = mulberry32(((p.variant ?? 0) + 3) * 17)
    for (let i = 0; i < 4; i++) {
      const x = -70 + i * 48 + r() * 12, w = 40 + r() * 40, h = 30 + r() * 46
      poly(c, [[x - w, 0], [x - w * 0.7, -h * 0.8], [x - w * 0.1, -h], [x + w * 0.6, -h * 0.7], [x + w, 0]], col(g, '#8c867b', 0.9 + r() * 0.2))
      poly(c, [[x - w * 0.1, -h], [x + w * 0.6, -h * 0.7], [x + w, 0], [x + w * 0.1, 0]], col(g, '#6f695f'))
    }
  },
  mammoth(g) {
    const c = g.ctx, step = Math.sin(g.t * 2.4)
    const fur = '#4a3322', furL = '#6d4b31'
    for (const [x, ph] of [[-70, 0], [-30, 1.5], [50, 3.1], [90, 4.6]] as const) {
      c.save(); c.translate(x, -88); c.rotate(Math.sin(g.t * 2.4 + ph) * 0.12)
      rect(c, -15, 0, 30, 88, col(g, fur, 0.85)); c.restore()
    }
    c.fillStyle = vgrad(c, -240, -60, [[0, col(g, furL)], [1, col(g, fur)]])
    c.beginPath(); c.moveTo(-130, -90); c.quadraticCurveTo(-150, -200, -40, -230); c.quadraticCurveTo(20, -270, 80, -220)
    c.quadraticCurveTo(150, -200, 140, -110); c.quadraticCurveTo(60, -50, -130, -90); c.closePath(); c.fill()
    for (let i = 0; i < 10; i++) poly(c, [[-120 + i * 26, -92 + (i % 2) * 6], [-108 + i * 26, -92 + (i % 2) * 6], [-114 + i * 26, -50]], col(g, fur))
    // cabeza y trompa
    ellipse(c, 128, -168, 40, 50, col(g, fur))
    c.strokeStyle = col(g, fur); c.lineWidth = 22; c.lineCap = 'round'
    c.beginPath(); c.moveTo(150, -150); c.quadraticCurveTo(190, -90 + step * 6, 170, -30 + step * 14); c.stroke()
    c.strokeStyle = col(g, '#efe6cf'); c.lineWidth = 11
    c.beginPath(); c.moveTo(142, -138); c.quadraticCurveTo(210, -120, 214, -190); c.stroke()
    ellipse(c, 138, -176, 4, 4, '#111')
  },
  ship(g, p) {
    const c = g.ctx, bob = Math.sin(g.t * 1.3 + (p.x || 0) * 5) * 5
    c.save(); c.translate(0, bob)
    poly(c, [[-130, -36], [130, -36], [96, 8], [-92, 8]], col(g, '#6b4527'))
    poly(c, [[-130, -36], [130, -36], [136, -52], [-140, -48]], col(g, '#8a5d34'))
    rect(c, -4, -280, 8, 250, col(g, '#4a3220'))
    c.save(); c.translate(0, -150)
    c.beginPath(); c.moveTo(-90, -110); c.quadraticCurveTo(0, -90 + Math.sin(g.t * 1.4) * 4, 90, -110); c.lineTo(80, 70); c.quadraticCurveTo(0, 96, -80, 70); c.closePath()
    c.fillStyle = col(g, '#f1ead6'); c.fill()
    rect(c, -86, -20, 172, 28, col(g, '#b32a2a'))
    c.restore()
    c.restore()
  },
  trireme(g, p) {
    const c = g.ctx, bob = Math.sin(g.t * 1.3 + (p.x || 0) * 5) * 4
    c.save(); c.translate(0, bob)
    // remos
    for (let i = 0; i < 9; i++) {
      const x = -110 + i * 26, a = Math.sin(g.t * 3 + i * 0.5) * 0.35 + 0.6
      c.strokeStyle = col(g, '#5a3f26'); c.lineWidth = 4
      c.beginPath(); c.moveTo(x, -22); c.lineTo(x - Math.sin(a) * 56, -22 + Math.cos(a) * 56); c.stroke()
    }
    poly(c, [[-170, -52], [160, -30], [120, 6], [-130, 6]], col(g, '#7a4a28'))
    poly(c, [[-170, -52], [-150, -92], [-130, -52]], col(g, '#7a4a28'))
    poly(c, [[160, -30], [200, -16], [160, -8]], col(g, '#b08a3a'))
    rect(c, -150, -46, 290, 9, col(g, '#b32a2a'))
    for (let i = 0; i < 9; i++) ellipse(c, -110 + i * 26, -22, 6, 6, col(g, '#2a1d12'))
    rect(c, -4, -230, 8, 190, col(g, '#4a3220'))
    c.beginPath(); c.moveTo(-70, -222); c.quadraticCurveTo(0, -204 + Math.sin(g.t * 1.4) * 5, 70, -222); c.lineTo(62, -100); c.quadraticCurveTo(0, -84, -62, -100); c.closePath()
    c.fillStyle = col(g, '#e9e0c8'); c.fill()
    for (let i = 0; i < 4; i++) rect(c, -66 + i * 33, -218, 16, 118, col(g, '#b32a2a', 1, 0.9))
    c.restore()
  },
  torch(g) {
    rect(g.ctx, -4, -90, 8, 90, col(g, '#4a3220'))
    flame(g.ctx, 0, -92, 16, g.t, 5)
  },
  banner(g, p) {
    const c = g.ctx, v = p.variant ?? 0
    rect(c, -3, -300, 6, 300, col(g, '#3a2c1d'))
    ellipse(c, 0, -304, 8, 8, col(g, '#d6a82c'))
    const colA = ['#9b1c1c', '#1f4e9c', '#2a7a3a'][v % 3]
    c.beginPath(); c.moveTo(3, -286)
    for (let i = 0; i <= 10; i++) c.lineTo(3 + i * 9, -286 + Math.sin(g.t * 4 + i * 0.6) * 6)
    for (let i = 10; i >= 0; i--) c.lineTo(3 + i * 9, -216 + Math.sin(g.t * 4 + i * 0.6) * 6)
    c.closePath(); c.fillStyle = col(g, colA); c.fill()
    c.fillStyle = col(g, '#e6c34a'); c.font = '800 22px "Cinzel", serif'; c.textAlign = 'center'
    c.save(); c.translate(48, -246 + Math.sin(g.t * 4 + 3) * 4); c.fillText(v === 0 ? 'SPQR' : '✦', 0, 0); c.restore()
  },
  wheat(g, p) {
    const c = g.ctx, r = mulberry32((p.variant ?? 0) + 11)
    for (let i = 0; i < 46; i++) {
      const x = -150 + i * 6.5 + r() * 4, h = 60 + r() * 26, sw = Math.sin(g.t * 1.8 + i * 0.4) * 6
      c.strokeStyle = col(g, '#d4b650', 0.9 + r() * 0.2); c.lineWidth = 2.5
      c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + sw * 0.5, -h * 0.6, x + sw, -h); c.stroke()
      ellipse(c, x + sw, -h - 5, 3, 9, col(g, '#e5c963'), sw * 0.03)
    }
  },
  market(g) {
    const c = g.ctx
    rect(c, -90, -80, 6, 80, col(g, '#5a3f26')); rect(c, 84, -80, 6, 80, col(g, '#5a3f26'))
    rect(c, -90, -40, 180, 12, col(g, '#8a6a3c'))
    for (let i = 0; i < 6; i++) poly(c, [[-100 + i * 34, -128], [-66 + i * 34, -128], [-62 + i * 34, -92 + (i % 2) * 0], [-96 + i * 34, -92]], col(g, i % 2 ? '#f0e6cd' : '#b32a2a'))
    for (let i = 0; i < 3; i++) { ellipse(c, -60 + i * 50, -58, 14, 17, col(g, ['#b8693a', '#c7a15a', '#8c4a2a'][i])); rect(c, -66 + i * 50, -78, 12, 8, col(g, '#b8693a')) }
    for (let i = 0; i < 4; i++) ellipse(c, -50 + i * 34, -45, 9, 7, col(g, ['#c0392b', '#e0a43a', '#6aa84f', '#c0392b'][i]))
  },
  bridge(g) {
    const c = g.ctx
    stoneRow(g, -220, -60, 440, 60, '#bdb39b', 3, 4)
    for (const x of [-120, 0, 120]) arch(c, x, 0, 80, 56, col(g, '#2e2518', 0.9))
    rect(c, -230, -72, 460, 14, col(g, '#a89c82'))
  },
  wall(g) {
    const c = g.ctx
    stoneRow(g, -260, -140, 520, 140, '#b3ab98', 6, 8)
    for (let i = 0; i < 14; i++) rect(c, -260 + i * 38, -168, 24, 30, col(g, '#a49c89'))
    rect(c, -260, -142, 520, 5, col(g, '#8f8776'))
  },
  wheel(g) {
    const c = g.ctx
    c.save(); c.translate(0, -90); c.rotate(g.t * 0.8)
    c.strokeStyle = col(g, '#7a5a35'); c.lineWidth = 14; c.beginPath(); c.arc(0, 0, 80, 0, Math.PI * 2); c.stroke()
    c.lineWidth = 8; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * Math.PI / 4) * 80, Math.sin(i * Math.PI / 4) * 80); c.stroke() }
    ellipse(c, 0, 0, 14, 14, col(g, '#4a3220'))
    c.restore()
  },
  scroll(g) {
    const c = g.ctx, y = -90 + Math.sin(g.t * 1.4) * 6
    c.save(); c.translate(0, y); c.rotate(-0.05)
    rect(c, -90, -50, 180, 100, col(g, '#e8d9a4'))
    for (let i = 0; i < 6; i++) rect(c, -72, -34 + i * 14, 120 - (i % 3) * 22, 3, col(g, '#6b5a35', 1, 0.8))
    for (const s of [-1, 1]) { ellipse(c, s * 90, 0, 12, 56, col(g, '#cdb877')); ellipse(c, s * 90, 0, 6, 50, col(g, '#a58f4e')) }
    c.restore()
  },
  ziggurat(g) {
    const c = g.ctx
    for (let i = 0; i < 4; i++) {
      const w = 420 - i * 90, h = 62
      rect(c, -w / 2, -(i + 1) * h, w, h, col(g, '#c9a064', 1 - i * 0.03))
      poly(c, [[w / 2, -(i + 1) * h], [w / 2 + 0, -i * h], [w / 2 - 20, -i * h]], col(g, '#8f6a38'))
      rect(c, -w / 2, -(i + 1) * h, w, 5, col(g, '#e0bd84'))
    }
    poly(c, [[-14, 0], [14, 0], [8, -62 * 4 + 30], [-8, -62 * 4 + 30]], col(g, '#a67c46'))
    rect(c, -26, -62 * 4 - 40, 52, 40, col(g, '#2f7fa8'))
    for (let i = 0; i < 7; i++) rect(c, -20 + i * 6, -62 * 4 - 40, 3, 40, col(g, '#e6c34a', 1, 0.5))
  },
  amphora(g) {
    const c = g.ctx
    c.beginPath(); c.moveTo(-14, -120); c.quadraticCurveTo(-52, -70, -24, 0); c.lineTo(24, 0); c.quadraticCurveTo(52, -70, 14, -120); c.closePath()
    c.fillStyle = hgrad(c, -40, 40, [[0, col(g, '#c9784a')], [1, col(g, '#8a4a2a')]]); c.fill()
    rect(c, -18, -134, 36, 14, col(g, '#9a5532'))
    c.strokeStyle = col(g, '#7a3e22'); c.lineWidth = 5
    c.beginPath(); c.arc(-30, -96, 18, Math.PI * 0.6, Math.PI * 1.6); c.stroke(); c.beginPath(); c.arc(30, -96, 18, -Math.PI * 0.6, Math.PI * 0.4); c.stroke()
    rect(c, -38, -70, 76, 6, col(g, '#e0c590'))
  },
  person(g, p) { drawPerson(g, p.person ?? 'peasant', !!p.walk, (p.x || 0) * 10) }
}

export function drawProp(g: G, p: Prop) {
  const d = DRAW[p.type]
  if (d) d(g, p)
}
export const ALL_PROP_TYPES = Object.keys(DRAW) as PropType[]
void vgrad
