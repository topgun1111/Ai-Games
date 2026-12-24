# AI Games

English learning games for young learners all over the world. The front page is for everyone; the pages for grades and units of the curriculum in Türkiye are behind the "Türkiye" button.

## Mission
Build engaging, original browser games using teacher-approved curriculum vocabulary, grammar and learning outcomes instead of generic topic word lists. On the public page the same words are grouped only by level. Reuse game mechanics across different grades and units.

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

## Running
Run `npm ci`, `npm test`, `npm run build`, then `php -S 127.0.0.1:8000 -t dist` and open it in a browser. The front page is `index.php`. Shared code for the games is in `engine/`, see [docs/ENGINE.md](docs/ENGINE.md). Publishing: [docs/GAME_DEPLOYMENT.md](docs/GAME_DEPLOYMENT.md).

## Words
- **Games for the whole world** share the word pool in `bank/world/`: topics and levels, each word with a picture and a recording. Every new game adds its words. See [docs/WORLD_WORDS.md](docs/WORLD_WORDS.md).
- **Classes in Türkiye** use a separate bank grouped by grade and unit, with a teacher dashboard at `bank/`. See [docs/WORD_BANK.md](docs/WORD_BANK.md).
