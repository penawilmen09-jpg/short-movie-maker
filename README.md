# Short Movie Maker v2

> 🍓 **Nuevo: FRUTINOVELA AI** — fábrica de telenovelas de frutas (episodios de 60 s, 6 escenas, 9:16) con biblia de personajes, continuidad de serie, prompts para Veo 3 / Flow, storyboard y exportación vertical. **Gratis y sin dependencias:** abre `app/index.html`. Ver [FRUTINOVELA.md](FRUTINOVELA.md). El modo película de abajo sigue intacto.

An end-to-end AI film production pipeline for Claude Code. Generate narrative films from 1 to 25 minutes from a text prompt, with mandatory character consistency via factorized video generation.

## What It Does

Give it a concept like *"an 8-minute Christopher Nolan-style sci-fi thriller about a physicist trapped by his own time device"* and it produces a complete film -- screenplay, character design, video clips, music, audio mix, color grading, and final export.

## v2: Post-Mortem Driven Rewrite

v2 is a ground-up rewrite based on a detailed production investigation of v1. A real 82-shot, 8-minute film was produced end-to-end, then subjected to rigorous QA analysis. The findings drove every change in v2.

### What Went Wrong in v1

| Problem | Measured Impact | Root Cause |
|---------|----------------|------------|
| Character drift across shots | 52-75% attribute consistency (Grade D) | Pure text-to-video with no visual anchoring |
| Missing attributes in prompts | 25-45% of shots missing key details | Manual prompt writing, no templates |
| No visual style coherence | 32% of shots had zero style guidance | No style bible, ad-hoc style inclusion |
| Narrative discontinuity | Plot holes at act boundaries | 3 independent agents writing separate acts |
| 49/81 corrupt clips | Unusable normalized files | Batch normalization after ffmpeg was uninstalled |
| Agent stalls | Hours of zero output | No monitoring, no health checks, no auto-restart |
| 8-20+ hours total runtime | Required 6-7 manual restarts | Conversational loops, no dependency locking |

### What v2 Fixes

| v1 Problem | v2 Solution |
|------------|-------------|
| Character drift (52-75%) | **Mandatory factorized pipeline** -- hero image to anchor frame to image-to-video for every character shot (targets 95-98%) |
| Missing prompt attributes | **Prompt template system** -- `character prompt_tag` + `style_tag` auto-appended to 100% of shots |
| Style inconsistency | **Style bible** (`style-bible.json`) with locked `style_tag` for every prompt |
| Narrative discontinuity | **Single-agent screenplay** -- one agent writes the entire script, regardless of film length |
| Corrupt clips | **Normalize-on-generate** -- each clip normalized + validated with ffprobe immediately after creation |
| Agent stalls | **Monitor agent protocol** with rescue agent spawning for stalled workers |
| Dependency loss | **Health checks before every phase** with auto-reinstall guards |
| Single hero angle | **Multi-angle hero images** -- front, three-quarter, and profile views per character |

## Pipeline Overview

```
User Prompt
    |
    v
Phase 0: Environment Check ---------> Install + lock dependencies
    |
    v
Phase 1: Story Development ---------> screenplay.json (single agent, full script)
    |
    v
Phase 2: Pre-Production ------------> character-bible.json + style-bible.json
    |                                  + hero images (front, 3/4, profile per character)
    v
Phase 3: Production -----------------> For EACH shot:
    |                                    1. Generate anchor frame from hero image
    |                                    2. Generate video from anchor frame
    |                                    3. Normalize immediately (1920x1080, 30fps)
    |                                    4. Validate with ffprobe
    v
Phase 4: Post-Production ------------> Timeline assembly + music + audio mix + color grade
    |
    v
Phase 5: QA & Export ----------------> final.mp4 (1920x1080, H.264, AAC)
```

## Supported Models

| Category | Models | Audio |
|----------|--------|-------|
| Video + Audio | Veo 3.1, Sora 2, Sora 2 Pro | Native dialogue, SFX, ambience |
| Video Only | Seedance 1.0 Pro/Lite | Silent |
| Image | Gemini 3 Pro, GPT Image 1 | -- |
| Music | Veo 3.1 (extract audio), Diffrythm, MiniMax Music | -- |
| SFX | ElevenLabs | -- |

## Requirements

**Required:**
- Claude Code with Claude Opus 4.6
- `AI_GATEWAY_API_KEY` (auto-configured in supported environments)
- `ffmpeg` (auto-installed if missing)
- `factorized-video-gen` skill (for character consistency pipeline)
- `generate-video` skill (for video generation)
- `generate-image` skill (for hero image generation)

**Optional (unlock more capabilities):**
- `ELEVENLABS_API_KEY` -- premium TTS + sound effects
- `FAL_KEY` -- fal.ai music generation
- `GOOGLE_API_KEY` / `GEMINI_API_KEY` -- Gemini multi-speaker TTS
- `infsh` CLI -- Diffrythm music, Kokoro TTS, OmniHuman lipsync

## Installation

Copy the skill to your Claude Code skills directory:

```bash
cp -r short-movie-maker ~/.claude/skills/
```

Or clone this repository:

```bash
git clone https://github.com/ndpvt-web/short-movie-maker.git ~/.claude/skills/short-movie-maker
```

## Usage

In Claude Code, simply describe what you want:

```
Make me a 5-minute noir thriller about a detective who discovers her partner is the killer
```

