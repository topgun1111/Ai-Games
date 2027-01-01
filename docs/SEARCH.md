# Search titles and topic pages (AG-068)

Everything that is written for search engines is in one file, `home/search.json`, so game folders are not touched.

- `games`: the words people search for, one title per game folder. The build writes `<title>Giving Directions Game for ESL Kids | Taxi Town</title>` (`scripts/share-tags.mjs`). A new game without a line here gets a general title; add one (at most 60 characters, not used by another page). Titles in shared links stay the game's own name.
- `topics`: the pages `topics/<slug>/`. Each has an introduction, the games, levels, example sentences and lesson ideas. `home/topics.php` draws them; `scripts/copy-php.mjs` writes a small `index.php` for each address into `dist/topics/`. `levels` belong to the first game of the topic. A topic goes into the list and `sitemap.php` by itself. Do not change a published `slug`.
- When a game's levels or tasks change, check its texts here. Write only what the game really does.
- `home/games.json` (AG-073): one guide per game, required (a test fails without it): `about` (description, at most 160 characters), `teaches`, `intro`, `play`, `good`. The build puts it behind the round "i" button on the start screen of every game (`guide` in `scripts/share-tags.mjs`), with links to the topic pages, and writes the schema.org data (`gameData`). The button shows only while `section#title`, `main#menu` or `main#home` is not `hidden`; a new game must use one of these for its start screen and keep the top left corner free, or be added to `LOWER`. The text is for players too: never write text that only search engines can see.
- Game pages and topic pages must not compete: game titles say "… Game", topic titles say "… Lesson Ideas and Games".
- `categories` (AG-096, owner decision 2027-01-01): the rows of the front page and the skill pages (`/vocabulary-games/`). `row`: every world game is in exactly one row, with a few words on what it teaches (a test checks it). `page` (optional): address, texts and games of the skill page; a game may be on several pages. `home/categories.php` draws both, `scripts/copy-php.mjs` writes the folders. A new category needs a colour `.k-<id>` in `page_css()`; spelling, reading and phonics have theirs. Do not change a published `slug`. The game of the week changes by itself every week.
- Without 3D graphics (search robots usually have none) `noGraphics` in `engine/world.ts` opens the guide under its note, so the page is not only an error text (AG-078). A new 3D game should call it.
- `sitemap.php` writes the day a page's files last changed (`lastmod`). `www` goes to the main address (`scripts/host.mjs`).
- Unit page titles (AG-090): "4. Sınıf İngilizce 4. Ünite Free Time Kelimeleri ve Anlamları, Oyunlar", the words teachers type. Every unit page links to the other units of its grade (side menu). Addresses: [ADDRESSES.md](ADDRESSES.md).
- `class`: one Turkish line per class game for "Oyunları sınıfta kullanma" on the unit pages.
- Unit pages (`turkiye/4-sinif/4-unite/`) show the unit's approved words, 12 sentences and these lines under the games. Words come from the bank, so a change in the dashboard shows there at once.
- Titles of the class pages (grade and unit) are made in `home/turkiye.php` (`$tag`, `$about`).

## Bots page (AG-080)
`dashboard/bots.php` lists the bots of the last 24 hours and the earlier ones. `home/bots.php` writes a visit to `data/word-bank/bots.json` when the browser name fits `pattern` in `home/bots.json`; people are not written there (visits of people: [DASHBOARD.md](DASHBOARD.md)), and no IP address. Google, Bing and others with `hosts` are checked by reverse DNS, so imitations are counted apart. The page needs the teacher password (AG-081); nothing that a visitor can choose (unknown names, unknown addresses) is shown. After a change of `pattern` run `node scripts/host.mjs --texts`. The rule for game pages works only on the hosting, not on the Rust server.

IndexNow (AG-090): after each publish `scripts/indexnow.mjs` (last step of `hosting.yml`) tells Bing and Yandex which pages changed; it reads the live `sitemap.php` and takes the pages whose `lastmod` is the day of the publish or later. Starting the Hosting workflow by hand sends every page. The key is `indexnow` in `site.json`; it is public, and the build writes it to `<key>.txt`. Google does not take part. No visitor data is sent.

Yandex Webmaster (AG-089): `yandex_20a11d0918b8394e.html` in the main folder proves that the site is the owner's. Yandex checks it again from time to time, so do not delete or change it. `scripts/copy-php.mjs` copies such files (`yandex_….html`, `google….html`) to the site.

Pinterest (AG-100): the `p:domain_verify` tag in the head of the front page (`index.php`) proves to Pinterest that the site is the owner's. Do not delete or change it. Pins and RSS feeds: [PINTEREST.md](PINTEREST.md).

Not done here: adding the site to Google Search Console and Bing (needs the owner's account), links from other sites.

## Teachers in Türkiye (AG-084)
Owner's wish: teachers in Türkiye find the site easily and see that it is made in Türkiye and follows the units. Titles and descriptions of the class pages are in `home/turkiye.php` (`$tag`, `$about`); the curriculum of each grade comes from `program` in `bank/seed/grade-N.json` (`programme()` in `home/site.php`), so a new curriculum is changed there only.

- `turkiye/ogretmenler/` (`home/ogretmenler.php`, Turkish, in the sitemap) explains the site to teachers. Units, counts and games are read from the files; a new game with `units` appears by itself.
- Grade 1 has no English lesson: never write that it follows the curriculum. Never write "MEB onaylı"; the page says that the site is independent.
- No names, school or city of the owner anywhere.
- The page says that there are no adverts. If adverts come, change it together with `about.php` and `privacy.php`.
- `hreflang` joins the English front page and `turkiye/`.
- A game with both `world` and `units` needs `tr` (intro, play, good) in `home/games.json`: its "i" guide is Turkish when opened from a class page. Class games say their unit there.

Pictures for Google Images (AG-102): scenes of a game stand on its topic page with their sentence, see [PINTEREST.md](PINTEREST.md).
