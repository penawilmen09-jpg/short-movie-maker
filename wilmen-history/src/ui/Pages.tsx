import { useEffect, useState } from 'react'
import { api, type ProjectSummary } from '../api'
import { CATEGORIES, TOPICS } from '../generator/knowledge'
import { generateDocumentary, uid } from '../generator/generate'
import { useApp } from './App'
import { Field, Slider, Select, fmtTime } from './kit'
import { DEFAULT_SETTINGS } from '../engine/types'

export interface Defaults { variant: string; speed: number; pitch: number; musicVolume: number; exportPreset: 'full' | 'draft' }
const DEF: Defaults = { variant: 'es-419', speed: 160, pitch: 45, musicVolume: 0.3, exportPreset: 'full' }
export function loadDefaults(): Defaults {
  try { return { ...DEF, ...JSON.parse(localStorage.getItem('wh.defaults') ?? '{}') } } catch { return DEF }
}
export function saveDefaults(d: Defaults) { try { localStorage.setItem('wh.defaults', JSON.stringify(d)) } catch { /* sin almacenamiento */ } }

export function Home() {
  const { go, health, project } = useApp()
  const cards: [string, string, string, string, () => void][] = [
    ['✨', 'Crear nuevo documental', 'Escribe un tema y obtén título, guion de ~60 s, 6–8 escenas, mapas, paisajes y subtítulos.', 'new', () => go('new')],
    ['📁', 'Mis proyectos', 'Abre, duplica o elimina los documentales guardados en tu equipo.', 'projects', () => go('projects')],
    ['🎞️', 'Biblioteca de escenas', 'Escenas ilustradas listas para insertar, más las que guardes tú.', 'library', () => go('library')],
    ['🎬', 'Editor de video', project ? `Continuar: ${project.title}` : 'Vista previa vertical, narración, subtítulos, duración, fondos y música.', 'editor', () => go('editor')],
    ['⚙️', 'Configuración', 'Estado de FFmpeg, voz local y navegador de render; valores por defecto.', 'settings', () => go('settings')],
    ['📤', 'Exportar documental', 'MP4 real 1080×1920, 30 FPS, H.264 + AAC.', 'export', () => go('export')]
  ]
  return (
    <div className="page">
      <div className="cinzel" style={{ fontSize: 34, color: 'var(--gold)' }}>WILMEN HISTORY</div>
      <p className="lead">Crea documentales históricos animados en formato vertical sin pagar créditos: guion, ilustración vectorial, mapas, voz local, música sintetizada y exportación MP4 en tu propio equipo.</p>
      <div className="cards">{cards.map(([ico, t, d, k, fn]) => <button key={k} className="card" onClick={fn}><div className="ico">{ico}</div><h3>{t}</h3><p>{d}</p></button>)}</div>
      <h3 style={{ margin: '28px 0 10px' }}>Estado del sistema</h3>
      {health === undefined ? <p className="muted">Comprobando…</p> : !health ? <div className="err">No se puede contactar con el servidor local (¿está en marcha «npm run app»?).</div> : (
        <div className="row">
          <span className={`pill ${health.ffmpeg.ok && health.ffmpeg.h264 && health.ffmpeg.aac ? 'ok' : 'bad'}`}>FFmpeg {health.ffmpeg.ok ? '(H.264 + AAC)' : 'no disponible'}</span>
          <span className={`pill ${health.chromium.ok ? 'ok' : 'bad'}`}>Navegador de render {health.chromium.ok ? 'listo' : 'no encontrado'}</span>
          <span className={`pill ${health.tts.ok ? 'ok' : 'warn'}`}>Voz local {health.tts.ok ? 'espeak-ng' : 'no instalada (puedes importar audio)'}</span>
        </div>
      )}
    </div>
  )
}

export function NewDoc() {
  const { setProject, toast, health } = useApp()
  const [topic, setTopic] = useState('')
  const [cat, setCat] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)
  const category = CATEGORIES.find(c => c.id === cat)

  const create = async (t: string) => {
    const text = t.trim()
    if (!text) { toast('Escribe un tema histórico.', 'bad'); return }
    setBusy(true)
    try {
      const d = loadDefaults()
      const p = generateDocumentary(text, { category: cat })
      p.voice = { variant: d.variant, speed: d.speed, pitch: d.pitch }
      p.music.volume = d.musicVolume
      p.id = uid('p')
      setProject(p, 'editor')
      toast(`Documental creado: ${p.scenes.length} escenas.`, 'ok')
    } finally { setBusy(false) }
  }
  return (
    <div className="page">
      <h1>Crear nuevo documental</h1>
      <p className="lead">Escribe un tema o elige una categoría. Se crea el título, un guion de ≈60 s dividido en escenas con su descripción visual, mapas/paisajes ilustrados, cámara y subtítulos. Después puedes editarlo todo.</p>
      <div className="topicbox">
        <input type="text" value={topic} placeholder="¿Cómo era vivir en la antigua Roma?" onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === 'Enter' && create(topic)} autoFocus />
        <button className="btn primary" onClick={() => create(topic)} disabled={busy}>Generar documental</button>
      </div>
      <div className="chips">
        {CATEGORIES.map(c => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => { setCat(cat === c.id ? undefined : c.id); if (cat !== c.id) setTopic(c.example) }}>{c.icon} {c.name}</button>)}
      </div>
      {category && <p className="muted small">Categoría: <b>{category.name}</b> — ejemplo: «{category.example}»</p>}
      <h3 style={{ margin: '22px 0 10px' }}>Guiones incluidos</h3>
      <div className="cards">
        {TOPICS.map(t => (
          <button key={t.id} className="card" onClick={() => { setCat(t.category); create(t.title) }}>
            <div className="small muted">{CATEGORIES.find(c => c.id === t.category)?.icon} {CATEGORIES.find(c => c.id === t.category)?.name}</div>
            <h3 style={{ fontSize: 15 }}>{t.title}</h3>
            <p>{t.scenes.length} escenas · guion revisado</p>
          </button>
        ))}
      </div>
      <div className="notice" style={{ marginTop: 22 }}>
        <b>Cómo funciona el guion:</b> se usan guiones históricos incluidos en la aplicación (gratuitos, sin servicios externos). Si escribes un tema que no está en la base, se crea un <b>guion genérico</b> marcado como borrador — sin inventar datos — para que lo completes con información verificada.
        {health && !health.tts.ok && <> No hay voz local instalada en este equipo: podrás importar tu propia narración.</>}
      </div>
    </div>
  )
}

