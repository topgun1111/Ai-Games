# AI Games — live coordination ledger

Last updated: 2026-12-20 (engine v0.1.0 checkpoint)

This file is the shared working state of ChatGPT and Claude. Read it from main before each task and refresh before writing. See AGENTS.md for the binding project workflow. Only the ledger/claim changes go directly to main as needed for visibility; implementation uses task branches.

## Current project state

- [Design strategy](docs/DESIGN_STRATEGY.md) documented: original concepts, phase-specific MEB hardware research, adaptive performance/graphics proposal, classroom features and roadmap. Technical options and benchmark targets remain proposals; see the entries below for what was built.
- Repository initialized for curriculum-driven ESL browser games.
- Engine v0.1.0 merged via PR #1. Words and sentences: docs/WORD_BANK.md (class) and docs/WORLD_WORDS.md (world).
- 17 games; releases are published from main and installed by Rust Web Server Advanced (README.md, docs/GAME_DEPLOYMENT.md).
- AG-003 / AG-008 completed and merged; AG-005 skiing demo implemented and merged after successful CI.
- Claude access and automatic orchestration have not been configured or verified.

## Standing division of responsibilities (owner directive, 2026-12-20)

- **ChatGPT — graphics and visual production:** original art direction, characters, environments, sprites, Blender models/rigs/animation, VFX, visual UI artwork, texture and asset optimization, asset manifests and licensing records. Own visual assets and art-production tools. Supply preview images and engine-ready exports with agreed dimensions, naming, animation states, pivots and formats.
- **Claude — backend and technical integration:** server, APIs, data schema and storage, curriculum data integration, game services, gameplay/frontend code integration and deployment tooling when authorized. Own non-art implementation. Use ChatGPT's asset exports rather than replacing them without coordination.
- **Teacher/project owner:** curriculum approval, gameplay/visual direction, major decisions and deployment permission.
- **Shared boundary:** agree on asset manifests, game animation states, interface contracts, performance budgets and UI behavior before parallel work. ChatGPT owns visual design and asset production; Claude owns wiring assets into functioning games and backend/application code. The website frontend/gameplay integration assignment is a working default, not a requirement to implement a backend for static games; clarify with the owner when needed.
- Agents may review each other's work and propose changes but must not assume ownership outside their scope without explicit task agreement. Record requests and handoffs in COORDINATION.md. This is a responsibility assignment, not an active task claim or automatic Claude connection.

## Backlog (unclaimed; not authorization to implement)

| ID | Task | Status | Owner | Branch | Scope / dependency |
|---|---|---|---|---|---|
| AG-001 | Import and review technical game-platform audit | Proposed | — | — | docs/; owner approval |
| AG-002 | Define curriculum schema, unit mapping and approval workflow | Proposed | Claude (planned) | — | curriculum/; teacher-approved sources |
| AG-003 | Select architecture and prototype browser game engine | Done | ChatGPT (explicit owner request) | chatgpt/AG-003-engine | design/ and engine/; AG-001 review |
| AG-004 | Design original reusable character and animation pipeline | Proposed | ChatGPT (planned) | — | assets/ and tools/; performance targets |
| AG-005 | Build first curriculum-driven playable game template | Done | ChatGPT (explicit owner request) | chatgpt/AG-005-ski | games/; curriculum and engine decisions |
| AG-006 | Test mobile, smartboard and low-end hardware; static hosting | Proposed | — | — | tests/ and deployment docs; playable prototype |
| AG-007 | Research remaining board variants and build standalone diagnostic benchmark | Proposed | Claude + ChatGPT (research) | — | docs/ and diagnostics/; design strategy |
| AG-008 | Implement shared quality manager, capability detection and rendering fallbacks | Done | ChatGPT (explicit owner request) | chatgpt/AG-003-engine | engine/; AG-003, AG-007, asset contracts with ChatGPT |
| AG-009 | Pitch and shortlist original flagship game concepts | Proposed | ChatGPT + Claude | — | design/; teacher approval |

## Completed claim: AG-003 / AG-008 — browser engine foundation

