# 3D room shape review and recommendations

## Review scope

This review is based on the current 14 `RoomDefinition` layouts in `src/missions/rooms/index.ts` and the shared Three.js geometry in `src/game/three/builders.ts`, `decorExtra.ts`, and `architecture.ts`. Rooms are built from procedural meshes; they are not individual scanned or imported 3D models. The current look is a deliberate colorful, low-poly/stylized interior. The recommendations aim for more convincing proportions and silhouettes while keeping that readable game style and the existing performance budget.

This is a source-based design review. It does not claim a fresh in-browser visual inspection; browser access was unavailable during this review.

## Implementation status

Reviewed against rendered screenshots of all 14 rooms on 2026-12-25.

- **Implemented:** seven desk/table styles (`DeskStyle`), rounded reception counter with toe kick and visitor ledge, pedestal meeting table with curved chairs, task chair, sofa, armchair, planter, cabinet, kitchen, fridge, server rack doors and rails, braced archive shelves with varied boxes, turnstile bases and wing edges, glass wall tracks.
- **Left as is, already readable in the render:** station bench, suitcases, bistro sets, round coffee tables, back-wall windows and frames, lamps.
- **Not done:** L-shaped desk (needs a new collision footprint), door jambs and corner trims, matching glass posts between rooms, bevels per quality tier (the triangle counts do not justify it).

The sections below are the original review.

## Main shape issues

### 1. Large furniture reads as primitives assembled from boxes

Desks and tables share a thin rectangular top, four square legs, and desk-only flat front panel/drawer. Reception counters and cabinets are similarly box-first. Rounded edges help, but broad uninterrupted faces and uniform thickness make furniture look like blocks at the game camera distance.

**Recommendation:** use a small set of recognizable furniture silhouettes: slab desk with inset modesty panel, pedestal desk, trestle table, counter with recessed toe kick, and cabinet with separate inset doors. Keep each silhouette made of a few meshes, with a bevel or eased edge where light catches it.

### 2. Secondary seating has generic proportions

The shared chair reads as an office chair, but it uses one fixed seat/back size and a short radial base. Meeting chairs, dining chairs, stools, benches, and lounge chairs should not share the same silhouette. Sofa cushions and arms are separate boxes, which can look like a stack of blocks.

**Recommendation:** define purpose-specific proportions and construction: five-spoke caster base for task chairs, four legs and a continuous shell for meeting chairs, foot ring for stools, slatted or upholstered bench seats for the station, and softer segmented cushions for lounge seating.

### 3. Props can communicate scale and use more clearly

Some props have simplified parts that do not quite read as the real object: fridge door seams/handles, storage drawers, plants made of small faceted forms, and tech racks with a flat front texture. Add a few large, legible details before adding many small ones.

**Recommendation:** favor silhouette first, then two or three functional details (door reveal, handle, feet, vents, cable path, fabric seam). Use bevels sparingly on silhouette edges and avoid tiny detail that disappears at the 960×540 logical view.

### 4. Architectural depth is concentrated on the back wall

Windows, signs, wall art, and several screens use planes. Some frames add thickness, but much of the wall still reads as a flat stage set. The camera is fixed and rooms share a shell, so depth cues should be placed consistently rather than adding unrelated clutter.

**Recommendation:** give important wall objects shallow frames, sills, trim returns, and mounting shadows. Add a few corner transitions, door jambs, and wall baseboards to support room scale. Keep silhouettes inside the camera crop.

### 5. Repetition makes distinct rooms feel like recolors

Office desks, plants, clocks, and windows recur across many layouts. Themes distinguish color and floor well, but several scenes use the same object proportions and wall arrangement.

**Recommendation:** give each room one signature structural feature and one signature furniture silhouette. Change the composition and scale of existing items instead of adding decoration everywhere.

## Room-by-room shape direction