export function Projects() {
  const { open, toast, setProject } = useApp()
  const [items, setItems] = useState<ProjectSummary[] | null>(null)
  const load = () => api.listProjects().then(setItems).catch(e => toast(e.message, 'bad'))
  useEffect(() => { void load() }, [])
  const dup = async (id: string) => { const p = await api.getProject(id); setProject({ ...p, id: uid('p'), title: p.title + ' (copia)', createdAt: Date.now() }, 'projects'); setTimeout(load, 400) }
  const del = async (id: string, title: string) => { if (!confirm(`¿Eliminar «${title}»? Esta acción no se puede deshacer.`)) return; await api.deleteProject(id); toast('Proyecto eliminado.', 'ok'); void load() }
  return (
    <div className="page">
      <h1>Mis proyectos</h1>
      <p className="lead">Los proyectos se guardan automáticamente en la carpeta <code>data/projects</code> de este equipo.</p>
      {!items ? <p className="muted">Cargando…</p> : !items.length ? <p className="muted">Aún no hay proyectos. Crea tu primer documental.</p> : (
        <table className="list">
          <thead><tr><th>Título</th><th>Categoría</th><th>Escenas</th><th>Duración</th><th>Modificado</th><th /></tr></thead>
          <tbody>{items.map(p => (
            <tr key={p.id}>
              <td><b>{p.title}</b></td>
              <td>{CATEGORIES.find(c => c.id === p.category)?.name ?? p.category}</td>
              <td>{p.scenes}</td><td>{fmtTime(p.duration)}</td>
              <td className="muted">{new Date(p.updatedAt).toLocaleString('es')}</td>
              <td><div className="row" style={{ justifyContent: 'flex-end' }}>
                <button className="btn sm primary" onClick={() => open(p.id)}>Abrir</button>
                <button className="btn sm" onClick={() => dup(p.id)}>Duplicar</button>
                <button className="btn sm danger" onClick={() => del(p.id, p.title)}>Eliminar</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </div>
  )
}

export function SettingsView() {
  const { health, toast } = useApp()
  const [d, setD] = useState<Defaults>(loadDefaults)
  const set = (patch: Partial<Defaults>) => { const n = { ...d, ...patch }; setD(n); saveDefaults(n) }
  const row = (name: string, ok: boolean | undefined, detail?: string) => (
    <><span>{name}</span><span><span className={`pill ${ok ? 'ok' : 'bad'}`}>{ok ? 'disponible' : 'no disponible'}</span> <span className="muted small">{detail}</span></span></>
  )
  return (
    <div className="page">
      <h1>Configuración</h1>
      <p className="lead">Herramientas locales que usa la aplicación y valores por defecto para los documentales nuevos.</p>
      <div className="sect" style={{ marginBottom: 20 }}>
        <h4>Estado de las herramientas</h4>
        {health === undefined ? <p className="muted">Comprobando…</p> : !health ? <div className="err">Sin conexión con el servidor local.</div> : (
          <div className="kv">
            {row('FFmpeg', health.ffmpeg.ok, health.ffmpeg.version?.slice(0, 40))}
            {row('Códec H.264 (libx264)', health.ffmpeg.h264)}
            {row('Códec AAC', health.ffmpeg.aac)}
            {row('Navegador de render', health.chromium.ok, health.chromium.path ?? 'instala Chromium o define CHROMIUM_PATH')}
            {row('Voz local (espeak-ng)', health.tts.ok, health.tts.engine?.slice(0, 40))}
            <span>Node.js</span><span>{health.node}</span>
          </div>
        )}
      </div>
      <div className="sect" style={{ maxWidth: 520 }}>
        <h4>Valores por defecto (documentales nuevos)</h4>
        <Select label="Voz de narración" value={d.variant} options={(health?.tts.voices ?? [{ id: 'es-419', name: 'Español latino' }]).map(v => [v.id, v.name] as [string, string])} onChange={v => set({ variant: v })} />
        <Slider label="Velocidad de voz (palabras/min)" value={d.speed} min={110} max={200} step={1} onChange={v => set({ speed: v })} />
        <Slider label="Tono de voz" value={d.pitch} min={20} max={70} step={1} onChange={v => set({ pitch: v })} />
        <Slider label="Volumen de la música" value={d.musicVolume} min={0} max={0.8} onChange={v => set({ musicVolume: v })} fmt={v => v.toFixed(2)} />
        <Select label="Calidad de exportación por defecto" value={d.exportPreset} options={[['full', `Completa ${DEFAULT_SETTINGS.width}×${DEFAULT_SETTINGS.height} · ${DEFAULT_SETTINGS.fps} FPS`], ['draft', 'Borrador 540×960 · 24 FPS']]} onChange={v => set({ exportPreset: v })} />
        <button className="btn" onClick={() => toast('Valores guardados en este navegador.', 'ok')}>Los cambios se guardan automáticamente</button>
        <Field label="Idioma"><input type="text" value="Español latino (es-419)" readOnly /></Field>
      </div>
    </div>
  )
}
