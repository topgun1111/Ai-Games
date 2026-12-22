# AI Games

A curriculum-aligned English language learning game platform for young learners in Türkiye, initially focused on primary school grades 2–4.

## Mission
Build engaging, original browser games using teacher-approved curriculum vocabulary, grammar and learning outcomes instead of generic topic word lists. Reuse game mechanics across different grades and units.

## Design priorities
- Original, polished characters, animation, sound and environments.
- Touch, mouse, keyboard and interactive whiteboard support, including slow school computers.
- Fast loading, low bandwidth, accessible controls and offline-friendly assets where practical.
- Teacher-approved learning content; no unapproved vocabulary in assessed activities.
- No compulsory paid AI services or collection of children's identifying information.

## Design strategy
Read [docs/DESIGN_STRATEGY.md](docs/DESIGN_STRATEGY.md) for the original game concepts, MEB smartboard hardware research, adaptive graphics system, classroom modes and development roadmap.

## Collaboration

**ChatGPT:** graphics, original artwork, animation and game-ready assets. **Claude:** backend and technical integration. **Teacher/project owner:** curriculum and final approvals.
ChatGPT and Claude use the same GitHub repository as the persistent source of truth. Read [AGENTS.md](AGENTS.md), [COORDINATION.md](COORDINATION.md) and, when using Claude, [CLAUDE.md](CLAUDE.md).

## Engine (v0.1.0)

Browser-first TypeScript runtime with a Babylon.js 3D adapter, Canvas 2D fallback, shared quality profiles, touch and keyboard controls, session-only scoring, and locally run smartboard diagnostics. No multiplayer, analytics, accounts, permanent scores or backend required yet.

Run `npm ci`, `npm test`, `npm run build`, and `npm run preview`. Open `/` for the reference scene and `/diagnostics/` for performance testing. See [docs/ENGINE.md](docs/ENGINE.md) for architecture, hosting constraints, and current verification limits.

Project status: initial engine reference implementation; no approved curriculum dataset or production deployment.

## Word bank
All games share one word and sentence bank, grouped by grade and unit, with a teacher dashboard at `bank/`. See [docs/WORD_BANK.md](docs/WORD_BANK.md).
