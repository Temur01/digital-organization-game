# Room rendering and performance

## Design goal

Each mission should read as a distinct place before the player inspects an object. Room identity comes from theme and layout data rather than mission-specific outcome logic. The 3D scene remains a rendering and input layer; React/Zustand and the mission engine continue to own state.

## Room configuration

`RoomDefinition` describes the name/sign, logical dimensions, spawn, walkable bounds, theme, decor, and lighting. `src/missions/rooms/index.ts` provides the room definitions used by mission data. Themes select floor material and color, wall color, accent, wainscot, computer and desk styles, rug, night lighting, and other room-specific details.

The later missions use dedicated lounge, archive, entrance, home, lab, and station rooms. Earlier room definitions also include office, lobby, night office, coffee room, meeting room, finance room, server room, and cafe. The ransomware scenario uses the server-room theme rather than a generic office layout.

## Shared room shell

`buildShell()` creates the floor and wall surfaces, side-wall details, edge shading, and the room sign. The walls extend above the visible play area and a soffit closes the top of the composition. The soffit carries a room label, accent lighting, and wall wash; its sign position avoids pendant cords when possible. Floor and wall materials are selected from the room theme.

Wood and fabric go through `grained()` (`surface.ts`), which adds procedural grain in the shader and survives static merging. Furniture and props are composed from the shared builders plus `decorExtra.ts`. Static props receive soft contact shadows so they sit against the floor. Animating objects remain separate so their update functions continue to run.

## Light

`roomLight.ts` gives the rooms corner shading, floor reflections, and window sunlight. The camera is fixed after the intro and furniture does not move, so ambient occlusion (`GTAOPass`) and the floor mirror are rendered **once** per room, resize, or hidden-object change, not per frame. Materials then only sample the finished images.

- `SUN_DIR` is the single light direction. The key light, the sun patches, the light shafts in `fx.ts`, and people's shadows all use it.
- Sun patches are computed in the shader by tracing each point back to the window rectangles of the room, so they follow window positions in the room data.
- `userData.moves = true` marks anything that sways (pendants, plant crowns, clock hands). It is left out of the baked shading; without the flag it leaves a frozen shadow behind.
- `userData.onFloor = true` marks the floor and rugs, which are hidden while the mirror is rendered. `material.userData.mirror` sets how strongly a floor reflects.
- Daytime bloom has a high threshold so that a sunlit floor does not wash out people standing next to it.

## Materials and shapes

- Floor textures are drawn at real size: 15 cm boards, 60 cm tiles, real brick courses. Use `tiledPlane()` with the matching `*_TILE` constant; do not stretch a texture to the size of the room.
- `mergeStatic()` writes a `grain` attribute (kind, axis, offset) so wood grain follows the longest side of each part.
- Avoid regular pixel grids in relief textures: they turn into stripes at a distance.
- Plants come from `foliage.ts`. Leaves are built from a seed, so a room looks the same on every visit. Triangle winding must match the normals, or half of each leaf renders dark (`tests/foliage.test.ts`).
- Posters choose their symbol from the title in `textures.ts`. A door whose `ariaLabel` contains “ochiq” is drawn ajar.

## Performance behavior

The scene groups static opaque meshes by compatible material properties and merges suitable geometry through `mergeStatic()`. Textured, bump-mapped, transparent, emissive, or animated objects remain separate.

The quality ladder (`quality.ts`) drops features in this order: corner shading and reflections, bloom, then resolution. Low-power devices never get the first of these. Shaders are compiled with `compileAsync` before the first frame, so the page stays responsive behind the loading state.

Budget per room: about 160 draw calls and 110k triangles. In development, `window.__scene.stats()` reports calls, triangles, textures, the quality level, and `loadCost` (build, first frame, and total in ms). When switching rooms repeatedly, the texture count must settle; `disposeObject()` also disposes lights because each one owns a shadow map.

## Gameplay constraints

- Keep room and hotspot positions in the 960×540 logical coordinate system.
- Walkable bounds and solid decor must not trap the player or block a mission hotspot.
- Preserve pathfinding around solid decor and verify each hotspot is reachable from `room.spawn`.
- Keep scene changes presentation-only; dispatch mission actions through the existing typed bridge.
- If static geometry is added or moved, preserve the shadow-map update path.

## Key files

- `src/missions/rooms/index.ts` — room data and themes.
- `src/game/three/architecture.ts` — room shell, floor, walls, soffit, and edge shading.
- `src/game/three/builders.ts` — common furniture and hotspot builders.
- `src/game/three/decorExtra.ts` — additional furniture types.
- `src/game/three/kit.ts` — shared geometry/material helpers, contact shadows, static merge.
- `src/game/three/createScene3D.ts` — scene composition, blockers, lights, and updates.
- `src/game/three/locomotion.ts` and `space.ts` — movement and coordinate conversion.
- `src/game/three/roomLight.ts` — baked corner shading, floor reflection, window sunlight.
- `src/game/three/foliage.ts` — leaves, plants, and pots.
- `src/game/three/surface.ts` — procedural wood and fabric grain.
- `tests/rooms.test.ts` — overlapping furniture, covered wall items, blocked spawn or interact points.
- `tests/foliage.test.ts` — repeatable plants and correct leaf normals.
- `tests/locomotion.test.ts` — reachability coverage across registered missions.

## Visual QA checklist

For a changed room, inspect the full camera crop for blank space above walls, readable room signage, visible side-wall context, floor/furniture contact, overlap between decor and hotspots, and a clear path from spawn. Check the same room after pausing and resuming to catch shadow or animation state issues.
