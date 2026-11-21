---
name: short-movie-maker
description: "End-to-end AI film production pipeline v2. Generate narrative films (1-25 minutes) from a text prompt with MANDATORY character consistency via factorized pipeline. Verified working: Veo 3.1, Sora 2, Seedance for video; Gemini 3 Pro for keyframes/anchors; FFmpeg for assembly. Supports short films (1-5 min), medium (5-15 min), and long-form (15-25 min) with act-based structuring and batch processing. Use when users ask to: create a short film, make a movie, produce a narrative video, make a cinematic video, create an AI film, generate a story video, make a film project, produce a short movie, or any request involving AI filmmaking, storytelling with video, multi-scene narratives, character-driven videos, or cinematic production."
---

# Short Movie Maker v2

> **Modo FRUTINOVELA AI (serie de 60 s, 9:16, español):** si el usuario pide telenovelas de frutas, episodios cortos de 60 segundos, Reels/TikTok verticales, o continuar una serie, **sigue [FRUTINOVELA.md](FRUTINOVELA.md)** en lugar de las fases de película de abajo. Ese modo es gratuito por diseño: genera solo texto/JSON y nunca envía nada a un generador de vídeo sin orden explícita del usuario. Para películas de 1–25 min en 16:9, continúa con este documento sin cambios.

Produce AI films from concept to final cut, from 1-minute shorts to 25-minute productions. This skill orchestrates the full filmmaking pipeline: screenplay writing, character bible creation, anchor frame generation, factorized video synthesis, native audio from video models, music composition, and final assembly with color grading.

**v2 changes (post-investigation):** Mandatory factorized pipeline for ALL character shots, single-agent screenplay writing, prompt templates with 100% attribute inclusion, style bible enforcement, normalize-on-generate, dependency locking, and agent health monitoring.

---

## Critical Rules (Non-Negotiable)

These rules exist because of documented production failures. Every rule maps to a real problem.

1. **NEVER use pure text-to-video for character shots.** Always use factorized pipeline (hero image -> anchor frame -> image-to-video). Text-to-video produces 52-75% consistency. Factorized produces 95-98%.

2. **NEVER split screenplay writing across multiple agents.** A single agent writes the entire screenplay. Splitting causes narrative discontinuity, character personality drift, and plot holes between acts.

3. **EVERY shot prompt MUST include the COMPLETE character description** from the character bible. No abbreviated descriptions. No "Daniel Cole" without full attributes. Use the prompt template system (see Phase 3).

4. **EVERY shot prompt MUST include the COMPLETE style bible tags.** No shots without style guidance. Use the style template system (see Phase 2).

5. **Normalize each clip IMMEDIATELY after generation.** Do not batch normalization. Validate each normalized clip with ffprobe before proceeding. This prevents corrupt-clip cascades.

6. **Lock dependencies at session start.** Install ffmpeg once, verify it exists before EVERY phase. If ffmpeg disappears mid-session, reinstall and re-verify before continuing.

7. **Use native audio from Veo 3.1 for dialogue.** Embed dialogue text and voice descriptions directly in video prompts. Do NOT use separate TTS unless the user explicitly requests it.

8. **Always use opus model for all spawned agents.** Never use haiku or sonnet for film production agents -- the quality difference is significant for creative tasks.

---

## Prerequisites

**Always available (no setup needed):**
- `AI_GATEWAY_API_KEY` environment variable (auto-configured)
- `ffmpeg` (`sudo apt-get install -y ffmpeg` if missing)

**Optional (unlock more capabilities):**
- `ELEVENLABS_API_KEY` -- premium TTS voices + sound effects generation
- `FAL_KEY` -- fal.ai TTS (MiniMax, ElevenLabs v3) + text-to-music (MiniMax Music, Lyria2)
- `GOOGLE_API_KEY` or `GEMINI_API_KEY` -- Gemini multi-speaker TTS
- `infsh login` -- Diffrythm music, Kokoro TTS, OmniHuman lipsync

---

## Phase 0: Environment Check & Dependency Lock

**Run this BEFORE any production work.** This phase installs, verifies, and locks all dependencies.

```bash
# === INSTALL & LOCK DEPENDENCIES ===
sudo apt-get update -qq && sudo apt-get install -y ffmpeg 2>&1 | tail -1

# === VERIFY CORE TOOLS ===
echo "=== FFMPEG ===" && ffmpeg -version 2>&1 | head -1

echo "=== VIDEO ===" && \
  node ~/.claude/skills/generate-video/scripts/generate_video_sdk.js "test solid color" \
    --model google/veo-3.1-generate-preview --duration 4 --output /tmp/env-check-video.mp4 2>&1 | tail -3

echo "=== IMAGE ===" && \
  python3 ~/.claude/skills/generate-image/scripts/generate_image.py "test solid blue square" \
    --model google/gemini-3-pro-image-preview --output /tmp/env-check-img.png 2>&1 | tail -1

echo "=== FACTORIZED PIPELINE ===" && \
  ls ~/.claude/skills/factorized-video-gen/scripts/generate_video_from_anchor.py && \
  echo "Factorized pipeline: AVAILABLE" || echo "Factorized pipeline: NOT FOUND"

# === OPTIONAL SERVICES ===
echo "=== ELEVENLABS ===" && \
  [ -n "$ELEVENLABS_API_KEY" ] && echo "ElevenLabs: KEY SET" || echo "ElevenLabs: NOT AVAILABLE"

echo "=== FAL.AI ===" && \
  [ -n "$FAL_KEY" ] && echo "fal.ai: KEY SET" || echo "fal.ai: NOT AVAILABLE"

echo "=== GOOGLE TTS ===" && \
  [ -n "${GOOGLE_API_KEY}${GEMINI_API_KEY}" ] && echo "Gemini TTS: KEY SET" || echo "Gemini TTS: NOT AVAILABLE"

echo "=== INFSH ===" && \
  (infsh me 2>&1 | head -1) || echo "infsh: NOT AVAILABLE"
```

