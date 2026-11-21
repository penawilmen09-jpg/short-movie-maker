import { useEffect, useMemo, useState } from 'react'
import { api, type LibraryItem } from '../api'
import { CATEGORIES, TOPICS } from '../generator/knowledge'
import { generateDocumentary } from '../generator/generate'
import type { Scene } from '../engine/types'
import { useApp } from './App'
import { SceneThumb } from './kit'

interface Item { key: string; name: string; category: string; scene: Scene; mine?: string }

export function Library() {
  const { addScene, project, toast } = useApp()
  const [cat, setCat] = useState<string>('all')
  const [mine, setMine] = useState<LibraryItem[]>([])
  const [q, setQ] = useState('')
  const load = () => api.library().then(setMine).catch(e => toast(e.message, 'bad'))
  useEffect(() => { void load() }, [])

  const builtin: Item[] = useMemo(() => TOPICS.flatMap(t => {
    const p = generateDocumentary(t.title, { seed: 1000 })
    return p.scenes.map((s, i) => ({ key: `${t.id}-${i}`, name: s.title, category: t.category, scene: { ...s, narration: s.narration } }))
  }), [])
  const all: Item[] = [
    ...mine.map(m => ({ key: m.id, name: m.name, category: 'mine', scene: m.scene, mine: m.id })),
    ...builtin
  ].filter(i => (cat === 'all' || i.category === cat) && (!q || (i.name + ' ' + i.scene.narration).toLowerCase().includes(q.toLowerCase())))

  const del = async (id: string) => { await api.deleteLibrary(id); toast('Escena eliminada de la biblioteca.', 'ok'); void load() }

  return (
    <div className="page">
      <h1>Biblioteca de escenas</h1>
      <p className="lead">{builtin.length} escenas ilustradas incluidas (mapas y paisajes) y las que guardes desde el editor. Añade cualquiera al final de tu documental{project ? ` «${project.title}»` : ''} y edítala.</p>
      <div className="row" style={{ marginBottom: 12 }}>
        <input type="text" placeholder="Buscar escena…" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 260 }} />
      </div>
      <div className="chips" style={{ marginTop: 0 }}>
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>Todas</button>
        <button className={`chip ${cat === 'mine' ? 'on' : ''}`} onClick={() => setCat('mine')}>⭐ Mis escenas ({mine.length})</button>
        {CATEGORIES.map(c => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.icon} {c.name}</button>)}
      </div>
      {!all.length && <p className="muted">No hay escenas con ese filtro.</p>}
      <div className="libgrid">
        {all.map(i => (
          <div key={i.key} className="lib">
            <SceneThumb scene={i.scene} width={160} at={0.55} />
            <b style={{ fontSize: 13 }}>{i.name}</b>
            <span className="small muted">{i.scene.visual.kind === 'map' ? '🗺️ Mapa' : '🏞️ Paisaje'} · {i.scene.duration.toFixed(1)} s</span>
            <div className="row">
              <button className="btn sm primary" onClick={() => addScene(i.scene)}>Añadir</button>
              {i.mine && <button className="btn sm danger" onClick={() => del(i.mine!)}>Eliminar</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
