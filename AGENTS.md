# AI Games — shared agent instructions

These instructions apply to ChatGPT, Claude, and any human or automated contributor. Treat this repository, especially COORDINATION.md, as the durable shared state. Neither AI is assumed to see the other's chat or local workspace.

## Project objective
Create an attractive, original ESL browser game site for learners all over the world (owner decision, 2026-12-24). The public front page is in English and shows the games in rows by skill (owner decision, 2027-01-01), not by grade or unit. The curriculum-aligned grade and unit pages for primary school learners in Türkiye stay behind a separate button; the owner uses them in class. The two halves have separate words (owner decision, 2026-12-24): games for the whole world use the word pool in `bank/world/`, and every new world game adds its words there with pictures and sound, and asks the pool for its sentences instead of keeping its own ([docs/WORLD_WORDS.md](docs/WORLD_WORDS.md)); the class pages use the bank by grade and unit ([docs/WORD_BANK.md](docs/WORD_BANK.md)). A game may support both (`engine/world.ts`). The teacher/project owner chooses and approves vocabulary, grammar, units, outcomes and teaching methodology. Separate approved curriculum data from reusable game mechanics so a game can serve several units. Never invent official curriculum content or mark unverified content approved.

## Standing division of responsibilities (owner directive, 2026-12-20)

- **ChatGPT — graphics and visual production:** original art direction, characters, environments, sprites, Blender models/rigs/animation, VFX, visual UI artwork, texture and asset optimization, asset manifests and licensing records. Own visual assets and art-production tools. Supply preview images and engine-ready exports with agreed dimensions, naming, animation states, pivots and formats.
- **Claude — backend and technical integration:** server, APIs, data schema and storage, curriculum data integration, game services, gameplay/frontend code integration and deployment tooling when authorized. Own non-art implementation. Use ChatGPT's asset exports rather than replacing them without coordination.
- **Teacher/project owner:** curriculum approval, gameplay/visual direction, major decisions and deployment permission.
- **Shared boundary:** agree on asset manifests, game animation states, interface contracts, performance budgets and UI behavior before parallel work. ChatGPT owns visual design and asset production; Claude owns wiring assets into functioning games and backend/application code. The website frontend/gameplay integration assignment is a working default, not a requirement to implement a backend for static games; clarify with the owner when needed.
- Agents may review each other's work and propose changes but must not assume ownership outside their scope without explicit task agreement. Record requests and handoffs in COORDINATION.md. This is a responsibility assignment, not an active task claim or automatic Claude connection.

## Start every work session
1. Refresh the repository and inspect main, open pull requests, relevant files, this document, and COORDINATION.md. Read [docs/DESIGN_STRATEGY.md](docs/DESIGN_STRATEGY.md) for the owner-requested design brief, original game concepts and performance strategy; also read other relevant audit documents.
2. Identify the task the owner actually requested. Check existing claims, dependencies, blockers and recent commits before modifying files.
3. Reserve a task in COORDINATION.md on main before changing its files. Record owner (ChatGPT, Claude or human), unique task ID, branch, file/directory scope, UTC timestamp, base commit and intended outcome. Update using the latest file SHA or a fast-forward commit; on conflict re-read and reconcile, never overwrite someone else's claim.
4. Work on a short-lived task branch (e.g. chatgpt/AG-001 or claude/AG-002) from current main. Work in separate scopes; if tasks overlap, coordinate through the ledger or an issue before editing.
5. If a claim looks stale, record the concern and request handoff or owner approval; never assume a silent agent has abandoned work.