**CRITICAL: If factorized pipeline is NOT FOUND, STOP. Do not proceed. Character-driven films require the factorized pipeline.**

**Based on results, set capability profile in PROGRESS.md:**
```
## Available Tools
- Video: AI Gateway (Veo 3.1, Sora 2, Seedance) [YES/NO]
- Image: AI Gateway (Gemini 3 Pro) [YES/NO]
- Factorized Pipeline: [YES/NO] (MUST be YES for character films)
- Music: Diffrythm [YES/NO] | fal.ai Music [YES/NO] | Suno (browser) [YES/NO]
- SFX: ElevenLabs [YES/NO]
- Lipsync: OmniHuman [YES/NO]
```

### Dependency Health Check (run before EVERY phase)

```bash
# Quick dependency verification -- run at start of every phase
which ffmpeg > /dev/null 2>&1 || (echo "FFMPEG MISSING -- reinstalling" && sudo apt-get install -y ffmpeg)
```

---

## Verified Working Models

| Category | Tool | Audio? | Skill Reference |
|----------|------|--------|-----------------|
| **Video+Audio** | `google/veo-3.1-generate-preview` | **YES** (AAC 48kHz stereo) | `generate-video` |
| **Video+Audio** | `openai/sora-2` / `sora-2-pro` | **YES** (AAC 96kHz stereo) | `generate-video` |
| **Video only** | `byteplus/seedance-1-0-pro` | NO | `generate-video` |
| **Image** | `google/gemini-3-pro-image-preview` | -- | `generate-image` |
| **Image** | `openai/gpt-image-1` | -- | `generate-image` |
| **Factorized** | `factorized-video-gen` pipeline | Inherits from video model | `factorized-video-gen` |
| **Assembly** | FFmpeg 5.1+ | -- | `ffmpeg` |

**Key insight:** Veo 3.1 and Sora 2 generate native audio (dialogue, SFX, ambience) inside each video clip. This is the PRIMARY audio source for dialogue. Include dialogue text and voice descriptions in every video prompt.

---

## Pipeline Overview (v2 - Factorized)

```
User Prompt
    |
    v
[Phase 1: Story Development] ---------> screenplay.json (SINGLE AGENT writes entire screenplay)
    |
    v
[Phase 2: Pre-Production] ------------> character-bible.json + style-bible.json
    |                                    + hero images (front, 3/4, profile)
    v
[Phase 3: Production] ----------------> For EACH shot:
    |                                      1. Generate anchor frame from hero image
    |                                      2. Generate video from anchor frame
    |                                      3. Normalize immediately
    |                                      4. Validate with ffprobe
    v
[Phase 4: Post-Production] -----------> assembled timeline + music + color grading + audio mix
    |
    v
[Phase 5: QA & Export] ---------------> final.mp4 (1920x1080, H.264)
```

---

## Context Recovery Protocol

**Before doing ANY work, check if `project/PROGRESS.md` exists:**
- If YES: Read it, determine current phase, resume from first unchecked item
- If NO: This is a new project, start from Phase 1

This protocol is mandatory. Never restart a project that has existing progress.

---

## Quick Start

When the user provides a movie concept:

1. Create project directory: `./short-movies/{slug}/`
2. Initialize PROGRESS.md with all phases and checkpoints
3. Ask the user 3 creative questions (or derive from prompt):
   - Genre and tone (drama, comedy, thriller, sci-fi, horror, romance)
   - Visual style (cinematic realism, stylized, anime, documentary)
   - Duration target (1-2 min, 2-3 min, 3-5 min, 5-10 min, 10-15 min, 15-25 min)
4. Run Phase 0 environment check
5. Begin Phase 1

---

## Phase 1: Story Development

### CRITICAL: Single-Agent Screenplay Writing

**NEVER split screenplay writing across multiple agents.** Investigation found that splitting a 20-scene screenplay across 3 independent writers caused:
- Narrative discontinuity between acts
- Character personality drift (same character acts differently between acts)
- Plot holes at act boundaries
- Inconsistent dialogue style
- Contradictory scene descriptions

**One agent writes the ENTIRE screenplay**, regardless of film length. For long films (10+ min), the single agent should write in stages (outline -> act-by-act expansion) but maintain the full context throughout.

### Screenplay Structure

Write a screenplay with this structure. **Note the `character_tag` and `style_tag` fields** -- these are used by the prompt template system in Phase 3:

