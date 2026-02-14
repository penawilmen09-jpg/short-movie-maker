# Audio Design for AI Short Films

## Audio Stems Architecture

A professional film uses separate audio tracks (stems) that are mixed together:

1. **Dialogue** (DX): Character speech and narration
2. **Music** (MX): Underscore and featured music
3. **Sound Effects** (SFX): Environmental and action sounds
4. **Ambience** (AMB): Background environmental audio

## Level Targets

| Stem | Target Level | Peak | Role |
|------|-------------|------|------|
| Dialogue | -12 to -6 dB | -3 dB | Primary, always audible |
| Music | -18 to -12 dB | -6 dB | Supports mood, never competes |
| SFX | Contextual | -6 dB | Punctuates action |
| Ambience | -24 to -18 dB | -12 dB | Fills silence |
| Master | -16 LUFS | -1.5 dB TP | Broadcast standard |

## Music Design by Scene Function

| Scene Function | Music Style | Volume | Notes |
|---------------|-------------|--------|-------|
| Opening/Titles | Featured theme | High | Establish tone |
| Dialogue scene | Minimal underscore | Low | Don't compete with speech |
| Action sequence | Driving rhythm | Medium-high | Match energy |
| Emotional moment | Solo instrument | Medium | Support emotion |
| Tension build | Dissonant drones | Low-medium | Subtle escalation |
| Climax | Full orchestration | High | Maximum impact |
| Resolution | Theme reprise | Medium | Emotional callback |
| Credits | Full theme | High | Satisfying close |

## Music Prompt Templates by Genre

### Drama
```
Cinematic orchestral underscore, emotional strings,
solo piano melody, [MOOD] atmosphere,
80-90 BPM, film score style
```

### Thriller
```
Tense atmospheric soundtrack, low drones,
staccato strings, building tension,
dark cinematic, 100-120 BPM
```

### Comedy
```
Light playful music, pizzicato strings,
quirky woodwinds, upbeat feel,
120-140 BPM, comedy score
```

### Sci-Fi
```
Atmospheric electronic soundtrack, synth pads,
ethereal textures, futuristic feel,
ambient cinematic, 90-110 BPM
```

### Horror
```
Dark ambient horror soundtrack, dissonant tones,
creeping tension, sudden stingers,
unsettling atmosphere, 60-80 BPM
```

### Romance
```
Warm romantic score, gentle piano,
soft strings, intimate feel,
tender melody, 70-90 BPM
```

## Sound Effects Categories

### Environmental
- Room tone, wind, rain, traffic, nature sounds
- Generate with: ElevenLabs SFX or AudioGen

### Foley
- Footsteps, door sounds, object handling
- Generate with: `infsh/hunyuanvideo-foley` from video

### Action
- Impacts, crashes, explosions, whooshes
- Generate with: ElevenLabs SFX

### UI/Transitions
- Whooshes, risers, hits for scene transitions
- Generate with: ElevenLabs SFX

## FFmpeg Audio Mixing Commands

### Basic 3-Stem Mix
```bash
ffmpeg -i video.mp4 -i music.mp3 -i sfx.mp3 \
  -filter_complex "
    [0:a]volume=1.0[dx];
    [1:a]volume=0.15[mx];
    [2:a]volume=0.4[sx];
    [dx][mx][sx]amix=inputs=3:duration=longest[mixed];
    [mixed]loudnorm=I=-16:TP=-1.5:LRA=11[out]
  " \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k output.mp4
```

### Music Ducking (Lower music during dialogue)
```bash
ffmpeg -i video.mp4 -i music.mp3 \
  -filter_complex "
    [0:a]asplit=2[dx][sc];
    [sc]agate=threshold=0.01:ratio=4:attack=50:release=500[gate];
    [1:a][gate]sidechaincompress=threshold=0.02:ratio=6:attack=200:release=1000[ducked];
    [dx][ducked]amix=inputs=2:duration=longest[out]
  " \
  -map 0:v -map "[out]" -c:v copy -c:a aac output.mp4
```

### Fade In/Out Audio
```bash
# Fade in first 2 seconds
ffmpeg -i input.mp3 -af "afade=t=in:d=2" output.mp3

# Fade out last 3 seconds
ffmpeg -i input.mp3 -af "afade=t=out:st=DURATION_MINUS_3:d=3" output.mp3
```

### Normalize Audio
```bash
# EBU R128 loudness normalization
ffmpeg -i input.mp3 -af loudnorm=I=-16:TP=-1.5:LRA=11 output.mp3
```

## TTS Voice Direction

### Emotional Guidance
- Natural narration: stability 0.75, style 0.0
- Conversational: stability 0.5, style 0.3
- Dramatic: stability 0.3, style 0.6
- Calm/soothing: stability 0.85, style 0.0

### Pacing Control
- Normal pace: speed 1.0
- Slow dramatic: speed 0.85
- Fast energy: speed 1.15
- Audiobook: speed 0.9

### Dialogue Formatting
```
Character dialogue with natural pacing.
Use periods for pauses.
Commas, for brief hesitations.
Ellipsis... for trailing off.
Dashes -- for interrupted speech.
ALL CAPS for emphasis on a word.
```