| Room | Current identity | Shape improvements |
| --- | --- | --- |
| **Open office** (`office`) | Shared desks, windows, plants, bookcase | Make the two desks visibly different: one L-shaped or pedestal workstation and one slim shared bench. Add desk modesty panels and cable grommets. Give the planter a tapered trough with a visible soil line and varied plant heights. |
| **Lobby** (`lobby`) | Reception counter, waiting sofa, stone floor | Shape the counter as a reception desk with a visitor ledge, recessed lower plinth, and angled or curved end cap. Use a more compact upholstered waiting sofa with separated seat/back cushions and rounded arms. |
| **Night office** (`office-night`) | Two desks, task lighting, armchair | Add adjustable task-chair geometry and distinct task-light arm/shade. Use a desk lamp pool and restrained screen/keyboard depth to make the workstations feel occupied without extra clutter. |
| **Coffee corner** (`coffee`) | Kitchen run, fridge, bistro table | Break the kitchen into base cabinets, countertop overhang, backsplash, sink basin, and upper shelf. Make the fridge door and handle legible with a recessed gasket line and a grounded plinth. Give the bistro table a clear tabletop edge and footrest. |
| **Meeting room** (`meeting`) | Large meeting table, chairs, glass wall | Replace the broad table slab/paired supports with an elongated oval or softly clipped rectangle top and a believable central trestle/pedestal base. Use distinct conference chairs with curved backs, seat pads, and legs. Add glass mullions and a visible floor track. |
| **Finance** (`finance`) | Formal desks, display wall, cabinet | Use a heavier executive desk with a modesty panel, one drawer pedestal, and thicker edge. Keep the second desk more compact. Add cabinet door reveals and low feet so the room feels organized rather than a row of boxes. |
| **Server room** (`server`) | Server racks and raised floor | Make racks tall, narrow cabinets with recessed front doors, perforated/vent patterns, rails, feet, and side panels. Keep LEDs as sparse accents. Add raised-floor panel seams and a cable tray that visibly connects to rack backs. |
| **Cafe** (`cafe`) | Brick wall, kitchen, bistro tables, sofa | Give the cafe tables round tops with central pedestals and clearly spaced stools/chairs. Add a counter service edge and cabinet depth. Break up the long planter into varied pots or a shaped planter trough so it does not read like a low rectangular block. |
| **Lounge** (`lounge`) | Sofa, armchair, round table, rug | Improve soft furniture first: cushion bulge/segmentation, sloped back, tapered arms, exposed feet, and a matching armchair profile. Give the coffee table a thin rounded top and a coherent leg/base design. |
| **Archive** (`archive`) | Box-filled shelving, desk, cabinet | Add shelf thickness, braces, back panels, and floor feet. Vary box sizes and rotate a few labels toward the camera. Include a partly open drawer or paper stack only if it does not overlap walk paths. |
| **Entrance control** (`entrance`) | Security counter, turnstile, glass | Shape the turnstile as waist-high pedestals with clear rotating arms, grounded bases, and a subtle access reader. Use a more architectural security desk with a lower seated side and a monitor/readout. Give glass walls posts and a door frame. |
| **Home evening** (`home`) | Sofa grouping, lamps, shelves | Make this the softest room: upholstered armchair with curved shell, varied throw pillows, low rounded coffee table, and lamps with recognizable weighted bases and fabric shades. Reduce office-like desk prominence or make it a compact home desk. |
| **Digital lab** (`lab`) | White desks, screen, small server rack | Use clean modular benches with rounded cable channels, monitor stands, and task stools. Give the rack a distinct equipment cabinet silhouette and make the glass partition support posts consistent with the entrance/meeting room. |
| **Station waiting hall** (`station`) | Info counter, bench row, suitcases | Make the bench a connected row of individual seats with arm dividers and metal supports. Shape suitcases with rounded corners, handles, wheels, and a seam. Add a stronger counter side profile and an anchored information display. |

## Shared geometry guidance

### Silhouette and proportion

- Define furniture dimensions in meters with human scale as the reference. Keep desk height around a standard seated work surface and seat height near the lower half of it; verify against the character rig in the actual camera.
- Avoid making an entire item from a single box if its use depends on distinct parts. Separate countertop, base, inset panels, feet, handles, and cushions where those forms change the silhouette or create useful shadows.
- Round only exposed corners. A small consistent radius across all edges makes assets look molded from the same soft plastic; vary the edge treatment by material and object.
- Keep a clear material hierarchy: wood/laminate for surfaces, metal for frames, fabric for upholstery, rubber/plastic for feet and controls.

### Geometry and materials

- Prefer `BoxGeometry` with a small bevel/chamfer or a shared low-segment rounded-box helper for broad furniture. Reuse geometry/material where items repeat.
- Use cylinders, capsules, lathed profiles, or custom low-poly extrusions for legs, arms, handles, pots, and curved furniture. Add enough segments for the fixed camera, not a close-up render.
- Make bevel geometry optional by quality tier or use modest segment counts. Avoid generating many unique high-segment meshes in rooms with repeated furniture.
- Use `MeshStandardMaterial`/`MeshPhysicalMaterial` roughness and clearcoat to distinguish wood, painted metal, glass, and fabric. Avoid relying only on color changes.
- Keep shadows soft and contact-scale. Add ambient occlusion-like contact cues through existing shadows; do not stack large real-time lights on every new prop.
- Use slightly imperfect surface variation in large materials, but keep procedural grain subtle enough that it does not compete with gameplay objects.

### Detail priority

1. Correct overall height, width, and depth.
2. Recognizable silhouette and support structure.
3. Edge profile, contact shadow, and material response.
4. Functional detail visible at normal play zoom.
5. Fine surface detail only when it survives the camera crop and device quality tier.

## Suggested implementation order

1. Build a small shared furniture kit: beveled slab, tapered leg, inset door/drawer, upholstered cushion, pedestal base, frame/mullion, and cable/vent detail.
2. Upgrade the repeated desk/table and chair builders, since they affect many rooms and dominate the floor area.
3. Improve room-defining items next: lobby counter, meeting table, server racks, archive shelving, turnstile, station bench, and cafe kitchen.
4. Refine soft seating, lamps, plants, and small props.
5. Tune each room composition and light after geometry changes; do not compensate for weak silhouettes with more props.

## Constraints and validation

- Keep each room’s 960×540 logical position, walkable bounds, hotspot positions, and gameplay reachability intact.
- Preserve the current collision footprint unless explicitly revalidated. Decorative bevels must not silently change pathfinding solids.
- Prefer shared geometry/materials and static merging for repeated props; keep animated props separate.
- Check all 14 room camera crops at default quality and low quality. Inspect object grounding, contact shadows, readability at normal zoom, and geometry z-fighting.
- Re-run the existing room and locomotion checks after geometry or collision changes. The current tests cover layout overlap and reachability; visual shape still needs manual review.

## Related implementation files

- `src/missions/rooms/index.ts` — all 14 room compositions and theme data.
- `src/game/three/builders.ts` — shared furniture and common decor geometry.
- `src/game/three/decorExtra.ts` — server racks, archive shelves, and room-specific prop geometry.
- `src/game/three/architecture.ts` — floor, walls, room sign, trim, and shell.
- `src/game/three/kit.ts` — geometry, material, contact shadow, and static merge helpers.
- `src/game/three/quality.ts` and `createScene3D.ts` — quality tiers and scene composition.
