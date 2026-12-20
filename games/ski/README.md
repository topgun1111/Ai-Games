# Alpine Word Run

An original downhill ESL vocabulary game. Ski through one of three gates displaying Turkish meanings. Use large on-screen controls, tap/drag across the slope, or press 1–3 or arrows. Correct gates award 100 points and advance; incorrect gates repeat the same word. Adjustable gate speed, pause, fullscreen and optional synthesized audio. No network services, accounts or permanent scores.

## Run and export
- `npm ci`, `npm run dev`, open `/games/ski/`.
- `npm run build` then `node scripts/package-ski.mjs`. The output folder contains both PHP and HTML entry points and local assets. Deploy the folder as `/game/skiing/`.
- `npm test`, `npm run test:browser`.

## Graphics and device support
Original procedural Canvas 2.5D and Babylon 3D landscape, skier and slalom gates. The 3D code is dynamically loaded; fallback is immediately usable. Auto quality uses capability hints and frame-time metrics; manual quality overrides it. Both modes share physics, session and curriculum model. No requirement to run PHP beyond serving the entry file.
The current scenery is stylized procedural geometry, not production Blender assets. A real MEB Phase-II board and phone GPU should still be benchmarked. The sample vocabulary is intentionally marked demo, not teacher-approved. Replace the demo pack in model.ts with an approved three-choice pack after curriculum review.
