# AI Games — live coordination ledger

Last updated: 2026-12-20 (design strategy recorded)

This file is the shared working state of ChatGPT and Claude. Read it from main before each task and refresh before writing. See AGENTS.md for the binding project workflow. Only the ledger/claim changes go directly to main as needed for visibility; implementation uses task branches.

## Current project state

- [Design strategy](docs/DESIGN_STRATEGY.md) documented: original concepts, phase-specific MEB hardware research, adaptive performance/graphics proposal, classroom features and roadmap. Technical options and benchmark targets remain proposals; no runtime work completed.
- Repository initialized for curriculum-driven ESL browser games.
- No game engine or curriculum dataset implemented.
- No live site deployed.
- Active claim AG-003 / AG-008 (see record below).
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
| AG-003 | Select architecture and prototype browser game engine | Proposed | Claude (planned) | — | design/ and engine/; AG-001 review |
| AG-004 | Design original reusable character and animation pipeline | Proposed | ChatGPT (planned) | — | assets/ and tools/; performance targets |
| AG-005 | Build first curriculum-driven playable game template | Proposed | Claude + ChatGPT (assets) | — | games/; curriculum and engine decisions |
| AG-006 | Test mobile, smartboard and low-end hardware; static hosting | Proposed | — | — | tests/ and deployment docs; playable prototype |
| AG-007 | Research remaining board variants and build standalone diagnostic benchmark | Proposed | Claude + ChatGPT (research) | — | docs/ and diagnostics/; design strategy |
| AG-008 | Implement shared quality manager, capability detection and rendering fallbacks | Proposed | Claude (planned) | — | engine/; AG-003, AG-007, asset contracts with ChatGPT |
| AG-009 | Pitch and shortlist original flagship game concepts | Proposed | ChatGPT + Claude | — | design/; teacher approval |

## Active claim: AG-003 / AG-008 — browser engine foundation

- Owner: ChatGPT (owner explicitly requested engine development; exception to standing integration assignment for this task)
- Status: In progress
- Branch: chatgpt/AG-003-engine
- Base commit: 86c33dc50956d9a7e6985a7b1ce6657127edd3f8
- Claimed at (UTC): 2026-12-20T19:57:10Z
- Scope: engine/, diagnostics/, demos/, tests/, package/build configuration, docs/ENGINE.md and CI
- Goal: TypeScript browser runtime, Babylon.js 3D adapter, Canvas 2D fallback, device benchmark, adaptive quality, input, audio, teacher-content contract, transient session scoring. No multiplayer, persistent scores, accounts, telemetry or backend. No deployment.
- Next: implement and verify reference scene and deterministic tests; open PR for review.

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
