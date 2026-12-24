# Shared code for the games (`engine/`)

| File | What it gives a game |
|---|---|
| `bank.ts` | Reads the word bank by grade and unit, picks distractors, builds questions. See [WORD_BANK.md](WORD_BANK.md). |
| `world-bank.ts` | Word pool of the games for the whole world: topics and levels, no Turkish. See [WORLD_WORDS.md](WORLD_WORDS.md). |
| `unit-picker.ts` | The grade and unit menu, also filled from the link (`?grade=3&unit=5`). |
| `pictures.ts` | 3D word pictures from `bank/pictures/`. |
| `sound.ts` | Recorded voice and effects. See [SOUND.md](SOUND.md). |
| `content.ts` | Multiple-choice question format and an in-memory round (`Session`). |
| `quality.ts` | Resolution and detail limits for each graphics level, used by the 3D game. |

Games draw their own scenes: Word Match with HTML and canvas, Schoolyard Express with Babylon.js and a 2D fallback.

The first engine demo ("Enchanted Grove"), its renderers and the graphics speed test page were removed in AG-028 because no game used them. They are in Git history up to commit 4f752f5, if a smartboard speed test is wanted later.
