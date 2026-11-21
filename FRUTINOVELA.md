# FRUTINOVELA AI — manual del modo serie

Fábrica de telenovelas de frutas antropomórficas en animación 3D hiperrealista: episodios de **60 s = 6 escenas × 10 s**, vertical **9:16**, para Facebook Reels y TikTok.

**Principio:** todo lo que hace este modo es texto y JSON local. **No gasta créditos ni llama a ningún servicio.** Tú copias los prompts a Veo 3 / Google Flow cuando decidas.

## Empezar (sin instalar nada)

1. Abre `app/index.html` con doble clic (Chrome, Edge, Firefox o Safari).
2. Pulsa **Cargar demo** para ver una serie completa, o crea tus personajes en **Personajes**.
3. **Historia** → genera un episodio. **Escenas y prompts** → ajusta y copia los prompts.
4. **Exportar 9:16** → descarga el paquete, el script de ffmpeg y los subtítulos.
5. **Guardar proyecto** descarga un `.frutinovela.json` (guárdalo en `series/`). El navegador también recuerda tu trabajo, pero el archivo es tu copia segura.

Pruebas del núcleo: `node tests/run.js` (sin dependencias).

## Flujo de producción

```
Biblia de personajes ──► Historia (6 escenas) ──► Diálogos (≤22 palabras/escena)
        │                                                  │
   etiqueta bloqueada                              Prompts Veo 3 / Flow
        │                                                  │
        └─────────────► Storyboard ◄────────────────────────┘
                              │
   TÚ envías los prompts ──► clips ──► ffmpeg 1080×1920 ──► Reel/TikTok
                              │
                  Canon (hechos, secretos, estados, hilos) ──► siguiente episodio
```

## Cómo se mantiene la continuidad

Ningún generador garantiza continuidad absoluta; esta fábrica la maximiza con capas:

| Capa | Qué hace |
|---|---|
| **Etiqueta bloqueada** | Al bloquear un personaje se congela su descripción física + vestuario. Esa cadena se copia **literal** en cada prompt. Si editas la ficha después, el sistema avisa y sigue usando la etiqueta congelada. |
| **Voz fija** | La descripción de voz se copia idéntica en cada escena donde habla. |
| **Imágenes de referencia** | Frente, 3/4, perfil, espalda, expresiones. En Flow se adjuntan como *Ingredientes*. |
| **Encadenado de fotogramas** | Cada escena N>1 pide usar el último fotograma de la anterior como primer fotograma. |
| **Estilo único** | El bloque de estilo de la serie se añade a todos los prompts. |
| **Canon por eventos** | Cada episodio declara lo que ocurrió (hechos, secretos, estados, hilos). El siguiente episodio recibe un resumen y el validador marca contradicciones (p. ej. un personaje «ausente» que aparece). |
| **Validador** | Errores: >22 palabras en una escena, habla quien no está, falta acción, escenas ≠ 6. Avisos: personaje sin bloquear o sin voz. |

Límite honesto: las voces y los rostros pueden variar algo entre clips. Regenera la escena (cambia solo la acción, nunca la etiqueta) y revisa con la ficha de referencia al lado.

## Escenas de 10 s con clips de 8 s

Veo genera clips de hasta ~8 s. Cada escena es una ranura de 10 s: el clip de 8 s se completa con 2 s (último fotograma congelado, o amplía con «extender» de Flow). El script de ffmpeg lo hace automáticamente (`tpad` + `trim`). Cambia `seg_clip` en `core/base.js` si tu generador da otra duración.

## Estructura de 60 s (retención)

1. **Gancho** (0–10 s): imagen y frase que obligan a quedarse. Texto gancho de pantalla en los primeros 2 s (se añade al editar).
2. **Conflicto** · 3. **Complicación** · 4. **Giro / revelación** · 5. **Clímax emocional**
6. **Cliffhanger**: corta en el punto de máxima tensión y lanza la pregunta del siguiente episodio.

## Escribir episodios con Claude (calidad máxima, sin créditos de vídeo)

En **Historia → Copiar prompt para continuar la historia** obtienes un prompt con personajes y canon. Pega el JSON que devuelva en «Importar episodio». Reglas para Claude (modo serie):

- **Un solo guionista** por serie (misma regla que el modo película).
- Español latino natural, frases cortas; **máx. 22 palabras de diálogo por escena**.
- No contradecir el canon; retomar el cliffhanger anterior en la escena 1.
- Declarar `eventos` de cada episodio.

Formato del episodio:

```json
{
  "titulo": "…", "sinopsis": "…", "gancho_texto": "…", "cliffhanger": "…",
  "escenas": [{
    "n": 1, "beat": "Gancho", "lugar": "…", "momento": "tarde|noche|amanecer",
    "plano": "primer plano", "camara": "empuje lento", "accion": "…",
    "personajes": ["id_personaje"], "vestuario": {"id_personaje": "base"},
    "dialogo": [{"pj": "id_personaje", "texto": "…", "emocion": "shock"}],
    "sfx": "…", "musica": "…", "estado": "borrador", "notas": ""
  }],
  "eventos": [
    {"tipo": "hecho", "texto": "…"},
    {"tipo": "secreto", "texto": "…", "conocen": ["id_personaje"]},
    {"tipo": "estado", "pj": "id_personaje", "estado": "herido", "lugar": "hospital"},
    {"tipo": "hilo_abre", "texto": "…"},
    {"tipo": "hilo_cierra", "ref": "texto exacto del hilo abierto"}
  ],
  "publicacion": {"titulo": "…", "descripcion": "…", "hashtags": ["#frutinovela"]}
}
```

Son exactamente 6 escenas (`n` = 1..6) con `beat`: Gancho, Conflicto, Complicación, Giro, Clímax, Cliffhanger.

## Mapa del código

| Ruta | Contenido |
|---|---|
| `core/base.js` | Perfiles de formato (`reel_9x16`, `pelicula_16x9`), utilidades, proyecto vacío |
| `core/characters.js` | Ficha, vestuario con ID, etiqueta inmutable, revisión |
| `core/story.js` + `data/tropos.js` | Generador local de episodios (4 tropos: traición, secreto familiar, triángulo, boda interrumpida) |
| `core/continuity.js` | Canon derivado de eventos, resumen, validador |
| `core/prompts.js` | Prompts Veo 3 y Flow, prompt para continuar con Claude |
| `core/exporter.js` | Script ffmpeg (.sh/.bat), SRT, paquete de producción, checklist |
| `app/` | Interfaz en español |
| `data/demo.js` | Serie de ejemplo «Amor en la Frutería» |
| `series/` | Tus proyectos guardados |
| `tests/run.js` | Pruebas del núcleo |

## Conexión con el modo película (sin cambios)

El modo original (`SKILL.md`, películas de 1–25 min en 16:9) sigue intacto. El perfil `pelicula_16x9` existe en `core/base.js` para compartir estilo y personajes entre ambos modos.

## Publicar

- Marca el contenido como **generado con IA** en TikTok y en Facebook/Instagram.
- Subtítulos dentro de la zona segura (margen inferior ≈ 420 px de 1920).
- Cierra con el cliffhanger y una pregunta al público.
