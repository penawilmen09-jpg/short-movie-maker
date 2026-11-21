/* Exportación vertical 9:16: script ffmpeg (sh/bat), subtítulos SRT, paquete de producción y publicación.
   Genera TEXTO; no ejecuta nada ni llama a servicios. */
(function (g) {
  const FN = (g.FN = g.FN || {});

  const tc = (s) => {
    const ms = Math.round(s * 1000);
    const p = (n, l) => String(n).padStart(l, '0');
    return `${p(Math.floor(ms / 3600000), 2)}:${p(Math.floor(ms / 60000) % 60, 2)}:${p(Math.floor(ms / 1000) % 60, 2)},${p(ms % 1000, 3)}`;
  };

  // Subtítulos estimados: el diálogo se reparte por palabras dentro de los 8 s hablados de cada escena.
  FN.generarSRT = (proy, ep) => {
    const perfil = FN.PERFILES[proy.serie.formato];
    const out = [];
    let idx = 1;
    ep.escenas.forEach((esc, i) => {
      const inicio = i * perfil.seg_escena + 0.6;
      const util = perfil.seg_clip - 1.4;
      const total = Math.max(1, FN.palabrasEscena(esc));
      let t = inicio;
      esc.dialogo.forEach((d) => {
        const dur = Math.max(1.2, (FN.contarPalabras(d.texto) / total) * util);
        out.push(`${idx++}\n${tc(t)} --> ${tc(t + dur)}\n${d.texto}\n`);
        t += dur;
      });
    });
    return out.join('\n');
  };

  // Script de exportación: normaliza cada clip a 1080x1920, 30 fps, 10 s exactos; concatena y mezcla.
  FN.scriptFfmpeg = (proy, ep, so) => {
    const p = FN.PERFILES[proy.serie.formato];
    const bat = so === 'bat';
    const n = `ep${FN.pad2(ep.numero)}`;
    const vf = `scale=${p.w}:${p.h}:force_original_aspect_ratio=increase,crop=${p.w}:${p.h},fps=${p.fps},tpad=stop_mode=clone:stop_duration=${p.seg_escena - p.seg_clip + 2},trim=duration=${p.seg_escena},setpts=PTS-STARTPTS`;
    const af = `apad=pad_dur=${p.seg_escena},atrim=duration=${p.seg_escena},asetpts=PTS-STARTPTS`;
    const L = [];
    L.push(bat ? '@echo off' : '#!/usr/bin/env bash\nset -euo pipefail');
    L.push(`${bat ? 'REM' : '#'} Exporta ${n} a ${p.w}x${p.h} (${p.aspecto}). Pon los clips en ./clips con los nombres indicados.`);
    L.push(bat ? 'where ffmpeg >nul 2>nul || (echo Falta ffmpeg & exit /b 1)' : 'command -v ffmpeg >/dev/null || { echo "Falta ffmpeg"; exit 1; }');
    L.push(bat ? 'if not exist work mkdir work' : 'mkdir -p work out');
    if (bat) L.push('if not exist out mkdir out');
    const lista = [];
    ep.escenas.forEach((esc) => {
      const f = FN.nombreArchivoClip(ep, esc);
      const o = `work/${n}_e${esc.n}.mp4`;
      L.push(bat ? `if not exist "clips\\${f}" (echo Falta clips\\${f} & exit /b 1)` : `[ -f "clips/${f}" ] || { echo "Falta clips/${f}"; exit 1; }`);
      L.push(`ffmpeg -y -loglevel error -i "clips/${f}" -vf "${vf}" -af "${af}" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -ac 2 "${o}"`);
      lista.push(`file '${n}_e${esc.n}.mp4'`);
    });
    L.push(bat ? `(${lista.map((x) => `echo ${x}`).join('& ')}) > work\\lista.txt` : `printf '%s\\n' ${lista.map((x) => `"${x}"`).join(' ')} > work/lista.txt`);
    L.push(`ffmpeg -y -loglevel error -f concat -safe 0 -i work/lista.txt -c copy work/${n}_bruto.mp4`);
    L.push(`ffmpeg -y -loglevel error -i work/${n}_bruto.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v copy -c:a aac -b:a 192k out/${n}_sin_subs.mp4`);
    L.push(`${bat ? 'REM' : '#'} Subtítulos quemados (requiere libass; deja ${n}.srt junto al script). Margen inferior: zona segura ${p.zona_segura.abajo}px.`);
    L.push(`ffmpeg -y -loglevel error -i out/${n}_sin_subs.mp4 -vf "subtitles=${n}.srt:force_style='Alignment=2,FontSize=14,Outline=2,MarginV=${Math.round(p.zona_segura.abajo / 2)}'" -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart out/${n}_final_9x16.mp4`);
    L.push(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration -of csv=p=0 out/${n}_final_9x16.mp4`);
    return L.join(bat ? '\r\n' : '\n') + (bat ? '\r\n' : '\n');
  };

  FN.checklistPublicacion = (proy, ep) => {
    const p = FN.PERFILES[proy.serie.formato];
    return [
      `Vídeo final ${p.w}x${p.h}, ${p.fps} fps, 60 s, con audio.`,
      'Texto gancho en pantalla en los primeros 2 s: «' + ep.gancho_texto + '» (se añade en la edición, no en el clip).',
      `Subtítulos fuera de la zona segura (≥${p.zona_segura.abajo}px del borde inferior, ≥${p.zona_segura.arriba}px del superior).`,
      'Marcar el contenido como generado con IA en TikTok y en Facebook/Instagram (etiqueta de IA).',
      'Título, descripción y hashtags copiados desde la pestaña Exportar.',
      'Cliffhanger visible en el último segundo y pregunta al público en el comentario fijado.',
    ];
  };

  FN.paqueteProduccion = (proy, ep) => {
    const p = FN.PERFILES[proy.serie.formato];
    const L = [`# ${proy.serie.titulo} — Cap. ${ep.numero}: ${ep.titulo}`, '', `Formato: ${p.aspecto} · ${ep.escenas.length} escenas × ${p.seg_escena} s (clip generado de ${p.seg_clip} s)`, `Cliffhanger: ${ep.cliffhanger}`, ''];
    if (ep.resumen_previo) L.push('## Contexto previo', ep.resumen_previo, '');
    FN.promptsEpisodio(proy, ep).forEach((x) => {
      L.push(`## Escena ${x.n} → guardar como clips/${x.archivo}`, '### Veo 3', '```', x.veo3, '```', '### Flow', '```', x.flow, '```', '');
    });
    L.push('## Publicación', `Título: ${ep.publicacion.titulo}`, `Descripción: ${ep.publicacion.descripcion}`, `Hashtags: ${ep.publicacion.hashtags.join(' ')}`, '', '## Checklist', ...FN.checklistPublicacion(proy, ep).map((x) => '- [ ] ' + x));
    return L.join('\n');
  };

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
