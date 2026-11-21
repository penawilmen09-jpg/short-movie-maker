import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(here, '..')
export const DATA = process.env.WILMEN_DATA ?? path.join(ROOT, 'data')
export const DIRS = {
  projects: path.join(DATA, 'projects'),
  media: path.join(DATA, 'media'),
  exports: path.join(DATA, 'exports'),
  cache: path.join(DATA, 'cache'),
  library: path.join(DATA, 'library'),
  tmp: path.join(DATA, 'tmp')
}
for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true })

export interface RunResult { code: number; stdout: string; stderr: string }

/** Ejecuta un binario sin shell (sin inyección). */
export function run(cmd: string, args: string[], opts: { input?: string | Buffer; timeoutMs?: number } = {}): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = '', stderr = ''
    const timer = opts.timeoutMs ? setTimeout(() => { p.kill('SIGKILL'); reject(new Error(`${cmd}: tiempo excedido`)) }, opts.timeoutMs) : null
    p.stdout.on('data', d => (stdout += d))
    p.stderr.on('data', d => { stderr += d; if (stderr.length > 200_000) stderr = stderr.slice(-100_000) })
    p.on('error', e => { if (timer) clearTimeout(timer); reject(e) })
    p.on('close', code => { if (timer) clearTimeout(timer); resolve({ code: code ?? -1, stdout, stderr }) })
    if (opts.input !== undefined) p.stdin.end(opts.input); else p.stdin.end()
  })
}

export async function which(cmd: string): Promise<string | null> {
  try { const r = await run('which', [cmd]); return r.code === 0 ? r.stdout.trim() : null } catch { return null }
}

export async function probe(file: string): Promise<{ duration: number; audio?: any; video?: any; format?: any }> {
  const r = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file])
  if (r.code !== 0) throw new Error('ffprobe falló: ' + r.stderr.slice(-300))
  const j = JSON.parse(r.stdout)
  return {
    duration: Number(j.format?.duration ?? 0),
    audio: j.streams?.find((s: any) => s.codec_type === 'audio'),
    video: j.streams?.find((s: any) => s.codec_type === 'video'),
    format: j.format
  }
}

export function safeName(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'archivo'
}

export const isSafeId = (s: string) => /^[A-Za-z0-9_-]{1,80}$/.test(s)

export function mediaPathFromUrl(url: string): string | null {
  const m = /^\/media\/([A-Za-z0-9._-]+)$/.exec(url)
  if (!m) return null
  const p = path.join(DIRS.media, m[1])
  return fs.existsSync(p) ? p : null
}
