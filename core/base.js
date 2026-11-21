/* FRUTINOVELA AI - base: espacio de nombres, perfiles de formato y utilidades.
   Sin dependencias. Funciona en navegador (script clásico) y en Node (tests). */
(function (g) {
  const FN = (g.FN = g.FN || {});

  // Perfiles de formato. "pelicula_16x9" conserva el modo original del repo.
  FN.PERFILES = {
    reel_9x16: {
      id: 'reel_9x16', nombre: 'Reel / TikTok vertical 9:16',
      w: 1080, h: 1920, fps: 30, aspecto: '9:16',
      escenas: 6, seg_escena: 10, seg_clip: 8,
      zona_segura: { arriba: 220, abajo: 420, lados: 60 },
    },
    pelicula_16x9: {
      id: 'pelicula_16x9', nombre: 'Película horizontal 16:9 (modo original)',
      w: 1920, h: 1080, fps: 30, aspecto: '16:9',
      escenas: 0, seg_escena: 0, seg_clip: 8,
      zona_segura: { arriba: 60, abajo: 100, lados: 80 },
    },
  };

  // Palabras que caben en un clip hablado (~2.7 palabras/s, 8 s de clip).
  FN.MAX_PALABRAS_ESCENA = 22;

  FN.contarPalabras = (t) => (String(t || '').trim().match(/\S+/g) || []).length;
  FN.pad2 = (n) => String(n).padStart(2, '0');
  FN.uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 8);
  FN.clonar = (o) => JSON.parse(JSON.stringify(o));
  FN.slug = (s) =>
    String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sin-nombre';

  // Generador pseudoaleatorio con semilla (mulberry32): mismo resultado con la misma semilla.
  FN.rng = (semilla) => {
    let a = (semilla >>> 0) || 1;
    const f = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.elegir = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  };

  FN.rellenar = (txt, mapa) =>
    String(txt).replace(/\{(\w+)\}/g, (m, k) => (k in mapa ? mapa[k] : m));

  // Proyecto vacío
  FN.nuevoProyecto = (titulo) => ({
    version: 1,
    serie: {
      titulo: titulo || 'Mi Frutinovela',
      sinopsis: '',
      genero: 'melodrama',
      formato: 'reel_9x16',
      estilo:
        'animación 3D hiperrealista de calidad cinematográfica, frutas antropomórficas con texturas de piel de fruta ultradetalladas (poros, gotas de rocío, brillo húmedo), iluminación dramática de telenovela, lente cinematográfico con profundidad de campo, colores cálidos saturados',
    },
    personajes: [],
    temporadas: [{ id: 't1', nombre: 'Temporada 1', episodios: [] }],
  });

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