```json
{
  "title": "Film Title",
  "genre": "drama",
  "duration_target": "8 minutes",
  "structure": "3-act",
  "logline": "One sentence summary",
  "theme": "Core thematic statement",
  "characters": [
    {
      "name": "Character Name",
      "id": "character_id",
      "physical": {
        "age": "early 40s",
        "hair": "short dark hair greying at temples",
        "eyes": "intense brown eyes",
        "build": "tall and lean",
        "skin": "fair complexion",
        "distinguishing": "sharp jawline, subtle stubble"
      },
      "wardrobe": "dark navy suit, no tie, white dress shirt slightly unbuttoned",
      "voice_description": "deep, measured baritone with slight rasp, speaks deliberately",
      "personality": "obsessive, brilliant, increasingly desperate",
      "arc": "from determined scientist to man consumed by his own invention"
    }
  ],
  "scenes": [
    {
      "id": 1,
      "act": 1,
      "location": "INT. OFFICE - NIGHT",
      "time_of_day": "night",
      "description": "Scene description",
      "emotional_beat": "tension rising",
      "duration_seconds": 45,
      "shots": [
        {
          "id": "s01-sh01",
          "type": "wide",
          "visual_prompt": "SHOT-SPECIFIC VISUAL DESCRIPTION (character tags and style tags are AUTO-APPENDED -- do NOT include full character descriptions here, just reference by name and describe the action/composition)",
          "characters_present": ["character_id"],
          "dialogue": "Character Name: Line of dialogue",
          "voice_prompt": "deep measured baritone with slight rasp, says deliberately: 'DIALOGUE TEXT'",
          "action": "What happens in the shot",
          "camera": "slow dolly in",
          "lighting": "desaturated cool blue from monitors",
          "duration_seconds": 6
        }
      ],
      "music_mood": "tense, minimal piano",
      "sfx": ["keyboard typing", "clock ticking"]
    }
  ]
}
```

**Scene count guidelines:**
- 1-2 min film: 3-5 scenes, 8-12 shots
- 2-3 min film: 5-8 scenes, 12-20 shots
- 3-5 min film: 8-12 scenes, 20-30 shots
- 5-10 min film: 15-25 scenes, 40-75 shots (use 3-act structure)
- 10-15 min film: 25-40 scenes, 75-120 shots (use 3-act structure with subplots)
- 15-25 min film: 40-65 scenes, 120-200 shots (use 5-act structure)

Save as `project/screenplay.json`. Present to user for approval before continuing.

---

## Phase 2: Pre-Production

### 2.1 Character Bible

For each character, generate hero reference images using the factorized approach:

```bash
# Stage 1: Rewrite character description for image generation
python3 ~/.claude/skills/factorized-video-gen/scripts/rewrite_prompt.py \
  "CHARACTER_FULL_PHYSICAL_DESCRIPTION + WARDROBE, photorealistic portrait, studio lighting" \
  --style photorealistic --output project/characters/CHAR_NAME_caption.txt

# Stage 2: Generate MULTIPLE hero angles
for angle in "front-facing portrait" "three-quarter view" "profile view"; do
  python3 ~/.claude/skills/factorized-video-gen/scripts/generate_anchor.py \
    "$(cat project/characters/CHAR_NAME_caption.txt), ${angle}" \
    --model google/gemini-3-pro-image-preview --enhance \
    --output project/characters/CHAR_NAME_hero_${angle// /-}.png
done
```

Save in `project/character-bible.json`:
```json
{
  "characters": [
    {
      "id": "daniel_cole",
      "name": "Daniel Cole",
      "full_description": "A man in his early 40s with short dark hair greying at the temples, sharp jawline, intense brown eyes, subtle stubble, tall lean build, wearing a dark navy suit jacket with no tie over a white dress shirt slightly unbuttoned",
      "voice_description": "deep, measured baritone with slight rasp, speaks deliberately",
      "hero_images": {
        "front": "characters/daniel_cole_hero_front-facing-portrait.png",
        "three_quarter": "characters/daniel_cole_hero_three-quarter-view.png",
        "profile": "characters/daniel_cole_hero_profile-view.png"
      },
      "prompt_tag": "a man in his early 40s with short dark hair greying at the temples, sharp jawline, intense brown eyes, subtle stubble, tall lean build, wearing a dark navy suit jacket with no tie over a white dress shirt slightly unbuttoned"
    }
  ]
}
```

**The `prompt_tag` is the EXACT text appended to every shot prompt containing this character. It NEVER changes. It includes ALL physical attributes and wardrobe.**

### 2.2 Style Bible

Create `project/style-bible.json` that locks the visual aesthetic across ALL shots:

```json
{
  "style_tag": "desaturated cool color palette, IMAX-scale composition, subtle film grain, practical lighting, cinematic depth of field, 2.39:1 framing within 16:9",
  "color_palette": "desaturated cool tones, blue-grey shadows, muted highlights",
  "lighting_default": "practical lighting sources, motivated light, no flat studio lighting",
  "composition": "IMAX-scale wide compositions, deep focus, geometric framing",
  "texture": "subtle film grain, organic texture, not digital-clean",
  "director_reference": "Christopher Nolan / Roger Deakins inspired"
}
```

