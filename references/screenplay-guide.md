# Screenplay Guide for AI Films (1-25 minutes)

## Choosing a Structure

| Film Length | Structure | Acts |
|-------------|-----------|------|
| 1-5 min | Simple 3-act | Setup / Confrontation / Resolution |
| 5-10 min | Full 3-act | Setup / Confrontation / Resolution (with turning points) |
| 10-25 min | 5-act | Setup / Rising Action / Midpoint / Complications / Climax & Resolution |

## Three-Act Structure (1-10 minute films)

### Act 1: Setup (20-25% of runtime)
- Establish the world, characters, and tone
- Present the inciting incident
- For a 3-minute film: ~40 seconds
- For a 10-minute film: ~2 minutes

### Act 2: Confrontation (50-60% of runtime)
- Rising tension and complications
- Character reveals and reversals
- For a 3-minute film: ~100 seconds
- For a 10-minute film: ~5-6 minutes

### Act 3: Resolution (20-25% of runtime)
- Climax and resolution
- Emotional payoff
- For a 3-minute film: ~40 seconds
- For a 10-minute film: ~2 minutes

## Five-Act Structure (10-25 minute films)

### Act 1: Setup / Exposition (10-15% of runtime)
- Introduce protagonist, world, and status quo
- Establish tone, visual style, and key relationships
- End with the inciting incident
- For a 20-minute film: ~2-3 minutes

### Act 2: Rising Action (25-30% of runtime)
- Protagonist responds to inciting incident
- Introduce subplots and supporting characters
- Escalating stakes and complications
- For a 20-minute film: ~5-6 minutes

### Act 3: Midpoint / Turning Point (15-20% of runtime)
- Major revelation or reversal
- Protagonist's approach fundamentally changes
- Often the "point of no return"
- For a 20-minute film: ~3-4 minutes

### Act 4: Complications / Escalation (25-30% of runtime)
- Consequences of midpoint decisions
- Antagonist forces intensify
- Subplots converge with main plot
- Protagonist faces greatest challenge
- For a 20-minute film: ~5-6 minutes

### Act 5: Climax & Resolution (10-15% of runtime)
- Final confrontation
- Resolution of main conflict and subplots
- Denouement and emotional landing
- For a 20-minute film: ~2-3 minutes

## Long-Form Screenplay Considerations

### Subplots (10+ minutes)
- Limit to 1-2 subplots maximum
- Each subplot should reflect or contrast with the main theme
- Subplots should intersect with the main plot by Act 4

### Character Arcs (10+ minutes)
- Protagonist needs a clear internal change (want vs. need)
- Supporting characters can have mini-arcs
- Show character growth through visual choices, not just dialogue

### Pacing for Longer Films
- Vary scene energy: follow intense scenes with quieter beats
- Use "breather" scenes for emotional processing
- Place mini-cliffhangers at act transitions to maintain engagement
- For 15+ min: consider a "false resolution" before the real climax

## Scene Types

| Type | Purpose | Typical Duration |
|------|---------|-----------------|
| Establishing | Set location/mood | 3-5s |
| Dialogue | Character interaction | 8-15s |
| Action | Physical movement | 5-10s |
| Montage | Time passage/emotion | 10-20s |
| Reaction | Character response | 3-5s |
| Transition | Scene bridge | 2-3s |

## Shot Duration Guidelines

- Wide/establishing: 3-5 seconds
- Medium shots: 4-6 seconds
- Close-ups: 2-4 seconds
- Extreme close-ups: 1-3 seconds
- Action sequences: 2-4 seconds per cut

**Rule of thumb:** Shorter shots = more energy. Longer shots = more contemplation.

## Dialogue Writing for TTS

Write dialogue that sounds natural when spoken by TTS:

- Use contractions ("don't" instead "do not")
- Keep sentences short (under 15 words)
- Avoid tongue twisters and alliteration
- Use punctuation for pacing: periods for full stops, ellipses for trailing off, dashes for interruptions
- Add "(pause)" or "(beat)" markers between emotional shifts
- Write phonetically when needed: "gonna" instead of "going to"

## Visual Prompt Writing

Each shot needs a detailed visual prompt. Include:

1. **Setting**: Location, time of day, weather
2. **Character**: Exact appearance from character bible
3. **Action**: What is happening in the shot
4. **Camera**: Movement and angle
5. **Mood**: Lighting and atmosphere
6. **Style**: Consistent with film's visual style

**Example:**
```
A woman in her 30s with dark curly hair and a blue jacket stands at a rain-soaked
bus stop at night. Neon signs reflect off wet pavement. She checks her phone, her
face illuminated by the screen's glow. Cinematic composition, shallow depth of
field, slow dolly towards her. Melancholic, neo-noir atmosphere.
```

## Pacing by Genre

| Genre | Avg Shot Duration | Scenes/Min | Dialogue Density |
|-------|------------------|------------|------------------|
| Drama | 5-8s | 2-3 | High |
| Thriller | 3-5s | 3-5 | Medium |
| Comedy | 3-6s | 3-4 | High |
| Sci-Fi | 4-7s | 2-3 | Medium |
| Horror | 4-8s (varies) | 2-4 | Low |
| Romance | 5-8s | 2-3 | High |
| Action | 2-4s | 4-6 | Low |

## Screenplay JSON Schema

Each scene must include:
- `id`: Sequential number
- `location`: INT/EXT, place, time of day
- `description`: What happens in the scene (2-3 sentences)
- `duration_seconds`: Target duration
- `shots`: Array of individual shots
- `music_mood`: Description for music generation
- `sfx`: Array of sound effect descriptions

Each shot must include:
- `type`: wide, medium, close-up, extreme-close-up, over-shoulder, pov
- `visual_prompt`: Detailed prompt for video generation (include character descriptions)
- `dialogue`: Any spoken lines (or null)
- `action`: Physical action description
- `camera`: Camera movement (static, dolly, pan, tilt, crane, handheld)
- `duration_seconds`: Shot duration

## Common Mistakes to Avoid

1. **Overly complex plots** - Keep it simple for 1-5 min; allow subplots for 10+ min
2. **Too many characters** - 2-3 for shorts (1-5 min), 4-6 for medium (5-15 min), up to 8 for long (15-25 min)
3. **Missing visual descriptions** - AI needs explicit detail
4. **Inconsistent character appearance** - Always reference character bible
5. **Unrealistic dialogue** - Write for spoken delivery, not reading
6. **No emotional arc** - Even shorts need beginning, middle, end
7. **Ignoring pacing** - Vary shot lengths for rhythm
