import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Scene } from '../engine/types'
import { renderFrame } from '../engine/render'
import { DEFAULT_SETTINGS } from '../engine/types'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="f"><span>{label}</span>{children}</label>
}

export function Slider({ label, value, min, max, step = 0.01, onChange, fmt }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className="f"><span>{label}: <b style={{ color: 'var(--text)' }}>{fmt ? fmt(value) : value}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
    </label>
  )
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <Field label={label}>
      <select value={value} onChange={e => onChange(e.target.value as T)}>
        {options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
      </select>
    </Field>
  )
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="chk"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />{label}</label>
}

export const fmtTime = (s: number) => {
  const m = Math.floor(s / 60), r = s - m * 60
  return `${m}:${r.toFixed(1).padStart(4, '0')}`
}

/** Miniatura de una escena renderizada con el motor real (sin subtítulos). */
export function SceneThumb({ scene, width = 54, at = 0.45, className }: { scene: Scene; width?: number; at?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const key = JSON.stringify([scene.visual, scene.duration])
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const c = ref.current; if (!c || visible) return
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setVisible(true); io.disconnect() } }, { rootMargin: '200px' })
    io.observe(c)
    return () => io.disconnect()
  }, [visible])
  useEffect(() => {
    const c = ref.current; if (!c || !visible) return
    const id = setTimeout(() => {
      try {
        const ctx = c.getContext('2d', { alpha: false })!
        const proj = { id: 'thumb', title: '', topic: '', category: '', createdAt: 0, updatedAt: 0, settings: { ...DEFAULT_SETTINGS, showTitleCard: false }, music: { mode: 'none' as const, mood: 'epic' as const, volume: 0 }, voice: { speed: 150, pitch: 45, variant: 'es-419' }, scenes: [{ ...scene, subtitles: [], tag: '', narration: '' }] }
        renderFrame(ctx, proj, scene.duration * at, { quality: width / 1080 * (width < 100 ? 2 : 1), overlays: false })
      } catch { /* la miniatura es opcional */ }
    }, 30)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, width, visible])
  const w = width * (width < 100 ? 2 : 1)
  return <canvas ref={ref} className={className} width={Math.round(w)} height={Math.round(w * 16 / 9)} style={{ width, height: width * 16 / 9 }} />
}
