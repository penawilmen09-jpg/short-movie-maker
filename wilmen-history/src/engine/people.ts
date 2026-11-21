// Personajes ilustrados (estilo silueta con detalle). Origen = pies, mira a la derecha. Altura ≈ 230 px.
import type { PersonKind } from './types'
import { type G, col, poly, ellipse, rect, arch } from './draw'

const SKIN = '#d9a273'
const SKIN_DARK = '#b97d52'

function limb(g: G, x0: number, y0: number, x1: number, y1: number, w: number, color: string) {
  const c = g.ctx
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke()
}

export function drawPerson(g: G, kind: PersonKind, walk: boolean, phase: number) {
  const c = g.ctx
  const sw = walk ? Math.sin(g.t * 5 + phase) : 0
  const bob = walk ? Math.abs(Math.cos(g.t * 5 + phase)) * 4 : Math.sin(g.t * 1.6 + phase) * 1.2
  c.save()
  c.translate(0, -bob)
  const skin = col(g, SKIN), skinD = col(g, SKIN_DARK)
  const legs = (color: string, skirtTop = -108, shoe = '#4a3524') => {
    limb(g, -9, skirtTop, -9 + sw * 22, -8, 15, color)
    limb(g, 9, skirtTop, 9 - sw * 22, -8, 15, color)
    ellipse(c, -9 + sw * 22 + 6, -4, 13, 6, col(g, shoe))
    ellipse(c, 9 - sw * 22 + 6, -4, 13, 6, col(g, shoe))
  }
  const head = (hair?: string, y = -190) => {
    ellipse(c, 0, y, 17, 20, skin)
    ellipse(c, 6, y - 2, 4, 3, col(g, '#fff', 0.9, 0.0))
    if (hair) { c.fillStyle = col(g, hair); c.beginPath(); c.ellipse(-2, y - 7, 18, 14, 0, Math.PI, 0); c.fill() }
  }
  const torso = (color: string, w = 38, top = -170, bottom = -100) => {
    poly(c, [[-w / 2, top], [w / 2, top], [w / 2 - 4, bottom], [-w / 2 + 4, bottom]], col(g, color))
  }
  const arm = (x: number, y: number, ex: number, ey: number, color: string) => limb(g, x, y, ex, ey, 12, color)

  switch (kind) {
    case 'legionary': {
      legs(skin, -102)
      // escudo (scutum)
      c.save(); c.translate(-20, -128)
      c.fillStyle = col(g, '#9b1c1c'); c.beginPath(); c.roundRect(-16, -42, 32, 84, 8); c.fill()
      rect(c, -3, -36, 6, 72, col(g, '#e0b53d')); rect(c, -14, -3, 28, 6, col(g, '#e0b53d'))
      c.restore()
      torso('#9b9ea3', 40, -172, -112)
      poly(c, [[-22, -112], [22, -112], [26, -88], [-26, -88]], col(g, '#a21f1f'))
      for (let i = 0; i < 4; i++) rect(c, -18, -168 + i * 12, 36, 2.5, col(g, '#6e7176'))
      limb(g, 8, -160, 34, -138, 12, skin)
      // pilum
      c.strokeStyle = col(g, '#6b4a2b'); c.lineWidth = 5; c.beginPath(); c.moveTo(32, -20); c.lineTo(40, -250); c.stroke()
      poly(c, [[36, -250], [44, -250], [40, -278]], col(g, '#cfd3d6'))
      head(undefined)
      // casco con cresta
      c.fillStyle = col(g, '#b9a24a'); c.beginPath(); c.ellipse(0, -196, 19, 17, 0, Math.PI, 0); c.fill()
      rect(c, -19, -197, 38, 5, col(g, '#8f7a30'))
      poly(c, [[-14, -212], [14, -212], [10, -232], [-10, -232]], col(g, '#b32020'))
      break
    }
    case 'gladiator': {
      legs(skin, -102)
      torso('#d9a273', 36, -170, -112)
      poly(c, [[-20, -112], [20, -112], [22, -92], [-22, -92]], col(g, '#d8d0bd'))
      limb(g, -12, -160, -34, -130, 12, skin)
      c.fillStyle = col(g, '#7a5a2f'); c.beginPath(); c.arc(-38, -128, 18, 0, Math.PI * 2); c.fill()
      limb(g, 12, -160, 40, -176, 12, skin)
      c.strokeStyle = col(g, '#d4d8dc'); c.lineWidth = 6; c.beginPath(); c.moveTo(40, -176); c.lineTo(78, -236); c.stroke()
      head(undefined)
      c.fillStyle = col(g, '#7e8286'); c.beginPath(); c.ellipse(0, -193, 20, 19, 0, Math.PI, 0); c.fill()
      poly(c, [[-4, -212], [6, -212], [30, -226], [-8, -230]], col(g, '#7e8286'))
      break
    }
    case 'senator': {
      poly(c, [[-22, -172], [22, -172], [30, -6], [-30, -6]], col(g, '#f1ece0'))
      poly(c, [[-22, -172], [-8, -172], [18, -6], [4, -6]], col(g, '#e2dac6'))
      poly(c, [[-22, -172], [-14, -172], [10, -6], [2, -6]], col(g, '#7c2d86'))
      limb(g, 10, -160, 32, -128, 12, skin)
      head('#9a9a9a')
      c.strokeStyle = col(g, '#4f7a3a'); c.lineWidth = 4; c.beginPath(); c.arc(0, -196, 17, Math.PI * 1.1, Math.PI * 1.9); c.stroke()
      break
    }
    case 'pharaoh': {
      poly(c, [[-18, -108], [18, -108], [24, -52], [-24, -52]], col(g, '#f3eee0'))
      legs(skin, -52)
      torso('#d9a273', 36, -172, -108)
      poly(c, [[-22, -172], [22, -172], [14, -146], [-14, -146]], col(g, '#d6a82c'))
      limb(g, 10, -160, 36, -150, 12, skin)
      rect(c, 36, -172, 6, 46, col(g, '#c9a227'))
      head(undefined)
      // nemes
      poly(c, [[-22, -200], [22, -200], [26, -148], [-26, -148], [-19, -196]], col(g, '#1d4e8f'))
      for (let i = 0; i < 4; i++) rect(c, -24, -198 + i * 12, 48, 4, col(g, '#e6c34a'))
      ellipse(c, 2, -188, 14, 16, skin)
      poly(c, [[10, -212], [14, -222], [18, -212]], col(g, '#e6c34a'))
      break
    }
    case 'scribe': {
      poly(c, [[-16, -108], [16, -108], [20, -44], [-20, -44]], col(g, '#f1ede0'))
      legs(skin, -44)
      torso('#d9a273', 34, -170, -108)
      limb(g, 10, -160, 30, -140, 12, skin)
      c.save(); c.translate(30, -136); c.rotate(-0.2)
      rect(c, -4, -18, 26, 36, col(g, '#e8d9a4')); for (let i = 0; i < 4; i++) rect(c, 0, -12 + i * 8, 18, 2, col(g, '#6b5a35'))
      c.restore()
      head('#1b1b1b')
      break
    }
    case 'peasant': {
      legs(col(g, '#6b5a3f'), -104)
      poly(c, [[-20, -170], [20, -170], [24, -88], [-24, -88]], col(g, '#8a6a43'))
      rect(c, -22, -118, 44, 6, col(g, '#4f3b22'))
      limb(g, 10, -160, 34, -132, 12, skin)
      c.strokeStyle = col(g, '#6b4a2b'); c.lineWidth = 5; c.beginPath(); c.moveTo(34, -10); c.lineTo(38, -240); c.stroke()
      head('#5a3b21')
      c.fillStyle = col(g, '#d4b25c'); c.beginPath(); c.ellipse(0, -204, 30, 8, 0, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.ellipse(0, -208, 16, 13, 0, Math.PI, 0); c.fill()
      break
    }
    case 'knight': {
      legs(col(g, '#8c9096'), -104, '#3b3b3b')
      c.save(); c.translate(-22, -126)
      poly(c, [[-16, -40], [16, -40], [16, 14], [0, 42], [-16, 14]], col(g, '#1f4e9c'))
      rect(c, -3, -38, 6, 78, col(g, '#e6e6e6')); rect(c, -14, -14, 28, 6, col(g, '#e6e6e6'))
      c.restore()
      torso('#8c9096', 40, -172, -104)
      poly(c, [[-22, -150], [22, -150], [26, -90], [-26, -90]], col(g, '#1f4e9c'))
      limb(g, 12, -160, 40, -176, 12, col(g, '#8c9096'))
      c.strokeStyle = col(g, '#dfe3e6'); c.lineWidth = 6; c.beginPath(); c.moveTo(40, -176); c.lineTo(82, -250); c.stroke()
      rect(c, 32, -184, 18, 5, col(g, '#caa13a'))
      ellipse(c, 0, -192, 19, 22, col(g, '#9aa0a6'))
      rect(c, -2, -198, 20, 4, col(g, '#202428')); rect(c, 12, -204, 4, 18, col(g, '#202428'))
      poly(c, [[-4, -212], [-18, -232], [8, -214]], col(g, '#c0392b'))
      break
    }
    case 'king': {
      poly(c, [[-22, -172], [22, -172], [32, -6], [-32, -6]], col(g, '#8e1d2c'))
      poly(c, [[-22, -172], [22, -172], [20, -150], [-20, -150]], col(g, '#efe9dd'))
      for (let i = 0; i < 4; i++) ellipse(c, -14 + i * 9, -158, 2.6, 4, col(g, '#222'))
      limb(g, 12, -160, 34, -128, 12, skin)
      head('#8a8a8a')
      poly(c, [[-14, -204], [14, -204], [16, -226], [8, -214], [0, -230], [-8, -214], [-16, -226]], col(g, '#e1b93c'))
      break
    }
    case 'hunter': {
      legs(skin, -104, '#5a4430')
      poly(c, [[-20, -172], [22, -172], [14, -100], [-18, -96]], col(g, '#7d5a36'))
      for (let i = 0; i < 5; i++) poly(c, [[-18 + i * 8, -102], [-14 + i * 8, -102], [-16 + i * 8, -90]], col(g, '#7d5a36'))
      limb(g, 10, -160, 36, -190, 12, skin)
      c.strokeStyle = col(g, '#6b4a2b'); c.lineWidth = 5; c.beginPath(); c.moveTo(30, -20); c.lineTo(58, -270); c.stroke()
      poly(c, [[54, -268], [62, -268], [58, -292]], col(g, '#8d8d8a'))
      head('#2a1b10')
      c.fillStyle = col(g, '#2a1b10'); c.beginPath(); c.ellipse(4, -178, 12, 10, 0, 0, Math.PI); c.fill()
      break
    }
    case 'merchant': {
      poly(c, [[-22, -170], [22, -170], [30, -10], [-30, -10]], col(g, '#2f7a74'))
      rect(c, -24, -118, 48, 7, col(g, '#e0b53d'))
      limb(g, 10, -160, 30, -126, 12, skin)
      c.save(); c.translate(32, -112)
      ellipse(c, 0, 0, 14, 18, col(g, '#b8693a')); rect(c, -6, -26, 12, 10, col(g, '#b8693a'))
      c.restore()
      head(undefined)
      ellipse(c, 0, -204, 20, 13, col(g, '#e8e1cf')); ellipse(c, -3, -196, 20, 8, col(g, '#d8cfb8'))
      break
    }
    case 'monk': {
      poly(c, [[-20, -172], [20, -172], [32, -6], [-32, -6]], col(g, '#6a4d30'))
      rect(c, -22, -112, 44, 6, col(g, '#d8cfae'))
      limb(g, 10, -160, 28, -128, 13, col(g, '#6a4d30'))
      c.save(); c.translate(30, -128); rect(c, -12, -14, 24, 28, col(g, '#4a2a1c')); rect(c, -9, -11, 18, 22, col(g, '#e6dcc0')); c.restore()
      ellipse(c, 0, -190, 17, 20, skin)
      c.fillStyle = col(g, '#6a4d30'); c.beginPath(); c.ellipse(0, -196, 24, 24, 0, Math.PI * 0.95, Math.PI * 0.05 + Math.PI * 2 - Math.PI * 1.0); c.fill()
      c.beginPath(); c.arc(0, -197, 24, Math.PI, 0); c.lineTo(22, -170); c.lineTo(-22, -170); c.fill()
      ellipse(c, 4, -188, 12, 16, skin)
      break
    }
    case 'woman': {
      poly(c, [[-18, -172], [18, -172], [34, -6], [-34, -6]], col(g, '#b4533a'))
      poly(c, [[-18, -172], [18, -172], [14, -120], [-14, -120]], col(g, '#d9b45f'))
      limb(g, 10, -160, 28, -128, 12, skin)
      head('#3a2616')
      ellipse(c, -14, -206, 10, 10, col(g, '#3a2616'))
      break
    }
  }
  c.restore()
  void arch
}
