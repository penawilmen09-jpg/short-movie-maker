/* Biblia de personajes: fichas, etiqueta inmutable y vestuario con ID. */
(function (g) {
  const FN = (g.FN = g.FN || {});

  FN.nuevoPersonaje = (o) =>
    Object.assign(
      {
        id: FN.uid('p'),
        nombre: '',
        fruta: '',            // p. ej. "fresa"
        rol: 'protagonista',  // protagonista | galan | villano | aliado
        cuerpo: '',           // complexión, altura, proporciones
        rostro: '',           // ojos, boca, expresión base, rasgos únicos
        piel: '',             // textura y color de la piel de fruta
        extremidades: 'brazos y piernas delgados de fruta con manos expresivas',
        personalidad: '',
        muletillas: '',       // forma de hablar en español latino
        voz: '',              // descripción de voz: se copia LITERAL en cada prompt
        vestuario: [{ id: 'base', nombre: 'Look base', desc: '' }],
        refs: {},             // frente, tres_cuartos, perfil, espalda, expresiones -> dataURL o ruta
        etiquetas: {},        // etiqueta bloqueada por vestuario (inmutable)
        bloqueado: false,
      },
      o || {}
    );

  FN.vestuarioDe = (c, id) =>
    c.vestuario.find((v) => v.id === id) || c.vestuario[0] || { id: 'base', nombre: '', desc: '' };

  // Etiqueta generada a partir de la ficha (no usa la versión bloqueada).
  FN.generarEtiqueta = (c, vestuarioId) => {
    const v = FN.vestuarioDe(c, vestuarioId);
    return [
      // Concordancia: fruta terminada en "a" → femenino (fresa, piña); si no → masculino (limón, melón).
      c.fruta
        ? (/a$/i.test(c.fruta.trim()) ? `${c.nombre}, una ${c.fruta} antropomórfica` : `${c.nombre}, un ${c.fruta} antropomórfico`)
        : `${c.nombre}, una fruta antropomórfica`,
      c.cuerpo, c.rostro, c.piel, c.extremidades,
      v.desc ? 'viste ' + v.desc : '',
    ].filter(Boolean).join(', ');
  };

  // Etiqueta que va a los prompts: si el personaje está bloqueado, SIEMPRE la guardada.
  FN.etiquetaPersonaje = (c, vestuarioId) => {
    const vid = FN.vestuarioDe(c, vestuarioId).id;
    if (c.bloqueado && c.etiquetas[vid]) return c.etiquetas[vid];
    return FN.generarEtiqueta(c, vid);
  };

  FN.bloquearPersonaje = (c) => {
    c.etiquetas = {};
    c.vestuario.forEach((v) => (c.etiquetas[v.id] = FN.generarEtiqueta(c, v.id)));
    c.bloqueado = true;
    return c;
  };

  FN.desbloquearPersonaje = (c) => { c.bloqueado = false; return c; };

  // Revisión de la ficha: avisos, no errores.
  FN.revisarPersonaje = (c) => {
    const av = [];
    if (!c.nombre) av.push('Falta el nombre.');
    if (!c.fruta) av.push('Falta la fruta.');
    if (!c.voz) av.push('Falta la descripción de voz (se necesita idéntica en cada escena).');
    if (!c.rostro || !c.cuerpo || !c.piel) av.push('Ficha física incompleta (cuerpo, rostro, piel).');
    if (!(c.vestuario[0] && c.vestuario[0].desc)) av.push('Falta describir el vestuario base.');
    if (!c.refs.frente) av.push('Sin imagen de referencia de frente.');
    if (!c.refs.tres_cuartos) av.push('Sin imagen de referencia de tres cuartos.');
    if (!c.refs.perfil) av.push('Sin imagen de referencia de perfil.');
    if (c.bloqueado) {
      c.vestuario.forEach((v) => {
        if (!c.etiquetas[v.id]) av.push(`El vestuario "${v.nombre}" no tiene etiqueta bloqueada: vuelve a bloquear.`);
        else if (c.etiquetas[v.id] !== FN.generarEtiqueta(c, v.id))
          av.push(`La ficha cambió después de bloquear (${v.nombre}). Se usa la etiqueta bloqueada; desbloquea y vuelve a bloquear si el cambio es intencional.`);
      });
    }
    return av;
  };

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