```
Create an 8-minute Nolan-style sci-fi film about a physicist trapped by his own time device
```

```
Generate a 3-minute horror short set in an abandoned hospital, found-footage style
```

The skill handles everything from screenplay through final export.

## Film Length Support

| Duration | Shots | Structure | Agent Architecture |
|----------|-------|-----------|--------------------|
| 1-2 min | 8-12 | Simple | Single agent |
| 2-3 min | 12-20 | Simple | Single agent |
| 3-5 min | 20-30 | Simple | Single agent |
| 5-10 min | 40-75 | 3-act | Coordinator + 3-4 video agents + music agent |
| 10-15 min | 75-120 | 3-act | Coordinator + 4-6 video agents + monitor + editor |
| 15-25 min | 120-200 | 5-act | Full swarm with monitor and rescue protocol |

## Key Concepts

### Factorized Video Pipeline

The core innovation that separates professional AI filmmaking from amateur output. Instead of generating each video clip independently from text (which produces a different-looking character every time), the factorized pipeline:

1. **Hero Image**: Generate a reference portrait of each character
2. **Anchor Frame**: For each shot, generate a still frame that places the character in the shot's context while preserving their appearance from the hero image
3. **Image-to-Video**: Animate the anchor frame into a video clip

This produces 95-98% character consistency vs 52-75% with pure text-to-video.

### Prompt Template System

Every shot prompt is assembled from three locked components:

```
FINAL_PROMPT = SHOT_VISUAL_PROMPT + CHARACTER_PROMPT_TAGS + STYLE_TAG
```

- **Shot visual prompt**: What happens in this specific shot (action, camera, lighting)
- **Character prompt tags**: Complete physical description from character bible (never abbreviated)
- **Style tag**: Full visual aesthetic from style bible (always included)

This guarantees 100% attribute inclusion across all shots. In v1, 25-45% of shots were missing key character attributes because prompts were written manually.

### Native Audio

Veo 3.1 and Sora 2 generate dialogue, sound effects, and ambience natively as part of video generation. The skill embeds dialogue text and voice descriptions directly in video prompts, eliminating the need for separate TTS in most cases.

### Normalize-on-Generate

Every clip is normalized to 1920x1080 at 30fps immediately after generation and validated with ffprobe before the next clip starts. This prevents the corrupt-clip cascade that destroyed 49/81 clips in the v1 production.

## Directory Structure

```
short-movie-maker/
├── README.md                    # This file
├── SKILL.md                     # Main skill definition (993 lines)
├── assets/
│   ├── presets/
│   │   └── genre-presets.json   # Genre-specific defaults (pacing, color, music)
│   └── templates/
│       └── progress-template.md # PROGRESS.md template for tracking
└── references/
    ├── audio-design.md          # Audio mixing and music guidelines
    ├── character-consistency.md  # Character bible and anchor image guide
    ├── cinematic-techniques.md   # Shot types, camera moves, lighting
    ├── genre-presets.md          # Genre convention reference
    └── screenplay-guide.md      # Screenplay structure and formatting
```

## Genre Presets

Built-in presets for common genres with calibrated defaults:

| Genre | Avg Shot Duration | Music BPM | Color Grade | Pacing |
|-------|-------------------|-----------|-------------|--------|
| Drama | 6s | 80 | Desaturated, natural | Slow |
| Thriller | 4s | 115 | High contrast, cool shadows | Building |
| Comedy | 4s | 135 | Bright, warm | Quick |
| Sci-Fi | 5s | 100 | Cool blue, desaturated | Measured |
| Horror | 5s | 90 | Dark, crushed blacks | Atmospheric |
| Romance | 5s | 95 | Warm, soft highlights | Gentle |

## Non-Negotiable Rules

These rules are hard-won from production failures. They exist in the skill as Critical Rules that the AI agent must follow:

1. **Never use pure text-to-video for character shots** -- always factorized pipeline
2. **Never split screenplay writing across multiple agents** -- one agent, full script
3. **Every shot prompt must include complete character description** -- via template system
4. **Every shot prompt must include complete style tags** -- via style bible
5. **Normalize each clip immediately after generation** -- no batch normalization
6. **Lock dependencies at session start** -- verify before every phase
7. **Use native audio for dialogue** -- embed in video prompts, no TTS by default
8. **Always use Opus model for all agents** -- quality matters for creative work

## Investigation Reports

This skill was redesigned based on a comprehensive QA investigation of a real production. The investigation reports that informed v2 are available in the original production directory and cover:

- **Character consistency analysis**: Shot-by-shot attribute tracking across 82 clips
- **Narrative coherence analysis**: Act boundary continuity, plot hole identification
- **Production speed analysis**: Agent stall patterns, dependency failures, restart causes
- **Architecture redesign proposal**: Agent topology, monitoring, rescue protocols

## Contributing

Issues and PRs welcome. If you produce a film with this skill and find problems, file an issue with:

1. Film length and shot count
2. Models used
3. Which phase failed
4. Error logs or quality issues observed

## License

MIT

---

## Keywords

> *For the search engines and the curious humans who find things by typing random words*

AI film production, AI movie maker, text to video, short film generator, AI video pipeline, narrative video AI, character consistency video, automated filmmaking, AI director, video production pipeline, Claude Code video, AI cinema, story to film, factorized video generation

