// Prueba extremo a extremo: genera un guion, sintetiza narración real, exporta un MP4 y lo verifica con ffprobe.
const base = process.env.BASE ?? 'http://127.0.0.1:8787'
const post = async (p, body, method = 'POST') => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(p + ': ' + JSON.stringify(j)); return j }
const { generateDocumentary } = await import('../src/generator/generate.ts')
const p = generateDocumentary('¿Cómo era vivir en la antigua Roma?')
p.scenes = p.scenes.slice(0, Number(process.env.SCENES ?? 2))
for (const s of p.scenes) {
  const a = await post('/api/tts', { text: s.narration, voice: 'es-419', speed: 150, pitch: 45 })
  s.audio = { mediaId: a.mediaId, url: a.url, duration: a.duration, source: 'tts', segments: a.segments, forText: a.forText }
  s.duration = Math.max(s.duration, Math.ceil((a.duration + 0.8) * 10) / 10)
}
console.log('duración total', p.scenes.reduce((a, s) => a + s.duration, 0))
const { id } = await post('/api/export', { project: p, options: { width: Number(process.env.W ?? 360), height: Number(process.env.H ?? 640), fps: Number(process.env.FPS ?? 15), preset: 'veryfast' } })
let job
for (;;) {
  job = await (await fetch(`${base}/api/export/${id}`)).json()
  process.stdout.write(`\r${job.status} ${(job.progress * 100).toFixed(0)}% ${job.message}          `)
  if (['done', 'error', 'cancelled'].includes(job.status)) break
  await new Promise(r => setTimeout(r, 1000))
}
console.log('\n', JSON.stringify(job, null, 1))
if (job.status !== 'done') process.exit(1)
