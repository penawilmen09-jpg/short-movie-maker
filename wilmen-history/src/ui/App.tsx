import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Project, Scene } from '../engine/types'
import { api, type Health } from '../api'
import { uid } from '../generator/generate'
import { Home, NewDoc, Projects, SettingsView } from './Pages'
import { Library } from './Library'
import { Editor } from './Editor'
import { ExportView } from './ExportView'
import { fmtTime } from './kit'
import { totalDuration } from '../engine/types'

export type View = 'home' | 'new' | 'projects' | 'library' | 'editor' | 'settings' | 'export'
export interface Toast { id: number; text: string; kind: 'info' | 'ok' | 'bad' }

export interface Ctx {
  view: View; go: (v: View) => void
  project: Project | null
  setProject: (p: Project | null, view?: View) => void
  update: (fn: (p: Project) => Project) => void
  open: (id: string) => Promise<void>
  toast: (text: string, kind?: Toast['kind']) => void
  health: Health | null | undefined
  saveState: 'saved' | 'saving' | 'error' | 'idle'
  addScene: (scene: Scene) => void
}
const C = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(C)

const NAV: [View, string, string][] = [
  ['home', '🏠', 'Inicio'], ['new', '✨', 'Crear nuevo documental'], ['projects', '📁', 'Mis proyectos'],
  ['library', '🎞️', 'Biblioteca de escenas'], ['editor', '🎬', 'Editor de video'], ['export', '📤', 'Exportar documental'], ['settings', '⚙️', 'Configuración']
]

export function App() {
  const [view, setView] = useState<View>('home')
  const [project, setProjectState] = useState<Project | null>(null)
  const [health, setHealth] = useState<Health | null | undefined>(undefined)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [saveState, setSaveState] = useState<Ctx['saveState']>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef<Project | null>(null)

  useEffect(() => { api.health().then(setHealth).catch(() => setHealth(null)) }, [])

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text, kind }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), kind === 'bad' ? 7000 : 3800)
  }, [])

  const flush = useCallback(async () => {
    const p = latest.current; if (!p) return
    setSaveState('saving')
    try { await api.saveProject(p); setSaveState('saved') } catch (e: any) { setSaveState('error'); toast('No se pudo guardar: ' + e.message, 'bad') }
  }, [toast])

  const scheduleSave = useCallback(() => {
    setSaveState('saving')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void flush() }, 700)
  }, [flush])

  const setProject = useCallback((p: Project | null, v?: View) => {
    latest.current = p; setProjectState(p)
    if (p) { void api.saveProject(p).then(() => setSaveState('saved')).catch(e => toast('No se pudo guardar: ' + e.message, 'bad')) }
    if (v) setView(v)
  }, [toast])

  const update = useCallback((fn: (p: Project) => Project) => {
    setProjectState(prev => { if (!prev) return prev; const next = { ...fn(prev), updatedAt: Date.now() }; latest.current = next; return next })
    scheduleSave()
  }, [scheduleSave])

  const open = useCallback(async (id: string) => {
    try { const p = await api.getProject(id); latest.current = p; setProjectState(p); setSaveState('saved'); setView('editor') }
    catch (e: any) { toast(e.message, 'bad') }
  }, [toast])

  const addScene = useCallback((scene: Scene) => {
    if (!latest.current) { toast('Abre o crea un documental primero.', 'bad'); return }
    update(p => ({ ...p, scenes: [...p.scenes, { ...structuredClone(scene), id: uid('s'), audio: undefined }] }))
    toast('Escena añadida al final del documental.', 'ok')
  }, [toast, update])

  useEffect(() => {
    const onUnload = () => { if (timer.current && latest.current) void fetch(`/api/projects/${latest.current.id}`, { method: 'PUT', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(latest.current) }) }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [])

  const ctx: Ctx = { view, go: setView, project, setProject, update, open, toast, health, saveState, addScene }
  const needsProject = (v: View) => (v === 'editor' || v === 'export') && !project

  let body: ReactNode
  if (view === 'home') body = <Home />
  else if (view === 'new') body = <NewDoc />
  else if (view === 'projects') body = <Projects />
  else if (view === 'library') body = <Library />
  else if (view === 'settings') body = <SettingsView />
  else if (needsProject(view)) body = <div className="page"><h1>Sin documental abierto</h1><p className="lead">Crea un documental nuevo o abre uno de «Mis proyectos».</p><button className="btn primary" onClick={() => setView('new')}>Crear nuevo documental</button></div>
  else if (view === 'editor') body = <Editor />
  else body = <ExportView />

  return (
    <C.Provider value={ctx}>
      <div className="app">
        <nav className="side">
          <div className="brand"><b>WILMEN</b><b style={{ marginTop: -4 }}>HISTORY</b><span>DOCUMENTALES ANIMADOS</span></div>
          {NAV.map(([v, ico, name]) => (
            <button key={v} className={`nav ${view === v ? 'on' : ''}`} onClick={() => setView(v)} disabled={needsProject(v) && false}>
              <span>{ico}</span>{name}
            </button>
          ))}
          <div className="spacer" />
          {project && (
            <div className="projname"><b>{project.title}</b>
              {project.scenes.length} escenas · {fmtTime(totalDuration(project))} ·{' '}
              <span style={{ color: saveState === 'error' ? 'var(--danger)' : saveState === 'saving' ? 'var(--gold)' : 'var(--ok)' }}>
                {saveState === 'saving' ? 'guardando…' : saveState === 'error' ? 'error al guardar' : 'guardado'}
              </span>
            </div>
          )}
        </nav>
        <main className="main">{body}</main>
      </div>
      <div className="toasts">{toasts.map(t => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}</div>
    </C.Provider>
  )
}