**The `style_tag` is appended to EVERY shot prompt, no exceptions. Investigation found only 68% of shots included style guidance when left to individual prompts -- this template ensures 100%.**

### 2.3 Prompt Template System

The prompt template system ensures 100% attribute inclusion. Every shot prompt is constructed from:

```
FINAL_PROMPT = SHOT_VISUAL_PROMPT + CHARACTER_PROMPT_TAGS + STYLE_TAG + VOICE_PROMPT
```

Build a script or function that assembles prompts:

```python
import json

def build_shot_prompt(shot, screenplay, char_bible, style_bible):
    """Build complete shot prompt with 100% character and style inclusion."""
    parts = []

    # 1. Shot-specific visual description
    parts.append(shot['visual_prompt'])

    # 2. FULL character descriptions for ALL characters in this shot
    for char_id in shot.get('characters_present', []):
        char = next(c for c in char_bible['characters'] if c['id'] == char_id)
        parts.append(char['prompt_tag'])

    # 3. Style tag (ALWAYS included)
    parts.append(style_bible['style_tag'])

    # 4. Voice/dialogue prompt (if dialogue present)
    if shot.get('voice_prompt'):
        parts.append(shot['voice_prompt'])

    return '. '.join(parts)
```

**This is the single most important fix.** Investigation found 25-45% of shots were missing key character attributes. The template system makes missing attributes impossible.

---

## Phase 3: Production

### 3.0 Pre-Flight Check

Before generating ANY video clips:

```bash
# Verify ffmpeg is still installed
which ffmpeg > /dev/null 2>&1 || (echo "REINSTALLING FFMPEG" && sudo apt-get install -y ffmpeg)

# Verify hero images exist
for img in project/characters/*_hero_*.png; do
  [ -f "$img" ] && echo "OK: $img" || echo "MISSING: $img"
done

# Verify character bible and style bible exist
[ -f project/character-bible.json ] && echo "Character bible: OK" || echo "MISSING character-bible.json"
[ -f project/style-bible.json ] && echo "Style bible: OK" || echo "MISSING style-bible.json"
```

### 3.1 Video Clips (Factorized Pipeline - MANDATORY for character shots)

**For EVERY shot containing a named character, use the factorized pipeline:**

```bash
# Step 1: Select appropriate hero image angle
# front-facing: for close-ups, medium shots facing camera
# three-quarter: for over-shoulder, conversation shots
# profile: for side-view, walking shots

HERO_IMAGE="project/characters/CHAR_NAME_hero_front-facing-portrait.png"

# Step 2: Generate anchor frame from hero image
# The anchor frame places the character in the shot's specific context
# while maintaining their appearance from the hero image
python3 ~/.claude/skills/factorized-video-gen/scripts/generate_anchor.py \
  "ASSEMBLED_SHOT_PROMPT_FROM_TEMPLATE" \
  --model google/gemini-3-pro-image-preview \
  --output project/assets/anchors/SHOT_ID-anchor.png

# Step 3: Generate video from anchor frame
python3 ~/.claude/skills/factorized-video-gen/scripts/generate_video_from_anchor.py \
  --anchor project/assets/anchors/SHOT_ID-anchor.png \
  --prompt "SHOT_ACTION_AND_CAMERA_MOVEMENT, VOICE_PROMPT" \
  --model google/veo-3.1-generate-preview \
  --duration 6 --aspect-ratio 16:9 \
  --output project/assets/video/SHOT_ID.mp4

# Step 4: IMMEDIATELY normalize
ffmpeg -y -i project/assets/video/SHOT_ID.mp4 \
  -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30" \
  -c:v libx264 -crf 20 -preset fast \
  -c:a aac -b:a 192k -ar 48000 \
  project/assets/normalized/SHOT_ID.mp4

# Step 5: IMMEDIATELY validate
python3 -c "
import subprocess, sys
r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=noprint_wrappers=1:nokey=1', 'project/assets/normalized/SHOT_ID.mp4'],
  capture_output=True, text=True)
dur = float(r.stdout.strip()) if r.stdout.strip() else 0
if dur < 1:
    print('CORRUPT: SHOT_ID.mp4 -- duration={}'.format(dur))
    sys.exit(1)
else:
    print('VALID: SHOT_ID.mp4 -- duration={:.1f}s'.format(dur))
"
```

**For shots WITHOUT named characters (establishing shots, title cards, abstract visuals):**

```bash
# Pure text-to-video is acceptable for non-character shots
node ~/.claude/skills/generate-video/scripts/generate_video_sdk.js \
  "ASSEMBLED_SHOT_PROMPT_WITH_STYLE_TAG" \
  --model google/veo-3.1-generate-preview --duration 6 \
  --output project/assets/video/SHOT_ID.mp4

# IMMEDIATELY normalize and validate (same as above)
```

### Alternative: Full factorized pipeline in one command

For simpler workflows, use the all-in-one factorized script:

