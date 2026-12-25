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

## Volume, light, and motion in the room

People in the 3D rooms are still the illustrations used in the UI, but they are no longer flat planes. The player and every colleague use the same `Person` class (`person.ts`), so all characters have identical abilities and motion.

1. **Relief.** `anatomy.ts` stores hand-placed joints for each still portrait and each of the eight walk drawings. `relief.ts` turns the joints and the silhouette into a depth map (trunk, arms, and legs at their own depth, rounded edges) and builds a mesh trimmed to the silhouette, about 3,000–3,900 triangles per person including the floor shadow. The head is deliberately shallow and tilted toward the camera: a deeper face looked distorted from the high camera.
2. **Surface.** `figure.ts` packs normals, cavity shading, and roughness into one texture. The material uses real alpha blending with an edge sharpened to one pixel, a faint rim light from the window side, and extra light where a person stands in a sunbeam. `lightFigures(room)` must run when the room changes.
3. **Ground.** The silhouette is flattened along `SUN_DIR`, so it falls the same way as furniture shadows. A soft patch under each shoe fades as the foot lifts. In the still portrait, the foot drawn higher is moved back so that both shoes rest on the floor.
4. **Proportions.** `STATURE` sets height in metres (1.65–1.77) against 2.1 m doors. Heads are drawn at 92% of the illustration size.
5. **Idle.** `puppet.ts` gives breathing, blinking, glances, weight shift, and gestures to colleagues and the player alike.
6. **Walk.** `skin.ts` bends each drawing toward the next one. The upper body moves freely; legs bend only slightly (`LEG_BEND`), because larger bends visibly stretched trousers and shoes. Idle and walk cross-fade in 0.15 s, and turning swings the body around before it is mirrored.

Image analysis is split by `pause()` and cached per source canvas, so a second room with the same person is instant. With reduced motion, idle life, turning swings, and leaning are off; the player’s walk cycle stays.

Limits: only one side of a person is drawn, so the camera cannot go around them and turning is a quick swing rather than a full rotation. Large steps between walk drawings still show as a small jump in the legs.

## Important implementation files

- `src/content/characters.ts` — character records, voice mapping, NPC mapping, roster order.
- `src/types/models.ts` — `CharacterId`, `Character`, and `Outfit` types.
- `src/persistence/schema.ts` — saved character ID validation.
- `src/screens/CharacterSelectScreen.tsx` — data-driven selector.
- `src/game/cast.ts` — player-aware NPC base selection.
- `src/game/wardrobe.ts` — recoloring, accessories, portraits, and walking frames.
- `src/game/three/spriteSheet.ts` — frame extraction.
- `src/game/three/anatomy.ts`, `relief.ts`, `skin.ts`, `figure.ts` — joints, volume, bending, material and shadow.
- `src/game/three/person.ts` — the shared 3D person; `characterRig.ts` (player) and `npcRig.ts` (colleagues) drive it.
- `tests/figure-volume.test.ts`, `tests/colleagues.test.ts`, `tests/sprite-sheet.test.ts` — checks.
- `src/assets/characters/` — source portraits and walking sheets.

## Adding another character

1. Add the ID to `CharacterId`, a full `Character` entry, and `CHARACTER_IDS`.
2. Add portrait and walk assets with transparent backgrounds and a consistent visual baseline.
3. Add its voice category to `CHARACTER_VOICE` and a persistence-schema enum value.
4. Add anchors and color reference values in `wardrobe.ts`; define its zones in `zoneOf()` if its clothing colors differ.
5. Add joints for the still portrait and all eight walk drawings, plus the frame order, in `anatomy.ts`, and a height in `STATURE` (`person.ts`). Frames 0 and 4 must be the foot contacts, because footstep sounds use them.
6. Add the same-category pairing in `cast.ts` so NPC substitution remains complete.
7. Check guest/profile selection, dialog voice, scene fallback, sprite extraction, and outfits.

The four-way pairing in `cast.ts` and the image-specific anchors are the main maintenance points. A new character is not complete if its portrait looks right but its NPC recoloring or walk-sheet extraction is misaligned.
