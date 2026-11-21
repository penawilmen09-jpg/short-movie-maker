// Modelo de datos de WILMEN HISTORY. Todo es JSON serializable.

export type Biome = 'temperate' | 'mediterranean' | 'desert' | 'tundra' | 'steppe' | 'tropical'
export type LandPreset =
  | 'island' | 'continent' | 'mediterranean' | 'italy' | 'nile' | 'europe'
  | 'archipelago' | 'coast' | 'ice-age' | 'eurasia' | 'fertile' | 'aegean' | 'mexico'
export type TimeOfDay = 'dawn' | 'day' | 'sunset' | 'night' | 'storm'
export type CameraMove =
  | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'pan-up' | 'pan-down' | 'drift' | 'static'
export type TransitionType = 'fade' | 'zoom' | 'wipe'
export type Particles = 'none' | 'dust' | 'snow' | 'embers' | 'birds' | 'leaves'
export type MusicMood = 'epic' | 'ancient' | 'mystery' | 'serene' | 'war' | 'medieval' | 'primal'
export type SfxTag = 'wind' | 'waves' | 'fire' | 'birds' | 'drums' | 'bell' | 'crowd' | 'rain' | 'horn' | 'steps'

export type PropType =
  | 'colosseum' | 'temple' | 'aqueduct' | 'columns' | 'domus' | 'forum'
  | 'pyramid' | 'sphinx' | 'obelisk' | 'palm' | 'egypt-temple' | 'felucca'
  | 'castle' | 'house' | 'windmill' | 'church' | 'tower' | 'tent'
  | 'cave' | 'hut' | 'campfire' | 'tree' | 'pine' | 'rocks' | 'mammoth'
  | 'ship' | 'trireme' | 'torch' | 'banner' | 'wheat' | 'market' | 'bridge' | 'wall'
  | 'wheel' | 'scroll' | 'amphora' | 'ziggurat'
  | 'person'

export type PersonKind =
  | 'legionary' | 'senator' | 'pharaoh' | 'peasant' | 'knight' | 'king'
  | 'hunter' | 'merchant' | 'scribe' | 'woman' | 'gladiator' | 'monk'

export interface Prop {
  type: PropType
  /** 0..1 a lo ancho de la pantalla */
  x: number
  /** 0 = lejano, 1 = primer plano */
  depth: number
  scale?: number
  flip?: boolean
  variant?: number
  person?: PersonKind
  walk?: boolean
}

export interface Region {
  name: string
  /** centro normalizado del mundo (0..1) */
  cx: number
  cy: number
  /** radio normalizado */
  r: number
  color: string
  /** momento (0..1 de la escena) en que empieza a expandirse */
  start?: number
  /** forma irregular */
  seed?: number
  /** estirar en x/y */
  sx?: number
  sy?: number
}
export interface Marker { name: string; x: number; y: number; start?: number; kind?: 'city' | 'battle' | 'pyramid' }
export interface Route { points: [number, number][]; color?: string; start?: number; label?: string; arrow?: boolean }
export interface MapLabel { text: string; x: number; y: number; size?: number; kind?: 'sea' | 'land' | 'city'; start?: number }

export interface MapSpec {
  land: LandPreset
  biome: Biome
  regions: Region[]
  markers: Marker[]
  routes: Route[]
  labels: MapLabel[]
  rivers?: boolean
}

export interface LandscapeSpec {
  time: TimeOfDay
  biome: Biome
  mountains: boolean
  snow?: boolean
  sea?: boolean
  dunes?: boolean
  props: Prop[]
}

export interface BackgroundImage { mediaId: string; url: string; name: string }

export interface VisualSpec {
  kind: 'map' | 'landscape'
  seed: number
  map?: MapSpec
  landscape?: LandscapeSpec
  /** imagen importada que reemplaza el fondo procedural (los elementos y subtítulos siguen encima) */
  background?: BackgroundImage
  camera: { move: CameraMove; intensity: number }
  particles: Particles
}

export interface NarrationAudio {
  mediaId: string
  url: string
  duration: number
  /** 'tts' = sintetizada localmente, 'import' = archivo importado por el usuario */
  source: 'tts' | 'import'
  /** tiempos reales por frase (solo TTS) */
  segments?: { text: string; start: number; end: number }[]
  /** texto con el que se generó (para detectar que quedó desactualizada) */
  forText?: string
}

export interface Scene {
  id: string
  title: string
  /** etiqueta superior, p.ej. "Roma · 117 d. C." */
  tag?: string
  narration: string
  /** descripción visual en lenguaje natural (guía para el usuario) */
  visualDescription: string
  /** una línea por subtítulo; si está vacío se derivan de la narración */
  subtitles: string[]
  duration: number
  visual: VisualSpec
  audio?: NarrationAudio
  sfx: { tag: SfxTag; volume: number }[]
  origin?: { topicId: string; index: number }
}

export interface MusicTrack {
  mode: 'generated' | 'imported' | 'none'
  mood: MusicMood
  volume: number
  mediaId?: string
  url?: string
  name?: string
}

export interface ProjectSettings {
  width: number
  height: number
  fps: number
  transition: TransitionType
  transitionDuration: number
  /** multiplicador global de velocidad de animación (0.25–3) */
  animationSpeed: number
  subtitleSize: number
  /** posición vertical del subtítulo, 0..1 */
  subtitlePosition: number
  narrationVolume: number
  grade: 'documentary' | 'warm' | 'cold' | 'none'
  showTitleCard: boolean
}

export interface Project {
  id: string
  title: string
  topic: string
  category: string
  createdAt: number
  updatedAt: number
  settings: ProjectSettings
  music: MusicTrack
  scenes: Scene[]
  voice: { speed: number; pitch: number; variant: string }
  /** aviso del generador (p.ej. guion genérico) */
  notice?: string
}

export const DEFAULT_SETTINGS: ProjectSettings = {
  width: 1080, height: 1920, fps: 30,
  transition: 'fade', transitionDuration: 0.7,
  animationSpeed: 1, subtitleSize: 64, subtitlePosition: 0.64,
  narrationVolume: 1, grade: 'documentary', showTitleCard: true
}

export const DESIGN_W = 1080
export const DESIGN_H = 1920

export function totalDuration(p: Pick<Project, 'scenes'>): number {
  return p.scenes.reduce((a, s) => a + s.duration, 0)
}
export function sceneStarts(p: Pick<Project, 'scenes'>): number[] {
  const out: number[] = []
  let t = 0
  for (const s of p.scenes) { out.push(t); t += s.duration }
  return out
}
