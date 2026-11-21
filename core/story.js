/* Generador local de historias y diálogos (plantillas + semilla). Gratis, sin red, sin IA externa.
   Para más calidad, Claude puede escribir el mismo formato JSON (ver FRUTINOVELA.md) y se importa. */
(function (g) {
  const FN = (g.FN = g.FN || {});

  const MUSICA = {
    Gancho: 'sting dramático de cuerdas, golpe grave', Conflicto: 'cuerdas tensas con piano',
    Complicación: 'drones graves y violines bajos', Giro: 'golpe orquestal súbito y silencio breve',
    Clímax: 'cuerdas emotivas crescendo con piano', Cliffhanger: 'acorde suspendido que corta en seco',
  };
  const SFX = {
    Gancho: 'gota de jugo cayendo, ambiente de mercado', Conflicto: 'respiración agitada, cajas moviéndose',
    Complicación: 'crujido de madera, viento bajo', Giro: 'trueno lejano, papel desdoblándose',
    Clímax: 'viento suave, sollozos', Cliffhanger: 'pasos que se alejan, latido grave',
  };

  FN.episodiosPlano = (p) => p.temporadas.flatMap((t) => t.episodios.map((e) => ({ t, e })));
  FN.ultimoEpisodio = (p, exceptoId) => {
    const l = FN.episodiosPlano(p).filter((x) => x.e.id !== exceptoId);
    return l.length ? l[l.length - 1].e : null;
  };

  // reparto: { A: idPersonaje, B: idPersonaje, C: idPersonaje }
  FN.generarEpisodio = (proy, opc) => {
    const tropo = FN.TROPOS[opc.tropo];
    if (!tropo) throw new Error('Tropo desconocido: ' + opc.tropo);
    const rnd = FN.rng(opc.semilla || Date.now());
    const pj = (r) => proy.personajes.find((c) => c.id === opc.reparto[r]);
    ['A', 'B', 'C'].forEach((r) => { if (!pj(r)) throw new Error('Falta el personaje para el papel ' + r); });
    const nom = { A: pj('A').nombre, B: pj('B').nombre, C: pj('C').nombre };

    const temp = proy.temporadas.find((t) => t.id === opc.temporadaId) || proy.temporadas[0];
    const previo = FN.ultimoEpisodio(proy);
    const numero = temp.episodios.length + 1;

    const escenas = tropo.escenas.map((s, i) => {
      const ids = [...new Set(s.pres.map((r) => opc.reparto[r]))];
      const vest = {};
      ids.forEach((id) => (vest[id] = FN.vestuarioDe(proy.personajes.find((c) => c.id === id)).id));
      let accion = FN.rellenar(s.accion, nom);
      if (i === 0 && previo) {
        accion = `Continuación inmediata del episodio anterior («${FN.rellenar(previo.cliffhanger || '', nom)}»). ` + accion;
      }
      return {
        n: i + 1, beat: s.beat, lugar: FN.rellenar(s.lugar, nom), momento: i % 2 ? 'noche' : 'tarde',
        plano: s.plano, camara: s.camara, accion,
        personajes: ids, vestuario: vest,
        dialogo: s.dialogo.map(([r, texto, emocion]) => ({ pj: opc.reparto[r], texto: FN.rellenar(texto, nom), emocion })),
        sfx: SFX[s.beat], musica: MUSICA[s.beat], estado: 'borrador', notas: '',
      };
    });

    const titulo = FN.rellenar(rnd.elegir(tropo.titulos), nom);
    const gancho = rnd.elegir(FN.GANCHOS);
    const sinopsis = escenas.map((e) => e.accion.replace(/^Continuación inmediata[^.]*\.\s*/, '')).join(' ');
    return {
      id: FN.uid('ep'), numero, titulo, tropo: opc.tropo,
      sinopsis, gancho_texto: gancho,
      cliffhanger: FN.rellenar(tropo.cliffhanger, nom),
      resumen_previo: previo ? FN.resumenPrevio(proy) : '',
      escenas,
      eventos: tropo.eventos.map((ev) => ({
        tipo: ev.tipo, texto: FN.rellenar(ev.texto, nom),
        conocen: ev.conocen ? ev.conocen.map((r) => opc.reparto[r]) : undefined,
      })),
      estado: 'borrador',
      publicacion: {
        titulo: `${titulo} | ${proy.serie.titulo} cap. ${numero}`,
        descripcion: `${FN.rellenar(tropo.cliffhanger, nom)} Sigue la serie para ver qué pasa.`,
        hashtags: FN.HASHTAGS_BASE.slice(),
      },
    };
  };

  FN.agregarEpisodio = (proy, ep, temporadaId) => {
    const t = proy.temporadas.find((x) => x.id === temporadaId) || proy.temporadas[0];
    t.episodios.push(ep);
    return ep;
  };

  // Presupuesto de palabras por escena (el clip dura 8 s; 10 s con colchón).
  FN.palabrasEscena = (esc) => esc.dialogo.reduce((n, d) => n + FN.contarPalabras(d.texto), 0);

  FN.ajustarDialogo = (esc, max) => {
    max = max || FN.MAX_PALABRAS_ESCENA;
    const total = FN.palabrasEscena(esc);
    return { total, max, ok: total <= max, exceso: Math.max(0, total - max) };
  };

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