```bash
python3 ~/.claude/skills/factorized-video-gen/scripts/factorized_generate.py \
  --prompt "ASSEMBLED_SHOT_PROMPT" \
  --skip-anchor --anchor-path project/characters/CHAR_NAME_hero_front-facing-portrait.png \
  --video-model google/veo-3.1-generate-preview \
  --duration 6 --aspect-ratio 16:9 \
  --save-intermediate --work-dir project/assets/work/SHOT_ID \
  --output project/assets/video/SHOT_ID.mp4
```

### 3.2 Model Selection by Shot Type

| Shot Type | Primary Model | Fallback |
|-----------|--------------|----------|
| Dialogue close-up | `google/veo-3.1-generate-preview` | `openai/sora-2` |
| Action/movement | `openai/sora-2` | `google/veo-3.1-generate-preview` |
| Landscape/establishing | `google/veo-3.1-generate-preview` | `openai/sora-2` |

If a model fails, automatically try the fallback.

### 3.3 Audio Strategy: Native Audio from Video Models

**Primary approach: Use native audio from Veo 3.1.**

Veo 3.1 generates dialogue, SFX, and ambience as part of video generation. To get good native audio:

1. **Include dialogue text in the video prompt:**
   ```
   "A man with a deep measured baritone says deliberately: 'The device is working. I can see thirty seconds into the past.'"
   ```

2. **Include voice description for EVERY character in EVERY shot with dialogue:**
   ```
   "deep, measured baritone with slight rasp"  -- same description in every prompt for Daniel
   "clear, warm mezzo-soprano, confident tone"  -- same description in every prompt for Elena
   ```

3. **Include ambient sound cues:**
   ```
   "In a quiet laboratory with humming equipment and soft keyboard clicks..."
   ```

4. **Reuse EXACT SAME voice description verbatim** across all shots for the same character. Store it in the character bible and include it via the prompt template.

**When to use separate TTS instead (Approach B):**
- If the user explicitly requests it
- If native audio quality is unacceptable after generation
- For films >10 min where voice consistency is critical

### 3.4 Parallel Video Generation Strategy

For films with many shots, generate videos in parallel using multiple agents. But follow these rules:

**Agent spawn rules:**
- Use `model: "opus"` for ALL agents
- Each agent generates a BATCH of shots (8-12 shots per agent)
- Each agent has access to the SAME character-bible.json and style-bible.json
- Each agent uses the SAME prompt template function
- Each agent normalizes and validates EACH clip immediately after generation
- Spawn a monitor agent that checks progress every 2 minutes

**Batch assignment example for 80 shots:**
```
Agent A: shots s01-sh01 through s05-sh04 (Act 1, ~20 shots)
Agent B: shots s06-sh01 through s12-sh03 (Act 2a, ~20 shots)
Agent C: shots s13-sh01 through s17-sh04 (Act 2b, ~20 shots)
Agent D: shots s18-sh01 through s20-sh04 (Act 3, ~20 shots)
```

**Monitor agent responsibilities:**
- Check `project/assets/normalized/` every 2 minutes for new files
- Track completion count vs total
- If any agent has produced 0 new files in 5 minutes, alert the team lead
- Validate each new normalized file with ffprobe
- Report progress percentage

**Rescue protocol:**
If an agent stalls:
1. Check what shots it was assigned
2. Identify which shots are missing from `project/assets/normalized/`
3. Spawn a new rescue agent for ONLY the missing shots
4. Do not regenerate shots that already exist

### 3.5 Music

Use the best available music tool:

```bash
# === OPTION 1: Generate music with Veo 3.1 native audio ===
# Generate a "music-only" video and extract audio
node ~/.claude/skills/generate-video/scripts/generate_video_sdk.js \
  "Black screen with GENRE_STYLE cinematic underscore music, MOOD_DESCRIPTION, BPM tempo, no dialogue, no sound effects, music only" \
  --model google/veo-3.1-generate-preview --duration 8 \
  --output project/assets/audio/music/track-raw.mp4
ffmpeg -y -i project/assets/audio/music/track-raw.mp4 -vn -acodec pcm_s16le \
  project/assets/audio/music/track.wav

# === OPTION 2: Diffrythm via infsh (needs infsh login) ===
infsh app run infsh/diffrythm --input '{
  "prompt": "SCENE_MUSIC_MOOD, cinematic underscore, GENRE style"
}'

# === OPTION 3: fal.ai MiniMax Music v2 (needs FAL_KEY) ===
curl -X POST "https://fal.run/fal-ai/minimax-music/v2" \
  -H "Authorization: Key $FAL_KEY" -H "Content-Type: application/json" \
  -d '{"prompt":"SCENE_MUSIC_MOOD, cinematic underscore"}'
```

Generate ONE continuous music track per act (or one for the entire film if <5 min). Music is the strongest tool for making many clips feel unified.

### 3.6 Sound Effects (Optional)

```bash
# ElevenLabs SFX (needs ELEVENLABS_API_KEY)
python3 -c "
from elevenlabs.client import ElevenLabs
client = ElevenLabs()
result = client.text_to_sound_effects.convert(
    text='SFX_DESCRIPTION', duration_seconds=5, prompt_influence=0.3)
with open('project/assets/audio/sfx/EFFECT_NAME.mp3', 'wb') as f:
    for chunk in result: f.write(chunk)
"
```

SFX is optional. Native audio from Veo 3.1 often includes appropriate sound effects already.