## Implementation
- Proactively propose original game concepts together; prioritize word-intensive learning and include sentence/grammar mechanics. Design visually ambitious games with scalable asset/rendering tiers. Keep PC/mobile/classroom input modes separate from graphics quality; do not assume a smartboard model from browser hints. See the design strategy for proposed benchmarks and fallback requirements.
- Prefer a static browser frontend with TypeScript/JavaScript, Canvas/WebGL and a suitable game framework (Phaser is a candidate, not an approved final decision). Use standard web formats such as JSON, WebP, PNG, glTF/GLB and compressed audio. Blender can generate original models, rigs and sprites when available. Choose tools based on performance and maintenance.
- Consider a lightweight optional PHP/SQLite or other backend only when features require it. The user's Rust web server should be able to serve built static assets; verify MIME types, caching, range requests and deployment compatibility. Do not modify the separate server repository without authorization.
- Aim for mobile-first and smartboard-friendly UX on Windows/Pardus; support touch, mouse, keyboard, responsive layouts, reduced motion, sound controls and clear feedback.
- Do not copy proprietary game art, characters, music or levels. Track asset provenance and license, and retain editable source assets where practical.
- Avoid unnecessary paid services, runtime AI calls and external CDNs. Explain recurring costs and seek approval before adding them.
- Keep secrets, credentials, and personal information (especially children's data) out of Git and client assets. Do not introduce accounts, analytics or tracking without approval.
- Preserve existing functionality, document architectural decisions, prefer reusable code and deterministic tests, and ask before destructive work or major architecture changes.

## Collaboration and checkpoints
- Use descriptive small commits, push useful checkpoints regularly (aim for every 15 minutes during extended work), and report exact commit hashes and actual tests rather than claiming unverified success.
- At a checkpoint or interruption, update COORDINATION.md on main with status, branch/commit, files changed, test results, blockers and precise next actions. Do this even if AI quota may interrupt the session.
- Open a pull request for substantive changes. Explain scope, testing, risks and how to reproduce. Check main and other claims before merging; only merge if the owner has authorized it and checks pass. Do not force-push, rewrite shared history, mass-delete, or merge unrelated changes.
- Use GitHub Issues/PR comments for discussion if needed; reference them in the coordination ledger. Do not erase another contributor's notes or modify their in-progress files without agreement.
- On handoff, leave sufficient detail for the other agent to continue without copying chat history. Update the task owner when transfer is accepted. Review another agent's implementation objectively, preserve useful work and avoid duplicating effort.

## Publishing
The owner wants changes on the site quickly (2026-12-29). Merging to main publishes; see [docs/PIPELINE.md](docs/PIPELINE.md). Update a pull request to the current main before its last test run, then merge soon: the same code is not tested twice. Ledger-only commits do not disturb a release.

## Addresses and menus
Settled by the owner on 2027-01-01 and not to be changed again: [docs/ADDRESSES.md](docs/ADDRESSES.md). Printed QR codes depend on them.

## Adding a game
Pictures and pins of new games, cards and worksheets are made by `npm run pins` or by the pull request itself ([docs/PINTEREST.md](docs/PINTEREST.md)); look at them before merging. A new game also needs its place in `home/search.json` ([docs/SEARCH.md](docs/SEARCH.md)), in the same pull request: a search title under `games`, and, if it is a world game, a line in every topic it teaches (or a new topic), one `row` and the fitting skill pages under `categories`; a class game gets a line under `class`. Every game also needs its guide in `home/games.json`. A world game also gets a Pinterest pin, and so does every page of a new printable unit ([docs/PINTEREST.md](docs/PINTEREST.md)). The front page and the sitemap pick the game up by themselves. Write only what the game really does. It also needs its pin and 4 to 8 scenes for Pinterest and Google in the same pull request ([docs/PINTEREST.md](docs/PINTEREST.md)); a test fails without them.

## Definition of done
Requested behavior implemented; relevant tests/builds actually run and results recorded; browser/mobile/smartboard compatibility checked where possible; curriculum approval and asset licensing recorded when applicable; task ledger updated; branch/PR/commit linked. Distinguish compilation, automated tests and real-device verification. No release or deployment without owner authorization.

## Authority and limitations
The teacher/project owner has final curriculum, design, architecture, spending and deployment authority. This file coordinates independent agents through GitHub; it does not automatically launch Claude, provide it access, or create a live inter-agent message channel.
