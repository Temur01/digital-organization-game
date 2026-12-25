# Project Optimization Notes

## Scope and evidence

This started as a code-based review. The “Measured” notes below were added on 2026-12-25 from a fast development computer; no low-power office PC or phone has been measured yet. In development, `window.__scene.stats()` reports draw calls, triangles, textures, quality level, and wardrobe cache sizes for the open room.

## Existing optimizations to preserve

- The Three.js game screen is lazy-loaded and preloaded during the mission briefing (`src/app/lazyScreens.tsx`, `BriefingScreen.tsx`). Keep Three.js out of the first screen’s startup path.
- `FrameGovernor` and the quality ladder reduce rendering quality on slower devices; idle scenes render less often (`src/game/three/quality.ts`).
- Static opaque room meshes are merged when material properties permit, while animated, textured, emissive, and transparent meshes stay separate (`src/game/three/kit.ts`).
- Gameplay uses one reusable mission engine and a typed bridge; room rendering does not own scoring or progression.
- Quiz sessions draw a limited set of questions from a larger pool rather than rendering the entire bank at once.

These systems are useful foundations. Do not remove them for a broad rewrite without evidence of a measurable bottleneck.

## Opportunities in priority order

### 1. Measure first-screen and mission-start payloads

**Observation:** game code is lazy, but the app shell imports the full mission registry, and map screens read mission data for cards. This can put mission prose and data into the initial route’s dependency graph even though the 3D scene is deferred.

**Proposal:** record a production build’s initial JS transfer and the game-screen chunk size. If mission content is material, separate lightweight mission summaries (id, order, title, topic, icon, difficulty, minutes, room preview) from full mission definitions. Load full definitions when opening a briefing or starting a mission, with a typed registry and explicit loading/error state.

**Trade-off:** added loading states and indirection can make content maintenance harder. Do not split until build output shows a worthwhile reduction. Keep the current briefing prewarm so mission start remains fast.

**Measured (2026-12-25, trial production build, gzip):** app shell with all mission data 97 KB, vendor 116 KB, Supabase client 55 KB, CSS 14 KB. Loaded on demand: game screen 52 KB, Three.js 151 KB, quiz 20 KB. All mission data is only part of the 97 KB shell, so splitting it is not worth the extra loading states for now.

### 2. Reduce sprite-sheet decode and frame-extraction cost

**Current state:** the game now loads WebP copies of the character and walk-sheet art. Aziz and Malika’s 2172×724 walk-sheet PNG originals are about 1.17 MB and 1.27 MB; their WebP copies are about 318 KB and 358 KB (roughly 72% smaller combined). This asset-delivery optimization is already present.

**Remaining opportunity:** `extractFrames()` reads each full image into a canvas and finds connected opaque regions when a character’s walk frames are needed. Runtime recoloring can then process each extracted frame for outfit variants. Benchmark first character entry on a low-power device; if extraction causes a noticeable pause or memory spike, preprocess the sheets into eight standardized transparent frame files at the smallest resolution that still looks clean. Preserve frame order, baseline, and alpha.

**Acceptance:** no visual seams or baseline jitter; frame count and order remain correct; startup time and transferred bytes improve on the target device. Keep the runtime extractor until all consumers have verified replacements.

**Done (2026-12-25):** each base sheet is analysed once and shared by the player and every outfit (`baseIdle`, `baseFrames` in `wardrobe.ts`); mask widening is separable (`dilate`), which cut extraction from 30–54 ms to 16–41 ms per sheet; outfit frames are recoloured in slices, so the longest block while recolouring one walk set is about 12 ms. All nine outfits were compared pixel by pixel with the previous code: no differences. Preprocessed frame files are not needed unless a low-power device still pauses.

### 3. Keep the NPC wardrobe cache bounded and observable

**Observation:** dressed images, portraits, and walking frames are cached by base character and outfit. `COLLEAGUES` currently has a finite set, so this is bounded in normal gameplay, but adding many variants increases both canvas work and retained memory.

**Proposal:** add a development-only cache-size diagnostic before adding a large outfit catalog. If memory grows materially, deduplicate outfit keys, create a small LRU for derived canvases, and avoid recoloring the same base/outfit twice. Keep source assets immutable.

