# WILMEN HISTORY

Aplicación local para crear **documentales históricos animados en vertical (9:16)**: escribes un tema, obtienes título, guion de ≈60 s, 6–8 escenas con mapas y paisajes ilustrados, cámara animada, narración, subtítulos, música y efectos, y lo exportas como **MP4 real (H.264 + AAC, 1080×1920, 30 FPS)**.

Todo funciona en tu equipo, con software libre y **sin créditos ni APIs de pago**.

> Está en una carpeta propia dentro del repositorio `short-movie-maker`; no modifica nada del proyecto existente.

## Requisitos

| Herramienta | Para qué | Cómo comprobarlo |
|---|---|---|
| Node.js ≥ 20 | servidor y compilación | `node -v` |
| FFmpeg (con `libx264` y `aac`) + FFprobe | codificar el MP4, mezclar audio, música/efectos | `ffmpeg -version` |
| Chromium / Chrome | dibuja cada fotograma al exportar | `npx playwright install chromium` o variable `CHROMIUM_PATH` |
| espeak-ng *(opcional)* | narración con voz local en español latino (`es-419`) | `espeak-ng --version` |

Sin espeak-ng el editor funciona igual: puedes **importar tus propios audios** de narración (wav, mp3, m4a, ogg…). La aplicación nunca simula que existe una voz: una escena sin audio se marca «sin voz» y el MP4 lo indica.

## Puesta en marcha

```bash
cd wilmen-history
npm install
npm run app          # compila y abre el servidor en http://127.0.0.1:8787
```

Desarrollo con recarga: `npm run dev` (interfaz en http://localhost:5173, API en :8787). Para exportar en modo dev define `EXPORT_ORIGIN=http://127.0.0.1:5173`.

Datos (proyectos, medios, exportaciones) en `data/` (o `WILMEN_DATA=/ruta`).

## Cómo se usa

1. **Crear nuevo documental** → escribe un tema (p. ej. «¿Cómo era vivir en la antigua Roma?») o elige una categoría / guion incluido.
2. **Editor de video** → vista previa vertical en el centro; escenas a la izquierda; inspector a la derecha:
   - *Narración*: texto, **Generar voz local** o **Importar audio**, duración de la escena.
   - *Subtítulos*: edita líneas, tamaño y posición (blanco con borde negro). Con voz local los tiempos de cada oración son **medidos del audio real**.
   - *Visual*: **Regenerar escena**, cambiar cámara, intensidad, partículas, momento del día, elementos (edificios, personajes…), mapa (territorios, ciudades, etiquetas), **cambiar fondo** con tu imagen.
   - *Audio*: música (generada, importada o ninguna), volumen, efectos de ambiente por escena.
   - *Proyecto*: **velocidad de animaciones**, transiciones, etalonaje, voz.
   - Línea de tiempo: arrastra el borde de una escena para cambiar su duración.
3. **Exportar documental** → MP4 completo o borrador; muestra progreso, vista previa del archivo y sus metadatos reales (`ffprobe`).

## Arquitectura

```
src/engine/      Motor de render determinista  f(proyecto, t) → píxeles  (Canvas 2D)
  terrain.ts       mapas cenitales procedurales: océano, costas iluminadas, relieve, vegetación, regiones
  mapRender.ts     cámara, fronteras que se expanden, rutas animadas, ciudades, etiquetas
  landscape.ts     cielo/sol/luna/nubes, montañas con paralaje, mar, terreno, partículas, luz
  elements.ts      ~40 ilustraciones vectoriales reutilizables (Coliseo, pirámides, castillo, mamut…)
  people.ts        12 personajes ilustrados (legionario, faraón, caballero, cazador…)
  render.ts        composición, transiciones, grano/viñeta, título, subtítulos
src/generator/   Guiones históricos revisados + composición visual por escena
src/ui/          React: inicio, nuevo, proyectos, biblioteca, editor, exportar, configuración
server/          Express: proyectos, medios, TTS, música/efectos, exportación
  audio.ts         espeak-ng + FFmpeg (voz, música y efectos sintetizados)
  export.ts        Chromium headless (N páginas en paralelo) → JPEG → FFmpeg (H.264) + mezcla AAC
```

La **misma función de render** dibuja la vista previa y la exportación, así que lo que ves es lo que se exporta. Las ilustraciones son vectoriales/procedurales (sin imágenes de pago ni IA generativa), con semilla, por lo que “Regenerar” produce variaciones.

La mezcla de audio al exportar: narración por escena + música con *ducking* (baja cuando habla la voz, `sidechaincompress`) + efectos en bucle, normalizado a −16 LUFS.

## Pruebas

```bash
npm test                                   # unitarias: generador, subtítulos, línea de tiempo
npm run typecheck
# con el servidor en marcha (npm run app):
node scripts/ui-e2e.mjs                    # recorre toda la interfaz con un navegador real y exporta un MP4
npx tsx scripts/e2e-export.mjs             # genera voz real y exporta; verifica el MP4 con ffprobe
```

## Límites actuales (sinceridad)

- **Guion**: no hay IA generativa. Se incluyen 10 guiones históricos revisados (uno por categoría). Un tema que no esté en la base produce un **guion genérico marcado como borrador** (sin inventar datos) para que lo completes. Verifica siempre los datos antes de publicar.
- **Voz**: espeak-ng es gratuita y funciona sin conexión, pero suena sintética. Para mejor calidad, graba o importa tu narración (o genera audio con tu herramienta favorita y súbelo).
- **Música y efectos**: sintetizados con FFmpeg; son ambientes sencillos y libres de derechos. Puedes importar tu propia música.
- **Ilustración**: estilo vectorial/documental propio; no replica ningún video concreto.
- La exportación 1080×1920 tarda aproximadamente 2–3 s por segundo de video en un equipo de 4 núcleos.
