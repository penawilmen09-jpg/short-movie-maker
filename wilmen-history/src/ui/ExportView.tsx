import { useEffect, useRef, useState } from 'react'
import { api, type ExportJobState } from '../api'
import { useApp } from './App'
import { Select, fmtTime } from './kit'
import { totalDuration } from '../engine/types'
import { loadDefaults } from './Pages'

const PRESETS = {
  full: { label: 'Completa · 1080×1920 · 30 FPS (H.264 + AAC)', width: 1080, height: 1920, fps: 30, crf: 20 },
  draft: { label: 'Borrador rápido · 540×960 · 24 FPS', width: 540, height: 960, fps: 24, crf: 24 }
} as const

export function ExportView() {
  const { project, health, toast, go } = useApp()
  const p = project!
  const [preset, setPreset] = useState<keyof typeof PRESETS>(loadDefaults().exportPreset)
  const [job, setJob] = useState<ExportJobState | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  const total = totalDuration(p)
  const withVoice = p.scenes.filter(s => s.audio).length
  const checks: [boolean, string][] = [
    [!!health?.ffmpeg.ok && !!health.ffmpeg.h264 && !!health.ffmpeg.aac, 'FFmpeg con H.264 y AAC'],
    [!!health?.chromium.ok, 'Navegador de render (Chromium)'],
    [p.scenes.length > 0, `${p.scenes.length} escenas`]
  ]
  const running = job && !['done', 'error', 'cancelled'].includes(job.status)

  const start = async () => {
    try {
      const o = PRESETS[preset]
      const { id } = await api.startExport(p, { width: o.width, height: o.height, fps: o.fps, crf: o.crf })
      setJob({ id, status: 'queued', progress: 0, frame: 0, totalFrames: 0, message: 'Iniciando…', warnings: [], startedAt: Date.now() })
      if (timer.current) clearInterval(timer.current)
      timer.current = setInterval(async () => {
        try {
          const s = await api.exportStatus(id); setJob(s)
          if (['done', 'error', 'cancelled'].includes(s.status)) { clearInterval(timer.current!); if (s.status === 'done') toast('MP4 exportado correctamente.', 'ok') }
        } catch { /* reintento en el siguiente ciclo */ }
      }, 800)
    } catch (e: any) { toast(e.message, 'bad') }
  }
  const info = job?.info

  return (
    <div className="page">
      <h1>Exportar documental</h1>
      <p className="lead">Se renderiza cada fotograma con el mismo motor de la vista previa y se codifica con FFmpeg en un MP4 real, con la narración, la música y los efectos mezclados.</p>
      <div className="exp-grid">
        <div className="col">
          <div className="sect">
            <h4>Documental</h4>
            <div className="kv"><span>Título</span><span>{p.title}</span><span>Duración</span><span>{fmtTime(total)} ({total.toFixed(1)} s)</span><span>Escenas con voz</span><span>{withVoice} de {p.scenes.length}</span>
              <span>Música</span><span>{p.music.mode === 'none' ? 'Sin música' : p.music.mode === 'generated' ? `Generada (${p.music.mood})` : p.music.name ?? 'Importada'}</span></div>
            {withVoice < p.scenes.length && <div className="notice">{withVoice === 0 ? 'Ninguna escena tiene audio de narración: el MP4 llevará música/efectos y subtítulos, pero sin voz.' : `${p.scenes.length - withVoice} escena(s) sin audio de narración quedarán sin voz.`} <button className="btn sm" onClick={() => go('editor')}>Ir al editor</button></div>}
            {Math.abs(total - 60) > 15 && <div className="notice">La duración se aleja de los 60 s objetivo.</div>}
          </div>
          <div className="sect">
            <h4>Calidad</h4>
            <Select label="Preajuste" value={preset} options={Object.entries(PRESETS).map(([k, v]) => [k, v.label] as [string, string])} onChange={v => setPreset(v as keyof typeof PRESETS)} />
            <div className="row">{checks.map(([ok, t]) => <span key={t} className={`pill ${ok ? 'ok' : 'bad'}`}>{ok ? '✓' : '✕'} {t}</span>)}</div>
            <div className="row">
              <button className="btn primary" disabled={!!running || checks.some(c => !c[0])} onClick={start}>📤 Exportar MP4</button>
              {running && <button className="btn danger" onClick={() => api.cancelExport(job!.id)}>Cancelar</button>}
            </div>
          </div>
          {job && (
            <div className="sect">
              <h4>Progreso</h4>
              <div className="progress"><div style={{ width: `${job.progress * 100}%` }} /></div>
              <div className="small">{job.status === 'error' ? <span style={{ color: 'var(--danger)' }}>Error: {job.error}</span> : job.status === 'cancelled' ? 'Cancelado.' : job.message}</div>
              {job.warnings.map((w, i) => <div key={i} className="notice">{w}</div>)}
              {job.status === 'done' && job.url && (
                <>
                  <video src={job.url} controls style={{ maxHeight: 520, alignSelf: 'center' }} />
                  <div className="row">
                    <a className="btn primary" href={`${job.url}?download=1&name=${encodeURIComponent(job.downloadName?.replace(/\.mp4$/, '') ?? 'documental')}`} download>⬇ Descargar {job.downloadName}</a>
                  </div>
                  {info && (
                    <div className="kv small">
                      <span>Contenedor</span><span>{info.container}</span>
                      <span>Video</span><span>{info.video?.codec} {info.video?.profile} · {info.video?.width}×{info.video?.height} · {info.video?.fps} · {info.video?.pix_fmt}</span>
                      <span>Audio</span><span>{info.audio?.codec} · {info.audio?.sample_rate} Hz · {info.audio?.channels} canales</span>
                      <span>Duración</span><span>{Number(info.duration).toFixed(2)} s</span>
                      <span>Tamaño</span><span>{(info.size / 1048576).toFixed(1)} MB</span>
                      <span>Mezcla</span><span>{info.mix?.narrationClips} narraciones · música {info.mix?.music ? 'sí' : 'no'} · {info.mix?.sfx} efectos</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        <div className="sect">
          <h4>Formato</h4>
          <div className="kv small"><span>Resolución</span><span>{PRESETS[preset].width}×{PRESETS[preset].height}</span><span>Relación</span><span>9:16 vertical</span><span>FPS</span><span>{PRESETS[preset].fps}</span><span>Video</span><span>H.264 (yuv420p)</span><span>Audio</span><span>AAC 192 kb/s</span><span>Subtítulos</span><span>Blancos con borde negro, integrados</span><span>Voz</span><span>Español latino</span></div>
        </div>
      </div>
    </div>
  )
}