---

## Phase 4: Post-Production

### 4.0 Pre-Flight Check

```bash
# Verify ffmpeg
which ffmpeg > /dev/null 2>&1 || (echo "REINSTALLING FFMPEG" && sudo apt-get install -y ffmpeg)

# Count and validate all normalized clips
echo "=== CLIP INVENTORY ==="
TOTAL=$(ls project/assets/normalized/*.mp4 2>/dev/null | wc -l)
echo "Total normalized clips: $TOTAL"

# Validate every clip
CORRUPT=0
for f in project/assets/normalized/*.mp4; do
  DUR=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$f" 2>/dev/null)
  if [ -z "$DUR" ] || [ "$(echo "$DUR < 1" | bc -l)" -eq 1 ]; then
    echo "CORRUPT: $f"
    CORRUPT=$((CORRUPT + 1))
  fi
done
echo "Corrupt clips: $CORRUPT"
[ "$CORRUPT" -gt 0 ] && echo "FIX CORRUPT CLIPS BEFORE PROCEEDING" && exit 1
```

### 4.1 Assembly

Clips should already be normalized (1920x1080, 30fps) from Phase 3. Assemble:

```bash
# Create concat file in screenplay order
python3 -c "
import json, os
with open('project/screenplay.json') as f:
    sp = json.load(f)
lines = []
for scene in sp['scenes']:
    for shot in scene['shots']:
        path = f\"project/assets/normalized/{shot['id']}.mp4\"
        if os.path.exists(path):
            lines.append(f\"file '{os.path.abspath(path)}'\")
        else:
            print(f'WARNING: Missing {path}')
with open('project/concat-list.txt', 'w') as f:
    f.write('\n'.join(lines))
print(f'Concat list: {len(lines)} clips')
"

# Concatenate
ffmpeg -y -f concat -safe 0 -i project/concat-list.txt -c copy project/rough-cut.mp4

# Verify duration
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 project/rough-cut.mp4
```

### 4.2 Audio Mix (Native Audio + Music)

For native audio approach (default):

```bash
# Get rough cut duration
DURATION=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 project/rough-cut.mp4)

ffmpeg -y -i project/rough-cut.mp4 \
  -i project/assets/audio/music/underscore.wav \
  -filter_complex "
    [0:a]volume=1.0[native];
    [1:a]atrim=0:${DURATION},volume=0.15[music];
    [native][music]amix=inputs=2:duration=shortest[mixed];
    [mixed]loudnorm=I=-16:TP=-1.5:LRA=11[final_audio]
  " \
  -map 0:v -map "[final_audio]" \
  -c:v copy -c:a aac -b:a 192k \
  project/mixed-cut.mp4
```

**Audio level targets:**
- Native dialogue: -12 to -6 dB (primary)
- Music underscore: -18 to -12 dB (bed)
- Master: -16 LUFS integrated (broadcast standard)

### 4.3 Color Grading

Apply color grade matching the style bible:

```bash
# Example: Nolan-style desaturated cool palette
ffmpeg -y -i project/mixed-cut.mp4 \
  -vf "eq=contrast=1.1:brightness=0.02:saturation=0.85,curves=r='0/0 0.25/0.28 0.5/0.55 1/1':g='0/0 0.5/0.5 1/1':b='0/0 0.5/0.45 1/0.9'" \
  -c:v libx264 -crf 18 -preset medium \
  -c:a copy \
  project/graded-cut.mp4
```

**Color grade presets by style:**

| Style | FFmpeg Filter |
|-------|--------------|
| Nolan (desaturated cool) | `eq=contrast=1.1:brightness=0.02:saturation=0.85,curves=r='0/0 0.25/0.28 0.5/0.55 1/1':g='0/0 0.5/0.5 1/1':b='0/0 0.5/0.45 1/0.9'` |
| Warm cinematic | `eq=contrast=1.1:brightness=0.02:saturation=0.9,curves=r='0/0 0.25/0.28 0.5/0.55 1/1':g='0/0 0.5/0.5 1/1':b='0/0 0.5/0.45 1/0.9'` |
| High contrast noir | `eq=contrast=1.3:brightness=-0.03:saturation=0.4` |
| Pastel/dreamy | `eq=contrast=0.9:brightness=0.05:saturation=0.7` |

---

## Phase 5: QA & Export

### 5.1 Quality Checks

```bash
# Duration check
echo "Duration:" && ffprobe -v error -show_entries format=duration \
  -of default=noprint_wrappers=1:nokey=1 project/graded-cut.mp4

# Resolution check
echo "Resolution:" && ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height -of csv=p=0 project/graded-cut.mp4

# Audio check
echo "Audio:" && ffprobe -v error -select_streams a:0 \
  -show_entries stream=codec_name,sample_rate,channels -of csv=p=0 project/graded-cut.mp4

# File size
ls -lh project/graded-cut.mp4
```

### 5.2 Final Export

```bash
ffmpeg -y -i project/graded-cut.mp4 \
  -c:v libx264 -preset slow -crf 18 \
  -c:a aac -b:a 192k \
  -movflags +faststart \
  project/output/final.mp4

# Copy to outputs directory for user access
cp project/output/final.mp4 outputs/$(basename project)-final.mp4
```

