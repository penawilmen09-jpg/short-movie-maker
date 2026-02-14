# Character Visual Consistency Guide

## Why Character Consistency Matters

Research shows that removing visual references causes character consistency scores to drop from 7.99 to 0.55 -- a catastrophic failure. Every shot must reference the character bible.

## Character Bible Structure

For each character, maintain:

```json
{
  "name": "Character Name",
  "hero_image": "characters/name_hero.png",
  "visual_prompt": "Exact visual description used for hero image",
  "clothing": "Detailed clothing description",
  "distinguishing_features": "Unique identifiers: scars, tattoos, accessories",
  "color_palette": "Key colors associated with character",
  "voice_id": "kokoro-voice-id or elevenlabs-voice-id",
  "emotional_range": "default, happy, sad, angry"
}
```

## The Anchor Image Approach

1. Generate ONE hero image per character using the factorized pipeline
2. Use this hero image as the anchor for every shot containing that character
3. Include the EXACT visual_prompt text in every video generation prompt
4. Never paraphrase or abbreviate character descriptions

## Consistency Tiers by Shot Type

| Shot Type | Consistency Method | Prompt Strategy |
|-----------|-------------------|-----------------|
| Close-up | Hero image as anchor + full description | Maximum detail |
| Medium | Full character description in prompt | High detail |
| Wide | Key identifiers only (clothing color, hair) | Essential features |
| Silhouette | Body shape and posture only | Minimal |

## Prompt Consistency Rules

1. **Always include**: Hair color/style, clothing color/type, skin tone
2. **For close-ups add**: Eye color, facial features, expression
3. **For medium shots add**: Posture, accessories, body language
4. **For wide shots**: Focus on distinctive colors and silhouette

## Multi-Character Scenes

When multiple characters appear in the same shot:
- Describe each character separately in the prompt
- Include relative positioning ("standing to the left")
- Maintain consistent height relationships
- Keep character-specific color palettes distinct

## Common Consistency Failures

| Problem | Cause | Solution |
|---------|-------|----------|
| Character looks different | Vague prompt | Always use exact hero prompt text |
| Clothing changes | Forgot to include | Add clothing to every prompt |
| Hair color shifts | Ambient lighting | Specify hair color explicitly |
| Age inconsistency | Model drift | Include age in every prompt |
| Accessories missing | Not mentioned | List all accessories every time |

## Template for Character Shot Prompts

```
[SHOT TYPE] of [CHARACTER_NAME], [EXACT HERO DESCRIPTION],
wearing [EXACT CLOTHING], [CURRENT ACTION],
in [LOCATION], [LIGHTING], [CAMERA],
consistent with reference image, [STYLE]
```
