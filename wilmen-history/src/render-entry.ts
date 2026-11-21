// Página de render sin interfaz: la usa el exportador (Chromium headless) y las pruebas visuales.
import { loadFonts } from './fonts'
import { renderFrame, preloadImages } from './engine/render'
import type { Project } from './engine/types'

declare global { interface Window { whRender: any } }

let project: Project
let canvas: HTMLCanvasElement
let ctx: CanvasRenderingContext2D
let quality = 1

window.whRender = {
  async load(p: Project, width: number, height: number, q = 1) {
    await loadFonts()
    project = p; quality = q
    canvas = document.getElementById('c') as HTMLCanvasElement
    canvas.width = width; canvas.height = height
    ctx = canvas.getContext('2d', { alpha: false })!
    await preloadImages(p)
    return true
  },
  bench(t: number) {
    const a = performance.now(); renderFrame(ctx, project, t, { quality }); const b = performance.now()
    const d = canvas.toDataURL('image/jpeg', 0.92); const c = performance.now()
    return { draw: b - a, encode: c - b, bytes: d.length }
  },
  /** Dibuja el fotograma en el tiempo t y devuelve JPEG base64 (sin prefijo). */
  frame(t: number, format: 'jpeg' | 'png' = 'jpeg', jpegQuality = 0.93): string {
    renderFrame(ctx, project, t, { quality })
    return canvas.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', jpegQuality).split(',')[1]
  }
}
document.title = 'ready'
