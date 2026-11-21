// Pruebas sin dependencias: node tests/run.js
const assert = require('assert');
const path = require('path');
['base', 'characters', 'story', 'continuity', 'prompts', 'exporter'].forEach((m) => require(path.join('..', 'core', m + '.js')));
require('../data/tropos.js');
require('../data/demo.js');
const FN = globalThis.FN;
let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('  ✓ ' + nombre); };

const p = FN.crearDemo();
const ep = p.temporadas[0].episodios[0];

t('episodio de 6 escenas de 10 s', () => {
  assert.strictEqual(ep.escenas.length, 6);
  assert.strictEqual(FN.PERFILES.reel_9x16.escenas * FN.PERFILES.reel_9x16.seg_escena, 60);
});
t('todas las plantillas respetan el máximo de palabras por escena', () => {
  for (const [id, tr] of Object.entries(FN.TROPOS)) {
    assert.strictEqual(tr.escenas.length, 6, id);
    tr.escenas.forEach((s, i) => {
      const w = s.dialogo.reduce((n, d) => n + FN.contarPalabras(d[1]), 0);
      assert.ok(w <= FN.MAX_PALABRAS_ESCENA, `${id} escena ${i + 1}: ${w} palabras`);
    });
  }
});
t('cada tropo genera un episodio válido sin errores', () => {
  for (const id of Object.keys(FN.TROPOS)) {
    const q = FN.crearDemo();
    q.temporadas[0].episodios = [];
    const e = FN.generarEpisodio(q, { tropo: id, semilla: 3, reparto: { A: 'fresia', B: 'melon', C: 'limona' } });
    FN.agregarEpisodio(q, e);
    const errs = FN.validarEpisodio(q, e).filter((x) => x.nivel === 'error');
    assert.deepStrictEqual(errs, [], id);
  }
});
t('misma semilla = mismo episodio (reproducible)', () => {
  const a = FN.generarEpisodio(p, { tropo: 'traicion', semilla: 5, reparto: { A: 'fresia', B: 'melon', C: 'limona' } });
  const b = FN.generarEpisodio(p, { tropo: 'traicion', semilla: 5, reparto: { A: 'fresia', B: 'melon', C: 'limona' } });
  assert.strictEqual(a.titulo, b.titulo);
});
t('la etiqueta bloqueada es inmutable aunque cambie la ficha', () => {
  const c = FN.clonar(p.personajes[0]);
  const antes = FN.etiquetaPersonaje(c, 'base');
  c.rostro = 'otro rostro totalmente distinto';
  assert.strictEqual(FN.etiquetaPersonaje(c, 'base'), antes);
  assert.ok(FN.revisarPersonaje(c).some((x) => /cambió después de bloquear/.test(x)));
});
t('TODOS los prompts incluyen etiqueta literal, voz y estilo', () => {
  FN.promptsEpisodio(p, ep).forEach((x, i) => {
    const esc = ep.escenas[i];
    esc.personajes.forEach((id) => {
      const c = p.personajes.find((k) => k.id === id);
      const tag = FN.etiquetaPersonaje(c, esc.vestuario[id]);
      assert.ok(x.veo3.includes(tag), 'veo3 esc ' + esc.n);
      assert.ok(x.flow.includes(tag), 'flow esc ' + esc.n);
    });
    assert.ok(x.veo3.includes(p.serie.estilo) && x.flow.includes(p.serie.estilo));
    assert.ok(x.veo3.includes('9:16'));
    esc.dialogo.forEach((d) => assert.ok(x.veo3.includes(p.personajes.find((k) => k.id === d.pj).voz)));
  });
});
t('encadenado: escena N>1 pide el último fotograma de la anterior', () => {
  const x = FN.promptsEpisodio(p, ep);
  assert.ok(x[2].veo3.includes('ep01_e2.mp4'));
});
t('continuidad: el episodio 2 hereda cliffhanger y hechos del 1', () => {
  const q = FN.clonar(p);
  const e2 = FN.generarEpisodio(q, { tropo: 'secreto', semilla: 2, reparto: { A: 'fresia', B: 'melon', C: 'limona' } });
  assert.ok(/Continuación inmediata/.test(e2.escenas[0].accion));
  assert.ok(e2.resumen_previo.includes('Hilos abiertos'));
  assert.ok(e2.resumen_previo.includes('trabaja para'));
  FN.agregarEpisodio(q, e2);
  assert.strictEqual(FN.construirCanon(q).episodios, 2);
  assert.strictEqual(FN.construirCanon(q, e2.id).episodios, 1);
});
t('el validador detecta personaje ausente y exceso de diálogo', () => {
  const q = FN.clonar(p);
  q.temporadas[0].episodios[0].eventos.push({ tipo: 'estado', pj: 'limona', estado: 'desaparecida' });
  const e2 = FN.generarEpisodio(q, { tropo: 'triangulo', semilla: 1, reparto: { A: 'fresia', B: 'melon', C: 'limona' } });
  e2.escenas[0].dialogo[0].texto = 'palabra '.repeat(30);
  FN.agregarEpisodio(q, e2);
  const r = FN.validarEpisodio(q, e2);
  assert.ok(r.some((x) => /desaparecida/.test(x.texto)));
  assert.ok(r.some((x) => /no cabe en 8 s/.test(x.texto)));
});
t('script ffmpeg: 6 clips, 1080x1920 y concat', () => {
  const sh = FN.scriptFfmpeg(p, ep, 'sh');
  assert.strictEqual((sh.match(/-i "clips\//g) || []).length, 6);
  assert.ok(sh.includes('scale=1080:1920') && sh.includes('concat'));
  assert.ok(FN.scriptFfmpeg(p, ep, 'bat').includes('@echo off'));
});
t('SRT bien formado y dentro de 60 s', () => {
  const srt = FN.generarSRT(p, ep);
  assert.ok(/^1\n00:00:00,600 --> /.test(srt));
  const fin = [...srt.matchAll(/--> (\d\d):(\d\d):(\d\d)/g)].map((m) => +m[2] * 60 + +m[3]);
  assert.ok(Math.max(...fin) <= 60);
});
t('el paquete de producción contiene las 6 escenas', () => {
  const md = FN.paqueteProduccion(p, ep);
  for (let i = 1; i <= 6; i++) assert.ok(md.includes(`## Escena ${i} →`));
});
console.log(`\n${ok} pruebas OK`);