**Acceptance:** repeated use of the same outfit hits the cache; revisiting missions does not grow the cache beyond the finite supported variant set; no portrait/frame mismatch occurs after eviction and regeneration.

**Measured:** revisiting a mission leaves the cache and texture counts unchanged. The set is bounded by the nine outfits (each on at most two bases), so no LRU is needed.

### 4. Watch room mesh and texture growth

**Observation:** the room builder already merges compatible static opaque geometry. The new themed rooms add additional furniture and materials; animated items and textured surfaces remain separate by design.

**Proposal:** record draw calls, triangles, texture memory, and frame time per room on a representative low-power machine. If a room regresses, inspect repeated materials and small decorative meshes first. Share textures/materials where appearance is identical and reduce decorative geometry before reducing hotspot clarity or room identity.

**Acceptance:** all hotspots remain visually distinguishable and reachable, shadows remain correct after room changes, and frame time meets the existing project target on representative devices.

**Measured (all passes, people included):** 95–137 draw calls and 40,000–77,000 triangles per room, 46–50 textures. The café (137 calls) and the lobby (77,000 triangles) are the heaviest. No room needs reduction now.

### 5. Keep asset delivery intentional

**Observation:** character and room art is imported through Vite. Character art already uses WebP runtime copies with PNG originals retained. Static imports create build references, but actual request timing depends on when the browser needs each image URL. New high-resolution transparent art can still increase transfer and decode costs.

**Proposal:** report per-asset size from the production build and inspect network requests for title, map, and mission start. Preserve the existing WebP/PNG source workflow; convert only assets requested on the affected path and retain alpha/detail for cards and dialogue portraits.

**Acceptance:** title/map do not fetch scene-only walk sheets prematurely; the chosen character’s scene assets load before movement is enabled; transparent edges remain clean.

**Verified:** the title requests only the four portraits and the map only the selected one. Walk sheets load with the mission.

### 6. Keep dependency and lockfile state clear

**Observation:** the repository declares Bun as the package manager while multiple lockfile formats are present. More than one active lockfile can make local and CI dependency resolution diverge.

**Proposal:** confirm the CI/install path, designate Bun’s current lockfile as canonical, and remove stale lockfiles only as an intentional maintenance change. Do not hand-edit lockfiles.

**Finding:** `bun.lock`, the file current Bun reads, was missing `@typesafe-ai/sdk` and `prettier`; it was regenerated with `bun install --lockfile-only` and no other version changed. `bun.lockb` and `package-lock.json` are redundant and can be deleted once the owner agrees.

**Acceptance:** a clean install using the documented package manager produces the same dependency graph in local development and CI.

### 7. Build and first-load work

**Done (2026-12-25):**

- Schemas use `zod/mini` (vendor chunk 114 → 97 KB gzip) and confetti loads on the first celebration (shell 27 → 23 KB gzip).
- `typecheck` is incremental and `lint` is cached under `node_modules/.cache`: 4.3 → 0.9 s and 2.6 → 0.4 s when little has changed. A clean `vite build` takes about 1 s; type checking is most of `bun run build`.
- Every training mode is a separate chunk that loads when opened.
- Unused leaderboard styles and two unused modules were removed.

## Measurement plan

1. Capture a production build and asset manifest before optimization.
2. Measure cold title load, map render, first mission start, and room frame time on a representative desktop and low-power/mobile device.
3. Record transfer size, image decode/extraction time, draw calls, and peak memory for character/room paths.
4. Make one optimization at a time and compare the same routes, devices, and browser settings.
5. Recheck accessibility, alpha edges, pathfinding, mission state, and reduced-motion behavior after visual or rendering changes.

## Not recommended without evidence

- Rewriting the scene renderer or mission engine.
- Removing shadows, room-specific objects, or accessibility fallbacks globally.
- Splitting every mission into a separate network request before measuring the initial bundle.
- Replacing transparent character art with a lossy format without checking edge quality.
- Treating a passing unit test as proof of acceptable frame rate or mobile usability.
