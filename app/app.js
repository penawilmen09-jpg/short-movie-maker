/* FRUTINOVELA AI — interfaz. Sin dependencias, sin red. El estado vive en el navegador (localStorage)
   y se guarda/abre como archivo .json. Nada se envía a ningún generador. */
(function () {
  const FN = window.FN;
  const CLAVE = 'frutinovela.proyecto.v1';
  let P = null, epId = null, tab = 'serie', pjSel = null;

  /* ---------- utilidades ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  function h(tag, attrs, ...hijos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    hijos.flat().forEach((c) => c != null && c !== false && el.append(c.nodeType ? c : document.createTextNode(c)));
    return el;
  }
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch (e) { /* sin almacenamiento: usar Guardar proyecto */ } }
  function cargar() { try { const s = localStorage.getItem(CLAVE); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function copiar(txt) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copiado'), () => { const t = h('textarea'); t.value = txt; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); toast('Copiado'); }); }
  function descargar(nombre, txt, tipo) { const a = h('a', { href: URL.createObjectURL(new Blob([txt], { type: tipo || 'text/plain;charset=utf-8' })), download: nombre }); document.body.append(a); a.click(); a.remove(); }
  const ep = () => FN.episodiosPlano(P).map((x) => x.e).find((e) => e.id === epId) || null;
  const pj = (id) => P.personajes.find((c) => c.id === id);
  function campo(obj, k, label, o) {
    o = o || {};
    const el = o.area ? h('textarea') : o.opciones ? h('select', {}, o.opciones.map(([v, t]) => h('option', { value: v }, t))) : h('input', { type: o.tipo || 'text' });
    el.value = obj[k] == null ? '' : obj[k];
    el.addEventListener('change', () => { obj[k] = o.tipo === 'number' ? +el.value : el.value; guardar(); if (o.render) render(); });
    return h('div', {}, h('label', {}, label), el);
  }
  const EMOJI = { fresa: '🍓', melón: '🍈', melon: '🍈', limón: '🍋', limon: '🍋', piña: '🍍', manzana: '🍎', pera: '🍐', uva: '🍇', naranja: '🍊', plátano: '🍌', platano: '🍌', sandía: '🍉', sandia: '🍉', cereza: '🍒', durazno: '🍑', mango: '🥭', coco: '🥥', kiwi: '🥝' };
  const emoji = (f) => EMOJI[String(f || '').toLowerCase().trim()] || '🍓';

  /* ---------- estado ---------- */
  function iniciar() {
    P = cargar() || FN.nuevoProyecto('Mi Frutinovela');
    const todos = FN.episodiosPlano(P);
    epId = todos.length ? todos[todos.length - 1].e.id : null;
    pjSel = P.personajes[0] ? P.personajes[0].id : null;
  }
  function selectorEpisodios() {
    const s = $('#selEp'); s.innerHTML = '';
    P.temporadas.forEach((t) => { const g = h('optgroup', { label: t.nombre }); t.episodios.forEach((e) => g.append(h('option', { value: e.id }, `Cap. ${e.numero}: ${e.titulo}`))); s.append(g); });
    if (!FN.episodiosPlano(P).length) s.append(h('option', { value: '' }, '(sin episodios)'));
    s.value = epId || '';
  }

  /* ---------- vistas ---------- */
  const vistas = { serie, personajes, historia, escenas, storyboard, canon, exportar };

  function render() {
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    selectorEpisodios();
    const v = $('#vista'); v.innerHTML = '';
    v.append(vistas[tab]());
  }
  const sinEp = () => h('div', { class: 'card' }, 'Aún no hay episodios. Ve a ', h('b', {}, 'Historia'), ' para generar el primero (o pulsa «Cargar demo»).');

  function serie() {
    const s = P.serie;
    return h('div', {},
      h('h2', {}, 'Serie'),
      h('div', { class: 'card' },
        h('div', { class: 'row' }, campo(s, 'titulo', 'Título de la serie'), campo(s, 'genero', 'Género'),
          campo(s, 'formato', 'Formato', { opciones: Object.values(FN.PERFILES).map((f) => [f.id, f.nombre]) })),
        campo(s, 'sinopsis', 'Sinopsis', { area: true }),
        campo(s, 'estilo', 'Estilo visual (se añade a TODOS los prompts)', { area: true }),
        h('p', { class: 'mut' }, 'Este bloque es la «biblia de estilo»: se copia literal en cada escena para que todo el universo se vea igual.')),
      h('h3', {}, 'Temporadas y episodios'),
      P.temporadas.map((t) => h('div', { class: 'card' },
        h('div', { class: 'row' }, campo(t, 'nombre', 'Nombre de la temporada')),
        t.episodios.length ? t.episodios.map((e, i) => h('div', { class: 'row' },
          h('div', {}, h('b', {}, `Cap. ${e.numero}: ${e.titulo}`), h('div', { class: 'mut' }, e.estado + ' · ' + e.cliffhanger)),
          h('div', {},
            h('button', { class: 'sec peq', onclick: () => { epId = e.id; tab = 'escenas'; render(); } }, 'Abrir'), ' ',
            h('button', { class: 'sec peq', disabled: i === 0, onclick: () => { [t.episodios[i - 1], t.episodios[i]] = [t.episodios[i], t.episodios[i - 1]]; t.episodios.forEach((x, n) => (x.numero = n + 1)); guardar(); render(); } }, '↑'), ' ',
            h('button', { class: 'sec peq', onclick: () => { const c = FN.clonar(e); c.id = FN.uid('ep'); c.titulo += ' (copia)'; t.episodios.splice(i + 1, 0, c); t.episodios.forEach((x, n) => (x.numero = n + 1)); guardar(); render(); } }, 'Duplicar'), ' ',
            h('button', { class: 'peligro peq', onclick: () => { if (confirm('¿Borrar este episodio?')) { t.episodios.splice(i, 1); t.episodios.forEach((x, n) => (x.numero = n + 1)); if (epId === e.id) epId = null; guardar(); render(); } } }, 'Borrar')))) : h('p', { class: 'mut' }, 'Sin episodios.'))));
  }

  const SLOTS = [['frente', 'Frente'], ['tres_cuartos', '3/4'], ['perfil', 'Perfil'], ['espalda', 'Espalda'], ['expresiones', 'Expresiones']];
  function reducirImagen(file, cb) {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / Math.max(im.width, im.height)); const c = h('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.8)); }; im.src = r.result; };
    r.readAsDataURL(file);
  }

  function personajes() {
    const lista = h('div', { class: 'card' },
      h('div', { class: 'row' },
        h('div', {}, P.personajes.map((c) => h('button', { class: c.id === pjSel ? '' : 'sec', onclick: () => { pjSel = c.id; render(); }, style: 'margin:2px' }, emoji(c.fruta) + ' ' + (c.nombre || '(sin nombre)') + (c.bloqueado ? ' 🔒' : '')))),
        h('div', {}, h('button', { onclick: () => { const c = FN.nuevoPersonaje({ nombre: 'Nuevo personaje' }); P.personajes.push(c); pjSel = c.id; guardar(); render(); } }, '+ Nuevo personaje'))));
    const c = pj(pjSel);
    if (!c) return h('div', {}, h('h2', {}, 'Biblia de personajes'), lista);
    const bloq = c.bloqueado;
    const dis = (el) => { if (bloq) el.querySelectorAll('input,textarea').forEach((x) => (x.disabled = true)); return el; };
    const av = FN.revisarPersonaje(c);
    return h('div', {},
      h('h2', {}, 'Biblia de personajes'), lista,
      h('div', { class: 'card' },
        h('div', { class: 'row' },
          h('div', {}, h('b', {}, `${emoji(c.fruta)} ${c.nombre}`), h('span', { class: 'chip' }, bloq ? '🔒 etiqueta bloqueada' : 'editable')),
          h('div', {},
            bloq ? h('button', { class: 'sec', onclick: () => { if (confirm('Desbloquear permite cambiar la apariencia: puede romper la continuidad con episodios ya generados. ¿Continuar?')) { FN.desbloquearPersonaje(c); guardar(); render(); } } }, 'Desbloquear')
              : h('button', { onclick: () => { FN.bloquearPersonaje(c); guardar(); render(); toast('Etiqueta bloqueada'); } }, '🔒 Bloquear apariencia'), ' ',
            h('button', { class: 'peligro peq', onclick: () => { if (confirm('¿Borrar personaje?')) { P.personajes = P.personajes.filter((x) => x !== c); pjSel = P.personajes[0] ? P.personajes[0].id : null; guardar(); render(); } } }, 'Borrar'))),
        dis(h('div', {},
          h('div', { class: 'row' }, campo(c, 'nombre', 'Nombre'), campo(c, 'fruta', 'Fruta', { render: true }), campo(c, 'rol', 'Rol', { opciones: [['protagonista', 'Protagonista'], ['galan', 'Galán / interés'], ['villano', 'Villano'], ['aliado', 'Aliado']] })),
          h('div', { class: 'row' }, campo(c, 'cuerpo', 'Cuerpo y proporciones', { area: true }), campo(c, 'rostro', 'Rostro (ojos, boca, rasgos únicos)', { area: true })),
          h('div', { class: 'row' }, campo(c, 'piel', 'Piel de fruta (color, textura)', { area: true }), campo(c, 'extremidades', 'Extremidades', { area: true })))),
        h('div', { class: 'row' }, campo(c, 'personalidad', 'Personalidad', { area: true }), campo(c, 'muletillas', 'Forma de hablar / muletillas (español latino)', { area: true })),
        campo(c, 'voz', 'Descripción de voz (se copia LITERAL en cada escena para mantener la voz)', { area: true }),
        h('h3', {}, 'Vestuario'),
        c.vestuario.map((v, i) => h('div', { class: 'row' },
          dis(h('div', {}, campo(v, 'nombre', 'Nombre del look'))), dis(h('div', {}, campo(v, 'desc', `Descripción (ID: ${v.id})`))),
          h('div', {}, i ? h('button', { class: 'peligro peq', disabled: bloq, onclick: () => { c.vestuario.splice(i, 1); guardar(); render(); } }, 'Quitar') : ''))),
        h('button', { class: 'sec peq', disabled: bloq, onclick: () => { c.vestuario.push({ id: 'look' + (c.vestuario.length + 1), nombre: 'Nuevo look', desc: '' }); guardar(); render(); } }, '+ Look'),
        h('h3', {}, 'Imágenes de referencia'),
        h('p', { class: 'mut' }, 'Sube aquí las imágenes que ya tengas (o las que generes una vez en Flow). Se usan como «Ingredientes» y para el storyboard. Se guardan reducidas en tu navegador.'),
        h('div', { class: 'refs' }, SLOTS.map(([k, t]) => {
          const inp = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => e.target.files[0] && reducirImagen(e.target.files[0], (d) => { c.refs[k] = d; guardar(); render(); }) });
          return h('figure', {}, c.refs[k] ? h('img', { src: c.refs[k], alt: t }) : h('div', { class: 'vacio' }, '＋'), h('div', {}, t), inp,
            h('button', { class: 'sec peq', onclick: () => inp.click() }, c.refs[k] ? 'Cambiar' : 'Subir'));
        })),
        h('h3', {}, 'Revisión'),
        av.length ? av.map((x) => h('div', { class: 'aviso' }, '⚠ ' + x)) : h('div', { class: 'ok' }, '✓ Ficha completa'),
        h('h3', {}, 'Etiqueta que se copiará en cada prompt'),
        c.vestuario.map((v) => h('div', {}, h('span', { class: 'chip' }, v.nombre), h('pre', {}, FN.etiquetaPersonaje(c, v.id))))));
  }

  function historia() {
    const e = ep();
    const sel = (id, lista, def) => { const s = h('select', { id }, lista.map(([v, t]) => h('option', { value: v }, t))); if (def) s.value = def; return s; };
    const pjs = P.personajes.map((c) => [c.id, c.nombre]);
    const rol = (r) => (P.personajes.find((c) => c.rol === r) || P.personajes[0] || {}).id;
    const semilla = h('input', { id: 'semilla', type: 'number', value: Math.floor(Math.random() * 9999) });
    const impTxt = h('textarea', { placeholder: 'Pega aquí el JSON del episodio escrito por Claude' });
    return h('div', {},
      h('h2', {}, 'Generador de historias'),
      P.personajes.length < 3 ? h('div', { class: 'card aviso' }, 'Necesitas al menos 3 personajes (protagonista, galán y villano). Crea los personajes o pulsa «Cargar demo».') : '',
      h('div', { class: 'card' },
        h('p', { class: 'mut' }, 'Genera un episodio de 60 s (6 escenas de 10 s) con gancho, giro y cliffhanger. Es local y gratis: usa plantillas de telenovela. Si ya hay episodios, el nuevo continúa el canon.'),
        h('div', { class: 'row' },
          h('div', {}, h('label', {}, 'Tipo de historia'), sel('tropo', Object.entries(FN.TROPOS).map(([k, v]) => [k, v.nombre]))),
          h('div', {}, h('label', {}, 'Temporada'), sel('temp', P.temporadas.map((t) => [t.id, t.nombre]))),
          h('div', {}, h('label', {}, 'Semilla (cambia para otra versión)'), semilla)),
        h('div', { class: 'row' },
          h('div', {}, h('label', {}, 'A · Protagonista'), sel('rA', pjs, rol('protagonista'))),
          h('div', {}, h('label', {}, 'B · Galán / aliado'), sel('rB', pjs, rol('galan'))),
          h('div', {}, h('label', {}, 'C · Villano'), sel('rC', pjs, rol('villano')))),
        h('p', {}, h('button', {
          onclick: () => {
            try {
              if (new Set([$('#rA').value, $('#rB').value, $('#rC').value]).size < 3) return toast('Elige tres personajes distintos');
              const nuevo = FN.generarEpisodio(P, { tropo: $('#tropo').value, temporadaId: $('#temp').value, semilla: +$('#semilla').value, reparto: { A: $('#rA').value, B: $('#rB').value, C: $('#rC').value } });
              FN.agregarEpisodio(P, nuevo, $('#temp').value); epId = nuevo.id; guardar(); tab = 'escenas'; render(); toast('Episodio generado');
            } catch (err) { toast(err.message); }
          }
        }, '✨ Generar episodio'))),
      h('div', { class: 'card' }, h('h3', {}, 'Calidad máxima con Claude (sin créditos de vídeo)'),
        h('p', { class: 'mut' }, 'Copia este prompt (incluye el canon completo) en Claude, y pega abajo el JSON que te devuelva.'),
        h('button', { class: 'sec', onclick: () => copiar(FN.promptContinuarHistoria(P, '')) }, 'Copiar prompt para continuar la historia'),
        impTxt, h('p', {}, h('button', {
          onclick: () => {
            try { const n = JSON.parse(impTxt.value); if (!n.escenas) throw new Error('JSON sin «escenas»'); n.id = FN.uid('ep'); const t = P.temporadas[P.temporadas.length - 1]; n.numero = t.episodios.length + 1; n.estado = n.estado || 'borrador'; n.eventos = n.eventos || []; n.publicacion = n.publicacion || { titulo: n.titulo, descripcion: n.cliffhanger || '', hashtags: FN.HASHTAGS_BASE.slice() };
              t.episodios.push(n); epId = n.id; guardar(); tab = 'escenas'; render(); toast('Episodio importado'); } catch (err) { toast('JSON inválido: ' + err.message); }
          }
        }, 'Importar episodio'))),
      e ? h('div', { class: 'card' }, h('h3', {}, 'Episodio actual'), h('b', {}, e.titulo), h('p', {}, e.sinopsis)) : '');
  }

  function escenas() {
    const e = ep(); if (!e) return sinEp();
    const val = FN.validarEpisodio(P, e);
    const prompts = FN.promptsEpisodio(P, e);
    return h('div', {},
      h('h2', {}, `Cap. ${e.numero}: ${e.titulo}`),
      h('div', { class: 'card' },
        h('div', { class: 'row' }, campo(e, 'titulo', 'Título', { render: true }), campo(e, 'gancho_texto', 'Texto gancho (primeros 2 s, se añade al editar)')),
        campo(e, 'cliffhanger', 'Cliffhanger final'),
        val.length ? val.map((x) => h('div', { class: x.nivel }, (x.nivel === 'error' ? '✖ ' : '⚠ ') + x.texto)) : h('div', { class: 'ok' }, '✓ Episodio sin problemas')),
      e.escenas.map((s, i) => {
        const w = FN.ajustarDialogo(s);
        let modo = 'veo3';
        const pre = h('pre', {}, prompts[i].veo3);
        const bt = (m, t) => h('button', { class: 'sec peq', onclick: () => { modo = m; pre.textContent = prompts[i][m]; } }, t);
        return h('div', { class: 'card' },
          h('div', { class: 'row' }, h('div', {}, h('b', {}, `Escena ${s.n} · ${s.beat}`), ' ', h('span', { class: 'chip' }, w.total + '/' + w.max + ' palabras')),
            h('div', {}, campo(s, 'estado', 'Estado', { opciones: [['borrador', 'Borrador'], ['listo', 'Prompt listo'], ['enviado', 'Enviado al generador'], ['recibido', 'Clip recibido'], ['aprobado', 'Aprobado']] }))),
          h('div', { class: 'row' }, campo(s, 'lugar', 'Lugar'), campo(s, 'momento', 'Momento'), campo(s, 'plano', 'Plano'), campo(s, 'camara', 'Cámara')),
          campo(s, 'accion', 'Acción', { area: true }),
          h('div', {}, h('label', {}, 'Personajes en escena'), P.personajes.map((c) => {
            const on = s.personajes.includes(c.id);
            return h('label', { style: 'display:inline-block;margin-right:12px;font-size:13px;color:inherit' },
              h('input', { type: 'checkbox', checked: on, style: 'width:auto', onchange: (ev) => { s.personajes = ev.target.checked ? [...s.personajes, c.id] : s.personajes.filter((x) => x !== c.id); s.vestuario[c.id] = s.vestuario[c.id] || c.vestuario[0].id; guardar(); render(); } }), ' ' + c.nombre,
              on && c.vestuario.length > 1 ? h('select', { style: 'width:auto;margin-left:4px', onchange: (ev) => { s.vestuario[c.id] = ev.target.value; guardar(); render(); } }, c.vestuario.map((v) => h('option', { value: v.id, selected: s.vestuario[c.id] === v.id }, v.nombre))) : '');
          })),
          h('h3', {}, 'Diálogo'),
          s.dialogo.map((d, di) => h('div', { class: 'row' },
            h('div', { style: 'flex:0 0 150px' }, h('select', { onchange: (ev) => { d.pj = ev.target.value; guardar(); render(); } }, s.personajes.map((id) => h('option', { value: id, selected: id === d.pj }, pj(id).nombre)))),
            campo(d, 'texto', ''), h('div', { style: 'flex:0 0 120px' }, campo(d, 'emocion', '')),
            h('div', { style: 'flex:0 0 40px' }, h('button', { class: 'peligro peq', onclick: () => { s.dialogo.splice(di, 1); guardar(); render(); } }, '✕')))),
          h('button', { class: 'sec peq', disabled: !s.personajes.length, onclick: () => { s.dialogo.push({ pj: s.personajes[0], texto: '', emocion: 'neutral' }); guardar(); render(); } }, '+ Línea'),
          h('div', { class: 'row' }, campo(s, 'sfx', 'Efectos de sonido'), campo(s, 'musica', 'Música')),
          h('h3', {}, 'Prompt'),
          h('div', { class: 'tabs2' }, bt('veo3', 'Veo 3'), bt('flow', 'Google Flow'), h('button', { class: 'peq', onclick: () => { copiar(pre.textContent); if (s.estado === 'borrador') { s.estado = 'listo'; guardar(); } } }, 'Copiar'), h('span', { class: 'mut' }, ' → guardar el clip como ' + prompts[i].archivo)),
          pre);
      }));
  }

  /* ---------- storyboard (SVG local, sin generar imágenes) ---------- */
  const ESC_PLANO = [[/primer plano|detalle|ECU|close/i, 0.9], [/medio/i, 0.62], [/general|grúa|panor/i, 0.32]];
  function panel(e, s) {
    const W = 216, H = 384, ns = 'http://www.w3.org/2000/svg';
    const noche = /noche|tarde/.test(s.momento);
    const cols = noche ? ['#3a2250', '#e0245e'] : ['#ffb07a', '#ffe3c2'];
    const k = (ESC_PLANO.find(([r]) => r.test(s.plano)) || [0, 0.55])[1];
    const pers = s.personajes.map((id) => pj(id)).filter(Boolean);
    const n = pers.length || 1;
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const wrap = (t, max) => { const out = []; let l = ''; String(t).split(' ').forEach((w) => { if ((l + ' ' + w).length > max) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); }); if (l) out.push(l); return out; };
    let svg = `<svg xmlns="${ns}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="g${s.n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cols[0]}"/><stop offset="1" stop-color="${cols[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g${s.n})"/>`;
    svg += `<rect x="0" y="0" width="${W}" height="22" fill="#000" opacity=".35"/><text x="8" y="15" font-size="11" fill="#fff" font-family="sans-serif" font-weight="700">${s.n}/6 · ${esc(s.beat)} · 10s</text>`;
    svg += `<text x="${W / 2}" y="44" font-size="9" fill="#fff" opacity=".9" text-anchor="middle" font-family="sans-serif">${esc(s.lugar.slice(0, 40))}</text>`;
    pers.forEach((c, i) => {
      const r = Math.min(62, (W / n / 2 - 7)) * (0.6 + 0.4 * k), cx = (W / n) * (i + 0.5), cy = 130;
      svg += c.refs.frente ? `<clipPath id="c${s.n}_${i}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><image href="${c.refs.frente}" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${s.n}_${i})"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="2"/>`
        : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" opacity=".85"/><text x="${cx}" y="${cy + r * 0.3}" font-size="${r * 0.9}" text-anchor="middle">${emoji(c.fruta)}</text>`;
      svg += `<text x="${cx}" y="${cy + r + 14}" font-size="10" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">${esc(c.nombre)}</text>`;
    });
    svg += `<rect x="8" y="${H - 190}" width="${W - 16}" height="1" fill="none"/>`;
    wrap(s.accion.replace(/^Continuación inmediata[^.]*\.\s*/, ''), 38).slice(0, 4).forEach((l, i) => (svg += `<text x="10" y="${248 + i * 11}" font-size="8.5" fill="#fff" font-family="sans-serif">${esc(l)}</text>`));
    svg += `<rect x="6" y="${H - 96}" width="${W - 12}" height="90" rx="8" fill="#000" opacity=".55"/>`;
    let y = H - 82;
    s.dialogo.slice(0, 3).forEach((d) => { const c = pj(d.pj); wrap(`${c ? c.nombre : '?'}: ${d.texto}`, 40).slice(0, 2).forEach((l) => { svg += `<text x="12" y="${y}" font-size="8.5" fill="#fff" font-family="sans-serif">${esc(l)}</text>`; y += 11; }); });
    svg += `<text x="${W - 8}" y="${H - 10}" font-size="7" fill="#fff" opacity=".8" text-anchor="end" font-family="sans-serif">${esc(s.plano)} · ${esc(s.camara.slice(0, 28))}</text></svg>`;
    const d = h('div'); d.innerHTML = svg; return d.firstChild;
  }
  function storyboard() {
    const e = ep(); if (!e) return sinEp();
    return h('div', {}, h('h2', {}, `Storyboard · ${e.titulo}`),
      h('p', { class: 'mut' }, 'Boceto vertical 9:16 dibujado en tu navegador (cero créditos). Usa las imágenes de referencia de los personajes si las subiste.'),
      h('div', { class: 'sb' }, e.escenas.map((s) => h('div', {}, panel(e, s), h('div', { class: 'mut' }, s.estado)))),
      h('p', {}, h('button', { class: 'sec', onclick: () => window.print() }, 'Imprimir / guardar como PDF')));
  }

  function canon() {
    const e = ep();
    const c = FN.construirCanon(P, e && e.id);
    const nm = (id) => (pj(id) || { nombre: id }).nombre;
    const lista = (t, arr, f) => h('div', {}, h('h3', {}, t), arr.length ? arr.map((x) => h('div', {}, '• ' + f(x))) : h('div', { class: 'mut' }, '—'));
    const form = e ? (() => {
      const nv = { tipo: 'hecho', texto: '', pj: P.personajes[0] && P.personajes[0].id, estado: '' };
      return h('div', { class: 'card' }, h('h3', {}, `Eventos de «${e.titulo}» (lo que pasó, para el canon)`),
        (e.eventos || []).map((ev, i) => h('div', { class: 'row' }, h('div', {}, h('span', { class: 'chip' }, ev.tipo), ev.texto || nm(ev.pj) + ': ' + ev.estado), h('div', { style: 'flex:0 0 50px' }, h('button', { class: 'peligro peq', onclick: () => { e.eventos.splice(i, 1); guardar(); render(); } }, '✕')))),
        h('div', { class: 'row' },
          campo(nv, 'tipo', 'Tipo', { opciones: [['hecho', 'Hecho'], ['secreto', 'Secreto'], ['hilo_abre', 'Abre hilo'], ['hilo_cierra', 'Cierra hilo (texto exacto)'], ['estado', 'Estado de personaje']] }),
          campo(nv, 'pj', 'Personaje (solo estado)', { opciones: P.personajes.map((x) => [x.id, x.nombre]) }),
          campo(nv, 'estado', 'Estado (ej. ausente, herido, prisionero)'), campo(nv, 'texto', 'Texto')),
        h('button', { onclick: () => { const ev = { tipo: nv.tipo }; if (nv.tipo === 'estado') { ev.pj = nv.pj; ev.estado = nv.estado; } else if (nv.tipo === 'hilo_cierra') ev.ref = nv.texto, ev.texto = 'Cierra: ' + nv.texto; else ev.texto = nv.texto; if (nv.tipo === 'secreto') ev.conocen = e.escenas.flatMap((s) => s.personajes).filter((v, i, a) => a.indexOf(v) === i);
          e.eventos = e.eventos || []; e.eventos.push(ev); guardar(); render(); } }, 'Añadir evento'));
    })() : '';
    return h('div', {}, h('h2', {}, 'Continuidad de la serie'),
      h('p', { class: 'mut' }, `Canon acumulado de ${c.episodios} episodio(s) anteriores${e ? ' a «' + e.titulo + '»' : ''}. El siguiente episodio no puede contradecirlo.`),
      h('div', { class: 'card' },
        lista('Hechos', c.hechos, (x) => `${x.texto} (${x.ep})`),
        lista('Secretos', c.secretos, (x) => `${x.texto} — lo saben: ${x.conocen.map(nm).join(', ') || 'nadie'}`),
        lista('Estado de personajes', Object.entries(c.estados), ([id, s]) => `${nm(id)}: ${s.estado}${s.lugar ? ' en ' + s.lugar : ''} (${s.desde})`),
        lista('Hilos abiertos (sin resolver)', c.hilos, (x) => `${x.texto} (${x.ep})`),
        h('button', { class: 'sec', onclick: () => copiar(FN.resumenPrevio(P, e && e.id)) }, 'Copiar resumen del canon')),
      form);
  }

  function exportar() {
    const e = ep(); if (!e) return sinEp();
    const p = FN.PERFILES[P.serie.formato];
    const n = 'ep' + FN.pad2(e.numero);
    const pub = e.publicacion;
    const listos = e.escenas.filter((s) => ['recibido', 'aprobado'].includes(s.estado)).length;
    return h('div', {}, h('h2', {}, `Exportar · ${e.titulo}`),
      h('div', { class: 'card' }, h('b', {}, `Formato: ${p.nombre} · ${p.w}×${p.h} · ${p.fps} fps`), h('div', { class: 'mut' }, `Clips recibidos: ${listos}/${e.escenas.length}`),
        h('ol', { class: 'mut' },
          h('li', {}, 'Descarga el «Paquete de producción» y copia cada prompt en Veo 3 / Flow (formato 9:16).'),
          h('li', {}, `Guarda cada clip en una carpeta ./clips con el nombre indicado (${n}_e1.mp4 … ${n}_e${e.escenas.length}.mp4).`),
          h('li', {}, 'Descarga el script y el .srt, ponlos junto a la carpeta clips y ejecútalo (necesita ffmpeg).'))),
      h('div', { class: 'card' }, h('div', { class: 'row' },
        h('button', { onclick: () => descargar(n + '_paquete.md', FN.paqueteProduccion(P, e), 'text/markdown;charset=utf-8') }, 'Paquete de producción (.md)'),
        h('button', { onclick: () => descargar(n + '_exportar.sh', FN.scriptFfmpeg(P, e, 'sh')) }, 'Script ffmpeg (.sh)'),
        h('button', { onclick: () => descargar(n + '_exportar.bat', FN.scriptFfmpeg(P, e, 'bat')) }, 'Script ffmpeg (Windows .bat)'),
        h('button', { onclick: () => descargar(n + '.srt', FN.generarSRT(P, e)) }, 'Subtítulos (.srt)'),
        h('button', { class: 'sec', onclick: () => descargar(FN.slug(P.serie.titulo) + '_' + n + '.json', JSON.stringify(e, null, 2), 'application/json') }, 'Episodio (.json)'))),
      h('div', { class: 'card' }, h('h3', {}, 'Publicación (Facebook Reels / TikTok)'),
        campo(pub, 'titulo', 'Título'), campo(pub, 'descripcion', 'Descripción', { area: true }),
        h('label', {}, 'Hashtags'), h('input', { value: pub.hashtags.join(' '), onchange: (ev) => { pub.hashtags = ev.target.value.split(/\s+/).filter(Boolean); guardar(); } }),
        h('p', {}, h('button', { class: 'sec', onclick: () => copiar(`${pub.titulo}\n\n${pub.descripcion}\n\n${pub.hashtags.join(' ')}`) }, 'Copiar texto de publicación'))),
      h('div', { class: 'card' }, h('h3', {}, 'Checklist'), FN.checklistPublicacion(P, e).map((x) => h('label', { style: 'color:inherit;font-size:14px' }, h('input', { type: 'checkbox', style: 'width:auto' }), ' ' + x))));
  }

  /* ---------- arranque ---------- */
  document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; render(); }));
  $('#selEp').addEventListener('change', (ev) => { epId = ev.target.value; render(); });
  $('#btnNuevoEp').addEventListener('click', () => { tab = 'historia'; render(); });
  $('#btnNuevaTemp').addEventListener('click', () => { P.temporadas.push({ id: FN.uid('t'), nombre: 'Temporada ' + (P.temporadas.length + 1), episodios: [] }); guardar(); tab = 'serie'; render(); });
  $('#btnDemo').addEventListener('click', () => { if (!P.personajes.length || confirm('Esto reemplaza el proyecto actual por la demo. ¿Continuar?')) { P = FN.crearDemo(); epId = FN.episodiosPlano(P)[0].e.id; pjSel = P.personajes[0].id; guardar(); tab = 'escenas'; render(); } });
  $('#btnExp').addEventListener('click', () => descargar(FN.slug(P.serie.titulo) + '.frutinovela.json', JSON.stringify(P, null, 2), 'application/json'));
  $('#btnImp').addEventListener('click', () => $('#fileImp').click());
  $('#fileImp').addEventListener('change', (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { try { const n = JSON.parse(r.result); if (!n.serie || !n.personajes) throw new Error('no es un proyecto'); P = n; const t = FN.episodiosPlano(P); epId = t.length ? t[t.length - 1].e.id : null; pjSel = P.personajes[0] && P.personajes[0].id; guardar(); render(); toast('Proyecto abierto'); } catch (e) { toast('Archivo inválido: ' + e.message); } }; r.readAsText(f);
  });

  iniciar(); render();
})();
