# Six new world games (AG-045 to AG-049, AG-051): shared working brief

Status 2026-12-25: frozen by the owner at 14:38, continued at 18:23 (Türkiye time). Food Truck is finished first; the others follow one by one. Each game lives on its own branch (claude/AG-044-food-truck, -045-crane, -046-train, -047-monster, -048-detective, -049-luggage) and has a games/<folder>/NOTES.md with its state. `heavy.sh` below was a local helper: `exec flock /tmp/render.lock nice -n 5 "$@"`.

The owner is an English teacher in Türkiye who tests on an Android phone and uses the games on a classroom smartboard. The site is for children learning English anywhere in the world. Your job is ONE complete, finished, polished game in your own folder. The bar is the existing games: look at games/moving/preview.webp, games/clock/preview.webp, games/cowboy/preview.webp and games/moving/NOTES.md, games/cowboy/NOTES.md before you design. Your game must not look poorer than those: warm toy-like Blender renders, real light and shadow, lively characters, juicy motion and sound. No flat clip-art, no emoji as art, no generic quiz screen with a picture stuck on.

## Where you work
- Your own git worktree and branch are given in your task. Work only there. node_modules is a link; never commit it.
- You may touch only: games/<folder>/, scripts/art/<folder>/, tests/<folder>.test.ts, tests/browser/<folder>.spec.ts. Everything else (bank/, engine/, scripts/world/, vite.config.ts, docs/, COORDINATION.md, index.php, other games) is read-only for you. If you truly need a change there, or a sentence that the pool lacks, do not make it: say so in your final report.
- Commit often to your branch, with clear English messages. Do NOT push, do not open a pull request, do not touch main, do not use git stash or reset --hard. The coordinator pushes.
- The page is found by the build (games/*/index.html) and by the front page (games/<folder>/game.json with "world": {"description": "..."}; see games/moving/game.json). No change needed elsewhere.

## Rules of the site
- Read docs/WORLD_WORDS.md, docs/SOUND.md, engine/world-bank.ts, engine/world.ts first. All words and sentences come from the pool with loadLines / askLines / askWords. Never keep your own English task sentences and never glue sentences together: only recorded sentences can be spoken. Choose the level by PATTERN id (like PATTERNS in games/moving/rules.ts), not by the pool's level field. Hidden words may be missing: cope with fewer lines.
- UI text is simple English, no Turkish anywhere on screen. Code comments and NOTES.md in Turkish (as in the other games). Spoken UI: only lines that exist in the pool or in scripts/voices/extra.json (feedback, teams packs). `sound.say` returns 'device' for a text without a recording: treat that as a bug.
- The recordings for the new sentences are being produced while you work. Until the coordinator merges them, bank/voices/ lacks them; write the code so that it works anyway, and do not test for them.
- One player and two teams (Red / Blue, on a smartboard) like games/moving: a wrong answer in team mode passes the turn. First-try gold, later silver. After two wrong tries a hint shows the answer. A child is never stuck, nothing is scary, no timers that punish.
- Three levels, a "Listening only" option (sentence not written until after two mistakes), sound button, home button, "All games" link, end screen with a real pay-off scene, "again" button.
- Must work and fit without overlap: phone portrait 390x844 and 360x640, phone landscape 844x390, laptop 1366x768, smartboard 1920x1080 and 4K. Touch, mouse and keyboard all complete the game. Big touch targets. prefers-reduced-motion respected.
- Speed: old smartboards (Intel HD 3000, 4 GB) and cheap phones. Auto quality fallback like moving/cowboy. Keep the whole game folder under about 12 MB and the number of files low (pack small pictures into sheets).
- localStorage only for settings and best score, wrapped in try/catch, key through storeKey (engine/world.ts). No accounts, no analytics, no external requests, no CDNs.
- Everything original: no known characters, brands or copied game looks. Fonts: OFL only, with the licence file (reuse one from another game's fonts/ folder, or fonts from npm @fontsource packages).
- `?test=1` exposes window.<name> state for browser tests, as in games/moving.

## Tools in this workspace
- Two CPU cores, 7 GB RAM, no GPU, shared with other agents. Every Blender render, `npm run build`, playwright or vitest run goes through the queue: `/home/claude/tools/heavy.sh <command>` (one at a time for everybody, so keep single jobs under about 8 minutes, split long renders into resumable pieces that skip finished files, and run long ones in the background while you write code). The Bash tool's limit is 10 minutes in the foreground; waiting in the queue counts.
- Blender is the Python module bpy 5.x: `python3 script.py`. Reuse the kits: scripts/art/words/wk.py (materials M, box, ball, line, lathe, prism, text, person/man/woman/boy/girl with poses and faces, tree, cloud), scripts/art/clock/town.py and fast.py, scripts/art/moving/room.py and render.py (sprites with transparent background and shadow catcher, plate, logo), scripts/art/clock/people.py, scripts/art/cowboy/ and scripts/art/snake/ (real-time models with baked shading for Babylon). Render small and fast drafts first and LOOK at them with the Read tool; do final renders once.
- Fonts for Blender logos: convert the woff2 in games/*/fonts to ttf with fontTools.
- Synthesised effects and music in Python as in scripts/art/moving/sounds.py (ffmpeg for mp3). Original melody of your own.
- Browser: `CHROMIUM_PATH=/usr/bin/google-chrome npx playwright test tests/browser/<folder>.spec.ts` after `npm run build`; or your own small playwright script for screenshots. 3D runs in software here and is slow; that is not the real speed.
- Pool pictures of words: engine/pictures.ts (loadPictures), or PNG models from scripts/art/words.

## Order of work
1. Read, then decide the scene and the core action. The English must be the way to act, not a question in front of the action.
2. Rules module without drawing (rules.ts) with unit tests: every sentence of your patterns is parsed from `fill`, has exactly one right result (or a clearly defined set), wrong options are plausible, a whole round never gets stuck. Test all lines of the pool.
3. Grey-box playable quickly, then art, then sound, then polish.
4. Look at real screenshots of every screen in every size above with the Read tool and fix what is ugly, cut off, unreadable or overlapping. Do this at least twice. Be your own harshest critic: would this stand next to Moving Day?
5. games/<folder>/NOTES.md in Turkish (what it is, rules, files, how the art and sound were made, what is left), game.json, preview.webp (1280x720 real picture of the game with its logo).
6. Unit tests, browser tests (whole round with mouse; phone with two teams and listening only; smartboard with keyboard), `npm run build` with no type errors. Commit.

## Final report (short)
What the game does, screenshots you want the coordinator to see (absolute paths of PNG files: title, play on phone, play on laptop, end), test results exactly as they ran, folder size and file count, what you did not check, anything missing from the pool.