### 5.3 Present to User

Show the user:
1. Final video file path
2. Duration and resolution
3. Scene-by-scene breakdown
4. Character consistency assessment (hero image vs generated frames)
5. Any scenes that could be improved

---

## Progress Tracking

Maintain `project/PROGRESS.md` with this template:

```markdown
# Film: {TITLE}

**Duration Target:** {DURATION} | **Structure:** {simple/3-act/5-act}
**Style:** {DIRECTOR_REFERENCE} ({STYLE_SUMMARY})

## Available Tools
- Video: AI Gateway (Veo 3.1, Sora 2, Seedance) [YES/NO]
- Image: AI Gateway (Gemini 3 Pro) [YES/NO]
- Factorized Pipeline: [YES/NO]
- Music: [tool] [YES/NO]
- SFX: [tool] [YES/NO]

## Audio Strategy
- Approach: Native Audio from Veo 3.1
- Dialogue: Embedded in video prompts with voice descriptions
- Music: [tool] added in post-production

## Current State
- Phase: {1-5}
- Step: {current step}
- Last Updated: {timestamp}

## Phase 1: Story Development
- [ ] User requirements gathered
- [ ] Screenplay written (SINGLE AGENT)
- [ ] User approved screenplay

## Phase 2: Pre-Production
- [ ] Character hero images generated (multiple angles)
- [ ] Character bible created with prompt_tags
- [ ] Style bible created with style_tag

## Phase 3: Production
- [ ] Video clips generated + normalized + validated (0/N)
- [ ] Native audio verified per clip
- [ ] Music generated

## Phase 4: Post-Production
- [ ] Full timeline assembled
- [ ] Audio mixed (native + music)
- [ ] Color graded

## Phase 5: QA & Export
- [ ] Quality checks passed
- [ ] Final export rendered
- [ ] Presented to user

## Shot Tracking
| Shot ID | Anchor | Video | Normalized | Validated | Notes |
|---------|--------|-------|------------|-----------|-------|
| s01-sh01 | [ ] | [ ] | [ ] | [ ] | |

## Decisions Log
- {decision}: {rationale}
```

Update PROGRESS.md after EVERY completed shot. This is non-negotiable.

---

## Project Directory Structure

```
short-movies/{film-slug}/
├── PROGRESS.md
├── screenplay.json
├── character-bible.json
├── style-bible.json                    ← NEW: locked visual style
├── characters/
│   ├── character-name_hero_front-facing-portrait.png
│   ├── character-name_hero_three-quarter-view.png
│   └── character-name_hero_profile-view.png
├── assets/
│   ├── anchors/                        ← NEW: anchor frames per shot
│   │   ├── s01-sh01-anchor.png
│   │   └── ...
│   ├── video/
│   │   ├── s01-sh01.mp4
│   │   └── ...
│   ├── normalized/
│   │   ├── s01-sh01.mp4
│   │   └── ...
│   └── audio/
│       ├── music/
│       └── sfx/
├── concat-list.txt
├── rough-cut.mp4
├── mixed-cut.mp4
├── graded-cut.mp4
└── output/
    └── final.mp4
```

---

## Long-Form Production Strategy (10-25 min films)

### Act-Based Structure

For 10+ minute films, organize scenes into acts within `screenplay.json`:

```json
{
  "structure": "5-act",
  "acts": [
    { "act": 1, "name": "Setup", "percentage": "10-15%", "scenes": [1,2,3,4] },
    { "act": 2, "name": "Rising Action", "percentage": "25-30%", "scenes": [5,6,7,8,9,10,11] },
    { "act": 3, "name": "Midpoint", "percentage": "15-20%", "scenes": [12,13,14,15,16] },
    { "act": 4, "name": "Escalation", "percentage": "25-30%", "scenes": [17,18,19,20,21,22,23] },
    { "act": 5, "name": "Climax & Resolution", "percentage": "10-15%", "scenes": [24,25,26,27] }
  ]
}
```

**Structure selection:**
- 1-5 min: No explicit acts needed
- 5-10 min: 3-act structure (25% / 50% / 25%)
- 10-25 min: 5-act structure (as above)

**REMINDER: Even for 5-act structures, ONE agent writes the entire screenplay.**

### Batch Processing for 75+ Shots

Process in batches by act, with parallel agents per batch:

1. **Batch by act**: All shots in Act 1 before Act 2
2. **Parallel within batch**: 4 agents generating simultaneously
3. **Normalize-on-generate**: Each agent normalizes + validates each clip immediately
4. **Checkpoint**: PROGRESS.md updated per-shot
5. **Verify before next batch**: Spot-check 2-3 clips per batch

### Music for Long Films

- **Main theme**: Generate once, create variations
- **Per-act underscore**: Generate distinct mood per act
- **Transition cues**: 3-5 second stingers between acts
- Use Veo 3.1 native audio generation or Diffrythm/fal.ai if available

### Session Continuity

Long productions may span multiple sessions. PROGRESS.md is the single source of truth:
- Track completion at **individual shot level**
- Record exact model and prompt used for each asset
- On resume: read PROGRESS.md, skip completed items
- Never regenerate existing valid assets unless explicitly requested

