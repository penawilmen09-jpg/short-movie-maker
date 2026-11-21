/* Continuidad de serie: el canon se DERIVA de los eventos de cada episodio (fuente única de verdad).
   Tipos de evento: hecho | secreto{conocen:[ids]} | estado{pj, estado, lugar?, vestuario?} | hilo_abre | hilo_cierra{ref:texto} */
(function (g) {
  const FN = (g.FN = g.FN || {});

  // Construye el canon acumulado de todos los episodios ANTERIORES a `hastaId` (o todos si se omite).
  FN.construirCanon = (proy, hastaId) => {
    const canon = { hechos: [], secretos: [], estados: {}, hilos: [], cerrados: [], episodios: 0 };
    for (const { e } of FN.episodiosPlano(proy)) {
      if (hastaId && e.id === hastaId) break;
      canon.episodios++;
      for (const ev of e.eventos || []) {
        const ref = `Ep. ${e.numero}`;
        if (ev.tipo === 'hecho') canon.hechos.push({ texto: ev.texto, ep: ref });
        else if (ev.tipo === 'secreto') canon.secretos.push({ texto: ev.texto, conocen: ev.conocen || [], ep: ref });
        else if (ev.tipo === 'estado') canon.estados[ev.pj] = Object.assign({}, canon.estados[ev.pj], { estado: ev.estado, lugar: ev.lugar, vestuario: ev.vestuario, desde: ref });
        else if (ev.tipo === 'hilo_abre') canon.hilos.push({ texto: ev.texto, ep: ref });
        else if (ev.tipo === 'hilo_cierra') {
          const i = canon.hilos.findIndex((h) => h.texto === ev.ref);
          if (i >= 0) canon.cerrados.push(canon.hilos.splice(i, 1)[0]);
        }
      }
    }
    return canon;
  };

  const nombreDe = (proy, id) => (proy.personajes.find((c) => c.id === id) || { nombre: id }).nombre;

  // Resumen compacto para continuar la historia (se inyecta en el nuevo episodio y en prompts a Claude).
  FN.resumenPrevio = (proy, hastaId) => {
    const c = FN.construirCanon(proy, hastaId);
    const prev = [];
    for (const { e } of FN.episodiosPlano(proy)) { if (hastaId && e.id === hastaId) break; prev.push(e); }
    const lineas = [];
    const ultimo = prev[prev.length - 1];
    if (ultimo) lineas.push(`Último episodio (${ultimo.numero} «${ultimo.titulo}») terminó así: ${ultimo.cliffhanger}`);
    if (c.hechos.length) lineas.push('Hechos: ' + c.hechos.slice(-8).map((h) => h.texto).join(' '));
    if (c.secretos.length) lineas.push('Secretos: ' + c.secretos.map((s) => `${s.texto} (lo saben: ${s.conocen.map((i) => nombreDe(proy, i)).join(', ') || 'nadie'})`).join(' '));
    const est = Object.entries(c.estados).map(([id, s]) => `${nombreDe(proy, id)}: ${s.estado}${s.lugar ? ' en ' + s.lugar : ''}`);
    if (est.length) lineas.push('Estado de personajes: ' + est.join('; '));
    if (c.hilos.length) lineas.push('Hilos abiertos: ' + c.hilos.map((h) => h.texto).join(' | '));
    return lineas.join('\n');
  };

  // Validación de un episodio contra el canon y las reglas del formato.
  FN.validarEpisodio = (proy, ep) => {
    const av = [];
    const perfil = FN.PERFILES[proy.serie.formato];
    const canon = FN.construirCanon(proy, ep.id);
    if (perfil.escenas && ep.escenas.length !== perfil.escenas)
      av.push({ nivel: 'error', texto: `El episodio tiene ${ep.escenas.length} escenas; el formato exige ${perfil.escenas}.` });
    if (!ep.cliffhanger) av.push({ nivel: 'aviso', texto: 'Falta el cliffhanger final (clave para retener y que vuelvan al siguiente episodio).' });

    ep.escenas.forEach((s) => {
      const etq = `Escena ${s.n}`;
      const r = FN.ajustarDialogo(s);
      if (!r.ok) av.push({ nivel: 'error', texto: `${etq}: ${r.total} palabras de diálogo (máx. ${r.max}); no cabe en 8 s. Recorta ${r.exceso}.` });
      if (!s.accion) av.push({ nivel: 'error', texto: `${etq}: falta la acción.` });
      s.personajes.forEach((id) => {
        const c = proy.personajes.find((x) => x.id === id);
        if (!c) { av.push({ nivel: 'error', texto: `${etq}: personaje inexistente (${id}).` }); return; }
        if (!c.bloqueado) av.push({ nivel: 'aviso', texto: `${etq}: ${c.nombre} no tiene su etiqueta bloqueada (riesgo de deriva).` });
        if (!c.voz) av.push({ nivel: 'aviso', texto: `${etq}: ${c.nombre} no tiene descripción de voz.` });
        const st = canon.estados[id];
        if (st && /(ausente|muert|fuera|desaparec|prisi)/i.test(st.estado))
          av.push({ nivel: 'error', texto: `${etq}: ${c.nombre} figura como «${st.estado}» desde ${st.desde}. ¿Contradice el canon?` });
      });
      s.dialogo.forEach((d) => {
        if (!s.personajes.includes(d.pj)) av.push({ nivel: 'error', texto: `${etq}: ${nombreDe(proy, d.pj)} habla pero no está en la escena.` });
      });
    });
    return av;
  };

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
