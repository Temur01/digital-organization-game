# Room rendering and performance

## Design goal

Each mission should read as a distinct place before the player inspects an object. Room identity comes from theme and layout data rather than mission-specific outcome logic. The 3D scene remains a rendering and input layer; React/Zustand and the mission engine continue to own state.

## Room configuration

`RoomDefinition` describes the name/sign, logical dimensions, spawn, walkable bounds, theme, decor, and lighting. `src/missions/rooms/index.ts` provides the room definitions used by mission data. Themes select floor material and color, wall color, accent, wainscot, computer and desk styles, rug, night lighting, and other room-specific details.

The later missions use dedicated lounge, archive, entrance, home, lab, and station rooms. Earlier room definitions also include office, lobby, night office, coffee room, meeting room, finance room, server room, and cafe. The ransomware scenario uses the server-room theme rather than a generic office layout.

## Shared room shell

`buildShell()` creates the floor and wall surfaces, side-wall details, edge shading, and the room sign. The walls extend above the visible play area and a soffit closes the top of the composition. The soffit carries a room label, accent lighting, and wall wash; its sign position avoids pendant cords when possible. Floor and wall materials are selected from the room theme.

Wood and fabric go through `grained()` (`surface.ts`), which adds procedural grain in the shader and survives static merging. Furniture and props are composed from the shared builders plus `decorExtra.ts`. Static props receive soft contact shadows so they sit against the floor. Animating objects remain separate so their update functions continue to run.

## Performance behavior

The scene groups static opaque meshes by compatible material properties and merges suitable geometry through `mergeStatic()`. Textured, transparent, emissive, animated, or otherwise incompatible objects remain separate. The intent is to reduce draw calls while preserving special materials and animation.

The existing quality ladder, render governor, static shadow refresh behavior, and low-power device handling remain part of `createScene3D`. Room customization should use those systems rather than add a new rendering loop or change quality decisions.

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
- `src/game/three/surface.ts` — procedural wood and fabric grain.
- `tests/rooms.test.ts` — overlapping furniture, covered wall items, blocked spawn or interact points.
- `tests/locomotion.test.ts` — reachability coverage across registered missions.

## Visual QA checklist

For a changed room, inspect the full camera crop for blank space above walls, readable room signage, visible side-wall context, floor/furniture contact, overlap between decor and hotspots, and a clear path from spawn. Check the same room after pausing and resuming to catch shadow or animation state issues.
