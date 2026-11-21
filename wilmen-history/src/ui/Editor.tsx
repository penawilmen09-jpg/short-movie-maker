import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useApp } from './App'
import { usePlayer } from './usePlayer'
import { Check, Field, Select, Slider, SceneThumb, fmtTime } from './kit'
import type {
  Biome, CameraMove, LandPreset, MusicMood, Particles, PersonKind, Project, Prop, PropType, Scene, SfxTag, TimeOfDay, TransitionType
} from '../engine/types'
import { computeCues, sceneSubtitleLines } from '../engine/subtitles'
import { locate } from '../engine/render'
import { blankScene, estimateDuration, regenerateVisual, uid, wordCount } from '../generator/generate'
import { ALL_PROP_TYPES } from '../engine/elements'

const PROP_NAMES: Record<PropType, string> = {
  colosseum: 'Coliseo', temple: 'Templo clásico', aqueduct: 'Acueducto', columns: 'Columnas', domus: 'Casa romana', forum: 'Foro',
  pyramid: 'Pirámide', sphinx: 'Esfinge', obelisk: 'Obelisco', palm: 'Palmera', 'egypt-temple': 'Templo egipcio', felucca: 'Barca (feluca)',
  castle: 'Castillo', house: 'Casa medieval', windmill: 'Molino', church: 'Iglesia', tower: 'Torre', tent: 'Tienda',
  cave: 'Cueva', hut: 'Cabaña', campfire: 'Hoguera', tree: 'Árbol', pine: 'Pino', rocks: 'Rocas', mammoth: 'Mamut',
  ship: 'Barco', trireme: 'Trirreme', torch: 'Antorcha', banner: 'Estandarte', wheat: 'Trigo', market: 'Puesto de mercado', bridge: 'Puente', wall: 'Muralla',
  wheel: 'Rueda', scroll: 'Papiro', amphora: 'Ánfora', ziggurat: 'Zigurat', person: 'Personaje'
}
const PEOPLE: [PersonKind, string][] = [['legionary', 'Legionario'], ['senator', 'Senador'], ['gladiator', 'Gladiador'], ['pharaoh', 'Faraón'], ['scribe', 'Escriba'], ['peasant', 'Campesino'], ['knight', 'Caballero'], ['king', 'Rey'], ['hunter', 'Cazador'], ['merchant', 'Mercader'], ['monk', 'Monje'], ['woman', 'Mujer']]
const TIMES: [TimeOfDay, string][] = [['dawn', 'Amanecer'], ['day', 'Día'], ['sunset', 'Atardecer'], ['night', 'Noche'], ['storm', 'Tormenta']]
const BIOMES: [Biome, string][] = [['temperate', 'Templado'], ['mediterranean', 'Mediterráneo'], ['desert', 'Desierto'], ['tundra', 'Tundra / hielo'], ['steppe', 'Estepa'], ['tropical', 'Tropical']]
const LANDS: [LandPreset, string][] = [['mediterranean', 'Mediterráneo'], ['italy', 'Italia'], ['nile', 'Valle del Nilo'], ['europe', 'Europa'], ['aegean', 'Egeo / Grecia'], ['mexico', 'México'], ['fertile', 'Media Luna Fértil'], ['ice-age', 'Edad de Hielo'], ['eurasia', 'Eurasia'], ['continent', 'Continente'], ['island', 'Isla'], ['archipelago', 'Archipiélago'], ['coast', 'Costa']]
const CAMS: [CameraMove, string][] = [['zoom-in', 'Acercamiento'], ['zoom-out', 'Alejamiento'], ['pan-left', 'Paneo ←'], ['pan-right', 'Paneo →'], ['pan-up', 'Paneo ↑'], ['pan-down', 'Paneo ↓'], ['drift', 'Deriva suave'], ['static', 'Fija']]
const PARTS: [Particles, string][] = [['none', 'Ninguna'], ['dust', 'Polvo'], ['snow', 'Nieve'], ['embers', 'Brasas'], ['birds', 'Aves'], ['leaves', 'Hojas']]
const SFXS: [SfxTag, string][] = [['wind', 'Viento'], ['waves', 'Olas'], ['fire', 'Fuego'], ['birds', 'Pájaros'], ['drums', 'Tambores'], ['bell', 'Campana'], ['crowd', 'Multitud'], ['rain', 'Lluvia'], ['horn', 'Cuerno'], ['steps', 'Pasos']]
const MOODS: [MusicMood, string][] = [['epic', 'Épica'], ['ancient', 'Antigua'], ['mystery', 'Misterio'], ['serene', 'Serena'], ['war', 'Guerra'], ['medieval', 'Medieval'], ['primal', 'Primitiva']]
const TRANS: [TransitionType, string][] = [['fade', 'Fundido'], ['zoom', 'Zoom'], ['wipe', 'Cortinilla']]

