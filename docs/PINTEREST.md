# Pinterest pins, RSS feeds and R2 (AG-101)

Owner's decisions (2027-01-02): every printable page is a pin, one feed for each board, the sample design is approved.

| Board | Feed | Pins |
|---|---|---|
| English Games for Kids | `https://playtownenglish.com/rss/games/` | one for each world game, English |
| 4. Sınıf İngilizce | `https://playtownenglish.com/rss/4-sinif/` | covers and every page of the grade 4 printables, Turkish |

Printables are not on the English board: their pages and notes are in Turkish. A new grade gets its own board and feed (`/rss/2-sinif/`); the build makes the address by itself.

## How it works
- `scripts/pins/make.py` draws the pictures (1000x1500 JPEG, at most 260 KB) into `pins/` and writes `pins/pins.json`. `home/rss.php` makes the feeds from that list.
- New unit: when it is in `print/print.json`, add it to `units` in `scripts/pins/texts.json`. New world game: add a line and a crop to `games` there. Then run `python3 scripts/pins/make.py`; it draws only what is missing. To redraw: `make.py 4-4 snake`.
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
