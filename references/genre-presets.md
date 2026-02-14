# Genre Presets for AI Short Films

## Drama

```json
{
  "genre": "drama",
  "pacing": "slow to medium",
  "avg_shot_duration": "5-8 seconds",
  "scenes_per_minute": 2.5,
  "color_palette": "earth tones, desaturated blues",
  "color_grading": "warm highlights, cool shadows",
  "lighting": "natural, motivated, low-key for emotional scenes",
  "camera_style": "steady, deliberate movements, long takes",
  "transition_style": "slow crossfades between scenes, cuts within scenes",
  "music_style": "orchestral underscore, solo piano, minimal",
  "music_bpm": "70-90",
  "dialogue_density": "high",
  "ffmpeg_color": "eq=contrast=1.05:brightness=0.01:saturation=0.85"
}
```

## Thriller

```json
{
  "genre": "thriller",
  "pacing": "builds from slow to fast",
  "avg_shot_duration": "3-5 seconds",
  "scenes_per_minute": 4,
  "color_palette": "cool blues, greens, high contrast",
  "color_grading": "desaturated, blue-teal shadows",
  "lighting": "low-key, harsh shadows, motivated sources",
  "camera_style": "handheld for tension, steady for control",
  "transition_style": "hard cuts, occasional smash cuts",
  "music_style": "tense drones, staccato strings, building rhythm",
  "music_bpm": "100-130",
  "dialogue_density": "medium",
  "ffmpeg_color": "eq=contrast=1.15:brightness=-0.02:saturation=0.75,colorbalance=rs=-0.1:bs=0.15"
}
```

## Comedy

```json
{
  "genre": "comedy",
  "pacing": "quick, rhythmic",
  "avg_shot_duration": "3-5 seconds",
  "scenes_per_minute": 3.5,
  "color_palette": "bright, warm, saturated",
  "color_grading": "warm, slightly over-saturated",
  "lighting": "high-key, even, bright",
  "camera_style": "static or simple pans, quick zooms for punchlines",
  "transition_style": "hard cuts, occasional whip pans",
  "music_style": "playful, upbeat, quirky instruments",
  "music_bpm": "120-150",
  "dialogue_density": "high",
  "ffmpeg_color": "eq=contrast=1.05:brightness=0.03:saturation=1.15"
}
```

## Sci-Fi

```json
{
  "genre": "sci-fi",
  "pacing": "deliberate, with punctuated action",
  "avg_shot_duration": "4-7 seconds",
  "scenes_per_minute": 3,
  "color_palette": "teals, blues, purples, chrome",
  "color_grading": "cool teal shadows, warm highlights",
  "lighting": "practical neon, volumetric, rim lighting",
  "camera_style": "smooth tracking, crane shots, steady",
  "transition_style": "dissolves, light flares, glitch effects",
  "music_style": "electronic, synth pads, atmospheric",
  "music_bpm": "90-110",
  "dialogue_density": "medium",
  "ffmpeg_color": "eq=contrast=1.1:saturation=0.9,colorbalance=rs=-0.1:gs=-0.05:bs=0.2"
}
```

## Horror

```json
{
  "genre": "horror",
  "pacing": "slow builds with sudden bursts",
  "avg_shot_duration": "4-8 seconds (varies wildly)",
  "scenes_per_minute": 2.5,
  "color_palette": "muted greens, deep reds, blacks",
  "color_grading": "desaturated, crushed blacks, green tint",
  "lighting": "extreme low-key, single source, deep shadows",
  "camera_style": "slow tracking, occasional POV, dutch angles",
  "transition_style": "slow fades, lingering dissolves",
  "music_style": "dissonant drones, creeping tension, sudden stingers",
  "music_bpm": "60-80",
  "dialogue_density": "low",
  "ffmpeg_color": "eq=contrast=1.2:brightness=-0.05:saturation=0.6,colorbalance=gs=0.1"
}
```

## Romance

```json
{
  "genre": "romance",
  "pacing": "gentle, flowing",
  "avg_shot_duration": "5-8 seconds",
  "scenes_per_minute": 2.5,
  "color_palette": "warm golds, soft pinks, creams",
  "color_grading": "warm overall, soft highlights, minimal shadows",
  "lighting": "golden hour, soft, diffused, backlit",
  "camera_style": "smooth dollies, slow pans, shallow DOF",
  "transition_style": "soft crossfades, light leaks",
  "music_style": "gentle piano, acoustic guitar, soft strings",
  "music_bpm": "70-90",
  "dialogue_density": "high",
  "ffmpeg_color": "eq=contrast=0.95:brightness=0.03:saturation=1.05,colorbalance=rs=0.1:gs=0.05"
}
```

## Action

```json
{
  "genre": "action",
  "pacing": "fast, relentless",
  "avg_shot_duration": "2-4 seconds",
  "scenes_per_minute": 5,
  "color_palette": "high contrast, oranges and teals",
  "color_grading": "crushed blacks, pumped contrast, orange-teal",
  "lighting": "dynamic, practical explosions, rim lighting",
  "camera_style": "handheld, fast tracking, dynamic angles",
  "transition_style": "smash cuts, impact frames",
  "music_style": "driving percussion, heavy bass, adrenaline",
  "music_bpm": "130-160",
  "dialogue_density": "low",
  "ffmpeg_color": "eq=contrast=1.2:brightness=0.0:saturation=1.1,colorbalance=rs=0.15:bs=-0.1"
}
```

## Using Presets

When the user selects a genre:
1. Load the preset for that genre
2. Apply `avg_shot_duration` and `scenes_per_minute` to screenplay planning
3. Use `music_style` and `music_bpm` in music generation prompts
4. Apply `ffmpeg_color` filter during post-production color grading
5. Use `lighting` and `camera_style` descriptions in video generation prompts
6. Follow `transition_style` during assembly
7. Match `dialogue_density` to screenplay structure
