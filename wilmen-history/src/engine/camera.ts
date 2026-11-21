import type { CameraMove } from './types'
import { clamp } from './rng'

export interface Cam { zoom: number; px: number; py: number }

const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * Cámara en función del progreso de la escena p (0..1, se mantiene al final).
 * px/py son desplazamientos como fracción del encuadre. `k` = intensidad × velocidad.
 */
export function cameraAt(move: CameraMove, p: number, k: number): Cam {
  const e = ease(clamp(p))
  const lin = clamp(p)
  switch (move) {
    case 'zoom-in': return { zoom: 1 + 0.34 * k * e, px: 0, py: 0 }
    case 'zoom-out': return { zoom: 1 + 0.34 * k * (1 - e), px: 0, py: 0 }
    case 'pan-left': return { zoom: 1 + 0.1 * k, px: 0.08 * k * (1 - 2 * lin), py: 0 }
    case 'pan-right': return { zoom: 1 + 0.1 * k, px: -0.08 * k * (1 - 2 * lin), py: 0 }
    case 'pan-up': return { zoom: 1 + 0.1 * k, px: 0, py: 0.07 * k * (1 - 2 * lin) }
    case 'pan-down': return { zoom: 1 + 0.1 * k, px: 0, py: -0.07 * k * (1 - 2 * lin) }
    case 'drift': return { zoom: 1 + 0.06 * k * lin, px: 0.03 * k * Math.sin(lin * Math.PI), py: 0.02 * k * Math.cos(lin * Math.PI * 0.8) }
    default: return { zoom: 1, px: 0, py: 0 }
  }
}
