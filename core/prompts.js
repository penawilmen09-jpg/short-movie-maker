/* Compilador de prompts cinematográficos por escena para Veo 3 y Google Flow.
   prompt = escena + etiquetas LITERALES de personajes + voz + estilo + restricciones.  Solo genera texto. */
(function (g) {
  const FN = (g.FN = g.FN || {});

  const RESTRICCIONES =
    'Sin subtítulos, sin texto en pantalla, sin logotipos, sin marcas de agua, sin música con letra. Una sola toma continua, sin cortes.';

  const pjDe = (proy, id) => proy.personajes.find((c) => c.id === id);

  FN.nombreArchivoClip = (ep, esc) => `ep${FN.pad2(ep.numero)}_e${esc.n}.mp4`;

  // Referencias de imagen que el usuario debe adjuntar en Flow ("Ingredientes") para esa escena.
  FN.referenciasEscena = (proy, esc) =>
    esc.personajes.map((id) => {
      const c = pjDe(proy, id);
      const nombres = ['frente', 'tres_cuartos', 'perfil'].filter((k) => c.refs[k]).map((k) => `${FN.slug(c.nombre)}_${k}`);
      return { personaje: c.nombre, archivos: nombres };
    });

  function bloquePersonajes(proy, esc) {
    return esc.personajes.map((id) => {
      const c = pjDe(proy, id);
      return `- ${FN.etiquetaPersonaje(c, esc.vestuario && esc.vestuario[id])}`;
    });
  }

  function bloqueDialogo(proy, esc) {
    return esc.dialogo.map((d) => {
      const c = pjDe(proy, d.pj);
      return `${c.nombre} (voz: ${c.voz || 'definir voz'}) dice en español latino, con tono de ${d.emocion}: «${d.texto}»`;
    });
  }

  function continuidad(proy, ep, esc) {
    if (esc.n === 1) {
      return ep.resumen_previo
        ? 'Primera escena del episodio: retoma exactamente donde terminó el anterior (ver contexto).'
        : 'Primera escena de la serie: establece el mundo.';
    }
    return `Usa como primer fotograma el ÚLTIMO fotograma de la escena ${esc.n - 1} (${FN.nombreArchivoClip(ep, { n: esc.n - 1 })}). Mismos personajes, mismo vestuario, misma iluminación de fondo.`;
  }

  FN.promptVeo3 = (proy, ep, esc) => {
    const perfil = FN.PERFILES[proy.serie.formato];
    const L = [
      `ESCENA ${esc.n}/${ep.escenas.length} — «${esc.beat}» — ${perfil.seg_clip} segundos, formato vertical ${perfil.aspecto}.`,
      `Plano: ${esc.plano}. Cámara: ${esc.camara}.`,
      `Lugar y momento: ${esc.lugar}, ${esc.momento}.`,
      'Personajes (descripción fija, no alterar):', ...bloquePersonajes(proy, esc),
      `Acción: ${esc.accion}`,
    ];
    if (esc.dialogo.length) L.push('Diálogo:', ...bloqueDialogo(proy, esc));
    L.push(
      `Audio: ${esc.sfx}. Música de fondo: ${esc.musica}.`,
      `Estilo visual: ${proy.serie.estilo}.`,
      `Continuidad: ${continuidad(proy, ep, esc)}`,
      RESTRICCIONES
    );
    return L.join('\n');
  };

  // Flow: texto más corto + lista de ingredientes (imágenes) + indicación de fotograma inicial.
  FN.promptFlow = (proy, ep, esc) => {
    const perfil = FN.PERFILES[proy.serie.formato];
    const refs = FN.referenciasEscena(proy, esc);
    const dial = esc.dialogo.map((d) => `${pjDe(proy, d.pj).nombre}: «${d.texto}» (${d.emocion})`).join(' / ');
    return [
      `[Flow · Escena ${esc.n}/${ep.escenas.length} · ${perfil.seg_clip}s · ${perfil.aspecto} · Veo con audio]`,
      'INGREDIENTES a adjuntar: ' + (refs.map((r) => `${r.personaje} → ${r.archivos.join(', ') || '(sin imágenes de referencia)'}`).join(' | ') || 'ninguno'),
      esc.n > 1 ? `FOTOGRAMA INICIAL: último fotograma de ${FN.nombreArchivoClip(ep, { n: esc.n - 1 })}` : 'FOTOGRAMA INICIAL: opcional (arte de la escena 1).',
      '',
      `${esc.plano}, ${esc.camara}. ${esc.lugar}, ${esc.momento}. ${esc.accion}`,
      'Personajes: ' + esc.personajes.map((id) => FN.etiquetaPersonaje(pjDe(proy, id), esc.vestuario && esc.vestuario[id])).join(' ; '),
      dial ? 'Voces y diálogo (español latino): ' + esc.dialogo.map((d) => `${pjDe(proy, d.pj).nombre} — ${pjDe(proy, d.pj).voz}`).filter((v, i, a) => a.indexOf(v) === i).join(' ; ') + '. ' + dial : '',
      `Audio: ${esc.sfx}; ${esc.musica}.`,
      `Estilo: ${proy.serie.estilo}.`,
      RESTRICCIONES,
    ].filter((x) => x !== undefined).join('\n');
  };

  FN.promptsEpisodio = (proy, ep) =>
    ep.escenas.map((esc) => ({ n: esc.n, archivo: FN.nombreArchivoClip(ep, esc), veo3: FN.promptVeo3(proy, ep, esc), flow: FN.promptFlow(proy, ep, esc) }));

  // Prompt para pedir a Claude (u otro asistente) el siguiente episodio SIN perder lo anterior.
  FN.promptContinuarHistoria = (proy, instruccion) => {
    const nombres = proy.personajes.map((c) => `- ${c.nombre} (${c.fruta}, ${c.rol}): ${c.personalidad || ''} Habla: ${c.muletillas || ''}`).join('\n');
    return [
      `Eres el único guionista de la telenovela «${proy.serie.titulo}» (género: ${proy.serie.genero}).`,
      'Escribe el siguiente episodio de 60 s en 6 escenas de 10 s (máx. 22 palabras de diálogo por escena, español latino).',
      'Estructura: 1 Gancho · 2 Conflicto · 3 Complicación · 4 Giro · 5 Clímax · 6 Cliffhanger.',
      '', 'PERSONAJES:', nombres, '', 'CANON (no contradecir):', FN.resumenPrevio(proy) || '(serie nueva)',
      '', instruccion ? 'INSTRUCCIÓN: ' + instruccion : '',
      '', 'Devuelve SOLO JSON del episodio con el formato de FRUTINOVELA.md.',
    ].join('\n');
  };

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