---

## Agent Architecture Recommendations

### For films 1-5 min (8-30 shots)

```
Main Agent
  └─ Does everything sequentially (screenplay, hero images, video gen, assembly)
```

No need for multiple agents. One agent can handle 30 shots without stalling.

### For films 5-10 min (30-75 shots)

```
Main Agent (coordinator)
  ├─ Screenplay Agent (1 agent, opus, writes full screenplay)
  ├─ Video Agent A (opus, Act 1 shots)
  ├─ Video Agent B (opus, Act 2 shots)
  ├─ Video Agent C (opus, Act 3 shots)
  └─ Music Agent (opus, generates all music tracks)
```

### For films 10-25 min (75-200 shots)

```
Main Agent (coordinator)
  ├─ Screenplay Agent (1 agent, opus, writes full screenplay)
  ├─ Video Agents (4-6 agents, opus, batched by act)
  ├─ Monitor Agent (opus, checks progress, spawns rescue agents)
  ├─ Music Agent (opus, per-act underscore)
  └─ Editor Agent (opus, assembly + audio mix + color grade)
```

### Monitor Agent Protocol

The monitor agent runs a continuous check loop:

```
Every 2 minutes:
  1. Count files in assets/normalized/
  2. Compare to expected total
  3. Validate newest files with ffprobe
  4. If any agent produced 0 new files in 5 min → alert team lead
  5. Report: "Progress: X/Y clips (Z%). Agent A: N new, Agent B: M new"
```

### Rescue Protocol

When a video generation agent stalls or fails:

1. Do NOT restart the entire batch
2. Identify exactly which shots are missing from `assets/normalized/`
3. Spawn a new rescue agent for ONLY the missing shots
4. The rescue agent uses the same character-bible.json, style-bible.json, and prompt templates
5. Each rescue agent handles 5-10 missing shots maximum

---

## Troubleshooting

### FFmpeg keeps disappearing
**Root cause:** Other processes or system updates may remove ffmpeg.
**Fix:** Add dependency check at the start of every phase. Use `which ffmpeg || sudo apt-get install -y ffmpeg` as a one-liner guard.

### Agent stalls / produces nothing
**Root cause:** Agent generating conversational responses instead of executing commands.
**Fix:** Agent prompts must be explicit: "Execute these commands. Do not explain. Do not ask questions. Generate the files."

### Character looks different across shots
**Root cause:** Pure text-to-video without anchor images.
**Fix:** ALWAYS use factorized pipeline. ALWAYS include full character prompt_tag. NEVER abbreviate character descriptions.

### Corrupt normalized clips
**Root cause:** Normalization ran when ffmpeg was missing, or source clip was corrupt.
**Fix:** Validate EVERY clip immediately after normalization with ffprobe. Re-normalize any clip with duration < 1 second.

### Narrative discontinuity between acts
**Root cause:** Multiple independent agents writing different parts of the screenplay.
**Fix:** ONE agent writes the ENTIRE screenplay. No exceptions.

### Audio sounds different between clips
**Root cause:** Each Veo 3.1 call generates independent audio.
**Fix:** Include IDENTICAL voice descriptions in every prompt for the same character. Add music underscore in post-production to unify audio.

### Shots appear in wrong order
**Root cause:** Concat list not sorted by screenplay order.
**Fix:** Generate concat list from screenplay.json scene/shot order, not filesystem order.

---

## Reference Documents

Load these as needed during each phase:

- **Screenplay structure**: See [references/screenplay-guide.md](references/screenplay-guide.md)
- **Cinematic techniques**: See [references/cinematic-techniques.md](references/cinematic-techniques.md)
- **Character consistency**: See [references/character-consistency.md](references/character-consistency.md)
- **Audio design**: See [references/audio-design.md](references/audio-design.md)
- **Genre conventions**: See [references/genre-presets.md](references/genre-presets.md)

---

## Summary of v2 Changes

| Problem (v1) | Root Cause | Fix (v2) |
|---------------|-----------|----------|
| Character drift (52-75% consistency) | Pure text-to-video, no anchor images | MANDATORY factorized pipeline for all character shots |
| Missing attributes in 25-45% of prompts | Manual prompt writing, no templates | Prompt template system with character prompt_tag and style_tag |
| Style inconsistency (32% shots missing style) | No style bible, manual style inclusion | style-bible.json with style_tag appended to 100% of prompts |
| Narrative discontinuity | 3 independent screenplay writers | Single agent writes entire screenplay |
| FFmpeg disappearing mid-session | Environment instability | Dependency health check before every phase |
| 49/81 corrupt normalized clips | Batch normalization after ffmpeg removed | Normalize-on-generate + immediate ffprobe validation |
| Agents stalling for hours | No monitoring, no auto-restart | Monitor agent + rescue protocol |
| 8-20 hours for 82 shots | Agent stalls, manual restarts, conversational loops | Explicit agent prompts, parallel batches, health checks |
| Wrong shot order in final film | Filesystem sort instead of screenplay order | Concat list generated from screenplay.json |
| No hero image angles | Single front-facing hero only | Generate front, 3/4, and profile hero images |
