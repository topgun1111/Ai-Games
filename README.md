# AI Games

AI Games is a collection of 24 browser games for young English learners. Players can practise listening, vocabulary, sentences, similar sounds, time, numbers and directions on a phone, computer or classroom board. Teachers in Türkiye can choose a grade and unit and review the language their class will use.

**For teachers** · [Choose a game](#choose-a-game) · [Prepare a lesson](#prepare-a-lesson)  
**For developers** · [Run locally](#run-locally) · [Follow a request](#follow-a-request) · [Add a game](#add-a-game) · [Test and publish](#test-and-publish) · [Troubleshooting](#troubleshooting)

## Choose a game

Open the home page for the English catalogue. Choose **Türkiye** to browse by grade and unit. Both paths can open the same game with different language content. Sixteen games appear on the English home page and seven appear in at least one classroom unit.

| Game and source | What players do | English home | Türkiye |
| --- | --- | :---: | --- |
| [Word Match](games/match/) | Open clams and pair a word with a picture, sound or Turkish meaning in class. Play solo, in teams or against Octo. | Yes | 36 units |
| [Word Snake](games/snake/) | Listen and steer toward the right fruit in a 60-second round. | Yes | 36 units |
| [Word Wheel](games/wheel/) | Spin for points and answer picture, listening and sentence questions. Supports up to four teams. | Yes | 36 units |
| [Clock Town](games/clock/) | Set the clock, read the time and match daily routines to a toy town. | Yes | G3 U4, G4 U5, G5 U2 and U4 |
| [Schoolyard Express](games/school-life/) | Race through five stages, choose gates, jump obstacles and complete words. | — | 36 units |
| [Cowboy Numbers](games/cowboy/) | Listen to the sheriff and hit the correct number from 1 to 100. | Yes | — |
| [Moving Day](games/moving/) | Follow spoken instructions to place objects in a room and practise prepositions. | Yes | — |
| [Taxi Town](games/taxi/) | Follow a passenger’s directions, turn at landmarks and stop at the destination. | Yes | — |
| [Food Truck](games/food-truck/) | Listen to customers and make hamburgers, sandwiches and pancakes to order. | Yes | — |
| [Crane Master](games/crane/) | Load the toy with the right colour, size and pattern in a harbour. | Yes | — |
| [Sentence Train](games/train/) | Put word wagons in order to build a sentence, then ride the train. | Yes | — |
| [Monster Lab](games/monster/) | Build the described monster from eyes, arms, horns and tails. | Yes | — |
| [Little Detective](games/detective/) | Use clues about hair, eyes and clothes to find who ate the cake. | Yes | — |
| [Lost Luggage](games/luggage/) | Find the described bag on an airport belt and return it. | Yes | — |
| [Echo Cave](games/echo/) | Tell apart words that sound almost the same, such as ship and sheep. | Yes | — |
| [Freeze!](games/freeze/) | Listen and catch the right museum statue: is, isn’t, was and are with -ing verbs. Four halls, 32 activities. | Yes | — |
| [Animal Champions](games/champions/) | Guess who is faster, heavier, taller or stronger, then watch the animals compete. | Yes | — |
| [Body Detective](games/achoo/) | Put a toy’s body parts back in place by listening or reading. | — | G2 U3 |
| [Body Words](games/body-words/) | Put the written words on Elif’s or Can’s body, then hear each word in a sentence. | — | G2 U3, G3 U3 |
| [Crazy Weather](games/crazy-weather/) | Dress Can and Elif for sun, rain, wind and snow: all the clothes of the unit (17 in grade 2, 29 in grade 3). | — | G2 U3, G3 U3 |
| [Secret Friend](games/secret-friend/) | Ask “Do you like …?” and find who is behind the door; ask for slower or repeated answers. | — | G4 U4 |
| [Balloon Battle](games/balloon-battle/) | Two players race: choose any balloon, read its word, find the picture and pop it for 10 to 50 points. | — | All 6 units of G2 |
| [Free Time Club](games/free-time/) | Practise free time activities, likes and dislikes, and put words in order. | — | G4 U4 |

The links above open source folders. Unit counts come from each game’s `game.json`. A listing means the game supports that unit. The available activities also depend on the words, recordings and pictures the game needs.

## Prepare a lesson

For example, to teach **Grade 2, Unit 1** with Word Match, start on the server that will run the lesson.

1. Open `dashboard/` on that site (visitors, word bank, world words and bots under one menu and one password; see [docs/DASHBOARD.md](docs/DASHBOARD.md)) and choose the word bank. For the first password, use localhost on the server device or follow the setup prompt using the code in the server’s private `kurulum-kodu.php` file.
2. Select the grade and unit. Review the English, Turkish meanings and any sentences or replies. Approve the items you want to teach. Word Match asks for at least four words. Check picture and sound coverage for the mode you plan to use.
3. Open **Türkiye → Grade 2 → Unit 1 → Word Match**. The unit is already selected. Start a round and check the sound on the classroom device.
4. To diagnose a missing word, open `bank/api.php?grade=2&unit=1` on the same site. This shows what the normal classroom request returns. Use `bank/api.php?list=1` to compare counts across units.

### What gets saved

- **Classroom content** starts in [bank/seed/](bank/seed/) for grades 1–5. [bank/lib.php](bank/lib.php) combines those files with teacher changes by record ID. Editing or approving an item saves a full copy, so a new seed version can leave an earlier teacher edit in place.
- **Approval** controls normal classroom play. Draft preview can include pending items through `drafts=1`. Drafts are publicly readable. Keep private information and pupil records out of the bank.
- **World content** lives in [bank/world/](bank/world/). Classroom edits do not translate into world edits. The dashboard can separately hide world words, sentences and patterns. The browser reads hidden IDs from `bank/api.php?world=1`. If that request fails, the world loader assumes nothing is hidden.
- **Teacher changes** live in `changes.json` in the bank’s writable directory. The server keeps up to 30 automatic backups, at most one per hour. PC and phone servers have separate files. Use the dashboard’s backup download and upload controls to transfer changes. When merging the same record, the latest edit wins.
- **Player settings** can stay in the browser. The shared `storeKey` helper separates world settings from classroom settings. The dashboard backup covers bank data, not a player’s browser preferences.

See the [teacher bank guide](docs/WORD_BANK.md) for setup, backups and the record format.

## Run locally

Use Node.js 24 with npm to match CI, plus PHP 8.2 or newer as a practical local setup. Run these commands in a terminal with Git installed.

```sh
git clone https://github.com/topgun1111/Ai-Games.git
cd Ai-Games
npm ci
npm run build
```

Start the site from the repository root. Pick the command for your shell. These examples keep local teacher data in your home directory because rebuilding replaces `dist/`.

**Linux, macOS or Bash**

```sh
WORD_BANK_DIR="$HOME/ai-games-bank" php -S 127.0.0.1:8000 -t dist
```

**Windows PowerShell**

```powershell
$env:WORD_BANK_DIR = Join-Path $HOME 'ai-games-bank'
php -S 127.0.0.1:8000 -t dist
```

Open [the home page](http://127.0.0.1:8000/index.php), [Taxi Town](http://127.0.0.1:8000/games/taxi/?world=1) or [the dashboard](http://127.0.0.1:8000/bank/). These addresses work on the machine running PHP. Press **Ctrl+C** to stop it.

For quick game edits, `npm run dev` serves source pages through Vite. Open a game path such as `/games/match/?world=1` at the URL Vite prints. Both `dev` and `preview` bind to all interfaces by default and serve files without executing PHP. Use them only on a trusted network. Rebuild and use the PHP command above to test the complete site.

## Follow a request

All paths below are relative to the installed site. This matters when the server hosts a release under a subdirectory.

| Step | World example | Classroom example |
| --- | --- | --- |
| Browse | `index.php` | `turkiye/` → `turkiye/2-sinif/` → `turkiye/2-sinif/1-unite/` |
| Launch | `games/match/?world=1` | `games/match/?grade=2&unit=1` |
| Choose content | Topic and level from the world pool | Grade and unit from the teacher bank |
| Play | Match English to sound or a picture | The same game can also use Turkish meanings |

1. **Build the catalogue.** [index.php](index.php) reads the folders under `games/`, their entry pages and metadata. A `world.description` supplies the English card. The `units` array decides classroom placement. With `picker: true`, the link passes the selected grade and unit. Classroom unit names come from the bank. [home/](home/) supplies shared home page artwork and fonts.
2. **Select the language source.** [engine/world.ts](engine/world.ts) opens the world side when the address has no grade or unit, marks the document and provides a return link. [engine/unit-picker.ts](engine/unit-picker.ts) supports games that let the player choose content. Individual games can have their own course or challenge selection.
3. **Build a round.** [engine/world-bank.ts](engine/world-bank.ts) reads words and prepared sentence patterns. For example, Taxi Town calls `loadLines()` and [town.ts](games/taxi/town.ts) connects directions to roads and stops. In classroom games, [engine/bank.ts](engine/bank.ts) reads the [PHP API](bank/api.php) and can build multiple-choice questions. [engine/content.ts](engine/content.ts) provides a reusable in-memory session.
4. **Show and pronounce the prompt.** [engine/pictures.ts](engine/pictures.ts) resolves pictures. [engine/sound.ts](engine/sound.ts) and [bank/voice.js](bank/voice.js) play bundled speech. A first tap or click unlocks audio. Playback needs no paid speech service. New text may need new recordings.
5. **Run the game.** Each game owns its rules, input and drawing. Word Match uses HTML and canvas. Schoolyard Express uses Babylon.js with a 2D fallback. [engine/quality.ts](engine/quality.ts) defines graphics limits. On a slow board, try lower detail where offered and check touch and sound separately.

## Add a game

Start with [AGENTS.md](AGENTS.md) and [COORDINATION.md](COORDINATION.md). Reserve the work, use a task branch and check existing claims. The teacher approves curriculum and direction, ChatGPT handles visual production and Claude handles technical integration by default. See [CLAUDE.md](CLAUDE.md) for additional handoff notes.

1. Create `games/<slug>/index.html`, its entry script, styles and assets. Keep scoring and rules easy to test separately from drawing. The build finds every `games/<slug>/index.html` by itself.
2. Add `game.json` and a 1280×720 `preview.webp`. PNG and JPG previews are also supported. Add `preview-world.webp` if the main preview contains Turkish. Run [share.py](scripts/art/share.py) to make the picture that messaging apps show for a shared link. Here is an illustrative entry for a game that implements both modes.

```json
{
  "title": "Picture Hunt",
  "description": "Dinle ve doğru resmi bul.",
  "world": { "description": "Listen and find the picture." },
  "picker": true,
  "units": [{ "grade": 2, "unit": 1 }]
}
```

3. For a classroom-only game, omit `world`. For a world-only game, omit `units` and the classroom picker. Metadata advertises features. The game must implement its controls, language and return navigation.
4. Reuse the [world pool](docs/WORLD_WORDS.md) for English topics, levels 1–3 and recorded sentences. Add missing words, pictures and recordings there. Keep scene details such as roads and furniture positions in the game. For classroom content, use the approved bank and handle insufficient content visibly.
5. Add rule tests in [tests/](tests/) and a browser scenario in [tests/browser/](tests/browser/). Check each advertised launch route, audio after a tap, keyboard and touch controls, resizing, restart and the trip back home. Record asset sources and licences alongside the work. A game that uses the Supertonic voice must show “Computer-made voice” on its start screen ([audio guide](docs/SOUND.md)).

## Test and publish

From the repository root after `npm ci`, run the checks in this order.

```sh
node scripts/check-bank.mjs
npm test
node --test scripts/game-deployment.test.mjs scripts/games-index.test.mjs
npm run build
npx playwright install chromium
npm run test:browser
```

The first command validates curriculum files. Vitest covers logic. Node tests exercise packaging and the PHP catalogue. Playwright runs Chromium against the built games and starts PHP for relevant tests. On Linux, CI uses `npx playwright install --with-deps chromium`. For a slower computer, try `npm run test:browser -- --workers=1`.

### From source to a running site

- **Build.** TypeScript checks the project, Vite bundles the registered games, then [copy-php.mjs](scripts/copy-php.mjs) copies root PHP files, game metadata, previews, `home/` and `bank/` into `dist/`. It creates `index.html` to redirect to `index.php`.
- **Check.** The [GitHub Actions workflow](.github/workflows/engine.yml) tests and packages pull requests without publishing them. A push to `main` that changes only `README.md`, `COORDINATION.md` or `docs/**` skips publication. Other main pushes and manual runs on main can publish after checks pass.
- **Package.** [game-deployment.mjs](scripts/game-deployment.mjs) creates a release manifest and deduplicated packs of about 64 MiB. The release tag is `game-deploy-<full commit SHA>`. The manifest records paths, sizes, hashes and byte offsets so compatible clients can reuse unchanged files.
- **Install on Rust Web Server Advanced.** Packed releases require version 0.2.20 or newer. The app verifies the files before switching to the complete release. On a managed installation, `game/releases/<sha>/` contains the site and `data/word-bank/` stays at the site root. Check the active version on each device after publishing.
- **Install on ordinary PHP hosting.** Upload the contents of `dist/` to the site directory. Configure PHP and a persistent, writable `WORD_BANK_DIR` outside the public files. Preserve existing data when updating. Verify the home page, dashboard and one game in each mode before using it in class.

Before the site gets a public address, follow [docs/PUBLISHING.md](docs/PUBLISHING.md): name, address and contact email in `site.json`, server settings from `scripts/host.mjs`, and the teacher's approvals.

Publishing on GitHub and activating a release on a server are separate steps. See [deployment details](docs/GAME_DEPLOYMENT.md) for version selection and recovery.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| PHP downloads or appears as text | Stop serving that directory publicly. Confirm the host executes PHP and serves the built site. |
| A game works directly but has no card | Compare its built `game.json` with the selected mode and unit. Check that Vite emitted its `index.html`. |
| A unit has too few choices | Check approved counts, required pictures and the selected grade and unit. Draft preview does not approve content. |
| A new sentence is silent | Tap Start, check mute, then verify the exact text has a recording in the requested voice pack. |
| A teacher edit seems lost | Confirm which server answered, its bank directory and the backup date. A GitHub release does not transfer local edits between devices. |
| The live site looks old | Compare the active server release with the latest successful publish. A README-only change produces no new game release. |

For more detail, read the [engine overview](docs/ENGINE.md), [audio production guide](docs/SOUND.md) and [design strategy](docs/DESIGN_STRATEGY.md). The strategy includes proposals and benchmark targets. Test on the actual classroom board before relying on its performance.

## Copyright

© 2026–2027 PlayTown English. All rights reserved. This repository is public to read, but it is not open source: no licence to copy, change, publish or sell the work is given. Third-party parts keep their own licences. See [LICENSE.md](LICENSE.md).
