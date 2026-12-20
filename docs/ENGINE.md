# AI Games browser engine v0.1.0

Status: initial implementation, not flagship production art; no deployment. Explicit owner request 2026-12-20: develop shared engine; no multiplayer or permanent scores.

## Architecture
- TypeScript, Vite static build, Canvas 2D and lazily imported Babylon.js. The reference scene uses procedural original placeholder graphics; production art will be Blender/GLB and WebP. UI is DOM (native resolution, keyboard-accessible controls), separate from the framebuffer.
- `engine/runtime.ts`: fixed 60 Hz simulation, bounded catch-up, rendering cap, pause on hidden tabs, scene switching with session state preserved, context-loss fallback. Rendering is local on the student device, not on Rust server.
- `engine/renderer.ts`: renderer interface; Canvas and Babylon adapters consume the identical world state. 3D requires suitable hardware WebGL. Babylon's WebGL1/2 support is used; WebGPU is a future optional enhancement, not shipped here. No 3D-only mode if 2D equivalent unavailable without further game-specific design.
- `engine/content.ts`: renderer-independent word, sentence and grammar multiple-choice questions, strict shape validation, provenance and approval field. Illustrative content must have `demo` approval and be explicitly allowed. Teacher must validate the real curriculum; these flags are not a security/authentication boundary. Session is in memory, reset on reload, no account, analytics, score database or multiplayer.
- `engine/quality.ts`: conservative starting tier, advisory browser capability probe, actual completed-draw frame intervals and p95, two sustained slow windows before reduction, four good windows before a trial promotion at a safe boundary, cooldown. Manual overrides are preserved; users can choose lower/higher tiers. API capabilities do not identify an actual smartboard model. Unreliable WebGL / context loss switches to Canvas, preserving the session. Profile controls cached Canvas resolution, effects, 3D detail and shadows; text stays sharp.
- `engine/assets.ts`: same-origin images with timeout; GLB fetch with abort timeout, header check and Babylon import. Actual GLB decode is not timed out by the fetch timeout. The assets are expected to be trusted, original, self-contained and deployed locally; do not import untrusted content or use remote texture URLs.
- `engine/input.ts` touch/pointer and keyboard movement; pointer capture/cancel/blur recovery. `engine/audio.ts` optional synthesized feedback (no media downloads).
- `diagnostics/index.html` local-only diagnostic test for Canvas and 3D reference scene, testing increasing tiers with rendered frame intervals. This estimates capability, not real-board certification; actual production scenes must be measured too.

## Performance profiles

| Tier | Maximum framebuffer | FPS cap |
|---|---|---|
| Legacy | 640×360 | 30 |
| Low | 960×540 | 30 |
| Medium | 1280×720 | 60 |
| High | 1920×1080 | 60 |
| Ultra | 2560×1440 | 60 |

Caps preserve aspect ratio, avoid unnecessary upscale on small displays, and leave UI text unchanged. These are conservative initial engineering limits based on the Willowlight CPU-only test. Ultra is not a promise of 4K or 60 FPS. The browser's compositor and GPU presentation are not directly observable; reported FPS counts completed draw calls, not display refresh callbacks. The sample scene is not the previous Willowlight level.

## Running locally
```
npm ci
npm test
npm run build
npm run preview
npx playwright install chromium
npm run test:browser
```
The production output is `dist/`; copy its contents, unchanged, into a game folder on a static HTTP server. Relative asset paths allow nested directories. The app needs no Node/PHP backend, database or external CDN at runtime. Do not rename hashed JS assets. The reference game uses JS/CSS/HTML only. On Rust Server Advanced 0.2.11, use trailing slash or explicit index.html. The current Rust server static allowlist excludes GLB, JSON, WASM and common audio file types; before deploying production GLB/curriculum/audio, verify MIME support and request a separate server change if needed. No changes made to the server repository. Test Windows and Pardus hardware before classroom release.

## Verification scope
- Unit tests: validation, transient scoring, tier caps, conservative startup, actual frame interval statistics, auto hysteresis and manual override.
- Browser smoke: Canvas game completion, wrong/correct feedback, quality preference, score reset, 3D unavailable fallback with state preserved.
- Physical Phase II/III boards, real GPU performance, production GLB decoding and full accessibility validation remain required. No approved vocabulary packs are supplied.

## Next work
1. Use diagnostics on real Phase II Intel/AMD and Phase III boards; record measured results, not machine identities.
2. Establish visual asset manifest and production GLB/WebP art; benchmark a visually polished game using LOD, baked lighting, instancing, texture atlases and culling.
3. Claude can add teacher-approved curriculum import and game templates using the exported content/session interfaces; keep persistence out of scope until owner approval.
4. Add touch device and GPU-backed end-to-end verification, further benchmark representative 3D level, and document performance budgets per game.

## Initial implementation test evidence
- Local 11 deterministic unit tests passed, including severe 3.7 FPS-style downgrade.
- Chromium browser smoke passed for session completion, fallback continuity, diagnostic page and actual Babylon draw loop with test-only software WebGL. The latter forces a software context for verification; production continues to reject it. These are not physical board/GPU performance measurements.
- The renderer is lazy-loaded; the Canvas route does not download Babylon until a 3D request. Current Babylon chunk is approximately 1.38 MB raw / 340 kB gzip; optimize further for production scenes.
