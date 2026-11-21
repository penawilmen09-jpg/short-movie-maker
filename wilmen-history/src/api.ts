import type { MusicMood, NarrationAudio, Project, Scene, SfxTag } from './engine/types'

async function j<T>(r: Response): Promise<T> {
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((data as any).error ?? `Error ${r.status}`)
  return data as T
}
const body = (m: string, b: unknown): RequestInit => ({ method: m, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })

export interface Health {
  ffmpeg: { ok: boolean; version?: string; h264: boolean; aac: boolean }
  ffprobe: { ok: boolean }
  tts: { ok: boolean; engine?: string; voices: { id: string; name: string }[] }
  chromium: { ok: boolean; path: string | null }
  music: { id: MusicMood; name: string }[]
  sfx: SfxTag[]
  node: string
}
export interface ProjectSummary { id: string; title: string; category: string; updatedAt: number; scenes: number; duration: number }
export interface LibraryItem { id: string; name: string; savedAt: number; scene: Scene }
export interface ExportJobState {
  id: string; status: string; progress: number; frame: number; totalFrames: number; message: string; error?: string
  url?: string; downloadName?: string; info?: any; warnings: string[]; startedAt: number; finishedAt?: number
}

export const api = {
  health: () => fetch('/api/health').then(j<Health>),
  listProjects: () => fetch('/api/projects').then(j<ProjectSummary[]>),
  getProject: (id: string) => fetch(`/api/projects/${id}`).then(j<Project>),
  saveProject: (p: Project) => fetch(`/api/projects/${p.id}`, body('PUT', p)).then(j<{ ok: boolean; updatedAt: number }>),
  deleteProject: (id: string) => fetch(`/api/projects/${id}`, { method: 'DELETE' }).then(j<{ ok: boolean }>),
  library: () => fetch('/api/library').then(j<LibraryItem[]>),
  saveToLibrary: (scene: Scene, name: string) => fetch('/api/library', body('POST', { scene, name })).then(j<{ id: string }>),
  deleteLibrary: (id: string) => fetch(`/api/library/${id}`, { method: 'DELETE' }).then(j<{ ok: boolean }>),
  upload: async (file: File) => j<{ mediaId: string; url: string; kind: 'audio' | 'image'; duration?: number; name: string }>(
    await fetch(`/api/media?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file })),
  tts: (text: string, v: { variant: string; speed: number; pitch: number }) =>
    fetch('/api/tts', body('POST', { text, voice: v.variant, speed: v.speed, pitch: v.pitch })).then(j<NarrationAudio>),
  music: (mood: MusicMood, seconds: number) => fetch('/api/music', body('POST', { mood, seconds })).then(j<{ url: string; duration: number }>),
  sfx: (tag: SfxTag) => fetch('/api/sfx', body('POST', { tag })).then(j<{ url: string }>),
  startExport: (project: Project, options: { width: number; height: number; fps: number; crf?: number; preset?: string }) =>
    fetch('/api/export', body('POST', { project, options })).then(j<{ id: string }>),
  exportStatus: (id: string) => fetch(`/api/export/${id}`).then(j<ExportJobState>),
  cancelExport: (id: string) => fetch(`/api/export/${id}`, { method: 'DELETE' }).then(j<{ ok: boolean }>)
}
