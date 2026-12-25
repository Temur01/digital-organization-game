# Characters and NPC appearance system

## Purpose

The game now has four player characters with the same abilities, plus a shared appearance system for mission NPCs. The roster adds choice and makes repeated colleagues easier to recognize while keeping identity out of the mission rules.

## Selectable characters

| Character | Role shown to guests | UI portrait | Walk sheet | UI accent |
|---|---|---|---|---|
| Bek | AKT bo‘limi dasturchi | `bek.webp` | `bek-walk.webp` | teal |
| Guli | Moliya bo‘limi tahlilchisi | `guli.webp` | `guli-walk.webp` | violet |
| Aziz | Loyiha koordinatori | `colleague-man.webp` | `aziz-walk.webp` | blue |
| Malika | Ma’muriy ishlar mutaxassisi | `colleague-woman.webp` | `malika-walk.webp` | sage |

Each `Character` entry in `src/content/characters.ts` supplies the UI art, display copy, accent, portrait face position (`faceX`, optional `headTop`), walk sheet, and a procedural fallback `look` for the Three.js rig. The character selection screen renders the roster from `CHARACTER_IDS`, so adding an entry to that list makes it available to guest players.

The runtime loads optimized WebP copies from `src/assets/characters/`; neighboring PNGs are lossless originals. Aziz and Malika use transparent, one-row walk sheets with eight poses, passed through `extractFrames()`; the rig does not depend on a fixed pixel size. Their generated sheets preserve each colleague portrait’s clothing and color family.

## Selection and persistence

- `CharacterId` is the shared union used by content, store, scene bridge, and persistence.
- `CHARACTERS` is the source for character metadata; `CHARACTER_IDS` is the display order for the selector.
- `selectCharacter()` saves the selected ID in local progress and routes to the map.
- The progress schema accepts all four IDs. Existing `bek` and `guli` saves remain valid.
- Player appearance has no effect on the mission reducer, scoring, progression, or stars.
- `CHARACTER_VOICE` assigns the male/female voice category used for player dialogue.

For a signed-in profile, gender suggests Bek or Guli as the initial selection. It no longer locks the selector: all four characters remain available. The profile name and position remain separate from the selected avatar.

## NPC cast and wardrobe

`COLLEAGUES` maps named NPCs to one of the four base characters and an outfit. The outfit can recolor hair, outer clothing, inner clothing, and trousers; optional properties add glasses, a badge, an apron, or high-visibility markings.

Before a room is built, `castHotspots()` selects the visual base for each named colleague. If the player uses the same base character as an NPC, it substitutes the paired character of the same voice category so the player does not meet an identical-looking version of themself. The NPC keeps its configured outfit after substitution.

`wardrobe.ts` builds dressed still portraits and dressed walk frames from source art at runtime. It uses character-specific anchors for eyes, neck, arm, and badge placement; color replacement is constrained to recognized clothing/hair zones and retains the original shading and line detail. Derived portraits and frame sets are cached by base character and outfit. Source artwork is not modified.

## Important implementation files

- `src/content/characters.ts` — character records, voice mapping, NPC mapping, roster order.
- `src/types/models.ts` — `CharacterId`, `Character`, and `Outfit` types.
- `src/persistence/schema.ts` — saved character ID validation.
- `src/screens/CharacterSelectScreen.tsx` — data-driven selector.
- `src/game/cast.ts` — player-aware NPC base selection.
- `src/game/wardrobe.ts` — recoloring, accessories, portraits, and walking frames.
- `src/game/three/spriteSheet.ts` and `characterRig.ts` — frame extraction and scene use.
- `src/assets/characters/` — source portraits and walking sheets.

## Adding another character

1. Add the ID to `CharacterId`, a full `Character` entry, and `CHARACTER_IDS`.
2. Add portrait and walk assets with transparent backgrounds and a consistent visual baseline.
3. Add its voice category to `CHARACTER_VOICE` and a persistence-schema enum value.
4. Add anchors and color reference values in `wardrobe.ts`; define its zones in `zoneOf()` if its clothing colors differ.
5. Add the same-category pairing in `cast.ts` so NPC substitution remains complete.
6. Check guest/profile selection, dialog voice, scene fallback, sprite extraction, and outfits.

The four-way pairing in `cast.ts` and the image-specific anchors are the main maintenance points. A new character is not complete if its portrait looks right but its NPC recoloring or walk-sheet extraction is misaligned.