type Tab = 'narr' | 'subs' | 'visual' | 'audio' | 'project'

export function Editor() {
  const { project, update, toast, go, health } = useApp()
  const p = project!
  const [sel, setSel] = useState(0)
  const [tab, setTab] = useState<Tab>('narr')
  const player = usePlayer(p)
  const idx = Math.min(sel, p.scenes.length - 1)
  const scene = p.scenes[idx]

  const patchScene = (id: string, fn: (s: Scene) => Scene) => update(pr => ({ ...pr, scenes: pr.scenes.map(s => (s.id === id ? fn(s) : s)) }))
  const select = (i: number) => { setSel(i); player.seek(player.starts[i] + 0.01) }
  const seekTo = (t: number) => { player.seek(t); setSel(locate(p, t).index) }
  // al reproducir, la selección sigue a la cabeza de reproducción
  useEffect(() => { if (player.playing && player.current.index !== sel) setSel(player.current.index) }, [player.playing, player.current.index]) // eslint-disable-line react-hooks/exhaustive-deps
  // si cambian las duraciones estando en pausa, la cabeza se mantiene dentro de la escena seleccionada
  const startsKey = player.starts.map(x => x.toFixed(2)).join(',')
  useEffect(() => { if (!player.playing && player.current.index !== idx && idx < player.starts.length) player.seek(player.starts[idx] + 0.01) }, [startsKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const move = (i: number, d: number) => update(pr => {
    const j = i + d; if (j < 0 || j >= pr.scenes.length) return pr
    const sc = [...pr.scenes]; [sc[i], sc[j]] = [sc[j], sc[i]]; return { ...pr, scenes: sc }
  })
  const addScene = () => { const s = blankScene(); update(pr => ({ ...pr, scenes: [...pr.scenes.slice(0, idx + 1), s, ...pr.scenes.slice(idx + 1)] })); setSel(idx + 1) }
  const dupScene = (i: number) => { update(pr => ({ ...pr, scenes: [...pr.scenes.slice(0, i + 1), { ...structuredClone(pr.scenes[i]), id: uid('s'), title: pr.scenes[i].title + ' (copia)' }, ...pr.scenes.slice(i + 1)] })); setSel(i + 1) }
  const delScene = (i: number) => {
    if (p.scenes.length <= 1) { toast('El documental necesita al menos una escena.', 'bad'); return }
    update(pr => ({ ...pr, scenes: pr.scenes.filter((_, k) => k !== i) })); setSel(Math.max(0, i - 1))
  }
  const saveLib = async () => { await api.saveToLibrary(scene, scene.title); toast('Escena guardada en la biblioteca.', 'ok') }

  const noVoice = p.scenes.filter(s => !s.audio).length

  return (
    <div className="editor">
      {/* ---- escenas ---- */}
      <div className="panel">
        <div className="scenes">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>Escenas ({p.scenes.length})</b>
            <button className="btn sm" onClick={addScene} title="Añadir escena en blanco tras la seleccionada">＋ Escena</button>
          </div>
          {p.scenes.map((s, i) => (
            <div key={s.id} className={`scene ${i === idx ? 'on' : ''}`} onClick={() => select(i)} role="button" tabIndex={0}>
              <SceneThumb scene={s} />
              <div><div className="t">{i + 1}. {s.title}</div><div className="m">{s.duration.toFixed(1)} s · {s.audio ? (s.audio.source === 'tts' ? '🔊 voz local' : '🔊 audio importado') : '🔇 sin voz'}</div>
                <div className="row" style={{ gap: 3, marginTop: 4 }} onClick={e => e.stopPropagation()}>
                  <button className="btn sm ghost" title="Subir" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                  <button className="btn sm ghost" title="Bajar" onClick={() => move(i, 1)} disabled={i === p.scenes.length - 1}>↓</button>
                  <button className="btn sm ghost" title="Duplicar" onClick={() => dupScene(i)}>⧉</button>
                  <button className="btn sm ghost danger" title="Eliminar" onClick={() => delScene(i)}>✕</button>
                </div></div>
            </div>
          ))}
        </div>
      </div>

      {/* ---- vista previa ---- */}
      <div className="stage">
        <div className="phone"><canvas ref={player.canvasRef} width={540} height={960} /></div>
        <div className="transport">
          <button className="btn primary" onClick={player.toggle} aria-label={player.playing ? 'Pausar' : 'Reproducir'}>{player.playing ? '⏸ Pausar' : '▶ Reproducir'}</button>
          <input type="range" min={0} max={player.duration} step={0.05} value={player.t} onChange={e => seekTo(Number(e.target.value))} aria-label="Posición" />
          <span className="time">{fmtTime(player.t)} / {fmtTime(player.duration)}</span>
        </div>
        <div className="row small muted">
          {noVoice > 0 ? <span className="pill warn">🔇 {noVoice} escena(s) sin narración con audio</span> : <span className="pill ok">🔊 todas las escenas tienen voz</span>}
          {player.musicBusy && <span className="pill">generando música…</span>}
          {player.musicErr && <span className="pill bad">música: {player.musicErr}</span>}
          <button className="btn sm" onClick={() => go('export')}>📤 Exportar</button>
        </div>
      </div>

      {/* ---- inspector ---- */}
      <div className="panel inspector">
        <div className="tabs">
          {([['narr', 'Narración'], ['subs', 'Subtítulos'], ['visual', 'Visual'], ['audio', 'Audio'], ['project', 'Proyecto']] as [Tab, string][]).map(([k, n]) => (
            <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{n}</button>
          ))}
        </div>
        <div className="tabbody">
          {tab === 'narr' && <NarrationTab scene={scene} patch={fn => patchScene(scene.id, fn)} project={p} />}
          {tab === 'subs' && <SubtitlesTab scene={scene} patch={fn => patchScene(scene.id, fn)} project={p} update={update} />}
          {tab === 'visual' && <VisualTab scene={scene} patch={fn => patchScene(scene.id, fn)} saveLib={saveLib} />}
          {tab === 'audio' && <AudioTab scene={scene} patch={fn => patchScene(scene.id, fn)} project={p} update={update} health={health} />}
          {tab === 'project' && <ProjectTab project={p} update={update} />}
        </div>
      </div>

      {/* ---- línea de tiempo ---- */}
      <Timeline project={p} sel={idx} select={select} seekTo={seekTo} player={player} patchScene={patchScene} />
    </div>
  )
}

function Timeline({ project, sel, select, seekTo, player, patchScene }: { project: Project; sel: number; select: (i: number) => void; seekTo: (t: number) => void; player: ReturnType<typeof usePlayer>; patchScene: (id: string, fn: (s: Scene) => Scene) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const total = player.duration
  const drag = useRef<{ id: string; x0: number; d0: number; pxPerSec: number } | null>(null)
  const onDown = (e: React.PointerEvent, s: Scene) => {
    e.stopPropagation(); e.preventDefault()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { id: s.id, x0: e.clientX, d0: s.duration, pxPerSec: (ref.current?.clientWidth ?? 800) / total }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return
    const nd = Math.max(2, Math.min(40, Math.round((d.d0 + (e.clientX - d.x0) / d.pxPerSec) * 10) / 10))
    patchScene(d.id, s => ({ ...s, duration: nd }))
  }
  const onUp = () => { drag.current = null }
  return (
    <div className="timeline">
      <div className="row small muted"><b style={{ color: 'var(--text)' }}>Línea de tiempo</b> · arrastra el borde derecho de cada escena para cambiar su duración · duración total {fmtTime(total)} (objetivo ≈ 1:00)</div>
      <div className="tl" ref={ref} onPointerMove={onMove} onPointerUp={onUp}
        onClick={e => { const r = ref.current!.getBoundingClientRect(); seekTo(((e.clientX - r.left) / r.width) * total) }}>
        {project.scenes.map((s, i) => (
          <div key={s.id} className={`blk ${i === sel ? 'on' : ''}`} style={{ width: `${(s.duration / total) * 100}%` }} onClick={e => { e.stopPropagation(); select(i) }}>
            <b>{i + 1}. {s.title}</b>
            <span>{s.duration.toFixed(1)} s</span> {s.audio ? '🔊' : <span className="noaudio">🔇</span>}
            <div className="handle" onPointerDown={e => onDown(e, s)} title="Arrastrar para cambiar la duración" />
          </div>
        ))}
        <div className="playhead" style={{ left: `${(player.t / total) * 100}%` }} />
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Narración
function NarrationTab({ scene, patch, project }: { scene: Scene; patch: (fn: (s: Scene) => Scene) => void; project: Project }) {
  const { toast, update, health } = useApp()
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const words = wordCount(scene.narration)
  const outdated = scene.audio?.source === 'tts' && scene.audio.forText !== scene.narration
  const fit = (s: Scene, audioDur: number) => ({ ...s, duration: Math.max(3, Math.round((audioDur + 0.7) * 10) / 10) })

  const genVoice = async () => {
    setBusy(true)
    try {
      const a = await api.tts(scene.narration, project.voice)
      patch(s => fit({ ...s, audio: { mediaId: a.mediaId, url: a.url, duration: a.duration, source: 'tts', segments: a.segments, forText: a.forText } }, a.duration))
      toast(`Voz generada (${a.duration.toFixed(1)} s). Duración de la escena ajustada.`, 'ok')
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false) }
  }
  const importAudio = async (f: File) => {
    setBusy(true)
    try {
      const r = await api.upload(f)
      if (r.kind !== 'audio') throw new Error('Ese archivo no es de audio.')
      patch(s => fit({ ...s, audio: { mediaId: r.mediaId, url: r.url, duration: r.duration ?? 0, source: 'import' } }, r.duration ?? 0))
      toast(`Audio importado (${(r.duration ?? 0).toFixed(1)} s).`, 'ok')
    } catch (e: any) { toast(e.message, 'bad') } finally { setBusy(false); if (file.current) file.current.value = '' }
  }
  const genAll = async () => {
    setBusy(true)
    let done = 0
    try {
      for (const s of project.scenes) {
        const a = await api.tts(s.narration, project.voice)
        update(pr => ({ ...pr, scenes: pr.scenes.map(x => (x.id === s.id ? fit({ ...x, audio: { mediaId: a.mediaId, url: a.url, duration: a.duration, source: 'tts', segments: a.segments, forText: a.forText } }, a.duration) : x)) }))
        done++
      }
      toast(`Voz generada para ${done} escenas.`, 'ok')
    } catch (e: any) { toast(`Se detuvo tras ${done} escena(s): ${e.message}`, 'bad') } finally { setBusy(false) }
  }

  return (
    <>
      <Field label="Título de la escena"><input type="text" value={scene.title} onChange={e => patch(s => ({ ...s, title: e.target.value }))} /></Field>
      <Field label="Etiqueta superior (lugar · fecha)"><input type="text" value={scene.tag ?? ''} onChange={e => patch(s => ({ ...s, tag: e.target.value }))} placeholder="Roma · 117 d. C." /></Field>
      <Field label={`Texto de la narración — ${words} palabras · ≈ ${estimateDuration(scene.narration).toFixed(1)} s`}>
        <textarea rows={6} value={scene.narration} onChange={e => patch(s => ({ ...s, narration: e.target.value }))} />
      </Field>
      <div className="sect">
        <h4>Voz</h4>
        {scene.audio ? (
          <>
            <div className="small">{scene.audio.source === 'tts' ? '🔊 Voz local generada' : '🔊 Audio importado'} · {scene.audio.duration.toFixed(1)} s</div>
            <audio controls src={scene.audio.url} style={{ width: '100%' }} />
            {outdated && <div className="notice">El texto cambió desde que se generó la voz. Vuelve a generarla para que coincida.</div>}
          </>
        ) : <div className="notice">Esta escena no tiene audio de narración. No se simula: genera la voz local o importa un archivo.</div>}
        <div className="row">
          <button className="btn primary" disabled={busy || !health?.tts.ok} onClick={genVoice} title={health?.tts.ok ? '' : 'No hay voz local instalada'}>{busy ? 'Procesando…' : scene.audio?.source === 'tts' ? 'Regenerar voz' : 'Generar voz local'}</button>
          <button className="btn" disabled={busy} onClick={() => file.current?.click()}>Importar audio…</button>
          {scene.audio && <button className="btn danger" onClick={() => patch(s => ({ ...s, audio: undefined }))}>Quitar</button>}
          <input ref={file} type="file" accept="audio/*" hidden onChange={e => e.target.files?.[0] && importAudio(e.target.files[0])} />
        </div>
        <button className="btn sm" disabled={busy || !health?.tts.ok} onClick={genAll}>Generar voz de todas las escenas</button>
        {!health?.tts.ok && <div className="small muted">Voz local no disponible en este equipo (instala <code>espeak-ng</code>); aún puedes importar tu narración.</div>}
      </div>
      <div className="sect">
        <h4>Duración</h4>
        <Slider label="Duración de la escena" value={scene.duration} min={2} max={30} step={0.1} onChange={v => patch(s => ({ ...s, duration: v }))} fmt={v => `${v.toFixed(1)} s`} />
        <div className="row">
          <button className="btn sm" onClick={() => patch(s => ({ ...s, duration: Math.round(((s.audio?.duration ?? estimateDuration(s.narration)) + 0.7) * 10) / 10 }))}>Ajustar a la narración</button>
          {scene.audio && scene.audio.duration + 0.2 > scene.duration && <span className="pill warn">El audio es más largo que la escena</span>}
        </div>
      </div>
    </>
  )
}

// ------------------------------------------------------------------ Subtítulos
function SubtitlesTab({ scene, patch, project, update }: { scene: Scene; patch: (fn: (s: Scene) => Scene) => void; project: Project; update: (fn: (p: Project) => Project) => void }) {
  const lines = sceneSubtitleLines(scene)
  const cues = computeCues(scene)
  const custom = scene.subtitles.length > 0
  return (
    <>
      <div className="sect">
        <h4>Texto de los subtítulos</h4>
        <textarea rows={7} value={lines.join('\n')} onChange={e => patch(s => ({ ...s, subtitles: e.target.value.split('\n') }))} />
        <div className="small muted">Una línea = un subtítulo. {custom ? 'Estás usando subtítulos personalizados.' : 'Se derivan automáticamente de la narración.'}</div>
        <div className="row">
          <button className="btn sm" disabled={!custom} onClick={() => patch(s => ({ ...s, subtitles: [] }))}>Restablecer desde la narración</button>
        </div>
      </div>
      <div className="sect">
        <h4>Sincronización {cues.every(c => c.exact) && cues.length ? <span className="pill ok">tiempos medidos del audio</span> : <span className="pill warn">tiempos estimados</span>}</h4>
        {cues.map((c, i) => <div key={i} className="cue"><span>{c.start.toFixed(2)}–{c.end.toFixed(2)} s</span><span>{c.text}</span></div>)}
        {!cues.length && <div className="muted small">Sin subtítulos.</div>}
        <div className="small muted">Con voz local los tiempos se miden del audio real por oración; con audio importado se reparten proporcionalmente.</div>
      </div>
      <div className="sect">
        <h4>Estilo (blanco con borde negro)</h4>
        <Slider label="Tamaño" value={project.settings.subtitleSize} min={40} max={90} step={1} onChange={v => update(p => ({ ...p, settings: { ...p.settings, subtitleSize: v } }))} fmt={v => `${v}px`} />
        <Slider label="Posición vertical" value={project.settings.subtitlePosition} min={0.3} max={0.9} onChange={v => update(p => ({ ...p, settings: { ...p.settings, subtitlePosition: v } }))} fmt={v => `${Math.round(v * 100)}%`} />
      </div>
    </>
  )
}

// ------------------------------------------------------------------ Visual
function VisualTab({ scene, patch, saveLib }: { scene: Scene; patch: (fn: (s: Scene) => Scene) => void; saveLib: () => void }) {
  const { toast } = useApp()
  const file = useRef<HTMLInputElement>(null)
  const v = scene.visual
  const setV = (fn: (v: Scene['visual']) => Scene['visual']) => patch(s => ({ ...s, visual: fn(s.visual) }))
  const ls = v.landscape, mp = v.map
  const setL = (patchL: Partial<NonNullable<typeof ls>>) => setV(x => ({ ...x, landscape: { ...x.landscape!, ...patchL } }))
  const setM = (patchM: Partial<NonNullable<typeof mp>>) => setV(x => ({ ...x, map: { ...x.map!, ...patchM } }))
  const setProp = (i: number, pp: Partial<Prop>) => setL({ props: ls!.props.map((p, k) => (k === i ? { ...p, ...pp } : p)) })
  const upload = async (f: File) => {
    try {
      const r = await api.upload(f)
      if (r.kind !== 'image') throw new Error('Ese archivo no es una imagen.')
      setV(x => ({ ...x, background: { mediaId: r.mediaId, url: r.url, name: r.name } }))
      toast('Fondo reemplazado.', 'ok')
    } catch (e: any) { toast(e.message, 'bad') } finally { if (file.current) file.current.value = '' }
  }
  const switchKind = (kind: 'map' | 'landscape') => setV(x => kind === 'map'
    ? { ...x, kind, map: x.map ?? { land: 'mediterranean', biome: 'mediterranean', regions: [], markers: [], routes: [], labels: [] } }
    : { ...x, kind, landscape: x.landscape ?? { time: 'day', biome: 'temperate', mountains: true, props: [] } })
  return (
    <>
      <Field label="Descripción visual (guía de la escena)"><textarea rows={2} value={scene.visualDescription} onChange={e => patch(s => ({ ...s, visualDescription: e.target.value }))} /></Field>
      <div className="row">
        <button className="btn primary" onClick={() => { patch(s => regenerateVisual(s)); toast('Escena regenerada con una nueva variación.', 'ok') }}>↻ Regenerar escena</button>
        <button className="btn" onClick={saveLib}>Guardar en biblioteca</button>
      </div>

      <div className="sect">
        <h4>Imagen / fondo</h4>
        {v.background ? <div className="row"><span className="pill">{v.background.name}</span><button className="btn sm danger" onClick={() => setV(x => ({ ...x, background: undefined }))}>Quitar y usar ilustración generada</button></div>
          : <div className="small muted">Se usa la ilustración generada. Puedes reemplazarla por tu propia imagen (se anima con zoom/paneo).</div>}
        <button className="btn" onClick={() => file.current?.click()}>Cambiar fondo (importar imagen)…</button>
        <input ref={file} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
      </div>

      <div className="sect">
        <h4>Cámara y animación</h4>
        <Select label="Movimiento de cámara" value={v.camera.move} options={CAMS} onChange={m => setV(x => ({ ...x, camera: { ...x.camera, move: m } }))} />
        <Slider label="Intensidad del movimiento" value={v.camera.intensity} min={0} max={2.5} onChange={i => setV(x => ({ ...x, camera: { ...x.camera, intensity: i } }))} fmt={n => n.toFixed(2)} />
        <Select label="Partículas" value={v.particles} options={PARTS} onChange={q => setV(x => ({ ...x, particles: q }))} />
        <Field label="Semilla de la ilustración"><input type="number" value={v.seed} onChange={e => setV(x => ({ ...x, seed: Number(e.target.value) | 0 }))} /></Field>
      </div>

      <div className="sect">
        <h4>Tipo de escena</h4>
        <Select label="Composición" value={v.kind} options={[['landscape', 'Paisaje ilustrado'], ['map', 'Mapa cenital']]} onChange={switchKind} />
      </div>

      {v.kind === 'landscape' && ls && (
        <div className="sect">
          <h4>Paisaje</h4>
          <Select label="Momento del día" value={ls.time} options={TIMES} onChange={t => setL({ time: t })} />
          <Select label="Terreno" value={ls.biome} options={BIOMES} onChange={b => setL({ biome: b })} />
          <div className="row"><Check label="Montañas" checked={ls.mountains} onChange={c => setL({ mountains: c })} /><Check label="Mar" checked={!!ls.sea} onChange={c => setL({ sea: c })} /><Check label="Nieve" checked={!!ls.snow} onChange={c => setL({ snow: c })} /><Check label="Dunas" checked={!!ls.dunes} onChange={c => setL({ dunes: c })} /></div>
          <h4 style={{ marginTop: 6 }}>Elementos ({ls.props.length})</h4>
          {ls.props.map((p, i) => (
            <div key={i} className="proprow">
              <div className="col" style={{ gap: 6 }}>
                <select value={p.type} onChange={e => setProp(i, { type: e.target.value as PropType, person: e.target.value === 'person' ? (p.person ?? 'peasant') : undefined })}>
                  {ALL_PROP_TYPES.map(t => <option key={t} value={t}>{PROP_NAMES[t]}</option>)}
                </select>
                {p.type === 'person' && <select value={p.person ?? 'peasant'} onChange={e => setProp(i, { person: e.target.value as PersonKind })}>{PEOPLE.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}
                <Slider label="Posición horizontal" value={p.x} min={0} max={1} onChange={x => setProp(i, { x })} fmt={n => `${Math.round(n * 100)}%`} />
                <Slider label="Profundidad (lejos → cerca)" value={p.depth} min={0} max={1} onChange={depth => setProp(i, { depth })} fmt={n => n.toFixed(2)} />
                <Slider label="Tamaño" value={p.scale ?? 1} min={0.4} max={2} onChange={scale => setProp(i, { scale })} fmt={n => `×${n.toFixed(2)}`} />
                <div className="row"><Check label="Reflejar" checked={!!p.flip} onChange={flip => setProp(i, { flip })} />{p.type === 'person' && <Check label="Caminando" checked={!!p.walk} onChange={walk => setProp(i, { walk })} />}</div>
              </div>
              <button className="btn sm danger" onClick={() => setL({ props: ls.props.filter((_, k) => k !== i) })}>✕</button>
            </div>
          ))}
          <button className="btn" onClick={() => setL({ props: [...ls.props, { type: 'tree', x: 0.5, depth: 0.5 }] })}>＋ Añadir elemento</button>
        </div>
      )}

      {v.kind === 'map' && mp && (
        <div className="sect">
          <h4>Mapa</h4>
          <Select label="Región del mundo" value={mp.land} options={LANDS} onChange={land => setM({ land })} />
          <Select label="Terreno" value={mp.biome} options={BIOMES} onChange={biome => setM({ biome })} />
          <Check label="Río principal (Nilo)" checked={!!mp.rivers} onChange={rivers => setM({ rivers })} />
          <h4>Territorios ({mp.regions.length})</h4>
          {mp.regions.map((r, i) => (
            <div key={i} className="proprow"><div className="col" style={{ gap: 6 }}>
              <input type="text" value={r.name} onChange={e => setM({ regions: mp.regions.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
              <div className="row"><input type="color" value={r.color} onChange={e => setM({ regions: mp.regions.map((x, k) => (k === i ? { ...x, color: e.target.value } : x)) })} />
                <Field label="Inicio (0–1)"><input type="number" step="0.05" min="0" max="1" value={r.start ?? 0.1} onChange={e => setM({ regions: mp.regions.map((x, k) => (k === i ? { ...x, start: Number(e.target.value) } : x)) })} /></Field></div>
              <Slider label="Centro X" value={r.cx} min={0} max={1} onChange={cx => setM({ regions: mp.regions.map((x, k) => (k === i ? { ...x, cx } : x)) })} />
              <Slider label="Centro Y" value={r.cy} min={0} max={1} onChange={cy => setM({ regions: mp.regions.map((x, k) => (k === i ? { ...x, cy } : x)) })} />
              <Slider label="Tamaño" value={r.r} min={0.04} max={0.6} onChange={rr => setM({ regions: mp.regions.map((x, k) => (k === i ? { ...x, r: rr } : x)) })} />
            </div><button className="btn sm danger" onClick={() => setM({ regions: mp.regions.filter((_, k) => k !== i) })}>✕</button></div>
          ))}
          <button className="btn" onClick={() => setM({ regions: [...mp.regions, { name: 'Territorio', cx: 0.5, cy: 0.5, r: 0.2, color: '#c0392b', start: 0.1, seed: 3 }] })}>＋ Territorio</button>
          <h4>Ciudades / marcadores ({mp.markers.length})</h4>
          {mp.markers.map((m, i) => (
            <div key={i} className="proprow"><div className="col" style={{ gap: 6 }}>
              <input type="text" value={m.name} onChange={e => setM({ markers: mp.markers.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
              <Slider label="X" value={m.x} min={0} max={1} onChange={x => setM({ markers: mp.markers.map((q, k) => (k === i ? { ...q, x } : q)) })} />
              <Slider label="Y" value={m.y} min={0} max={1} onChange={y => setM({ markers: mp.markers.map((q, k) => (k === i ? { ...q, y } : q)) })} />
            </div><button className="btn sm danger" onClick={() => setM({ markers: mp.markers.filter((_, k) => k !== i) })}>✕</button></div>
          ))}
          <button className="btn" onClick={() => setM({ markers: [...mp.markers, { name: 'Ciudad', x: 0.5, y: 0.5, start: 0.2 }] })}>＋ Marcador</button>
          <h4>Etiquetas ({mp.labels.length})</h4>
          {mp.labels.map((l, i) => (
            <div key={i} className="proprow"><div className="col" style={{ gap: 6 }}>
              <input type="text" value={l.text} onChange={e => setM({ labels: mp.labels.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })} />
              <Select label="Tipo" value={l.kind ?? 'land'} options={[['land', 'Tierra'], ['sea', 'Mar'], ['city', 'Ciudad']]} onChange={kind => setM({ labels: mp.labels.map((x, k) => (k === i ? { ...x, kind } : x)) })} />
              <Slider label="X" value={l.x} min={0} max={1} onChange={x => setM({ labels: mp.labels.map((q, k) => (k === i ? { ...q, x } : q)) })} />
              <Slider label="Y" value={l.y} min={0} max={1} onChange={y => setM({ labels: mp.labels.map((q, k) => (k === i ? { ...q, y } : q)) })} />
            </div><button className="btn sm danger" onClick={() => setM({ labels: mp.labels.filter((_, k) => k !== i) })}>✕</button></div>
          ))}
          <button className="btn" onClick={() => setM({ labels: [...mp.labels, { text: 'Nombre', x: 0.5, y: 0.5, kind: 'land' }] })}>＋ Etiqueta</button>
        </div>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Audio
function AudioTab({ scene, patch, project, update, health }: { scene: Scene; patch: (fn: (s: Scene) => Scene) => void; project: Project; update: (fn: (p: Project) => Project) => void; health: import('../api').Health | null | undefined }) {
  const { toast } = useApp()
  const file = useRef<HTMLInputElement>(null)
  const m = project.music
  const setM = (x: Partial<typeof m>) => update(p => ({ ...p, music: { ...p.music, ...x } }))
  const has = (t: SfxTag) => scene.sfx.find(s => s.tag === t)
  const toggle = (t: SfxTag) => patch(s => ({ ...s, sfx: has(t) ? s.sfx.filter(x => x.tag !== t) : [...s.sfx, { tag: t, volume: 0.45 }] }))
  const upload = async (f: File) => {
    try {
      const r = await api.upload(f)
      if (r.kind !== 'audio') throw new Error('Ese archivo no es de audio.')
      setM({ mode: 'imported', url: r.url, mediaId: r.mediaId, name: r.name }); toast('Música importada.', 'ok')
    } catch (e: any) { toast(e.message, 'bad') } finally { if (file.current) file.current.value = '' }
  }
  return (
    <>
      <div className="sect">
        <h4>Música de fondo</h4>
        <Select label="Origen" value={m.mode} options={[['generated', 'Ambiental generada (gratuita)'], ['imported', 'Mi archivo de música'], ['none', 'Sin música']]} onChange={mode => setM({ mode })} />
        {m.mode === 'generated' && <Select label="Estilo" value={m.mood} options={(health?.music.map(x => [x.id, x.name]) as [MusicMood, string][]) ?? MOODS} onChange={mood => setM({ mood })} />}
        {m.mode === 'imported' && <div className="row"><button className="btn" onClick={() => file.current?.click()}>Importar música…</button>{m.name && <span className="pill">{m.name}</span>}{!m.url && <span className="pill warn">Aún no hay archivo</span>}</div>}
        <input ref={file} type="file" accept="audio/*" hidden onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
        <Slider label="Volumen de la música" value={m.volume} min={0} max={1} onChange={volume => setM({ volume })} fmt={v => v.toFixed(2)} />
        <Slider label="Volumen de la narración" value={project.settings.narrationVolume} min={0.2} max={1.5} onChange={v => update(p => ({ ...p, settings: { ...p.settings, narrationVolume: v } }))} fmt={v => v.toFixed(2)} />
        <div className="small muted">La música baja automáticamente cuando habla la narración (compresión sidechain en la exportación). La música generada es sintetizada localmente con FFmpeg.</div>
      </div>
      <div className="sect">
        <h4>Efectos de la escena actual</h4>
        <div className="row">{SFXS.map(([t, n]) => <button key={t} className={`chip ${has(t) ? 'on' : ''}`} onClick={() => toggle(t)}>{n}</button>)}</div>
        {scene.sfx.map(s => <Slider key={s.tag} label={`Volumen: ${SFXS.find(x => x[0] === s.tag)?.[1]}`} value={s.volume} min={0} max={1} onChange={volume => patch(sc => ({ ...sc, sfx: sc.sfx.map(x => (x.tag === s.tag ? { ...x, volume } : x)) }))} fmt={v => v.toFixed(2)} />)}
        <div className="small muted">Los efectos son sonidos de ambiente sintetizados (viento, olas, fuego…) que se mezclan en bucle durante la escena.</div>
      </div>
    </>
  )
}

// ------------------------------------------------------------------ Proyecto
function ProjectTab({ project, update }: { project: Project; update: (fn: (p: Project) => Project) => void }) {
  const { health } = useApp()
  const s = project.settings
  const set = (x: Partial<typeof s>) => update(p => ({ ...p, settings: { ...p.settings, ...x } }))
  return (
    <>
      <Field label="Título del documental"><input type="text" value={project.title} onChange={e => update(p => ({ ...p, title: e.target.value }))} /></Field>
      {project.notice && <div className="notice">{project.notice}</div>}
      <div className="sect">
        <h4>Animación</h4>
        <Slider label="Velocidad de las animaciones" value={s.animationSpeed} min={0.25} max={3} onChange={animationSpeed => set({ animationSpeed })} fmt={v => `×${v.toFixed(2)}`} />
        <Select label="Transición entre escenas" value={s.transition} options={TRANS} onChange={transition => set({ transition })} />
        <Slider label="Duración de la transición" value={s.transitionDuration} min={0.2} max={1.5} onChange={transitionDuration => set({ transitionDuration })} fmt={v => `${v.toFixed(2)} s`} />
        <Select label="Etalonaje (color)" value={s.grade} options={[['documentary', 'Documental'], ['warm', 'Cálido'], ['cold', 'Frío'], ['none', 'Ninguno']]} onChange={grade => set({ grade })} />
        <Check label="Mostrar tarjeta de título al inicio" checked={s.showTitleCard} onChange={showTitleCard => set({ showTitleCard })} />
      </div>
      <div className="sect">
        <h4>Voz de narración (local)</h4>
        <Select label="Voz" value={project.voice.variant} options={(health?.tts.voices ?? [{ id: 'es-419', name: 'Español latino' }]).map(v => [v.id, v.name] as [string, string])} onChange={variant => update(p => ({ ...p, voice: { ...p.voice, variant } }))} />
        <Slider label="Velocidad (palabras/min)" value={project.voice.speed} min={110} max={200} step={1} onChange={speed => update(p => ({ ...p, voice: { ...p.voice, speed } }))} />
        <Slider label="Tono" value={project.voice.pitch} min={20} max={70} step={1} onChange={pitch => update(p => ({ ...p, voice: { ...p.voice, pitch } }))} />
        <div className="small muted">Tras cambiar la voz, regenera la narración de las escenas.</div>
      </div>
      <div className="sect">
        <h4>Formato de video</h4>
        <div className="kv"><span>Resolución</span><span>{s.width}×{s.height} (9:16)</span><span>FPS</span><span>{s.fps}</span><span>Códec</span><span>H.264 + AAC (MP4)</span></div>
      </div>
    </>
  )
}
