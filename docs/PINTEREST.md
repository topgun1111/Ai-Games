# Pinterest pins, RSS feeds and R2 (AG-101, AG-102)

Owner's decisions (2027-01-02): every printable page is a pin, one feed for each board, the sample design is approved.

| Board | Feed | Pins |
|---|---|---|
| English Games for Kids | `https://playtownenglish.com/rss/games/` | a cover and three scenes for each world game, English |
| English Reading for Kids | `https://playtownenglish.com/rss/reading/` | scenes of the reading games with their sentence, English |
| 2. Sınıf İngilizce | `https://playtownenglish.com/rss/2-sinif/` | covers, activities, word and sentence cards of the six grade 2 units, Turkish (AG-105) |
| 3. Sınıf İngilizce | `https://playtownenglish.com/rss/3-sinif/` | scenes of the grade 3 games, Turkish (AG-107); not connected yet |
| 4. Sınıf İngilizce | `https://playtownenglish.com/rss/4-sinif/` | covers and every page of the grade 4 printables, Turkish |

Printables are not on the English board: their pages and notes are in Turkish. A new grade gets its own board and feed (`/rss/2-sinif/`); the build makes the address by itself.

## Three new pins a day (AG-102, AG-105)
The owner wants this to run by itself and not to look like spam. `home/pins.php` decides what a feed shows:
- At most **three new pins a day**, all boards together; 1, 3 or 5 is chosen in the panel. The owner found one a day too slow (2027-01-02). Boards take turns; two pins that lead to the same page are three days apart. After a long silence pins are not given all at once.
- A pin is given when a feed is read or the panel is opened (no timer is needed). Given pins stay in the feed.
- A board that is not started shows one pin only, because Pinterest may refuse an empty feed. **Start a board in the panel after its feed is connected**, otherwise its pins pile up unseen.
- Panel: `dashboard/pins.php` ("Pinler"): pins a day, start and stop a board, stop all, move a pin up, skip it. It shows what was offered; only Pinterest shows what it took.
- State: `data/word-bank/pins.php` on the hosting. If it is lost, the boards are off and the queue starts again from the first pin.
- Order inside a board is the order in `pins.json`: put the strongest first.

## Everything is made by one command: `npm run pins` (AG-102, AG-107)
Owner (2027-01-02): three pictures from inside every game, and pictures and pins for every future game, worksheet and card made automatically.

**A new game, unit or world worksheet needs nothing here.** `.github/workflows/pins.yml` runs the command on the pull request and adds the pictures to the same branch, then starts the tests. Or run `npm run pins` before pushing (needs PHP, Chrome in `CHROME`, `pip install playwright pillow`). It makes only what is missing. `tests/pins.test.ts` fails while a game has fewer than three scenes or a unit has no pins.

1. `scripts/pins/shoot.mjs` opens the built site, plays the game to a good moment and takes two pictures from that one moment: 1200x675 and 1000x930. Randomness is fixed, so a scene is the same every time. If the sentence on the screen is not the one in `scenes.json` (`see`), it stops.
2. `scripts/pins/make.py` draws: `name.webp` for the topic or unit page (Google) and `name-pin.jpg` (1000x1500, sentence on it, Pinterest).

- **How a game is played** is in `scripts/pins/play.mjs`. A game with the usual test hook (`?test=1` gives `window.<name>.state` with `screen`, `busy` and `text`, buttons `#play` and `#level-N`) needs no line there. Write an `act` for a better moment: hands set on the clock, the monster built.
- **Which scenes** is in `scripts/pins/scenes.json`: three for each game, each with its sentence (`say`), description (`alt`), and how to reach it (`play`: level, seed, settings, unit). For a game without an entry the command writes one: levels 1 to 3, sentence from the screen. Better words can be put in before the merge; redraw with `node scripts/pins/shoot.mjs <game>` and `python3 scripts/pins/make.py <game>`.
- **Look at each new picture in the pull request.** No weapon in a picture (the cowboy's is hidden), no "Touch my body!" kind of sentence on a pin, no half-empty faces.
- **Where they go.** World games: their topic page, "Pictures from the games" (`scene_list` in `home/site.php`), board "English Games for Kids". Türkiye games: the page of their unit, "Oyunlardan resimler", board of the grade. `sitemap.php` lists all of them for Google Images. Of the three pins two open that page at the picture and one opens the game, so each page gets visitors.
- Order: on the English board a cover and a scene take turns; on the grade boards one game picture comes after every three printables.
- Covers and words of a game or unit without an entry in `texts.json` are chosen from the first pages and the game's own description.

## How it works
- `scripts/pins/make.py` draws the pictures (1000x1500 JPEG, at most 260 KB) into `pins/` and writes `pins/pins.json`. `home/rss.php` makes the feeds from that list.
- New unit: when it is in `print/print.json`, add it to `units` in `scripts/pins/texts.json` (lead and two cover pages; leave out `words`, they come from the word bank). Teacher pages, keys and card sheets with fewer than five words get no pin. With several units on a board the covers come first, then the units take turns. New world game: add a line and a crop to `games` there. Then run `python3 scripts/pins/make.py`; it draws only what is missing. To redraw: `make.py 4-4 snake`.
- **Look at every new picture before it is merged.** Pinterest copies a pin once; later changes here do not change it there.
- Never change an `id`, `date`, `link` or file name in `pins.json` after publishing: Pinterest could publish the pin again.
- Each pin has its own link, because Pinterest can treat several pins with one link as copies. `?pin=…` only makes the link different; `#calisma-kagidi-2` opens that page large.
- Pinterest's rules (help page, read 2027-01-02): RSS 2.0 or 1.0, no Atom; links under the claimed site; picture in `enclosure`; oldest first; at most 200 pins a day; a new item appears within 24 hours.
- The owner connects a feed at a computer: Settings > Create Pins in bulk > Auto-publish > Connect RSS feed, then chooses the board.

## Moving the big files to R2 (prepared, not done)
`media` in `site.json` is the base address of `print/` and `pins/`. Empty: the files are on the site itself. All addresses go through `media()` in `home/site.php`; page addresses, `?pdf=` and the feeds stay the same.

1. Make the bucket and give it a domain of the site, for example `files.playtownenglish.com`.
2. Upload the folders `print/` and `pins/` of this repository with the same names (PDF files as `.pdf`, without the two `.json` lists).
3. Check one picture and one PDF there in the browser.
4. Write `"media": "https://files.playtownenglish.com"` into `site.json` and publish. The security rule of the pages (`img-src`) then allows that address by itself.
5. Only after that the build may stop copying these folders (`scripts/copy-php.mjs`; keep `print.json` and `pins.json`). From then on new files must be uploaded before publishing.

To go back, empty the setting. `tests/pins.test.ts` tests the site with and without it.