- Owner: ChatGPT (owner explicitly requested engine development; exception to standing integration assignment for this task)
- Status: Done (merged)
- Branch: chatgpt/AG-003-engine
- Base commit: 86c33dc50956d9a7e6985a7b1ce6657127edd3f8
- Claimed at (UTC): 2026-12-20T19:57:10Z
- Scope: engine/, diagnostics/, demos/, tests/, package/build configuration, docs/ENGINE.md and CI
- Goal: TypeScript browser runtime, Babylon.js 3D adapter, Canvas 2D fallback, device benchmark, adaptive quality, input, audio, teacher-content contract, transient session scoring. No multiplayer, persistent scores, accounts, telemetry or backend. No deployment.
- Last checkpoint (UTC): 2026-12-20T20:07:20Z
- Latest pushed commit: f2bf0011527043a4afbb3c14c77149437bf3cd0a (CI runner compatibility only; engine implementation unchanged)
- PR: https://github.com/topgun1111/Ai-Games/pull/1 (merged, owner authorized)
- Changes: 27 files, TypeScript fixed-step runtime, Babylon/Canvas adapters, local diagnostic benchmark, touch/keyboard/audio, approved/demo content schema, transient scores, responsive original procedural reference scene, GLB/image loaders, docs, CI.
- Tests: 11 unit tests, TypeScript + Vite production build, five local Chromium smoke tests (Canvas completion, fallback with score retained, diagnostics, Babylon software WebGL test-only, mobile touch) passed. CI runs 50673654741 and 50673667329 both passed npm ci, unit tests and production build; browser installation failed because ubuntu-latest resolved to unsupported Ubuntu 26.04. Pinned Ubuntu 24.04 and removed redundant branch push trigger; replacement PR run [50673983745](https://github.com/topgun1111/Ai-Games/actions/runs/50673983745) completed successfully: 11 unit tests, production build, Chromium install and all five browser tests passed.
- Known limits: no physical smartboard or real GPU performance verification; sample art not production quality; production GLB decode not end-to-end verified; Rust Server Advanced 0.2.11 static extension allowlist blocks .glb and some future asset types, server change requires separate authorization. No deployment; merged after owner authorization.
- Next: review PR/CI; owner authorizes merge; collect Phase I/II/III real-board diagnostics; coordinate production art asset manifest and teacher-approved curriculum with Claude.

## Completed claim: AG-005 — Alpine Word Run

- Owner: ChatGPT (owner explicitly asked to implement skiing demo and merge engine)
- Status: Done (merged); the ski game was removed from the site on 2026-12-23 at the owner's request
- Branch: chatgpt/AG-005-ski
- Base commit: b714ce5639d2adb7b97c792717bf2a86d3545acd
- Claimed at (UTC): 2026-12-20
- Scope: games/ski/, tests/, Vite entry, docs/SKI.md; shared engine adapters only if necessary.
- Goal: original real-time 3D downhill skiing with three meaning gates, steer via touch/mouse/keyboard, equivalent Canvas fallback, session score only, demo vocabulary explicitly unapproved. Build and verify; merge after passing checks under owner's authorization. Separate Rust server asset support task authorized.
- Latest checkpoint: 2026-12-20; commit ce1b317edcd35e3922531fdd51a87ab99b9ed2ee. PR [#2](https://github.com/topgun1111/Ai-Games/pull/2), [CI](https://github.com/topgun1111/Ai-Games/actions/runs/50675508186).
- Implemented shared session-based downhill skiing, 3D Babylon renderer, Canvas 2.5D, steer by touch/keyboard, speed settings, audio, pause, session score, and deterministic PHP/HTML export script. Local 15 unit tests, original 5 browser tests, updated 3 skiing browser tests, production build and extracted ZIP nested deployment smoke passed (score 100, no failed requests).
- Rust Advanced 0.2.12 public game asset MIME support pushed as 69bf2c65758c0c7f87c983a926102db76793c7e4; [release workflow](https://github.com/topgun1111/android-web-server/actions/runs/50675451288) in progress. Existing private-path guards retained. New routing/HTTP tests pass. Two Unix socket tests excluded locally due sandbox permissions; real PHP interpreter unavailable.
- Limits: demo vocabulary is not curriculum approved; stylized procedural graphics, no Blender assets; real MEB Phase II and phone GPU performance not yet verified. No live site deployment. CI run 50675508186 completed successfully; merged as 568e0f887ff3d189ba23852dca7077da75e5ebae. Next: collect hardware benchmark and replace demo pack with approved curriculum.

## Completed claim: AG-011 — PHP game list page

- Owner: Claude (owner asked for a PHP page that lists games; games live one-per-folder under games/)
- Status: Done (merged as 2c614a5; its game-deploy release stayed a draft because a ledger commit reached main during the build)
- Branch: claude/AG-011-games-index
- Base commit: 5eeb05513074dce4fa8879d78a3a4c283b6d3664
- Claimed at (UTC): 2026-12-21T19:30Z
- Scope: index.php (repo root), public/games/ski/game.json. No change to the publisher allowlist, Rust Advanced clients, curriculum or gameplay.
- Goal: stand-alone listing page for plain PHP hosting (scans games/*/, optional game.json). Not delivered by the GitHub release sync: publisher and both clients reject .php by design; changing that is a separate security decision for the owner.
- Latest pushed commit: 46142a44ff06d1ad47275c0abd1ce73e675583b6; PR https://github.com/topgun1111/Ai-Games/pull/4; CI run 50880627609 passed (unit, build, packaging, Chromium browser tests).
- Local tests: php -l; fixture site with hostile game.json, unsafe/hidden folder names, symlink, folder without index, invalid JSON, empty games/; build; package (75 files); 15 unit + 3 packaging tests. Not verified: real PHP host/FTP, Rust Advanced PHP routing of this page, devices.
- Next: owner authorizes merge (merging publishes a new game-deploy release); decide whether PHP should ever go through the sync (needs allowlist changes in publisher, GameSync.java, GameDeployment.cs).

## Completed claim: AG-012 — allow .php in verified game releases

- Owner: Claude (owner explicitly asked: merge AG-011 and support PHP everywhere)
- Status: Done (merged as 31de976, PR #5; release game-deploy-31de976 published with index.php and units.php)
- Branch: claude/AG-012-php-releases
- Base commit: 2c614a5345fe4bde0f1c97e560b18833e7d0ab6e
- Claimed at (UTC): 2026-12-21T19:40Z
- Scope: scripts/game-deployment.mjs and its test, scripts/copy-php.mjs, package.json build script, docs/GAME_DEPLOYMENT.md; companion change in topgun1111/android-web-server (rust-server-advanced): GameSync.java, GameDeployment.cs and their tests/docs.
- Goal: root-level *.php files are copied into dist and shipped in the release; publisher and both Rust Advanced clients accept `.php` only (not phtml/phar/sh/exe). Owner-directed loosening of the earlier static-only rule; private-folder and path guards unchanged.
- Rollout order: clients must be updated before a release containing .php reaches devices (old clients reject it and keep the previous version). Hold the merge of this PR until the Advanced app with PHP support is installed.
- Client support: android-web-server 706f9f0 (.php accepted) and a8ea1c4 (GitHub pull DNS fix), CI 50883715544 passed; NOT in published 0.2.15, needs 0.2.16.
- Next: publish Advanced 0.2.16, install on phone and PC, then merge PR #5. Not verified on real devices.
- Gotcha: do not push ledger commits to main while a publish job runs; the release is left as a draft.
- Owner instruction 2026-12-21: game names and folder names come from the owner; do not invent them.
- 2026-12-22: owner asked for a PHP front page by grade and unit, served from the owner's own server (no R2). `index.php` + `units.php` done; a game is placed with `units: [{grade, unit}]` in its game.json. Unit names and game placement come from the owner; none filled in yet. Alpine Word Run is listed under "Deneme oyunları".
- Tests: scripts/games-index.test.mjs (real PHP) plus existing suites, CI 50926658251 passed. Key-free sync worked on the owner's phone; the new front page is not yet confirmed there.

## Claim and checkpoint record template

Copy this section for each active task; update only your own task record unless a handoff has been agreed. Keep history when taking over.

- Task ID:
- Owner: ChatGPT / Claude / Human
- Status: Proposed / Claimed / In progress / Blocked / Review / Done / Handed off
- Branch:
- Base commit:
- Claimed at (UTC):
- Last checkpoint (UTC):
- Scope (files/directories):
- Goal / acceptance criteria:
- Changes completed:
- Latest pushed commit:
- Tests run and outcomes:
- Untested or known risks:
- Blockers / questions:
- Next precise steps:
- PR/issue:
- Handoff from/to, if applicable:

## Decision log

| Date | Decision | Status |
|---|---|---|
| 2026-12-20 | Teacher controls curriculum vocabulary, grammar and learning outcomes. | Project requirement |
| 2026-12-20 | Prefer reusable game templates and separate curriculum data. | Design direction |
| 2026-12-20 | Target browser, mobile and school smartboard compatibility; prioritize original assets. | Design direction |
| 2026-12-20 | GitHub is the shared source of truth; task ownership and checkpoint records govern independent agent work. | Initial workflow |
| 2026-12-20 | Engine, backend and deployment choices remain open pending audit review and owner direction. | Open |
| 2026-12-20 | ChatGPT owns graphics; Claude owns backend and technical integration. | Owner directive |
| 2026-12-20 | Prioritize premium original graphics and adaptive compatibility for PC, phones and older MEB boards; focus on vocabulary and extend to sentences/grammar. | Owner direction |
| 2026-12-20 | Pre-rendered 2.5D primary candidate, optional real-time 3D, shared quality system and classroom mode. | Proposed strategy |
| 2026-12-20 | Owner requests engine implementation; no multiplayer or permanent scores for now. Babylon.js + Canvas2D prototype and shared TypeScript runtime. | Authorized task |

## Handoff log

No development handoffs yet. For each handoff, record timestamp, task, previous and next owner, branch/commit, test evidence, unresolved issues, and agreed next step.

## Completed claim: AG-010 — verified game deployment releases

- Owner: ChatGPT (explicit owner request to implement GitHub synchronization in Rust Advanced; authorization for deployment tooling only, no gameplay changes or live domain changes)
- Status: Done (publisher merged and first release verified)
- Branch: chatgpt/AG-010-github-deployment
- Base commit: 4a6a95eac52b93bb75e048eb1df8fc771083e42f
- Claimed: 2026-12-21 (UTC)
- Scope: .github/workflows/engine.yml, scripts/game-deployment.mjs, tests/game-deployment.test.mjs, deployment protocol documentation. Only release CI after tests, no curriculum/gameplay changes.
- Goal: immutable game-deploy-<commit> release, validated manifest and content-addressed assets for Android and Windows independent pull. Private repository credentials stay outside game files; no live hosting deployment.
- Checkpoint 2026-12-21: PR #3 merged as 186494ca88731fa7c1c91dc7009f2ff5213d9e8b. PR CI 50867996585 passed; main CI 50868387865 succeeded; verified published private release game-deploy-186494ca88731fa7c1c91dc7009f2ff5213d9e8b with 75 assets including manifest. Local Node packaging tests passed. Rust Advanced client implementation committed as a317d071cce4da7dce6e4ace70a467cca132dc01; client CI 50868763956 pending. No live DNS or hosting changes. Next: verify client release and physical device sync with scoped read-only token; HA routing remains separate.

## AG-013 • Schoolyard Express
- ChatGPT • Claimed 2026-12-22 07:24 UTC • chatgpt/AG-013-school-life from b4a7792e635b683bd8282fe4018071ca7df63429
- Owner requests a complete Grade 2 School Life 3D game. Scope games/school-life/, vite.config.ts, units.php, scripts/copy-php.mjs if needed, isolated browser tests. No deployment or backend changes. Teacher review pending.

### AG-013 • Review • 2026-12-22 UTC
ChatGPT • [PR #6](https://github.com/topgun1111/Ai-Games/pull/6) • chatgpt/AG-013-school-life • e5a0016ffe87f635d2c6c8fcd52f22051f3dbbb1
- games/school-life/, tests/browser/school-life.spec.ts, scripts/copy-php.mjs, vite.config.ts and units.php. 46 prompts, five topic routes and full tour.
- [CI 51001802337](https://github.com/topgun1111/Ai-Games/actions/runs/51001802337) passed unit, PHP catalogue, build, Playwright and deployment packaging checks. Earlier Chromium previews informed camera and title refinements. No live deployment.
- Next: teacher review of lesson, physical smartboard and Android performance/voice checks, then owner-authorized merge and deployment.

AG-013 merged and published as 2b9076366ab3444d0bd3cc04ba1153dee92fbc79. 
## AG-014 • Grade homepage link
ChatGPT • Claimed 2026-12-22T09:35:33.674Z • chatgpt/AG-014-grade-link • base 2b9076366ab3444d0bd3cc04ba1153dee92fbc79
Owner requests Schoolyard Express under its grade on index.php. Scope index.php, games/school-life/game.json and scripts/games-index.test.mjs. Preserve the full grade catalogue.

AG-014 • Done. PR #7 merged 51bf36b9ff41226eab04fbf62aa11a5a8db385e9. Tests and publication succeeded in run 51024306481. Verified PHP grade placement using Schoolyard Express metadata. Live host sync unverified.

## AG-015 • Schoolyard Express gameplay upgrade
Claude • Claimed 2026-12-22T21:02:30Z • claude/AG-015-school-life-gameplay • base 14f78bc
Owner asked to improve School Life game mechanics: faster play, good sound effects, bonuses and new game dynamics. Scope games/school-life/, tests for it. Vocabulary and prompts in lesson.js stay unchanged. ChatGPT's kart, fox and school scenery are kept; only gameplay props (gates, obstacles, pickups, effects) are added. No storage, accounts or new dependencies. Merge only after owner approval.

### AG-015 • Review • 2026-12-22 UTC
Claude • [PR #8](https://github.com/topgun1111/Ai-Games/pull/8) • 34da415 • CI passed (unit, PHP, build, browser, packaging)
- Gates, faster drives, power-ups, turbo, missions, spelling and sentence drives, generated sound and music, 2D parity. Rules in games/school-life/rules.ts; handoff in games/school-life/NOTES.md. lesson.js unchanged.
- For ChatGPT: scenery bunting raised to y 10.3 and small spheres use fewer segments (262k to 114k triangles per frame). New props (cone, barrier, ball, ramp, pad, box, gem, gates) are simple geometry; better art is welcome in the same pools in world.js.
- Not verified: real phone, smartboard, sound by ear. Next: owner plays the preview, then authorizes merge (merging publishes a release).

AG-015 • Done • 2026-12-22 UTC. Owner authorized; PR #8 merged as 296f4b9be4ab1eba49a45e899192e0dc34f2caee and release game-deploy-296f4b9be4ab1eba49a45e899192e0dc34f2caee published. Device sync, real phone and smartboard not yet confirmed. Next: owner feedback on sound volume, default speed (Fast) and the 3-star crash penalty.

## AG-016 • Schoolyard Express chapters, map, boss race, teams, garage
Claude • Claimed 2026-12-22T22:17:34Z • claude/AG-016-chapters • base a4a58e8
Owner asked Claude to build all of it, including different graphics per chapter (exception to the standing art assignment for this task). Scope games/school-life/, its tests. ChatGPT's street stays as chapter 1; new worlds are procedural and open to later art polish. Owner approved on-device progress (localStorage: stars, medals, kart, hat; no names or student data). lesson.js vocabulary unchanged.

### AG-016 • Review • 2026-12-22 UTC
Claude • [PR #9](https://github.com/topgun1111/Ai-Games/pull/9) • 8d7594c • CI passed
- Five worlds (themes.js), map and garage (menu.js), boss race, two-team mode (teams.js), on-device progress (save.js). Handoff: games/school-life/NOTES.md.
- For ChatGPT: the street is untouched. The other worlds, Rocky, hats and passengers are procedural and open to art polish inside themes.js and driver.js.
- Not verified: phone, smartboard with two simultaneous touches, sound by ear. Next: owner tries the preview and authorizes merge (publishes a release).

AG-016 • Done • 2026-12-22 UTC. Owner authorized. PR #9 merged (f9e8f78); its release build failed only because one browser test hit the 30 s limit. PR #11 raised that limit; release game-deploy-9facd85312ccc7b2f0be9758a5241bc6d2e291e2 published. PR #10 was a closed diagnostic run; branch claude/AG-016-diagnose can be deleted. Next: owner feedback from phone and smartboard (two simultaneous touches, volume).

## AG-017 • Word and sentence bank with dashboard (covers AG-002)
Claude • Claimed 2026-12-22T23:13:47Z • claude/AG-017-word-bank • base 3f15cc2
Owner asked for one ESL word and sentence bank used by all games, grouped by grade and unit, with a dashboard to add, edit and delete, filled for grades 1-5 from the current MEB curriculum. Scope: new bank/ folder, engine/bank.ts, units.php, scripts/copy-php.mjs, scripts/game-deployment.mjs only if needed, tests, docs/WORD_BANK.md. games/school-life/ and games/ski/ are not changed. All imported content starts as unapproved until the teacher approves it.

### AG-017 • Review • 2026-12-22 UTC
Claude • [PR #12](https://github.com/topgun1111/Ai-Games/pull/12) • 3463b47 • CI 51198091458 passed
- bank/ (starter content for grades 1-5, api.php, dashboard), engine/bank.ts, a teacher link on index.php, tests. Guide: docs/WORD_BANK.md on the branch. units.php and the publisher did not need changes.
- For ChatGPT: new games should read words with loadBank from engine/bank.ts instead of their own lists. Only teacher-approved records are returned. Never renumber seed ids.
- Not verified: owner's phone/PC server, smartboard. Turkish meanings and added sentences need the teacher's review.
- Next: owner authorizes merge (publishes a release), sets the panel password on localhost, approves units; then connect School Life and the ski demo if wanted.

AG-017 • Done • 2026-12-22 UTC. Owner authorized; PR #12 merged as 2c35f7037c6f96005a5f6589bd5a5f4b0fc6823c, CI 51198830736 passed, release game-deploy-2c35f7037c6f96005a5f6589bd5a5f4b0fc6823c published. Device sync, password setup on localhost and smartboard not yet confirmed. No records are approved yet. Next (unclaimed): connect School Life and the ski demo to the bank.

## AG-018 • Word bank: units above words, row buttons; unit selection in games
Claude • Claimed 2026-12-23T00:10:33Z • claude/AG-018-unit-selection • base 539f05e
Owner asked for the units to be shown above the words, for Confirm / Modify / Delete buttons on every word, and for games to allow unit selection. Scope: bank/ (dashboard, api list), engine/bank.ts, engine/unit-picker.ts, games/ski/ (reads the chosen unit from the bank; ChatGPT's scenery and skier stay as they are), tests, docs/WORD_BANK.md. games/school-life/ is not changed.

### AG-018 • Review • 2026-12-23 UTC
Claude • [PR #13](https://github.com/topgun1111/Ai-Games/pull/13) • 73d0d17 • CI 51206108738 passed
- Dashboard: units above words, Confirm / Modify / Delete on every row. Shared engine/unit-picker.ts and api.php?list=1 for games. Owner decision: games allow unit selection.
- Owner asked to delete the ski game for now: games/ski, its tests, metadata and packaging script are removed. Last commit with it: 539f05e; restore steps in docs/WORD_BANK.md.
- For ChatGPT: new games should include the shared unit picker. Next: owner authorizes merge (publishes a release).

AG-018 • Done • 2026-12-23 UTC. Owner authorized; PR #13 merged as 6fcd4a0c0065e27c9104d3e9e35b7ce9b115f4c0, CI 51206894778 passed, release game-deploy-6fcd4a0c0065e27c9104d3e9e35b7ce9b115f4c0 published. Not yet confirmed on the owner's devices. Next (unclaimed): a new game that uses the word bank and the shared unit picker.

## AG-019 • Common sound engine with natural human voices
Claude • Claimed 2026-12-23T00:45:02Z • claude/AG-019-voices • base 50c3a89
Owner asked for a common sound engine for all games with realistic person sounds. Plan: every bank word and sentence recorded once with an open neural voice model (Kokoro-82M, Apache-2.0), shipped with the site, no runtime AI or cost; device voice only as fallback. Scope: engine/voice.ts and engine/audio.ts, bank/voices/, scripts/voices/, dashboard listen button, games/school-life speech calls only, tests, docs. No artwork or gameplay changes.

### AG-019 • Review • 2026-12-23 UTC
Claude • [PR #14](https://github.com/topgun1111/Ai-Games/pull/14) • 07b2608 • CI 51258575505 passed
- Shared sound engine (bank/voice.js, engine/sound.ts) with 2,013 recorded British voices (bank/voices/, about 16 MB). School Life speech and the dashboard use it. Guide: docs/SOUND.md; recorder: scripts/voices/.
- For ChatGPT: new games should use SoundEngine (say, dialogue, praise, encourage, cheer) instead of speechSynthesis. New seed words need a recording; tests/voice.test.ts reports missing ones.
- Not verified: human listening to every clip, phone, smartboard. Next: owner listens to the sample and authorizes merge (publishes a release).

AG-019 • Review, updated 2026-12-23T09:23Z. Owner chose an American man: main voice am_michael, answers af_heart (American woman), pronunciation American; spelling in the bank stays as it is. PR #14 at e83096a, CI 51296382379 passed. Next: owner authorizes merge (publishes a release).

AG-019 • Done • 2026-12-23 UTC. Owner authorized; PR #14 merged as 7bf49a080d42cafb497e8a9c30397f3b10856f16, CI 51311324452 passed, release game-deploy-7bf49a080d42cafb497e8a9c30397f3b10856f16 published (134 files, about 18 MB). Not yet confirmed on the owner's devices; clips not yet checked by ear. Next (unclaimed): a new game that uses the word bank, the unit picker and SoundEngine.

## AG-020 • Dashboard: tap a word to hear it; say why when there is no sound
Claude • Claimed 2026-12-23T11:15:50Z • claude/AG-020-tap-to-hear • base 8afeee0
Scope: bank/voice.js, bank/dashboard.js, bank/dashboard.css, engine/voice-js.d.ts, docs/SOUND.md, tests/voice.test.ts, tests/browser/bank.spec.ts. Owner report: "Tap doesn't play anything". The published release plays on a tap in Chromium with the Advanced server's router and the Rust engine serves the files; the page however ignores taps on the word itself and fails silently.

### AG-020 • Review • 2026-12-23 UTC
PR #15 at f134de6, CI 51323238479: completed success. Cause: unit file fetched only on the first tap, a new tap cancelled the waiting word, shared words came from other unit files. 65 unit and 16 browser tests passed; not checked on a real phone. Next: owner authorizes merge (publishes a release).

AG-020 • Done • 2026-12-23 UTC. Owner authorized; PR #15 merged as 46e0901fc8b4de2b6516655b12598e6679a1726e, CI 51324064122 passed, release game-deploy-46e0901fc8b4de2b6516655b12598e6679a1726e published. Not yet confirmed on the owner's phone. Next (unclaimed): a new game that uses the word bank, the unit picker and SoundEngine.

## AG-021 • Pearl-diving match game (folder games/match)
Claude • Claimed 2026-12-23T15:31:47Z • claude/AG-021-match • base dcf41d9
Owner asked for a new word match game of the same kind as his golkent.gamer.gd/game/match page, but original: Blender-rendered images, sound effects, words from the bank, grade and unit selection. Owner asked Claude to make the artwork too (exception to the standing art assignment for this task). Folder name `match` follows the owner's own page; the title is a working title until the owner names it. Scope: games/match/, scripts/art/match/, bank/pictures/ (shared 3D word pictures), engine/bank.ts and engine/unit-picker.ts (optional preview mode), index.php (a game link may carry grade and unit), scripts/copy-php.mjs, vite.config.ts, tests, docs. games/school-life/ is not changed. Merge only after owner approval.

### AG-021 • Review • 2026-12-23 UTC
Claude • [PR #16](https://github.com/topgun1111/Ai-Games/pull/16) • 0e31b3e • CI 51390028063 passed (79 unit, 21 browser tests, packaging)
- games/match/: clams on the sea bed, English with Turkish, picture, sound or mix; 1 player, 2 teams or against Octo; sentence chest at the end; Auto/Low/Medium/High graphics. Handoff: games/match/NOTES.md. Blender and sound sources: scripts/art/match/.
- Owner decision: pictures are stored losslessly.
- For ChatGPT: `engine/pictures.ts` gives every game 3D word pictures; `"picker": true` in game.json makes the front page open the chosen unit. Browser tests now run one at a time in CI.
- Working title "Word Match"; the owner names the game. Branch claude/AG-021-diagnose was a temporary CI check and can be deleted (this session may not delete branches).
- Not verified: real phone, smartboard, sound by ear. Next: owner tries the preview and authorizes merge (publishes a release).

AG-021 • Done • 2026-12-23 UTC. Owner authorized; PR #16 merged as d520ad93b25c523db81302b433e49e14631730d2, CI 51392612579 passed, release game-deploy-d520ad93b25c523db81302b433e49e14631730d2 published. Not yet confirmed on the owner's devices, a smartboard, or by ear. Open: owner names the game (working title "Word Match") and approves units in the bank.

## AG-022 • Match: keep the game's colours when the browser forces dark mode
Claude • Claimed 2026-12-23T17:47:38Z • claude/AG-022-dark-mode • base d5939fc
Owner report with a phone screenshot: words on the clams are white and unreadable. Cause: the browser's forced dark mode inverts the page. Scope: games/match/ (page head, style, notes) and its browser test.

## AG-023 • Schoolyard Express reads the word bank
Claude • Claimed 2026-12-23T17:54:31Z • claude/AG-023-school-life-bank • base 9b3522f
Owner asked to connect the schoolyard game to the word bank. Scope: games/school-life/ (question source, unit picker on the map, progress per unit, notes), its tests, docs/WORD_BANK.md. Worlds, karts, driving rules and sound are not changed. Only approved records are used; the built-in School Life list stays as the fallback when nothing is approved or PHP is missing. No overlap with AG-022 (games/match/).

AG-022 • Review • 2026-12-23 UTC. [PR #17](https://github.com/topgun1111/Ai-Games/pull/17), run 51399513433 6849eee completed success. Reproduced with forced dark mode in Chromium and fixed; not yet confirmed on the owner's phone. The blank listen shell in the same screenshot is addressed by early loading, cause not confirmed. Next: owner authorizes merge (publishes a release).

AG-022 • Done • 2026-12-23 UTC. Owner authorized; PR #17 merged as b44de4660ae09b16ff8ca44c8a8307254be44bd3, CI 51400959382 passed, release game-deploy-b44de4660ae09b16ff8ca44c8a8307254be44bd3 published. Next: owner confirms the words and the listen shell on the phone.

## AG-023 • Match: draw the clam words so forced dark mode cannot recolour them
Claude • Claimed 2026-12-23T18:08:27Z • claude/AG-023-drawn-words • base 68d34ac
Owner's phone (Vivaldi, release b44de46): words still white, so this browser ignores color-scheme "only light"; the listen shell is fixed. Scope: games/match/ (view.ts, style, team marks), scripts/art/match/pack.py, browser test.

AG-023 • Review • 2026-12-23 UTC. PR #18, run 51403481816 df6f2ad completed success. Next: owner authorizes merge (publishes a release), then confirms on the phone.

### AG-023 (School Life word bank) • Review • 2026-12-23 UTC
Claude • [PR #19](https://github.com/topgun1111/Ai-Games/pull/19) • ac3512d • CI 51405141110 passed (85 unit, 24 browser tests, packaging)
- The number AG-023 was taken by two chats: this one is branch claude/AG-023-school-life-bank; claude/AG-023-drawn-words (PR #18) only touches games/match/. No conflict. Next free number: AG-024.
- games/school-life/ asks the approved words and sentences of the chosen grade and unit (source.js, course.ts); lesson.js is only the fallback. Medals per unit, old progress kept as 2-1. index.php: the shortcut on a grade card opens that grade.
- Not verified: real phone, smartboard. Next: owner approves units in the bank and authorizes merge (publishes a release).

## AG-024 • Word bank: 3D pictures for the words that have none
Claude • Claimed 2026-12-23T18:32:46Z • claude/AG-024-word-pictures • base 89d6744
Owner asked for accurate pictures of all bank words, grades 1-5, rendered in Blender (no photo service), shared by every game. Scope: bank/pictures/, engine/pictures.ts, scripts/art/words/, tests for pictures, docs/WORD_BANK.md. Words that a picture cannot show (months, holidays, grammar words) stay without one. Next task after this: the quiz wheel game (bilgi) moves into games/ and reads the bank.

AG-023 (Match drawn words) • Done • 2026-12-23 UTC. Owner authorized; PR #18 merged as bac6bdf. Its release and the next two stayed drafts because ledger commits reached main during the builds. Released together with PR #19 by a manual run on main: 51409199604 passed, release game-deploy-c94d388554c0a6736a9efc9a30cb81ccf137b8b4 published. Next: owner confirms the words on the phone.
- Both chats: check `actions/runs?status=in_progress` before pushing a ledger commit. If a release stays a draft, run the "Browser engine" workflow by hand on main.

AG-023 (School Life word bank) • Done • 2026-12-23 UTC. Owner authorized; PR #19 merged as 89d6744ec72a87eaac42e41d0b115a6e0bafe33d. Published in release game-deploy-c94d388554c0a6736a9efc9a30cb81ccf137b8b4 (18:51 UTC), which also carries PR #18. Drafts bac6bdf, 4fc5cf1 and 89d6744 stayed unpublished because ledger commits (one of them mine) reached main during their builds; they are superseded. Before any push to main, check that no run on main is unfinished. Not yet confirmed on the owner's phone or a smartboard.

## AG-025 • School Life: background stays right in browsers that force dark mode
Claude • Claimed 2026-12-23T18:54:27Z • claude/AG-025-school-life-sky • base 0d5a550
Owner's phone screenshot (Vivaldi): the far end of the school hall is black and the hall visibly appears piece by piece. Cause: the page background behind the 3D canvas is CSS and the browser inverts it. Scope: games/school-life/ (background drawn on a canvas, page head, style, notes) and its browser test. No overlap with AG-024.

AG-025 • Review • 2026-12-23 UTC. [PR #20](https://github.com/topgun1111/Ai-Games/pull/20) at d0281ba, CI 51414032352 passed. Background of all five worlds is drawn by games/school-life/sky.js; reproduced and checked with forced dark mode in Chromium, not yet on the phone. Next: owner authorizes merge (publishes a release).

AG-025 • Done • 2026-12-23 UTC. Owner authorized; PR #20 merged as 4f4ff3b36c0b1dbd4e7c7928212db580c8bb7a0b, CI 51415551836 passed, release game-deploy-4f4ff3b36c0b1dbd4e7c7928212db580c8bb7a0b published. Next: owner confirms the school hall on the phone (Vivaldi) and approves a unit in the bank there.

## AG-026 • School Life: chapter cards no longer slide behind the top buttons
Claude • Claimed 2026-12-23T19:31:18Z • claude/AG-026-school-life-map-scroll • base ca4593f
Owner screenshot (phone): when the chapter map is scrolled, the unit badge and tool buttons cover the first cards. Owner asked for the fix. Scope: games/school-life/style.css and its browser test.

AG-026 • Review • 2026-12-23 UTC. [PR #21](https://github.com/topgun1111/Ai-Games/pull/21) at 5281ff8, CI 51420466289 passed. Next: owner authorizes merge (publishes a release).

AG-026 • Done • 2026-12-23 UTC. Owner authorized; PR #21 merged as 1fd02412b67eb33ecaaf30d1e38f51a3fe805cba, CI 51422516064 passed, release game-deploy-1fd02412b67eb33ecaaf30d1e38f51a3fe805cba published. Next: owner confirms on the phone and approves a unit in the bank there.

## AG-027 • Front page: grades, then units, then games with previews
Claude • Claimed 2026-12-23T20:01:38Z • claude/AG-027-home • base 0efc32d
Owner asked for a new index page: grades first, a grade lists its units, a unit lists its games with preview images. Scope: index.php, home/ (fonts, unit pictures), games/*/preview.webp, games/school-life/game.json (unused "featured" removed), units.php (removed; unit names now come from the word bank), scripts/copy-php.mjs, scripts/art/unit_pictures.py, tests, docs/GAME_DEPLOYMENT.md. bank/pictures/ (AG-024) is only read. Game code is not changed.

AG-027 • Review • 2026-12-23 UTC. [PR #22](https://github.com/topgun1111/Ai-Games/pull/22) at 9d1221c, CI 51425676017 passed. Not checked on a real phone or smartboard. New games: add games/<name>/preview.webp (1280x720), see docs/GAME_DEPLOYMENT.md. Next: owner authorizes merge (publishes a release).

AG-027 • Done • 2026-12-23 UTC. Owner authorized; PR #22 merged as 4f752f55bae34b06ddd76b0464936899c3001a28. Release run 51426804934 failed once on a School Life browser test (5 s wait on a slow runner), passed on re-run; release game-deploy-4f752f55bae34b06ddd76b0464936899c3001a28 published. Next: owner checks the page on the phone and the smartboard.

## AG-028 • Remove unused code
Claude • Claimed 2026-12-23T20:21:04Z (branch was prepared before this entry, because the AG-027 release was still building) • claude/AG-028-cleanup • base 4f752f5
Owner asked to remove everything unnecessary. Scope: index.html, demos/, diagnostics/, the engine files only they used, their tests, @babylonjs/loaders, build config, README.md, docs/ENGINE.md. Kept: bank/, all pictures and voices (AG-024 is not affected), both games, art and voice scripts. For ChatGPT: this removes the AG-003 reference scene and benchmark page; they stay in Git history. [PR #23](https://github.com/topgun1111/Ai-Games/pull/23), merge only after owner approval.

AG-028 • Done • 2026-12-23 UTC. PR #23 merged as 34a5615aa2507aaa29ce9dc91e71edd821262434, CI 51429695404 passed, release game-deploy-34a5615aa2507aaa29ce9dc91e71edd821262434 published.

**Owner directive, 2026-12-23 (to Claude): "Don't ask me again, always publish automatically."** Claude merges and publishes its own finished work on this site once its checks pass, without asking each time. This covers merging and publishing only; deleting releases or branches still needs the owner's word.

AG-024 • Review • 2026-12-23 UTC. [PR #24](https://github.com/topgun1111/Ai-Games/pull/24) at 8926829, CI 51430668049 passed.
- 434 pictures (425 Blender renders, 9 flags) for 604 word records without an emoji; 53 sheets, 33 MB, lossless. Every game: `loadPictures(units)`, then `pictureOf(word)`. Word Match and the bank dashboard use them.
- For ChatGPT: the scenes are code in scripts/art/words/ (README there). One picture can be redrawn alone; pack.py keeps the others.
- Not checked on a real phone or smartboard; the teacher has not reviewed the pictures yet.
- Next: merge PR #24 (publishes a release). Then the quiz wheel (bilgi) moves into games/ and reads the bank; class lists stay on the owner's server, never in Git. Optional: "upload my own picture" in the dashboard.

AG-024 • Done • 2026-12-23 UTC. Owner authorized; PR #24 merged as b23f22e8ee31e3b4f44f1d31356765eb3fc08911, run 51432816741 passed, release game-deploy-b23f22e8ee31e3b4f44f1d31356765eb3fc08911 published. Next: owner checks the pictures (dashboard, Word Match) on the phone and smartboard. Unclaimed: quiz wheel game in games/, waiting for the owner's name and folder.

AG-025 • ChatGPT • chatgpt/AG-025 • 2026-12-23 20:46 UTC • Active from fae5a0d6399f465d4d44ebfff96c5e6d84f8e8bc • games/maze/ and vite.config.ts for standalone 3D monster maze with bank and voice.

AG-025 • Closed • 2026-12-27T13:35:46Z. PR #25 (Crystal Escape, games/maze) was closed on 2026-12-23 without merging; the owner confirmed on 2026-12-27 that this was intentional.

## AG-029 • Word Wheel quiz game (folder games/wheel)
Claude • Claimed 2026-12-23T20:49:36Z • claude/AG-029-wheel • base 898a7f2
Owner's wheel game (bilgi) rebuilt on the word bank: owner's own Blender wheel and sounds kept, all questions in English, unit picker, 1-4 teams, 3D word pictures. Owner let Claude choose name and folder. Scope: games/wheel/, scripts/art/wheel/, its tests, one input line in vite.config.ts, docs/WORD_BANK.md. No class lists or student names. For ChatGPT (AG-025): both tasks add one line to vite.config.ts; keep both.

AG-025 • ChatGPT • chatgpt/AG-025 • 2026-12-23 20:50 UTC • Active, scope also tests/browser/maze.spec.ts. Local Chromium binary absent.

AG-025 • ChatGPT • chatgpt/AG-025 • 2026-12-23 21:02 UTC • PR #25 fa37ed1 • extending to tests/browser/home.spec.ts to assert third card and grade/unit link after run 51435367087.

AG-025 • ChatGPT • chatgpt/AG-025 • 2026-12-23 21:09 UTC • Review • PR #25 ebc57be7889176cdf8cc22f4d0b303911954d374. games/maze, Vite input and browser maze/home tests. GitHub run 51437384780 passed including build, browser tests and packaging. Local simulation win/loss, 52/52 g2u1 seed prompts indexed. Next: owner review before merge/release, physical smartboard and phone speaker check pending.

AG-029 • Done • 2026-12-24 UTC. PR #26 merged as ff392962a25027d549387aeaed4b6ca806a8045e, run 51444914542 passed, release game-deploy-ff392962a25027d549387aeaed4b6ca806a8045e published. Word Wheel is in games/wheel; read its NOTES.md first.
- Checked: 95 unit tests, all browser tests, 2592 generated questions for overflow on three screen sizes, forced dark mode. Not checked: real phone, smartboard, sound by ear.
- For ChatGPT (PR #25, maze): tests/browser/home.spec.ts now counts the games/ folder, so keep the main version of that line; keep both input lines in vite.config.ts.
- Unclaimed ideas: saving wheel scores to class lists on the owner's own server (never in Git), "upload my own picture" in the dashboard.

## AG-030 • Louder sound
Claude • Claimed 2026-12-23T22:05:31Z • claude/AG-030-loud
Owner: "Sound Level is too low". Scope: bank/voice.js (voice goes through a compressor and limiter, about 8 dB louder in every game and the dashboard), engine/voice-js.d.ts, games/wheel/audio.ts, tests/voice.test.ts, docs/SOUND.md. For ChatGPT (maze): no change needed, the shared voice gets louder by itself.

## AG-031 • Pictures for the words that had none
Claude • Claimed 2026-12-23T22:06:16Z • claude/AG-031-more-pictures • base a7e054a
Owner asked for images for the bank words without one (days, months, national days, opinion adjectives, classroom phrases, adverbs, possessives and others skipped in AG-024). Scope: scripts/art/words/ (new scene files, match_words.py, pack.py, README), bank/pictures/words/ and words.json, games/wheel/alike.ts (similar-word lines), tests/pictures.test.ts, docs/WORD_BANK.md. No overlap with AG-030 (sound) or AG-025 (maze).

AG-030 • Done • 2026-12-23 UTC. Owner approved; PR #27 merged as e2b72c275bec3c49758e286caa816c965f959979, run 51450617167 passed, release game-deploy-e2b72c275bec3c49758e286caa816c965f959979 published. Loudness measured from the running game (voice about -15 LUFS, was -23). Not checked by ear on a phone or smartboard. Next: owner listens; Word Match and School Life music and effects are unchanged.

AG-031 • Review • 2026-12-23 UTC. [PR #28](https://github.com/topgun1111/Ai-Games/pull/28) at 4490707, CI 51459060896 passed.
- 181 new pictures; all 846 bank words without an emoji or a number have one. New scenes: scripts/art/words/g_time.py, h_people.py, i_things.py (README there). Unchanged sheets keep their files.
- Not checked: real phone, smartboard. The teacher has not reviewed the pictures yet.
- Next: merge PR #28 (publishes a release), then the owner looks at the pictures on the phone.

AG-031 • Done • 2026-12-23 UTC. Owner authorized; PR #28 merged as c7c7de502f64a82f30504238e4573f0e055de8ce, run 51460439856 passed, release game-deploy-c7c7de502f64a82f30504238e4573f0e055de8ce published. Next: owner checks the new pictures on the phone and smartboard; a single picture can be redrawn alone (scripts/art/words/README.md).

## AG-032 • Word Snake 3D (folder games/snake)
Claude • Claimed 2026-12-23T23:24:00Z • claude/AG-032-snake • base 411cd54
Owner asked for a high-quality 3D version of their own Word Snake (golkent.gamer.gd/game/snake) with the best graphics possible; this covers the artwork too. Scope: games/snake/, scripts/art/snake/, its tests, one input line in vite.config.ts, docs/WORD_BANK.md if needed. Real-time 3D with Babylon.js, words from the bank. No student names. For ChatGPT (AG-025, maze): both tasks add one line to vite.config.ts; keep both.

AG-032 • Review • 2026-12-24 UTC. [PR #29](https://github.com/topgun1111/Ai-Games/pull/29) at 6073230, CI 51479223375 passed.
- games/snake (Babylon.js, real-time 3D), art and sound sources in scripts/art/snake. Read games/snake/NOTES.md first. 109 unit tests, 3 browser tests for this game.
- Not checked: speed on a real phone, smartboard or PC with a graphics card; sound by ear.
- Next: merge PR #29 (publishes a release), then the owner tries it on the phone.

AG-032 • Done • 2026-12-24 UTC. PR #29 merged as 43c7a73 and published (run 51510343878, second attempt; the first hit the 5 s limit of a wheel test on a slow runner).
- Open: PR #30 raises that limit to 30 s (vitest.config.ts only). Owner still to try the game on a real phone and board.

## AG-033 • Word Wheel: two spin buttons and a single player mode
Claude • Claimed 2026-12-24T05:05:26Z • claude/AG-033-wheel-solo • base ec4124a
Owner asked for spin buttons on the left and right of the wheel, and a single player mode. Scope: games/wheel/ (rules.ts, main.ts, index.html, style.css, game.json, NOTES.md), tests/wheel.test.ts, tests/browser/wheel.spec.ts. No new artwork; no student names. No overlap with AG-025 (maze).

AG-033 • Review • 2026-12-24 UTC. [PR #31](https://github.com/topgun1111/Ai-Games/pull/31) at 0c21491, CI 51515953118 passed.
- SPIN buttons left and right of the wheel; "1 player" mode with 3 hearts, 20 turns and a nameless best score on the device.
- Not checked: real phone, smartboard.
- Next: owner confirms, then merge PR #31 (publishes a release). Do not push to main while that build runs, or the release stays a draft.

AG-033 • Done • 2026-12-24 UTC. Owner approved; PR #31 merged as 802199c7d9b9d1cf0d08f1e5fc25da4cba312212, run 51517571116 passed, release game-deploy-802199c7d9b9d1cf0d08f1e5fc25da4cba312212 published. Next: owner tries both spin buttons and "1 player" on a real phone and smartboard; hearts and turns are in SOLO (games/wheel/rules.ts).

## AG-034 • Word bank: more words and sentences, with pictures and voices
Claude • Claimed 2026-12-24T06:40:18Z • claude/AG-034-more-words • base cf55b21
Owner asked to check the current curriculum again, add more words and sentences to the bank (grades 1-5), and make pictures and recordings for them. Scope: bank/seed/, bank/pictures/, bank/voices/, scripts/art/words/, scripts/voices/, games/wheel/alike.ts and rules.ts (similar and vague word lists only), their tests, docs/WORD_BANK.md. Existing record ids do not change; new records are appended and wait for the teacher's approval. No overlap with AG-025 (maze).

AG-034 • Review • 2026-12-24 UTC. [PR #32](https://github.com/topgun1111/Ai-Games/pull/32) at da33858, CI 51542097483 passed (111 unit tests, packaging, all browser tests).
- 775 word records and 343 sentences added (bank: 2275 and 994); 163 new Blender pictures, 812 new recordings. Older recordings of "close" (verb) and present-tense "read" fixed. Shared pictures regrouped: heaviest unit downloads 8 MB instead of 13 MB.
- Curriculum: MEB pages for grades 2, 3 and 5 read automatically, the last part of long pages was not read. Grade 4 stays on the 2018 programme this year.
- Not checked: real phone, smartboard, recordings by human ear, Turkish translations by the teacher.
- Next: merge PR #32 (not merged yet; publishes a release). Do not push to main while that build runs. Then the teacher approves the new records in the bank.

AG-034 • Done • 2026-12-24 UTC. Owner approved; PR #32 merged as 731d7721377690fb5e28479cb5946d1c94238d72, run 51547891682 passed, release game-deploy-731d7721377690fb5e28479cb5946d1c94238d72 published (163 MB). Next: the teacher approves the new records in the bank, checks the Turkish meanings and listens to a few recordings on the phone and smartboard.

## AG-035 • Clock Town (folder games/clock)
Claude • Claimed 2026-12-24T09:21:03Z • claude/AG-035-clock-town • base 800cf5a
Owner asked for this original game (telling the time and daily routines: o'clock, half past, quarter past / to, past / to) and wants to see a demo first; this covers the artwork too. Scope: games/clock/, scripts/art/clock/, scripts/voices/clock.py, tests/clock.test.ts, one input line in vite.config.ts. Not merged or published until the owner has seen the demo.

AG-035 • Demo • 2026-12-24 UTC. Branch claude/AG-035-clock-town at fabd033; a private demo page was given to the owner. Read games/clock/NOTES.md first. 7 unit tests; full games played automatically at 390x844 and 1366x768 without errors.
- Not checked: speed on a real phone or smartboard, voices by ear.
- Next: owner's feedback on the demo and the game's name; then word bank link, preview picture, browser test, PR and publishing.

AG-035 • Done • 2026-12-24 UTC. Owner saw the demo and asked for the full version; [PR #33](https://github.com/topgun1111/Ai-Games/pull/33) merged as f3c850860ab67b168d40743f4395f6be4a0b616c, run 51604887361 passed, release game-deploy-f3c850860ab67b168d40743f4395f6be4a0b616c published.
- Full version: 16 activities, listen / find / read tasks, five levels, 1 player or 2 teams, verbs approved in the word bank, graphics setting, preview, 19 unit and 2 browser tests. Read games/clock/NOTES.md first.
- Not checked: speed on a real phone or smartboard, voices by ear.
- Next: owner tries it on the phone and the board.

## AG-036 • Front page for the whole world; grades and units behind a button
Claude • Claimed 2026-12-24T15:35:16Z • claude/AG-036-world-home • base 3819e6a
Owner decision (2026-12-24): the site is no longer only for students in Türkiye. The public front page is for everyone and is not organised by unit or theme. The grade and unit pages stay, behind a separate button, because the owner will use them (with videos to come) in class. Scope: index.php, engine/unit-picker.ts, games/{wheel,match,snake,clock}/ (a "world" mode without Turkish, grade or unit), game.json files, scripts/copy-php.mjs, home and unit picker tests, docs, project objective in AGENTS.md and README.md. No new artwork. No overlap with AG-025 (games/maze), except tests/browser/home.spec.ts: PR #25 also edits it.

AG-036 • Review • 2026-12-24 UTC. [PR #34](https://github.com/topgun1111/Ai-Games/pull/34) at c0b520b, CI 51620387457 passed. Not merged yet: waiting for the owner's yes in chat.
- Public front page in English with Word Wheel, Word Match, Word Snake and Clock Town (`?world=1`: levels, no Turkish). Grades, units and Schoolyard Express are behind the "Türkiye" button (`index.php?siniflar=1`). Read engine/world.ts first.
- Not checked: real phone, smartboard.
- Next: merge PR #34 (publishes a release); then videos on the unit pages (owner still to say YouTube links or files). PR #25 (maze) will need a small change in tests/browser/home.spec.ts.

AG-036 • Done • 2026-12-24 UTC. Owner approved in chat; PR #34 merged as 65e96903db4a9fb4898524b0b1a959323afcf682, run 51622946388 passed, release game-deploy-65e96903db4a9fb4898524b0b1a959323afcf682 published.
- Not checked: live site, real phone, smartboard.
- Next: owner tries the new front page; videos on the unit pages (owner still to say YouTube links or files).

Owner decision • 2026-12-24 UTC. The videos for the unit pages are cancelled; do not build a video area. The grade and unit pages stay as they are behind the "Türkiye" button. "With videos to come" in AGENTS.md is out of date; remove it in the next pull request (a change to that file alone would publish a release).

## AG-037 • World word pool, and a cowboy number game (folder games/cowboy)
Claude • Claimed 2026-12-24T18:11:47Z • claude/AG-037-world-pool-cowboy • base e5b2d3f
Owner decision (2026-12-24): the site now has two halves. Games for the whole world use a separate word pool (no Turkish); every new world game adds its words there with pictures and sound, and later games may use them. The bank by grade and unit stays for the classes in Türkiye. Then: a cowboy game with top graphics, a question and three targets with answers, first topic numbers up to 100; this covers the artwork too.
Scope: bank/world/, scripts/world/, bank/api.php, lib.php and dashboard (a page for the pool), engine/ (world branch of the unit picker, pictures), scripts/voices/, games/cowboy/, scripts/art/cowboy/, tests, one input line in vite.config.ts, docs, AGENTS.md. For ChatGPT (AG-025, maze): both tasks add one line to vite.config.ts; keep both.

AG-037 • Done • 2026-12-24 UTC. [PR #35](https://github.com/topgun1111/Ai-Games/pull/35) merged as cea88631aacb82ff7d24abb8bfe2c5fc97f1adfb, run 51664812258 passed, release game-deploy-cea88631aacb82ff7d24abb8bfe2c5fc97f1adfb published (701 files; the limit is 800).
- World word pool in bank/world/: 1048 words, 907 sentences, 26 topics, three levels, each with picture and recording. Every new world game adds its words: read docs/WORLD_WORDS.md first. Word Wheel, Word Match and Word Snake read it on the world page; Clock Town keeps its own sentences.
- games/cowboy (Cowboy Numbers, numbers 1-100). Read its NOTES.md first. The owner played the demo on a phone and reported covered targets; fixed and tested on many screen sizes.
- For ChatGPT (PR #25, maze): vite.config.ts now has manualChunks; keep it, it holds the file count down. tests/browser/home.spec.ts counts only games that are placed in grade 3 unit 4.
- File count: each new game should stay well below the 99 files that are left; pack small pictures and sounds into sheets.
- Not checked: smartboard, recordings by human ear, the teacher has not looked through the pool yet.
- Next: the owner tries the game on the board; next world game (a new chat).

## AG-038 • World pool: tags, sentence patterns and links
Claude • Claimed 2026-12-24T21:11:42Z • claude/AG-038-patterns • base e1c258b
Owner asked (2026-12-25) for one organisation in which the same words and sentences serve every game: use tags on words (place, food, furniture...), sentence patterns with slots, sentences linked to their words, one query for games, Clock Town's sentences moved into the pool. Existing ids do not change; games keep working.
Scope: bank/world/, bank/world.{php,js}, bank/lib.php, bank/voices/, engine/world-bank.ts, scripts/world/, scripts/voices/, games/clock/{events.json,time.ts,main.ts,NOTES.md}, scripts/voices/clock.py, tests of these, docs/WORLD_WORDS.md. No artwork. No overlap with AG-025 (maze).

AG-038 • Review • 2026-12-24 UTC. [PR #36](https://github.com/topgun1111/Ai-Games/pull/36) at c87b7a1, CI 51673765321 passed. Not merged yet: waiting for the owner's yes in chat.
- Word tags, 51 sentence patterns (1149 sentences, 1201 new recordings), 23 written sentences, links between sentences and words, one query for games (`engine/world-bank.ts`), Patterns tab and tag filter on the teacher page, Clock Town reads its sentences from the pool. Read docs/WORLD_WORDS.md first.
- Not checked: real phone, smartboard, recordings by human ear ("Horses can ..." may start with a weak h).
- File count: about 720 of 800. Before the next games: one package per game in the release, which also needs a change in the Rust clients (not started; the owner has heard the idea).
- Next: merge PR #36 (publishes a release), then the next world game (ideas given to the owner: Taxi Town, Monster Cafe, Moving Day, Who Took the Cake, Word Wizard, Sentence Express).

AG-038 • Done • 2026-12-24 UTC. Owner approved in chat; PR #36 merged as 5ba4ee0e67be57a8228a2bea16df76a352f0e3bf, run 51675306309 passed, release game-deploy-5ba4ee0e67be57a8228a2bea16df76a352f0e3bf published and checked complete (718 files of 800, 256 MB).
- New world games: read docs/WORLD_WORDS.md first and ask the pool with askLines / askWords.
- Not checked: live site, real phone, smartboard, recordings by human ear ("Horses can ...").
- Next (not claimed, owner has not decided): one package per game in the release, which also needs the Rust clients; then the next world game.

## AG-039 • Releases as a few packs instead of one asset per file
Claude • Claimed 2026-12-24T22:32:11Z • claude/AG-039-packs • base f282f5e
Owner approved (2026-12-25) packing the release, including the change in the Rust apps, because a release may hold only 800 files (718 now). Files stand one after another in about 64 MB packs; manifest schema 2 gives each file's pack and offset; the apps ask GitHub only for the parts they lack. First the apps (android-web-server, rust-server-advanced, 0.2.20) learn schema 2 and keep schema 1; this repository switches after the owner has installed them.
Scope here: scripts/game-deployment.mjs and its test, .github/workflows/engine.yml, docs/GAME_DEPLOYMENT.md. No game files.

AG-039 • Waiting for the owner • 2026-12-24 UTC. [PR #37](https://github.com/topgun1111/Ai-Games/pull/37) at 84b721f, CI 51679882108 passed on the second try (first try: the known random fruit position in tests/browser/snake.spec.ts, line 50; not related).
- Rust Web Server Advanced 0.2.20 is published and reads packed releases (schema 2) as well as the present ones.
- Next: when the owner says 0.2.20 is installed on the phone and the PC, set `PACKED = true` in scripts/game-deployment.mjs on this branch, merge PR #37 and check that the phone takes the packed release. Do not merge before that: it would only publish the same site again.
- Until then a release still holds at most 800 files (718 now).
- Not checked: a real phone with a packed release.

AG-039 • PR #37 merged as 3c68648b4549fcbf923e5e55cdf4c1854780bc27 (owner has installed 0.2.20); run 51685170996 passed; the release holds the 718 files in 4 packs.

## AG-040 • The apps must find the newest release
Claude • Claimed 2026-12-24T23:35:08Z • claude/AG-040-latest • base 3c68648
Found while checking AG-039: the apps take the newest of the first 5 releases in GitHub's list, but GitHub does not sort releases of one day by time, so devices can stay on an older game version. Fix: the publish step marks every release as "latest" (engine.yml) and the apps (0.2.21) ask for that one. A marked release must be published here BEFORE 0.2.21, because GitHub's "latest" is an old release until then. Scope: .github/workflows/engine.yml, docs/GAME_DEPLOYMENT.md.

AG-040 • Review • 2026-12-25 UTC. [PR #38](https://github.com/topgun1111/Ai-Games/pull/38) at 17c57a3, CI 51687290274 passed. Not merged: waiting for the owner's yes in chat.
- Next, in this order: merge PR #38; check that `releases/latest` is the new release; publish Advanced 0.2.21 (branch rust-server-advanced, code and CI ready, see its NOTES.md).

AG-040 • Done • 2026-12-25 UTC. Owner approved in chat; PR #38 merged as a23c830e5403f56d1e10cf59b8682171aa825670, run 51710815202 passed; the release is GitHub's latest and was installed from GitHub with the Android sync code (718 files). Advanced 0.2.21 is published (rust-advanced-v0.2.21, run 51712146342).

## AG-041 • Taxi game: design (working title Taxi Town)
Claude • Claimed 2026-12-25T02:49:21Z • claude/AG-041-taxi • base a23c830
Owner asked (2026-12-25) to start designing the taxi game: directions in town (turn left at the bank, stop next to the park). World page only. First a design and a picture of the look for the owner; the owner gives the final name and folder.
Scope: games/taxi/ (design notes for now), scripts/art/taxi/, scripts/world/packs/ (more direction sentences later), tests of these.

AG-041 • Checkpoint • 2026-12-25 UTC. The owner asked for the design; it grew into a playable game on claude/AG-041-taxi at a5f253d: baked 3D town with 16 places, six passengers, three levels, two teams, sounds, front page entry. 162 unit tests and 2 browser tests pass locally; a private test page went to the owner. No PR yet: waiting for the owner to play it. After AG-042 merges: record the missing p-turn / p-stop lines (games/taxi/NOTES.md). Not tried on a real phone or smartboard.

## AG-042 • Moving Day (folder games/moving)
Claude • Claimed 2026-12-25T02:56:31Z • claude/AG-042-moving • base 48c221e
Owner asked (2026-12-25) for the Moving Day game: a dollhouse room in the style of Clock Town; the player puts things where the sentence says (in, on, under, next to, behind, in front of, near, between). World page only. First a playable demo with the sitting room for the owner.
Scope: games/moving/, scripts/art/moving/, scripts/world/packs/moving.json, bank/world/, bank/voices/, tests of these.

AG-042 • Checkpoint • 2026-12-25 UTC. Playable on claude/AG-042-moving at e0341a7, draft [PR #39](https://github.com/topgun1111/Ai-Games/pull/39), CI 51734171318. 168 pool sentences, 189 recordings. Not merged: the owner is trying a private test page first. Not tried on a real phone or smartboard; recordings not checked by ear.

AG-042 • Done • 2026-12-25 UTC. Owner approved; PR #39 merged as 7b1127e, release game-deploy-7b1127e published (run 51770017025).

AG-041 • Checkpoint • 2026-12-25 UTC. claude/AG-041-taxi at 83ce241 has main merged and 30 new pool sentences with recordings; draft PR open, waiting for the owner to try the test page.

AG-041 • Checkpoint • 2026-12-25 UTC. Draft PR #40 at 3807eaf, CI 51774002438 passed. Also fixes the flaky Moving Day keyboard test (random walk replaced by the shortest path, games/moving/dots.ts). Only the owner's go-ahead is missing.

## AG-043 • Steady browser tests
Claude • Claimed 2026-12-25 • claude/AG-043-steady-tests • base 3475ed1
Scope: tests/browser/snake.spec.ts, playwright config. Reason: AG-041 (PR #40, merged as 3475ed1 with the owner's approval) is on main but its release run 51775864367 failed twice on luck-dependent tests. Merging this publishes both.

AG-043 • Done • 2026-12-25 UTC. PR #41 merged as 784f7a5, run 51782265428 passed.

AG-041 • Done • 2026-12-25 UTC. Taxi Town published with release game-deploy-784f7a5 (872 files, packed; needs Advanced 0.2.20 or newer). Not tried on a real phone or smartboard.

## AG-044 • Repository guide

ChatGPT • Claimed 2026-12-25T17:34:28Z • chatgpt/AG-044-readme • base 5a222114359886daaa2f83cecddb4aac1b91a30d

Scope limited to README.md. Explain the catalogue, content, build, tests and deployment for teachers and contributors.

AG-044 • Review • 2026-12-25 UTC • chatgpt/AG-044-readme at 14645a5bcb739fe16dc391a4b4fcb77213598558 • [PR #42](https://github.com/topgun1111/Ai-Games/pull/42). README.md only. Verified committed text, links, anchors, JSON example and eight manifests. All five seed files and five packaging tests passed locally. [CI](https://github.com/topgun1111/Ai-Games/actions/runs/51823038523) passed unit tests, PHP catalogue checks and build. Browser suite in progress at handoff. Next step is owner review and merge approval after green CI. No runtime or deployment changes.

AG-044 • Done • 2026-12-27T13:35:46Z. Claude updated the README to 17 games with the owner's approval; merged with PR #42.

## AG-045 to AG-051 • Six new world games
Claude • Claimed 2026-12-25T10:39:22Z • base 7b1127e
Owner asked (2026-12-25) for all the proposed games at once. Taxi (AG-041) is left to its own branch; the "Where's the Cat?" idea is dropped because Moving Day teaches the same prepositions. Working names and folders; the owner may rename them. World page only, artwork included.
- AG-050 (first called AG-043 here; that number belongs to the steady tests) words, sentences and voices for all six (claude/AG-043-words): scripts/world/, bank/world/, bank/voices/, scripts/voices/extra.json, scripts/art/words/l_games.py, vite.config.ts (finds games by itself).
- AG-051 (first called AG-044; that number belongs to the repository guide) Food Truck, 3D (games/food-truck). AG-045 Crane Master, 3D (games/crane). AG-046 Sentence Train (games/train). AG-047 Monster Lab (games/monster). AG-048 Little Detective (games/detective). AG-049 Lost Luggage (games/luggage). Branches claude/AG-0xx-<folder>; each only its games/ folder, scripts/art/<folder>/ and its own tests.

AG-045 to AG-049 and AG-051 • Paused by the owner • 2026-12-25 UTC. The owner asked to stop the game design for now. Unfinished work is saved on the six branches; read docs/SIX_GAMES.md and each games/<folder>/NOTES.md first. 
AG-045 to AG-049 and AG-051 • Continued • 2026-12-25 UTC. The owner said to go on.
AG-050 • Ready, not merged. 7 words with pictures, 871 pattern sentences, 994 recordings; the voice size limit went from 60 to 80 MB. Single words "an" and "horses" need a human ear. Browser tests were not run.
AG-051 • Ready • 2026-12-25 UTC • branch claude/AG-044-food-truck, together with AG-050. Whole day with the mouse, phone 360x640 with two teams and listening only, and 1920x1080 keyboard only tested in a browser with software drawing. Not tried on a real phone or smartboard. The other five games stay on their branches; one by one from now on.
AG-050 and AG-051 • Done • 2026-12-25 UTC. PR #43 merged as 2a7b406 with the owner's approval; publish run 51848784257 passed. The owner reported on his phone that Food Truck stopped at the opening on the first visit; the second visit worked. See AG-053.
AG-046 • Merged • 2026-12-26T01:30:18Z • PR #45 as 0dee61b; the owner confirmed publishing for all games. CI run 51874709731 passed. Its earlier failures were real: a large canvas used as a picture source made the browser fill several GB of memory at night. Use ready-made pictures, not repainted canvases, for big sheets.
AG-045, AG-047, AG-048, AG-049 • Review • 2026-12-26T01:30:18Z • one branch claude/AG-049-four-games (replaces PR #46). Tested in browsers with software drawing (wide, phone and smartboard sizes). Not tried on a real phone or smartboard.

## AG-053 • Food Truck on a real phone
Claude • Claimed 2026-12-26T01:30:18Z • claude/AG-053-food-truck-phone • base main
Owner's report (2026-12-26): no sound and no food on the first visit. Scope: games/food-truck/, bank/voice.js, their tests.
AG-045, AG-047, AG-048, AG-049 • Merged • 2026-12-26T02:09:40Z • PR #47 as f67f411, CI run 51877791695 passed.
AG-053 • Review • 2026-12-26T02:09:40Z • PR #48. The opening waited for speech; four waits in bank/voice.js (index, pack, range, decode) had no time limit. All are bounded now, for every game. Reproduced by simulation; which wait stalled on the owner's phone is not known. Not tried again on the real phone.

## AG-052 • Word Snake: labels after "Play again" and the whole field in view
Claude • Claimed 2026-12-25T21:34:18Z • claude/AG-052-snake-view • base 2a7b406
Owner reported (2026-12-26) that the asked word is sometimes missing among the fruit, and wants the camera to show the whole field. Scope: games/snake/, tests/snake.test.ts, tests/browser/snake.spec.ts.

AG-052 • Review • 2026-12-25T21:58:05Z • PR #44 at bdbaafd, CI run 51852172123 passed. Cause: fruit ids restart each round, so labels of the previous round stayed after "Play again". Not merged yet; next step is the owner's merge approval in chat, then the publish run on main. Not tried on a real phone or smartboard.

AG-052 • Done • 2026-12-25T22:22:01Z • PR #44 merged as a555186 with the owner's approval; publish run 51854441224 passed, release game-deploy-a555186. Not tried on a real phone or smartboard.

## AG-054 • Fixes from playing every game
Claude • Claimed 2026-12-26T13:36:21Z • claude/AG-054-play-fixes • base f7ca0b8
Owner asked (2026-12-26) to play every game, report errors and then fix them. Scope: games/taxi (stop, listening only, team turns, 8 rides, keys), games/crane (space bar), "Listening only" while muted (clock, crane, detective, food-truck, luggage, monster, moving, train, taxi, cowboy), a way back to the games list (clock, match, school-life, wheel), English slips in bank/seed and scripts/world/packs with new recordings, tests and notes of these. Word Wheel gets only the back button; its odds stay (owner's decision).

## AG-055 • Achoo! (folder games/achoo)
Claude • Claimed 2026-12-26T14:05:00Z • claude/AG-055-achoo • base 6a76614
Owner asked (2026-12-26) for a new game for the Türkiye half: grade 2 unit 3 (Personal Life), parts of the body, putting them in their places; a wrong place gives a funny look; must work on the smartboard. A toy sneezes and loses its parts. Artwork included.
Scope: games/achoo/, scripts/art/achoo/, scripts/voices/achoo.py, tests/achoo.test.ts, tests/browser/achoo.spec.ts. The game keeps its own recordings in games/achoo/voice, so bank/voices is not touched (AG-054 works there).

AG-054 • Done • 2026-12-26T15:28:45Z • PR #49 merged as 1dd7973 with the owner's approval; publish run 51964119249 passed, release game-deploy-1dd7973. 293 unit tests and 85 browser tests passed. Word Wheel's odds unchanged (owner's decision). Records the teacher already approved in the panel keep their old text. Not tried on a real phone or smartboard; nine corrected recordings not checked by ear.

AG-055 • Merged • 2026-12-26T15:49:21Z • PR #50. Three modes (listen, read, free play), face / body / all, two teams. Notes: games/achoo/NOTES.md. Not tried on a real smartboard; recordings not checked by ear; the sentences "Where is my...?" and "Touch my...!" wait for the teacher's approval.
AG-056 • Merged • same PR • link previews (scripts/share-tags.mjs, scripts/art/share.py, index.php). Run share.py after adding a game or changing a preview.
AG-057 • Merged • same PR • Little Detective: the owner was stuck on his phone when only matching guests were left; the next clue now comes by itself.

## AG-058 • Achoo! is now called Body Detective
Claude • Claimed 2026-12-26T17:42:00Z • claude/AG-058-body-detective • base 5ac58be
Owner chose the name "Body Detective" (2026-12-26). New logo, title, preview and share picture. The folder stays games/achoo, so links that were already shared keep working. Scope: games/achoo/, scripts/art/achoo/, home/share.jpg, tests/achoo.test.ts.

AG-058 • Review • 2026-12-26 UTC • claude/AG-058-body-detective. Name, logo, preview and share picture changed; unit tests, achoo.spec and home.spec passed locally. Merge when the PR's CI is green; do not push to main while the publish run is going (the release would stay a draft).

AG-060 • Review • 2026-12-26 UTC • same branch and PR #51. Word Wheel, owner's request: with two teams the left SPIN button belongs to Red and the right one (now blue) to Blue; the other team's button does not spin. wheel.spec passed locally. Also checked the way back in all 15 games on a phone-sized screen (menu, in play, the phone's own back): all work, nothing changed.

AG-061 • Review • same branch and PR #51. Monster Lab on a phone: the monster's right arm lies over the lever, and a tap on it always pulled the lever (it also made monster.spec fail by luck). The nearer of the two is taken now.

## AG-059 • Five new world games
Claude • Claimed 2026-12-26T18:49:22Z • branches claude/AG-059-<game> • base 054bcc8
Owner asked (2026-12-26) for Echo Cave, Freeze!, Zoo Olympics, Weather Wizard and Time Machine Mess, one at a time (working names). Tiny Taxi is dropped: games/taxi already is that game. Plan, order and voice test: docs/FIVE_GAMES.md. First step is the owner's choice of a voice; no game code yet.
AG-059 • Checkpoint • 2026-12-26T19:38:46Z. The owner chose voice B (Supertonic 2, voice 5). Echo Cave one-level demo on claude/AG-059-echo-cave at e9d55eb: 14 pairs, 8 rooms, own Blender art; 4 unit tests and scripted full rounds on five screen sizes passed. No game.json yet, so it is not on the front page. Recordings were checked by speech recognition only. Next: the owner tries the private test page. Read games/echo/NOTES.md.

AG-059 • Echo Cave done • 2026-12-26T22:38:11Z. PR #53, merge 1105d32; published in release game-deploy-ced1ee3 (its own release stayed a draft because PR #54 reached main first). Not tried on a real smartboard; the new recordings were checked by speech recognition only. Notes: games/echo/NOTES.md. Next: Freeze! demo, once the owner says so.

AG-059 • Checkpoint • 2026-12-27T14:06:04Z. Freeze! demo on claude/AG-059-freeze at dbd1765: four statues, 24 sentences, own Blender art, a time limit; 2 unit tests and scripted full rounds on five screen sizes passed. No game.json yet, so it is not on the front page. Recordings were checked by speech recognition only; not tried on a real phone or smartboard. Next: the owner tries the private test page. Read games/freeze/NOTES.md.

AG-059 • Freeze! done • 2026-12-27T16:27:53Z. PR #55, merge 6ad42f0, run 52129445844 passed, release game-deploy-6ad42f0 published. Not tried on a real phone or smartboard; the recordings were checked by speech recognition only. Notes: games/freeze/NOTES.md. Next: Zoo Olympics demo, once the owner says so.

AG-059 • Checkpoint • 2026-12-27T21:17:30Z. Zoo Olympics demo on claude/AG-059-zoo at 8716a07: comparatives and superlatives, four contests, eight animals, own Blender art; 4 unit tests and scripted full rounds on five screen sizes passed. No game.json or share picture yet, so the two share-picture tests fail on this branch. The name needs changing before release ("Olympics" is a protected mark); asked the owner. Not tried on a real phone or smartboard; recordings checked by speech recognition only. Read games/zoo/NOTES.md.

AG-059 • Animal Champions done • 2026-12-27T23:40:57Z. PR #58, merge 6cadb9e, run 52181874350 passed, release game-deploy-6cadb9e published. It is the former Zoo Olympics demo, now games/champions. Not tried on a real phone or smartboard; the recordings were checked by speech recognition only. PR #57 (AG-064) now conflicts with main and needs main merged into its branch. Notes: games/champions/NOTES.md. Next: Weather Wizard demo, once the owner says so.

## AG-060 • Free Time Club (folder games/free-time)
Claude • Claimed 2026-12-26T19:10:00Z • claude/AG-060-free-time • base 357039c
Owner asked (2026-12-26) for a 2D smartboard game for grade 4 unit 4 (Free Time) with every free time activity of the unit and sentence building by ordering words ("I like fishing, but I don't like playing the piano"). Three modes, two sets of 16 activities, two teams. Working name. Scope: games/free-time/, scripts/art/free-time/, scripts/voices/free_time.py, tests; one line in games/achoo/stage.ts (`pole`), because the game borrows the children and effects of games/achoo.
AG-060 • Merged with the owner's standing permission to publish • notes: games/free-time/NOTES.md. Not tried on a real smartboard; recordings not checked by ear.

AG-062 • Free Time Club with the voice the owner chose (Supertonic 2, voice 5) for the boys and the narrator; the girls keep Kokoro. "Computer-made voice" is on the start screen (model licence).

## AG-063 • Games that do not open in Opera and Vivaldi
Claude • Claimed 2026-12-27T14:40:00Z • claude/AG-063-no-bin • base 16d9530
Owner's screenshots (2026-12-27): Word Snake ("Failed to fetch") and Cowboy Numbers do not open in Opera and Vivaldi; Chrome is fine. Blocking only `.bin` files gives exactly these two screens; the usual suspect is a download manager. Not confirmed on the owner's PC. Fix for all games: the build publishes `.bin` as `.glb` (docs/GAME_DEPLOYMENT.md). Scope: vite.config.ts, tests/asset-names.test.ts, docs/GAME_DEPLOYMENT.md.

AG-063 • Done • 2026-12-27T20:30:00Z. Owner approved; PR #56 merged as 95ffd3d, run 52158430332 passed, release game-deploy-95ffd3d is live with 44 `.glb` and no `.bin` files. Not yet tried in the owner's Opera and Vivaldi. If a game opens there without sound, the same program may be taking the `.mp3` files too.

## AG-064 • Freeze! four times longer
Claude • Claimed 2026-12-27T19:50:00Z • claude/AG-064-freeze-halls • base 95ffd3d
Owner asked (2026-12-27): the games are too short; start with the museum game, make it four times longer with words from grade 4 Free Time. Four halls, 24 new activities, new art and recordings. Scope: games/freeze/, scripts/art/freeze/, scripts/voices/freeze_*.py, scripts/world/packs/freeze.json, bank/world/words.json, tests.

AG-064 • Review • 2026-12-27T22:15:00Z • [PR #57](https://github.com/topgun1111/Ai-Games/pull/57) at afe832e, CI run 52172311347 passed. Four halls (32 nights for one player, 40 for two teams), 24 new activities, own art and recordings. 357 unit tests and 4 browser tests of the game passed. Not tried on a real phone or smartboard; recordings checked by speech recognition only. Not merged yet. Notes: games/freeze/NOTES.md. Next: merge, then check the publish run (no ledger pushes while it runs).

AG-064 • 2026-12-28 • main merged into the branch (README conflict only). 366 unit tests, freeze.spec and home.spec passed locally. The owner said to publish it; merge when CI passes.

AG-064 • Done • 2026-12-28T16:40:00Z • Published with AG-066: merge 12fea33, run 52326466277 passed, release game-deploy-12fea33. Not tried on a real phone or smartboard.

## AG-065 • Sentence Train: empty landscape during long sentences
Claude • Review 2026-12-28T10:02:50Z • claude/AG-065-train-view • base c61ad22
Found while filming a demo: the camera pans right while a long sentence is read, but the previous landscape had been dropped from memory. It is kept now; a browser test counts empty frames. Scope: games/train/, tests/browser/train.spec.ts.

## AG-066 • Getting the site ready for a public address
Claude • Claimed 2026-12-28T12:50:03Z • claude/AG-066-launch • base e63eaa4
Owner asked (2026-12-28): inspect the whole site before it goes public and fix what is missing. Scope: index.php, new root pages (about, privacy, credits, sitemap, 404), site.json, home/, scripts/copy-php.mjs, scripts/share-tags.mjs, scripts/host.mjs, preview pictures, tests, docs/PUBLISHING.md. No game rules or game art.

AG-066 • Review • 2026-12-28T13:06:28Z • claude/AG-066-launch. Added: about, privacy (English and Turkish), credits, 404 and sitemap pages; site.json (name, address, email); icons and manifest; search tags, a no-JavaScript note; font and Babylon.js licences in the build; scripts/host.mjs (.htaccess for Apache hosting). Front page pictures load when scrolled to; Word Wheel preview 871 KB to about 130 KB. All 19 games opened without errors on a phone-size screen. 368 unit tests, 7 node tests and home.spec passed locally; hosting rules tried on local Apache in /oyun. Not tried on real hosting. Waiting for the owner: site name, address, contact email. Note: a new server starts with no approved class words (docs/PUBLISHING.md). PR #57 (AG-064) is still open and conflicts with main; not touched.

AG-066 • Checkpoint • 2026-12-28T14:30:20Z. Site name PlayTown English and contact address in site.json (owner's choice). Sentence Train: the landscapes of the next two stops load at departure; the run of PR #60 and of PR #57 had failed on empty frames (a new test with slow pictures showed 22, now 0). AG-064 is merged into this branch, so one publish run covers both.

AG-066 • Done • 2026-12-28T16:40:00Z • PR #60, merge 12fea33, run 52326466277 passed, release game-deploy-12fea33 is served at playtownenglish.com. Next: Advanced 0.2.22 of the server app (android-web-server 204e1c9) serves the active release at short addresses (/games/taxi/). Only after the owner has installed it on the PC: set `url` in site.json to https://playtownenglish.com, then check canonical tags, share pictures and sitemap.php. Not before: the canonical addresses would not open.

## AG-069 • Word Snake: calmer steering
Claude • Claimed 2026-12-28T19:57:50Z • claude/AG-069-snake-steer • base 92b677b (claimed on the branch: a push to main now would leave the running release unpublished)
Owner asked (2026-12-28): the snake's steering is too sensitive; try it and bring it to an acceptable level. Scope: games/snake/ (rules.ts, main.ts, new steering.ts, NOTES.md), tests/snake.test.ts, tests/browser/snake.spec.ts. No art.

AG-069 • Review • 2026-12-28T19:57:50Z • Hand shake near the head swung the snake 127 degrees/s with a mouse and 109 with the joystick (simulated); now 31 and 26. A 90 degree turn takes 0.47 s instead of 0.33 s. 371 unit tests and the 4 browser tests of the game passed locally, with real mouse and touch events. Not tried on a real phone or smartboard. Next: merge when CI passes and no publish run is in progress.

## AG-067 • One address for every page: playtownenglish.com
Claude • Claimed 2026-12-28T18:20:00Z • claude/AG-067-addresses • base c1adb7c
Owner approved (2026-12-28): `url` in site.json is https://playtownenglish.com (canonical tags, share pictures, sitemap) and world games open without `?world=1`. Scope: engine/world.ts, scripts/share-tags.mjs, index.php, sitemap.php, site.json, tests, docs. No game rules or art. Class links (?grade=&unit=) and old ?world=1 links keep working; `?world=0` opens the class side.

AG-067 • Review • 2026-12-28T18:35:00Z • 369 unit tests, 7 node tests and 33 browser tests (home, world, match, snake, clock, back links) passed locally.

AG-067 • Done • 2026-12-28T20:46:00Z • PR #61, merge 92b677b, run 52369510711 passed, release game-deploy-92b677b is live. Checked from outside: front page links (/games/taxi/), robots.txt and sitemap.php use https://playtownenglish.com. Next: Google Search Console (the owner gives the domain verification code, it goes into Cloudflare DNS as a TXT record), then send sitemap.php there. Not tried on a real phone or smartboard.

## AG-068 • Titles for search engines and topic pages
Claude • Claimed 2026-12-28T19:15:00Z • claude/AG-068-search-pages • base 809455a (on top of AG-067, PR #61; merge only after it)
Owner asked (2026-12-28): do the search work except adding the site to Google, without disturbing running work. Scope: home/search.json, home/topics.php, docs/SEARCH.md (new), home/site.php, scripts/share-tags.mjs, scripts/copy-php.mjs, sitemap.php, index.php (titles only), tests. No files under games/, no game rules or art. See docs/SEARCH.md.

AG-068 • Review • 2026-12-28T19:12:00Z • 370 unit tests, 7 node tests and home.spec (5) passed locally; the topic pages were looked at in phone and desktop size. Not tried on a real phone. Next: PR #61 merges and its publish run ends, then merge this one (not before: a merge during that run leaves its release unpublished).

AG-068 • Checkpoint • 2026-12-28T19:22:00Z • Two owner decisions of 2026-12-28 added to this branch. (1) The owner approved all words and sentences of the class bank (3,269 records): bank/approved.json, tied to each record's text, so new or changed records still wait; edits in the dashboard win. This replaces the old line "no approval by code" in docs/WORD_BANK.md for these records only. (2) Unit pages show the approved words, 12 sentences and a line on using each game in class, under the games. Scope added: bank/lib.php, bank/api.php, bank/dashboard.js (one message), playwright.config.ts. 371 unit tests, 7 node tests, home.spec and bank.spec (12) passed locally; the other browser tests run in CI.

## AG-071 • Faster publishing
Claude • Claimed 2026-12-28T21:58:00Z • claude/AG-071-fast-publish • base fa3aa26
Owner asked (2026-12-29, Türkiye time): split the browser tests over several machines, do not drop a release when only notes changed, do not test the same code twice; for all work from now on. Scope: .github/workflows/engine.yml, scripts/code-hash.sh, docs/PIPELINE.md, AGENTS.md (Publishing). No game or site files. Merge after publish run 52382523556 ends.

AG-068 • Done • 2026-12-28T22:27:00Z • PR #62 merged as 2c31a53; live with release game-deploy-fa3aa26 (its own release stayed a draft because a ledger commit arrived during the run). Checked on playtownenglish.com: topic list, title of Taxi Town, words and sentences of grade 4 unit 4. Not tried on a real phone or smartboard.

AG-071 • Done • 2026-12-28T22:27:00Z • PR #65 merged as b63c2ca. Browser tests now take about 10 minutes (56 before); the publish run after the merge took 3 minutes because the same code had passed. Read docs/PIPELINE.md. Note for AG-069 and AG-070: update your branches to main, then the new pipeline is used. Ledger commits no longer stop a release.

## AG-070 • Games on devices without 3D graphics
Claude • Claimed 2026-12-28T20:55:00Z • claude/AG-070-no-webgl • base fa3aa26
Owner approved (2026-12-28). With WebGL off Taxi Town stayed on "Loading…" for ever; Crane Master, Food Truck and Clock Town gave a note but no way back. All four now say why and link to the games list (`noGraphics` in engine/world.ts). The other 15 games open or already explain it. Scope: engine/world.ts, main.ts of the four games, tests/browser/no-webgl.spec.ts. Claim is in the branch because a publish run is going on main.

AG-069 and AG-070 • Merging • 2026-12-28T22:32:00Z • The owner asked the AG-068 chat to merge and publish PR #63 and PR #64 together: branch claude/AG-072-merge-63-64 (both branches merged unchanged; only this file had a conflict). Please do not merge them separately.

AG-069 and AG-070 • Done • 2026-12-28T22:44:00Z • PR #66 merged as 9ffa160, live with release game-deploy-9ffa160. PR #63 and #64 closed as merged. Not tried on a real phone or smartboard.

## AG-073 • Content for search on game pages
Claude • Claimed 2026-12-28T22:50:00Z • claude/AG-073-search-content • base 9ffa160
Owner approved (2026-12-29, Türkiye time) after a review of all 81 pages: a guide behind an "i" button on every start screen, different titles for topic pages, descriptions of at most 160 characters, texts for the front page pictures, schema.org data. Also browser tests on 5 machines (owner). Scope: home/games.json (new), home/search.json, home/topics.php, index.php, scripts/share-tags.mjs, scripts/test-part.*, engine.yml, tests, docs. No files under games/. See docs/SEARCH.md.

AG-073 • Done • 2026-12-28T23:31:00Z • PR #67 merged as 194c23e, live with release game-deploy-194c23e. 374 unit tests and all browser tests passed (four needed a second try). With 5 machines the whole test run took 20 minutes (10 with 8). Not tried on a real phone or smartboard.

## AG-074 • Browser tests on 8 machines again
Claude • Claimed 2026-12-28T23:36:00Z • claude/AG-074-eight-machines • base 194c23e. Owner approved: 5 machines took 20 minutes, 8 took 10. Scope: engine.yml, scripts/test-part.*, docs/PIPELINE.md.

AG-074 • Done • 2026-12-28T23:55:00Z • PR #68 merged as 5290b27, live with release game-deploy-5290b27. The whole test run took 15.5 minutes: seven machines were ready in 8 to 12 minutes, Sentence Train alone needed 14.5. Next, with any other change: split tests/browser/train.spec.ts into two files and update scripts/test-part.mjs.

## AG-075 • The site on the Alastyr hosting
Claude • Claimed 2026-12-28T23:42:00Z • claude/AG-074-alastyr • base d8696cf (the branch keeps its first number; PR #69)
Owner bought a hosting plan (Alastyr Piko) and asked for the move of playtownenglish.com. A cron job on the hosting runs hosting/update.php, which installs the newest published release (same packs as the Rust app). Scope: hosting/ (new), scripts/host.mjs (one option), tests/hosting.test.ts, docs/PUBLISHING.md. No game or site files. Sending by FTP from GitHub was tried and dropped: the hosting does not answer some GitHub machines. Next: owner adds the cron job, check the log, then the DNS record in Cloudflare after the owner's approval (not the nameservers). Until then the site stays on the owner's PC.

AG-075 • Checkpoint • 2026-12-29T00:37:13Z • PR #69 merged as ddd3d2f; 375 unit tests and all browser tests passed. The updater has NOT run on the hosting yet: the owner still has to add the cron job (command in docs/PUBLISHING.md), and at 00:28Z demeter.alastyr.com answered neither the owner nor us (server problem or firewall; not known, so the FTP failures may have had the same cause). DNS unchanged, the site is still served from the owner's PC. Next: cPanel opens again, cron job, read ~/.playtown/log.txt, then DNS with the owner's approval. Refund possible within 14 days of 2026-12-29. Left over: public_html/deneme.html on the hosting, branch claude/AG-075-ftp-test (temporary, may be deleted).

## AG-076 • The hosting install goes on where it stopped
Claude • Claimed 2026-12-29T01:15:00Z • claude/AG-076-faster-install • base a4e022f. The cron job runs on Alastyr and downloaded the release (seen 2026-12-29 00:54Z), but the owner reports that placing the files stopped after `assets/` and `bank/`; the log has not been seen yet, a slow disk limit is only a guess. The updater now moves files instead of copying them, saves its progress and writes `playtown-durum.txt`. Scope: hosting/update.php, docs/PUBLISHING.md. Tried locally with the real release, also stopped halfway.

AG-076 • Merged • 2026-12-29T01:19:39Z • PR #70 merged as 03f91d6 before its browser tests ended, on the owner's word (only hosting/update.php and notes changed; tried locally with the real release). The tests run again on main. Next: read playtown-durum.txt on the hosting.

AG-075 and AG-076 • Checkpoint • 2026-12-29T01:36:48Z • On the owner's request the published site was sent by FTP from GitHub (temporary branch claude/AG-075-ftp-test, run 52424609985): all 1,414 files are on the hosting with the right size. The pages were not seen open there yet: the next GitHub machine got no answer from 5.2.85.141 (site address on the hosting). Whether the cron job works is not known; before the upload none of the files was in place. Next: PHP 8.2 or newer in cPanel, playtown-durum.txt, then the site record in Cloudflare with the owner's approval; keep the old record to go back. Changes made in the word bank dashboard on the PC do not move by themselves (docs/PUBLISHING.md).

AG-075 • Live • 2026-12-29T01:42:07Z • With the owner's approval playtownenglish.com and www now point to the Alastyr hosting (5.2.85.141, proxied). Checked in a browser: front page, unit page, Free Time Club start screen, sitemap, word bank panel, the data folder is closed. 3D games were not tried (no graphics card there). Mail records unchanged. Open: does the cron job bring new releases; word bank panel on the hosting needs its first password; public_html/deneme.html can be deleted. How to go back: docs/PUBLISHING.md.

## AG-077 • Word bank panel: only a password, and "Şifremi unuttum"
Claude • Claimed 2026-12-29T01:55:00Z • claude/AG-077-bank-password • base d108c28. Owner asked. The first and the forgotten password are set with a link sent to the e-mail address in site.json; the code from the file is asked only where the site cannot send mail (the copy on the PC). Scope: bank/ (lib, api, index, dashboard js and css, one text in world.js), docs/WORD_BANK.md, tests/bank.test.ts, tests/browser/bank*.spec.ts. Next: does mail from the hosting arrive (SPF in Cloudflare and mail routing in cPanel are not set up for it yet).
AG-077 • On hold • 2026-12-29T01:56:50Z • PR #71 (word bank panel: only a password, "Şifremi unuttum" by e-mail) is ready but must NOT be merged yet: the owner put off the mail settings ("sonra"), and until mail from the hosting arrives the new first-password screen would lock the owner out. Before merging: (1) owner sets Email Routing to Remote Mail Exchanger in cPanel, (2) with the owner's approval ip4:5.2.85.140 and ip4:5.2.85.141 go into the SPF record in Cloudflare, (3) after publishing try a real mail. If the browser tests of the PR are old by then, update the branch first. After publishing check that the release reached the hosting (cron not confirmed).

AG-077 • Released from hold • 2026-12-29T04:14:21Z • The owner asked to publish. The first-password screen now also offers the file code, so nobody is locked out while the mail settings are missing. SPF and cPanel mail routing are still open.

## AG-078 • Search: what the review of 2026-12-29 found
Claude • Claimed 2026-12-29T04:25:00Z • claude/AG-078-seo-fixes • base 6f22be8
Owner asked for all of it ("Fix all"): (1) without 3D graphics the game's guide is shown with the note, not only an error text (search robots usually cannot draw 3D); (2) www goes to the main address with a 301; (3) headings of the front, grade and unit pages say what the page is; (4) dates in sitemap.php; (5) one h1 in Word Snake; (6) "Games by topic" at the top of the front page. Scope: engine/world.ts, scripts/share-tags.mjs, scripts/host.mjs, hosting/*.txt, index.php, home/site.php, sitemap.php, games/snake/index.html, tests, docs. No bank/ files (AG-077).

## AG-079 • Every release goes to the hosting from GitHub
Claude • Claimed 2026-12-29T04:46:00Z • claude/AG-079-push-hosting • base 4cead30. The cron job on Alastyr did not bring release 4cead30 (checked 04:42Z), and the owner asked for pushing. Scope: .github/workflows/hosting.yml, scripts/ftp-deploy.py, docs/PUBLISHING.md. No site files. AG-078: once this is on main your release goes to the hosting by itself after main's tests; if the Hosting run cannot connect, run it again.

AG-077 and AG-079 • Checkpoint • 2026-12-29T04:59:04Z • PR #73 merged; from now on each release goes to the hosting by itself (tried once on the real server, run 52451036483: 181 changed files, all 1,414 there). The new password screen is live, but on Alastyr the panel stays in the 'code' state: PHP mail() is most likely switched off there, so "Şifremi unuttum" cannot send its link; it needs another way to send mail (not started, the owner has not decided). The branches claude/AG-079-try and claude/AG-075-ftp-test are temporary and can be deleted.

AG-079 • Done • 2026-12-29T05:24:55Z • First run by itself on main (run 52454687465): release fed509e reached the hosting three minutes after it was published, 44 files sent, 22 old ones removed. Seen live: the game guide without 3D and www going to the main address (AG-078).

AG-078 • Done • 2026-12-29T09:03:00Z • PR #72 merged as 3774a35, on the hosting since the Hosting run 52454687465. Checked on playtownenglish.com: www goes to the main address, Clock Town shows its guide without 3D graphics, new headings, 81 of 81 sitemap entries have a date. All browser tests passed. Not tried on a real phone or smartboard. Next: Google Search Console (the owner adds the domain and gives the TXT code for Cloudflare), then send sitemap.php.

AG-078 • Google Search Console • 2026-12-29T09:09:00Z • The owner signed in; playtownenglish.com is verified as a domain property (TXT record google-site-verification in Cloudflare: do NOT delete it) and sitemap.php was sent: status Success, 81 pages found. New games enter the sitemap by themselves. Next: look at the Pages report in about two weeks. Bing is not done.

AG-078 • Bing Webmaster Tools • 2026-12-29T09:13:00Z • The owner signed in; playtownenglish.com is verified (CNAME f6bffe9e15f078b32134b2472b66112d to verify.bing.com in Cloudflare, not proxied: do NOT delete it) and sitemap.php was sent there too. This closes AG-078.

## AG-080 • A page that lists the search bots
Claude • Claimed 2026-12-29T09:26:00Z • claude/AG-080-bots • base ee497d8
Owner asked for a page with the active and the past bots. bots.php (Turkish, noindex, linked under "Türkiye") reads data/word-bank/bots.json, which home/bots.php writes when a known bot opens a page; people are never recorded. Game pages and robots.txt are static, so the hosting rules send only bots through home/serve.php, which answers with the same file. Scope: bots.php, home/bots.json, home/bots.php, home/serve.php, home/site.php, index.php (one link), privacy.php, scripts/host.mjs, hosting/htaccess.txt, tests, docs. No bank/ files.

AG-080 • Done • 2026-12-29T10:34:00Z • PR #74 merged as 2fc9867, on the hosting. playtownenglish.com/bots.php lists the bots; a real Googlebot (checked by DNS) was written within a minute, and a bot on a game page is seen too. Counting began 2026-12-29 10:33Z. Also in this PR, asked by the owner: the tests of Sentence Train and Food Truck are shared out one by one (browser part 10.5 minutes, no big gain in the first run), and the Taxi Town test no longer fails when the ride starts at a corner with one road.

## AG-081 • One dashboard: visitors, word bank, bots
Claude • Claimed 2026-12-31T13:41:54Z • claude/AG-081-dashboard • base 770377e
Owner asked for the word bank and visitor tracking under one dashboard with a menu, opened with the word bank password, without slowing the pages; more settings may follow. New: dashboard/ (visitors), home/visit.js + home/visit.php (anonymous visit counter), home/visits.php. Changed: bank/ (menu, login returns to the dashboard), bots.php (now behind the password), home/site.php, index.php, privacy.php, scripts/share-tags.mjs, scripts/copy-php.mjs, tests, docs. No game code.

AG-081 • Done • 2026-12-31T14:12:44Z • PR #75 merged as 073a92f and on the hosting (Hosting run 52978926357). playtownenglish.com/dashboard/ asks for the word bank password; menu: visitors, word bank, world words, bots. All unit and browser tests passed. Seen live: the login page, the new privacy page, a game page. Not checked live: the numbers behind the password (the owner looks). Noticed, not changed: Cloudflare's e-mail hiding shows "[email protected]" instead of the contact address on privacy.php, because the page's security rules block Cloudflare's script. Next: more dashboard sections when the owner asks; how to add one is in docs/DASHBOARD.md.

## AG-082 • Crazy Weather (grade 3, unit 3): dress Can and Elif for the weather
Claude • Claimed 2026-12-31T14:27:00Z (written here late: until now only the branch showed it) • claude/AG-082-crazy-weather • base 62009e5
Owner asked for a class game with all clothes of the unit, HD graphics, the chosen man's voice (Supertonic 2, voice 5) and nothing outside the curriculum; saw the snowy hill demo and asked for the whole game (2026-12-31). Scope: games/crazy-weather/, scripts/art/crazy-weather/, scripts/voices/crazy_weather.py, docs/CRAZY_WEATHER.md, tests, home/games.json, home/search.json, README, scripts/test-part.mjs.

AG-082 • Review • 2026-12-31T17:51:37Z • Complete: six places and a night, 29 clothes, Listen, Read, Storm race, one player or two teams, photo album, 131 recordings. 393 unit tests, build and 7 browser tests passed locally. Not tried on a real phone or smartboard; recordings checked by speech recognition only. Notes: games/crazy-weather/NOTES.md.
For AG-083 (thank you for the note about the white patch: autumn-tall and snow-tall are drawn again without it). Changed since 46fa818: (1) `Kid.on` is an `Outfit` object (slot -> clothes), no longer a Set: use `wear(outfit, 'coat')` from rules.ts, and `trial` takes any clothes. (2) Clothes names and layers are the same word, only T-shirt is `tee`; layers are drawn by `lay()`. (3) `art.items` has `art.cols` columns (7, was 4) and `art.rows`. (4) `art.rooms[side].cock` is a map by place. (5) `Stage.now`/`from`/`front` choose the backdrop: autumn, school, rain, windy, snow, beach, party, night. New weather in `Stage`: raining, fog, gust, sun, bow, snowing, bolt. (6) `Kid` has `hot` and `wet`; `Mouth` has tired, angry, hot. (7) All clothes of the unit are drawn now, in `can`, `elif` and `all`.

AG-082 • Merged and live • 2026-12-31T18:25:41Z • With the owner's approval PR #77 merged as 01e018f; release game-deploy-01e018f on the hosting (Hosting run 53016126325). The first publish run stopped at a GitHub server error (HTTP 500) and passed when run again. Seen live: start screen, first question and rack on playtownenglish.com. Follow-up on claude/AG-082-cards: on tablets held upright the two face cards no longer touch the progress bar.

## AG-083 • Weather Switch (working name): one big child, the student picks the weather
Claude • Claimed 2026-12-31T16:49:00Z • claude/AG-083-weather-switch • starts from claude/AG-082-crazy-weather (46fa818), not from main
Owner asked for a second Türkiye game (grade 3, unit 3) with the pictures and sounds of Crazy Weather (AG-082): a big child in the middle, sentences such as "Put on your gloves! It's cold!", the student picks the weather, the background changes to it, a wrong pick plays the wheel game's bankrupt sound. It is prepared now and is published only after AG-082 is on main. Scope: games/weather-switch/, scripts/art/weather-switch/, scripts/voices/weather_switch.py, tests. No file of games/crazy-weather/ is changed here.
For AG-082: this game reads games/crazy-weather/stage.ts (class `Stage` with `kid()` and `spr()`, `newKid`), img/art.json (sheets, items), the sheets can/elif/all/items, the four backdrops and sound/. Please keep those names; new clothes added to art.json (raincoat, boots, jacket, T-shirt...) are picked up here by themselves. This task draws the same village in summer and in the rain (scripts/art/weather-switch), so AG-082 may use those too.

AG-083 • Ready, waiting for AG-082 • 2026-12-31T17:28:00Z • Weather Switch is playable on claude/AG-083-weather-switch (3ef76fa), not merged and not on the site. 23 questions with the 11 clothes that are drawn today, all ten weathers, wheel's bankrupt sound on a wrong pick, 65 recordings (also for raincoat, boots, jacket, sweatshirt, skirt, dress: they join by themselves when AG-082 adds them to art.json). Type check, build, its 6 unit tests and 3 whole-round browser tests (phone, board, small) pass. The 4 failing unit tests on the branch are crazy-weather's missing share.jpg and its lines in home/games.json and home/search.json. Not tried on a real phone or smartboard; sounds not heard by ear. Next: when AG-082 is on main, follow "Crazy Weather bitince yapılacaklar" in games/weather-switch/NOTES.md and publish.
For AG-082: (1) img/autumn-tall.webp has a white patch on the left mountain (sun glint on the flat face); `matte()` in scripts/art/weather-switch/village.py removes it. (2) Summer and rain backdrops of the same village are in games/weather-switch/img, free to use. (3) The voice model often swallows "wearing"; `clear()` in scripts/voices/weather_switch.py retries until it is heard.

AG-083 • Name • 2026-12-31T17:45:00Z • The owner chose the name "Hot or Cold?" (folder games/hot-or-cold, before: weather-switch). The branch keeps its old name.

## AG-084 • Teachers in Türkiye: made in Türkiye, follows the curriculum
Claude • Claimed 2026-12-31T17:45:00Z • claude/AG-084-turkiye • base af26077
Owner wants teachers in Türkiye to find the site more easily and to see that it is made in Türkiye and follows the units. Search titles and descriptions of the class pages, a line on the class pages with the curriculum of each grade, a new page ogretmenler.php, a clearer way in from the English front page, Turkish guides in the shared games when opened from a class page. No address changes, no personal information, no claim of MEB approval. Scope: index.php, about.php, ogretmenler.php, sitemap.php, home/site.php, home/games.json, scripts/share-tags.mjs, tests, docs/SEARCH.md. No game code.

## AG-085 • Body Words (working name): put the word on the body part, grades 2 and 3
Claude • Claimed 2026-12-31T18:45:04Z • claude/AG-085-body-words • base 55796f6
Owner chose the word-label demo (2026-12-31): a child in the middle, lines to body parts, the student puts the written words in place. The voice only informs and repeats (word and sentence after a right answer), it never gives instructions. Grade 2 uses Elif with the 14 words of unit 3, grade 3 uses Can with the 21 body words of unit 3 (eyebrow, eyelash, chin, elbow, knee, back...). Reads the pictures of games/crazy-weather (img/can, elif, all, backdrops, art.json) and the sounds of games/achoo; changes no file there. Scope: games/body-words/, scripts/art/body-words/, scripts/voices/body_words.py, tests, home/games.json, home/search.json, README, scripts/test-part.mjs.

AG-084 • Done • 2026-12-31T19:36:00Z • PR #76 merged as 55796f6 and on the hosting. Class pages say that they are made in Türkiye and follow the curriculum (grade 1: a start, no English lesson), new page ogretmenler.php, Turkish guides in Clock Town, Word Match, Word Snake and Word Wheel from class pages. Seen live: the page of grade 3 unit 3. No address changed. Rules for these texts: docs/SEARCH.md. Next: look at Search Console in about two weeks.

AG-083 • Done • 2026-12-31T19:36:00Z • Hot or Cold? (games/hot-or-cold): PR #79 merged as dcac052 and on the hosting (Hosting run 53024554131, third attempt: the server did not answer GitHub twice; running it again was enough). 30 questions, 17 clothes, 10 weathers. It draws the children with games/crazy-weather/stage.ts and wear() from its rules.ts; tests/hot-or-cold.test.ts fails if those names change. Its browser test plays 10 questions on the board size, because the big screen is slow without a graphics card. Not tried on a real phone or smartboard; recordings not heard by ear.

AG-085 • Done • 2026-12-31T19:47:49Z • PR #80 merged with the owner's approval (42a8a20). Body Words: grade 2 Elif 14 words, grade 3 Can 21 words, Mix, two teams, 66 recordings. 410 unit tests and all browser tests passed. Not tried on a real phone or smartboard; recordings checked by speech recognition only; the name is a working name. It reads games/crazy-weather/img (art.json, can, elif, all, backdrops), its music and games/achoo/sound: please keep those names. Notes: games/body-words/NOTES.md.

## AG-086 • Crazy Weather for grade 2 (unit 3)
Claude • Claimed 2026-12-31T19:57:03Z • claude/AG-086-weather-grade2 • base b0fb307
Owner asked for a version of the clothes game for grade 2, unit 3, with grade 2 words. It becomes a grade choice inside Crazy Weather (as in Body Words): the 17 clothes of the grade 2 unit, only grade 2 sentences ("Can you pass my coat, please?", "I've got a coat.", "How's the weather?", "What colour is his cap?"), a birthday as the last place. New drawings: cap, glasses, umbrella, trousers on the rack. Grade 3 stays as it is; names in img/art.json and rules.ts used by Hot or Cold? and Body Words do not change. Scope: games/crazy-weather/, scripts/art/crazy-weather/, scripts/voices/crazy_weather.py, tests, home/games.json, home/search.json, README.

## AG-087 • Secret Friend: ask "Do you like ...ing?" and find who is behind the door (grade 4, unit 4)
Claude • Claimed 2026-12-31T20:22:36Z • claude/AG-087-secret-friend • base c4b1c5d
Owner chose this idea from three and saw two demo pictures (2026-12-31): an apartment with 6 or 12 children in the windows, one of them is the secret friend. The student asks "Do you like flying a kite?", hears "Yes, I do." or "No, I don't.", and closes the curtains of the children who do not fit. Some answers come too fast or too quiet: "Slowly, please." and "Can you say that again, please?". One player or two teams. Reads the activities of games/free-time, the puppets of games/detective (puppet.ts, img), Can and Elif, and the sounds of games/achoo; changes no file there. Scope: games/secret-friend/, scripts/art/secret-friend/, scripts/voices/secret_friend.py, tests, home/games.json, home/search.json, README, scripts/test-part.mjs.

AG-086 • Done • 2026-12-31T20:52:24Z • PR #81 merged as 40a5b69 (the owner asked to publish without being asked) and on the hosting (Hosting run 53035510958, second attempt: the server did not answer GitHub the first time). Crazy Weather has a grade choice: grade 2 asks the unit's 17 clothes with grade 2 sentences only, plus weather and colour questions; content in games/crazy-weather/grade2.ts, 117 recordings, new drawings in img/grade2*. Grade 3 content did not change. 418 unit tests and all browser tests passed. Not tried on a real phone or smartboard; recordings checked by speech recognition only. Notes: games/crazy-weather/NOTES.md.

AG-087 • Done • 2026-12-31T21:36:25Z • PR #82 merged (d7a1dd8); the owner asked for it to be published when finished. Secret Friend: 6 or 12 children, Read level, one player or two teams, 109 recordings. 428 unit tests and all browser tests passed. Not tried on a real phone or smartboard; recordings checked by speech recognition only; the name is a working name. It reads activities.json, rules.ts and the music of games/free-time, puppet.ts and img of games/detective, sounds of games/achoo: please keep those names. Notes: games/secret-friend/NOTES.md.

## AG-088 • Balloon Battle (working name): two players pop word balloons, grade 2
Claude • Claimed 2026-12-31T23:35:34Z • claude/AG-088-balloon-battle • base 681d5c2
Owner asked for a competitive two-player balloon game for grade 2 (2027-01-01): both sides see balloons with words, choose any balloon and pop it; balloons bring different points by size and colour; different animation styles. Words, pictures and sounds of all six grade 2 units come from the bank. Scope: games/balloon-battle/, scripts/art/balloon-battle/, tests, home/games.json, home/search.json, README, scripts/test-part.mjs. Reads games/wheel/rules.ts and alike.ts (wrong options) and games/champions/sound; changes no file there.

AG-088 • Ready, not merged • 2027-01-01T00:33:04Z • Balloon Battle is finished on claude/AG-088-balloon-battle (1df91b4), PR #83; not on the site. All checks of the pull request passed (run 53060628792: 436 unit tests, all browser tests). Not tried on a real phone or smartboard (two touches at once); sounds not heard by ear; the name is a working name. It reads games/wheel/rules.ts (wordQuiz) and alike.ts, and music and cheer of games/champions/sound: please keep those names. Next: merge PR #83 when the owner confirms, then check the page on playtownenglish.com. Notes: games/balloon-battle/NOTES.md.

AG-088 • Done • 2027-01-01T01:45:26Z • PR #83 merged with the owner's approval (023ff1f) and on the hosting (Hosting run 53070220542, second attempt: the server did not answer GitHub the first time). Balloon Battle opens on playtownenglish.com with all six grade 2 units. Still open: real smartboard (two touches at once), real phone, sounds by ear, the name.

## AG-089 • Yandex Webmaster: verification file
Claude • Claimed 2027-01-01T11:01:16Z • claude/AG-089-yandex • base 5d13a22
Owner asked to add playtownenglish.com to Yandex (2027-01-01). The HTML file that Yandex gives goes to the site's main folder. Scope: yandex_20a11d0918b8394e.html, scripts/copy-php.mjs, tests/site.test.ts, docs/SEARCH.md. No game code.

AG-089 • Done • 2027-01-01T11:26:40Z • PR #84 merged as 5a6af3d and on the hosting (Hosting run 53131531153). Seen live: playtownenglish.com/yandex_20a11d0918b8394e.html. 437 unit tests and all browser tests passed. Keep the file: Yandex checks it again. Next (owner, in Yandex Webmaster): press the check button, then give the sitemap https://playtownenglish.com/sitemap.php. The owner does not want pages in other languages (Russian, Spanish, Portuguese) for now.

## AG-090 • Search: unit titles, links between units, IndexNow
Claude • Claimed 2027-01-01T11:54:05Z • claude/AG-090-search • base b2be194
Owner asked for an SEO check and said yes to its first three fixes (2027-01-01): titles of the unit pages say "Kelimeleri ve Anlamları" (what teachers search for), every unit page links to the other units of its grade, and changed pages are announced to Bing and Yandex (IndexNow) after each publish. Scope: index.php, home/site.php, site.json, scripts/indexnow.mjs, scripts/copy-php.mjs, scripts/ftp-deploy.py, .github/workflows/hosting.yml, tests, docs. No game code. Later, separately: printable word cards and worksheets.

AG-090 • Done • 2027-01-01T12:26:41Z • PR #85 merged as efc5dd4 and on the hosting (Hosting run 53137857743). Seen live: new title and the list of units on grade 4 unit 4. First IndexNow notice: 61 pages, answer 202 (received, key check pending). 438 unit tests and all browser tests passed.
Waiting for the owner's answer (nothing built yet): (1) fixed addresses for the class pages, /turkiye/4-sinif/4-unite/ with kartlar/ and calisma-kagidi/, old addresses redirect, no unit names in addresses because the curriculum changes them; addresses of games and topics stay. (2) One top menu on all pages (Oyunlar, Kartlar ve Çalışma Kâğıtları, Öğretmenler İçin) and a side menu with grades and units on the class pages on wide screens; no menu inside games. (3) A printable sample for grade 4 unit 4 (word cards, worksheet with answer key), in its own menu; other units after approval. The owner wants menu and addresses settled once and not changed again.

AG-091 (proposal) • The printable sample (grade 4 unit 4: 33 word cards, cards with Turkish backs, worksheet with key) was sent to the owner as PDF on 2027-01-01. Scripts and notes: branch claude/AG-091-print, scripts/print/README.md. Waiting for approval; nothing is on the site.

AG-091 (proposal) • Second version sent 2027-01-01 after the owner asked for more activities, large type, and the site address in red with a QR code at the foot of every page: nine activity pages, teacher page with listening text, answer key. Printed QR codes hold index.php?sinif=4&unite=4, so that address must always keep working. Still waiting for approval and for the answer on menu and addresses.

## AG-091 • Fixed addresses, menus, printable cards and worksheets
Claude • Claimed 2027-01-01T12:46:34Z • claude/AG-091-turkiye • base d9a3015
Owner approved the menu picture and the addresses (2027-01-01) and wants them settled once. Class pages move to /turkiye/, /turkiye/4-sinif/, /turkiye/4-sinif/4-unite/ (then kartlar/, calisma-kagidi/, dinleme/), /turkiye/kartlar/, /turkiye/ogretmenler/; old addresses redirect for good. One top menu on all pages, a side menu with grades and units on unit pages, none inside games. First printable pack: grade 4 unit 4. Scope: index.php, ogretmenler.php, 404.php, about.php, sitemap.php, home/*.php, print/, engine/world.ts (homeUrl only), scripts/copy-php.mjs, scripts/share-tags.mjs (one link), dashboard/index.php (page names), tests, docs. No game code.

AG-091 • Done • 2027-01-01T13:27:09Z • PR #86 merged as 1ce3a37 and on the hosting (Hosting run 53144046616); 87 pages announced with IndexNow (200). Seen live: old unit address and ogretmenler.php redirect, unit page with side menu, dinleme/ opens the unit, worksheet page and its PDF. 438 unit tests and all browser tests passed. Rules: docs/ADDRESSES.md (do not change addresses or menus). Not tried: a real printer, black and white print, a real smartboard.
Next, when the owner says so: packs for other units (scripts/print/README.md; each needs its own worksheet content, pictures at print size), a recording for the listening sheet at dinleme/. Known, small: Cloudflare hides the contact address on ogretmenler, about and privacy as "[email protected]", because the page rules block its script; wrapping the address in <!--email_off--> in contact() (home/site.php) should fix it, bundle it with the next release.
Also small, for the next release: the PDF files have no title, so the browser tab says "kagit.html"; give each page in scripts/print a <title> (for example "4. Sınıf Free Time Çalışma Kâğıdı") and make the PDF again.

## AG-092 • Printables as a gallery
Claude • Claimed 2027-01-01T14:00:56Z • claude/AG-092-gallery • base 3ad533c
Owner asked for a tidier, gallery-like page that still works with many cards and worksheets (2027-01-01). Each pack becomes one box: title, PDF button, a strip of page pictures that open large. /turkiye/kartlar/ becomes a grid with grade numbers. Also: readable contact address (Cloudflare), titles in the PDF files. Addresses and menus do not change. Scope: home/print.php, home/catalogue.php (styles), home/site.php (contact), print/, scripts/print/, sitemap.php, tests, docs.

AG-092 • Done • 2027-01-01T14:37:00Z • PR #87 merged as c617edf and on the hosting (Hosting run 53151656749; slow: 10 minutes for 30 files, the server answers GitHub late). Printables are a gallery: one box for each PDF, pictures open large, /turkiye/kartlar/ is a grid. PDF files have titles; the contact address is wrapped in email_off. 438 unit tests and all browser tests passed. Next: packs for other units, the owner chooses the unit.

## AG-093 • Logo goes to the front page; grade covers fit every phone
Claude • Claimed 2027-01-01T14:40:17Z • claude/AG-093-logo • base 352ae11
Owner: the logo on Turkish pages stayed in the Turkish part (2027-01-01); it now opens the front page everywhere. Seen in the owner's screenshot: the grade covers were cut off on the right on a phone about 366 px wide. Scope: home/site.php, home/catalogue.php, tests/browser/home.spec.ts, docs/ADDRESSES.md.
Widened 2027-01-01 (owner: check folding phones too): games/{taxi,monster,echo,freeze}/style.css (start screens only), tests/browser/about.spec.ts.

AG-093 • Done • PR #88 merged as b1e6bf1 and on the hosting (Hosting run 53157510462, second try: the server did not answer the first). The logo opens the front page everywhere. Every kind of page is tested closed and open on folding phones (home.spec.ts), and every game's start screen on 280x653, 320x568, 344x882, 604x681, 717x512 and 882x344 (about.spec.ts): a new game must pass these too. Fixed on the way: Taxi Town (Play was below the screen on an open fold), Monster Lab, Echo Cave, Freeze. All GitHub tests passed; seen live: /turkiye/ at 604x681 and the logo link. Not checked: a real folding phone, folding during play, the 3D games live (the remote browser has no WebGL). Next: printable packs for other units, the owner chooses the unit.

## AG-094 • Side menu also in a phone's desktop mode
Claude • Claimed 2027-01-01T15:34:25Z • claude/AG-094-side-menu • base 1c38ef7
Owner saw no side menu in desktop mode on a phone (2027-01-01): such a phone reports 980 px and the side menu began at 1000. It now begins at 900, like the top menu. Scope: home/catalogue.php (one style rule), docs/ADDRESSES.md, tests/browser/home.spec.ts.

## AG-094 • Copyright notice
Claude • Claimed 2027-01-01T14:59:03Z • claude/AG-094-copyright • base c86eef5
Owner asked how to protect the work and chose a copyright notice only, no address lock (2027-01-01). One line in every page footer, an explanation on the credits page, LICENSE.md, README. In the name of PlayTown English; the owner's own name must not appear. Scope: LICENSE.md, README.md, package.json (licence field), credits.php, home/site.php (site_links() only), tests/browser/about.spec.ts. home/site.php and about.spec.ts are also in AG-093 (PR #88): AG-094 touches other lines and is merged after PR #88.

AG-094 (copyright notice; the side menu task of PR #90 has the same number and is separate) • Done • 2027-01-01T15:45:18Z • PR #89 merged as 1c38ef7 and on the hosting (Hosting run 53159390109). Copyright line in every footer (site_links() in home/site.php, the year moves on by itself), Copyright part on credits.php, LICENSE.md, README. Seen live: credits.php. Unit tests and all browser tests passed. The owner chose no address lock and the repository stays public (private would break hosting/update.php and the server apps' sync without a key, and the tests would use up the free GitHub minutes). Never write the owner's own name in these texts.

## AG-095 • Panel icon in the footers, home button in the panel
Claude • Claimed 2027-01-01T15:58:48Z • claude/AG-095-panel-icon • base b4e2df9
Owner asked (2027-01-01): show the teacher's panel link as an icon without text, also in the front page footer, and a button back to the front page on the bots page. Scope: home/site.php (panel_link()), home/turkiye.php, index.php, home/catalogue.php (one footer rule), bank/menu.php, bank/dashboard.css, tests/browser/{home,dashboard}.spec.ts, docs/DASHBOARD.md.

## AG-096 • World front page in rows, category pages
Claude • Claimed 2027-01-01T17:17:33Z • claude/AG-096-categories • base a55d316
Owner asked for the world games to be sorted by skill and approved the example (2027-01-01); this replaces "the front page is not organised by theme". New addresses, to be kept for good: /vocabulary-games/, /grammar-games/, /listening-games/; later in the same form /spelling-games/, /reading-games/, /phonics-games/ when each has two or three games. No existing address or menu changes. Scope: index.php, home/categories.php (new), home/catalogue.php (style), home/search.json (categories), home/site.php and home/bots.php (address patterns), dashboard/index.php (page names), sitemap.php, scripts/copy-php.mjs, tests, docs/ADDRESSES.md, docs/SEARCH.md, AGENTS.md.

AG-095 • Done • 2027-01-01T17:38:17Z • PR #91 merged as a55d316; Hosting run 53166222090 completed success. The gear icon in the footer of / and /turkiye/ opens the panel (panel_link() in home/site.php); every panel page has "← Ana sayfa" in its menu (bank/menu.php). All browser tests passed. Seen live: the gear on /turkiye/.

## AG-097 • Dashboard: idea map with an encrypted copy
Claude • Claimed 2027-01-01T17:59:25Z • claude/AG-097-ideas • base f56cb63
Owner asked (2027-01-01) for a dashboard page to keep subjects and game ideas by priority as a mind map, and for an encrypted, password protected copy on GitHub. Ideas are saved only in data/word-bank/ on the hosting; never write their text in this public repository. Scope: dashboard/ideas* (new), dashboard/page.php (optional script rule), bank/menu.php and bank/dashboard.js (one line each), .github/workflows/notes-copy.yml (new), scripts/open-notes.mjs (new), tests, docs/DASHBOARD.md. Does not touch the files of AG-096.

AG-096 • Done • 2027-01-01T18:13:10Z • PR #92 merged as 392ad36 and on the hosting (Hosting run 53177759638; Bing and Yandex were told). Seen live: /, /vocabulary-games/, /grammar-games/, /listening-games/. 440 unit tests and all browser tests passed. No levels on the cards: the owner has not set them. Next: look at Search Console after one or two months; open /spelling-games/, /reading-games/ or /phonics-games/ when there are three games for it. Note: `npx playwright test home` runs every test when the folder path contains "home"; use `browser/home.spec`.

AG-097 • Done • 2027-01-01T18:44:47Z • PR #93 merged with the owner's approval (bd50276) and on the hosting (Hosting run 53180603413, second attempt: the server did not answer the first). 443 unit tests and all browser tests passed. Seen live: dashboard/ideas.php asks for the password; the "Notes copy" job reaches the site. Not checked yet: the page after login on the live site, a real phone or smartboard, and a real encrypted copy (the owner first sets its password in the panel). Rules: docs/DASHBOARD.md; never write the owner's ideas in this repository.

## AG-098 • New world game: The Paper Book (reading)
Claude • Claimed 2027-01-01T20:02:52Z • claude/AG-098-paper-book • base 902805f
Owner approved the playable demo and asked to finish the game (2027-01-01): a pop-up paper book, two chapters (Forest, Sea) of eight pages, three reading levels, optional reading aloud. Scope: games/paper-book/ (new), package.json (three), scripts/world/packs/paper-book.json and the word pool, scripts/art/paper-book, scripts/voices/paper_book.py, home/games.json, home/search.json, credits.php, scripts/test-part.mjs, tests.

AG-098 • Done • 2027-01-01T21:47:40Z • PR #95 merged (ea6d36c) and on the hosting (Hosting run 53202767637, second attempt: the server did not answer the first). 450 unit tests and all browser tests passed; both chapters are played from first to last page in the tests. 11 words with pictures and sound added to the world pool. Seen live: the page and its guide; the cloud browser has no 3D graphics, so the live game itself was not played there. Not checked: a real phone or smartboard. Notes and how to add a chapter: games/paper-book/NOTES.md.

## AG-099 • Printable packs for grade 2 (six units)
Claude • Claimed 2027-01-01T20:31:00Z • claude/AG-099-print-grade2 • base 5991eff
Owner asked for word cards, sentence cards and worksheets for every grade 2 unit, not too simple, checked against the TYMM programme; unit 1 is shown to the owner first, nothing is published before that (2027-01-01). Scope: scripts/print/ (new files), scripts/art/words/m_school.py (new), print/, tests, docs. No addresses or menus change.

## AG-100 • Pinterest: proof that the site is the owner's
Claude • Claimed 2027-01-01T20:45:03Z • claude/AG-100-pinterest • base bd2efae
Owner opened a Pinterest business account for the site and gave its verification tag (2027-01-01). Scope: index.php (one meta tag in the head), tests/site.test.ts, docs/SEARCH.md. No addresses, menus or games change.

AG-099 • Checkpoint • 2027-01-01T20:55:58Z • dc88a90 on claude/AG-099-print-grade2. Unit 1 (School Life) is ready and sent to the owner as PDF: 41 word cards, cards with Turkish backs, 16 pairs of sentence cards, 11 worksheets with teacher page and key. Checked against the programme page (unite/629); the MEB textbook PDFs could not be opened from here. Nothing is on the site. Next: the owner's answer on unit 1, then units 2-6 in the same way (scripts/print/README.md), print.json, page pictures, tests, one pull request.

AG-100 • Done • 2027-01-01T21:26:38Z • PR #94 merged as 436ad40 and on the hosting (Hosting run 53199870940, third attempt: FTP did not answer the first two). All unit and browser tests passed. Seen live: the p:domain_verify tag on the front page; keep it. Next (not started, needs the owner's yes to the sample pins): vertical pin pictures (1000x1500) for the printables and games, one RSS feed per Pinterest board. The owner is considering R2 for the PDFs and print pictures; not decided.

## AG-101 • Pinterest pins, RSS feeds, and getting ready for R2
Claude • Claimed 2027-01-01T21:29:16Z • claude/AG-101-pinterest-rss • base ea6d36c
Handoff for a new chat: nothing of this is on the site yet; the branch holds only the design of three sample pins (scripts/pins/make.py).

Owner's decisions (2027-01-02): every printable page becomes a pin; make the RSS feeds; make the boards; the sample design is approved. Moving to R2 is postponed, but prepare so that it is easy later. The site is claimed on Pinterest (the owner says so; account playtownenglish).

Plan:
1. Pins, 1000x1500 JPEG, about 200 KB, in a new folder pins/ (not in print/, which AG-099 is changing). Made from print/print.json and the page pictures by scripts/pins/make.py, so that a new unit needs only one more run. Free Time: 2 covers, 11 worksheet pages, 4 card pages with the Turkish back shown behind the front (so no page is left out). One pin for each world game, from preview-world.webp or else preview.webp.
2. RSS 2.0, one feed for each board: "English Games for Kids" (world games, English) and "4. Sınıf İngilizce" (grade 4 printables); later one feed per grade. Printables are not for the English board: their pages and notes are in Turkish. Pinterest wants title, description, a link on playtownenglish.com and an enclosure or media:content picture in each item; no Atom. It makes a pin from every picture of an item and publishes at most 200 a day. Published pins do not change by themselves, so check all pictures before the feed is connected. Feed addresses are permanent: add them to docs/ADDRESSES.md.
3. R2: one setting in site.json (empty now) as the base address of print pictures, pins and PDFs, used by one function in home/. Page addresses and ?pdf= stay the same. With the setting, the image rule in site_headers() (Content-Security-Policy img-src) must allow that address, and sitemap.php must give the same picture addresses. Test both with and without it. Do not move any file now.
4. Also: scripts/copy-php.mjs copies pins/ and writes the feed pages; tests; docs/ADDRESSES.md.

Pinterest in the cloud browser: login worked, but the profile stays empty and it answered "Too Many Requests" several times on a new account; do not keep trying. The two boards were not made by Claude: the owner makes them on the phone. The feeds are pasted by the owner at a computer: Ayarlar > toplu Pin oluşturma ("Bulk create Pins") > Auto-publish.

AG-101 • Done • 2027-01-01T22:22:19Z • PR #96 merged as 940c1b6 and on the hosting (Hosting run 53206527788, third attempt: FTP did not answer the first two). 34 pins (17 world games, 17 pages and covers of grade 4 Free Time), feeds https://playtownenglish.com/rss/games/ and https://playtownenglish.com/rss/4-sinif/ (addresses are permanent), and `media` in site.json (empty) for a later move to R2. Unit and all browser tests passed. Seen live: both feeds, one pin picture, one pin link. Not checked: Pinterest reading the feeds; no file is on R2. Next: the owner makes the two boards and connects the feeds at a computer; grade 2 printables (AG-099) and every new world game need pins: docs/PINTEREST.md.

## AG-102 • Pin queue (one a day), panel page, Paper Book scenes for Pinterest and Google
Claude • Claimed 2027-01-01T22:37:58Z • claude/AG-102-pin-queue • base 1b80bf7
Owner asked (2027-01-02) for a system that shares pictures of games and worksheets by itself without looking like spam, and approved the plan and taking over the Pinterest work from AG-101. The feeds must not be connected to Pinterest before this is on the site: now they offer all pins at once. Scope: home/rss.php, home/pins.php (new), dashboard/pins.php (new), bank/menu.php and bank/dashboard.js (one line each), scripts/pins/, pins/, home/topics.php, sitemap.php, scripts/copy-php.mjs, tests, docs. Feed addresses of AG-101 stay; one new: /rss/reading/.

AG-099 • Done • 2027-01-01T23:22:40Z • PR #97 merged as 3932abf and on the hosting (Hosting run 53213629604, second attempt: FTP did not answer the first). All six units of grade 2: 302 word cards, cards with Turkish backs, 79 pairs of sentence cards, 66 activities, a teacher page and a key for each unit. Unit tests and all browser tests passed. Not tried: a real printer. The MEB textbook PDFs could not be opened; unit 3's letters (e-j) are inferred. How to make a pack: scripts/print/README.md (lib.py, one file for each unit, publish.py). For AG-102: print.json now has 2-1 to 2-6, so grade 2 pins can be made; tests/pins.test.ts accepts every unit's folder (two lines changed). Next, when the owner says so: grades 1, 3, 4 (other units) and 5; recordings for the listening pages at dinleme/.

## AG-103 • Printables easy to find
Claude • Claimed 2027-01-01T23:29:02Z • claude/AG-103-find-printables • base fbd7704
Owner: worksheets are very hard to find on the site (2027-01-02). Links in the pages themselves: front page, /turkiye/, grade page, unit page. Menus and addresses stay. Scope: index.php (one line), home/turkiye.php, home/print.php, home/catalogue.php (styles), tests/browser/home.spec.ts, docs/ADDRESSES.md.

AG-102 • Done • 2027-01-01T23:42:06Z • PR #98 merged as fbd7704 and on the hosting (Hosting run 53216642247). 464 unit tests and all browser tests passed. Seen live: the reading and games feeds (one pin each), the 16 pictures on topics/reading-sentences/, the panel page "Pinler". Not checked: Pinterest reading the feeds. Next: the owner connects each feed at a computer, then starts that board in the panel. Open: pins for the grade 2 printables (`laterUnits` in scripts/pins/scenes.json) and scenes of the 16 older games (`later`); how many is the owner's choice, since one pin a day is given. Rules: docs/PINTEREST.md.

## AG-104 • Side menu on open foldable phones
Claude • Claimed 2027-01-01T23:58:09Z • claude/AG-104-fold-menu • base 442079f
Owner asked (2027-01-02) that the side menu of the unit pages also shows on an open foldable phone. Scope: home/catalogue.php (styles), tests/browser/home.spec.ts, docs/ADDRESSES.md. Menu contents and addresses stay.

AG-103 • Done • 2027-01-02T00:25:20Z • PR #99 merged as 442079f and on the hosting (Hosting run 53219635726). Green links to the printables on /, /turkiye/, the grade page (under each unit) and at the top of a unit page; all follow print/print.json. Unit and all browser tests passed. Menus and addresses unchanged. Pinterest: the owner started all three boards (feeds show given pins since 2027-01-01T23:39Z-23:49Z); not checked: whether Pinterest took them. Grade 2 pins are still to be made (docs/PINTEREST.md).

AG-104 • Done • 2027-01-02T00:45:39Z • PR #100 merged as 4a8a983 and on the hosting (Hosting run 53223892424). 464 unit tests and all browser tests passed. Besides the side menu, the owner asked for: top links visible on an open foldable, menu button far left with the name in the middle, Worksheets in the English top menu. Seen live at 674 and 500 px. Not checked: a real foldable phone.

## AG-105 • Pinterest pins for the grade 2 printables
Claude • Claimed 2027-01-02T03:13:00Z • claude/AG-105-grade2-pins • base 3396a2f
**Done 2027-01-02.** PR #101, merge e961eea, Hosting run 53243496183 succeeded. 117 new pins (167 in all), feed /rss/2-sinif/. The queue now gives up to three pins a day; 1, 3 or 5 is chosen in the panel (home/pins.php, `day` in the state). Teacher pages, answer keys and card sheets with under five words have no pin. 466 unit tests and all browser tests passed. Next: the owner opens the board "2. Sınıf İngilizce", connects the feed and starts it in the panel.
Owner asked for the pins of all six grade 2 units (2027-01-02); own board and feed /rss/2-sinif/. Scope: scripts/pins/make.py, texts.json, scenes.json (laterUnits), pins/, tests/pins.test.ts, docs/PINTEREST.md. Ids, dates and links of the existing pins stay.

## AG-106 • Side menu on every page, world worksheets apart from the Turkish ones
Claude • 2027-01-02 • claude/AG-106-side-menu-worksheets • base 3396a2f
Owner (2027-01-02): the side menu was missing on an open foldable, even in desktop mode (it was only on unit pages); no worksheets on the English side for now; the Turkish printables only on the Türkiye side; a good way to list world worksheets, with PDFs and pictures for Google and Pinterest. Seen as pictures and approved by the owner (2027-01-02).
Done: side menu on all pages outside the games; `/worksheets/` and its feed are ready and hidden while `print/world.json` is `{}`; PDFs of all printables in the sitemap. Next: the first English pack. Rules: docs/ADDRESSES.md.

AG-106 • Done • 2027-01-02T04:28:34Z • PR #102 merged as ed62b98 and on the hosting (Hosting run 53246870278). 467 unit tests and all browser tests passed. Side menu on every list page; English side has no link to the Turkish printables. Not checked: a real foldable phone. Next: the first English pack (print/world/<topic>/, print/world.json), then make.py and the board "English Worksheets for Kids" with /rss/worksheets/.

## AG-107 • Pictures of every game, and one command for all pins
Claude • Claimed 2027-01-02T04:37:26Z • claude/AG-107-auto-pins • base d95e783
Owner (2027-01-02): three picture pins from inside each game; screenshots and pins for every future game, worksheet and card made automatically; Claude decides what is best for search. Scope: scripts/pins/, pins/, home/topics.php, home/turkiye.php, sitemap.php, home/pins.php (boards), .github/workflows/pins.yml, tests, docs. Ids, dates and links of the existing pins stay.

AG-107 • Done • 2027-01-02T10:26:19Z • PR #103 merged as 45b47bc and on the hosting (Hosting run 53282789430, second attempt: the first could not reach the FTP server). 239 pins (72 new), 88 scenes. New games, worksheets and cards: `npm run pins` or the "Pictures and pins" workflow on the pull request; look at the pictures before merging. Next: the owner connects the board "3. Sınıf İngilizce" to /rss/3-sinif/ and starts it in the panel.

## AG-108 • Cards and worksheets, grade 4 unit 5 (My Day)
Claude • Claimed 2027-01-02T14:56:52Z • claude/AG-108-g4u5-print • base beb5d3a
Owner (2027-01-02): a pack like the grade 2 ones for grade 4 unit 5: word cards, cards with Turkish backs, sentence cards, 11 activities, teacher page, key; words and sentences from bank/seed/grade-4.json (2018 program). Merge and publish without asking, then stop. Scope: scripts/print/, print/g4u5/, print/print.json, pins/, scripts/pins/texts.json.

AG-108 • Done • 2027-01-02T15:41:43Z • PR #104 merged as cac7a09 and on the hosting (Hosting run 53317837160). 51 word cards, cards with Turkish backs, 12 pairs of sentence cards, 11 activities, teacher page, key; 20 new pins for the board "4. Sınıf İngilizce" (old pins unchanged). Unit tests and all browser tests passed; worksheet page seen live. Not tried: a real printer. Only whole hours and "I" sentences (2018 program). Listening text is read by the teacher; no recording at dinleme/. Next, when the owner says so: the other grade 4 units (1-3, 6-10), copying scripts/print/g4u5.py.

## AG-109 • Cards and worksheets, grade 4 unit 3 (Cartoon Characters), denser pages
Claude • Claimed 2027-01-02T15:45:28Z • claude/AG-109-g4u3-print • base 628973c
Owner (2027-01-02): worksheets from now on hold more: several activities on each page. Same pack as AG-108 for grade 4 unit 3. Scope: scripts/print/, print/g4u3/, print/print.json, pins/, scripts/pins/texts.json.

AG-109 • Done • 2027-01-02T16:32:07Z • PR #105 merged as 4de93f3 and on the hosting (Hosting run 53323392873). Grade 4 unit 3: 47 word cards, cards with Turkish backs, 14 pairs of sentence cards, 11 pages with 32 activities, teacher page, key; 19 new pins (old pins unchanged). 467 unit tests and all browser tests passed; worksheet page seen live. Not tried: a real printer. Owner's rule from now on: several activities on each page; example scripts/print/g4u3.py, rule in scripts/print/README.md ("Dolu sayfalar"). Unit 5 (AG-108) and older packs keep one job a page. Next, when the owner says so: grade 4 units 1, 2, 6-10.

## AG-110 • Squish! (working name): clay stop-motion trial, grade 3 appearance
Claude • Claimed 2027-01-02T17:55:28Z • claude/AG-110-squish • base 916ed0e
Owner (2027-01-02): a game with stop-motion transitions for the grade 3 appearance words; saw the weak/strong clip and said to go on. First step: a playable trial with two pairs (weak/strong, straight/curly), shown to the owner as a page. Not listed on the site and not merged until the owner has seen it and named it. Scope: games/squish/, scripts/art/squish/, scripts/voices/squish.py.

## AG-111 • The owner's own devices stay out of the visitor count
Claude • Claimed 2027-01-02T18:08:06Z • claude/AG-111-own-devices • base c2cce7e
Owner (2027-01-02): two phones and a PC, with changing IP addresses, must not be counted. Signing in to the panel already did this, but only for 30 days. Scope: bank/lib.php (bank_cookie), dashboard/page.php, dashboard/index.php (note), home/visits.php, privacy.php, docs/DASHBOARD.md, tests/visits.test.ts.

AG-110 • Checkpoint • 2027-01-02T18:27:48Z • branch claude/AG-110-squish at 047bbca, no pull request. Playable trial: 8 rounds, two clay characters (111 frames), 13 recordings. 3 unit tests and the type check passed; the whole game was played by script in Chrome at 390x844, 844x390, 1280x720 and 1920x1080. Not run: the full test suite; not tried on a real phone or smartboard. Notes: games/squish/NOTES.md. Next: the owner sees the trial and names the game; then the other word pairs, unit entry, search texts and pins.
