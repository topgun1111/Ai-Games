# Search titles and topic pages (AG-068)

Everything that is written for search engines is in one file, `home/search.json`, so game folders are not touched.

- `games`: the words people search for, one title per game folder. The build writes `<title>Giving Directions Game for ESL Kids | Taxi Town</title>` (`scripts/share-tags.mjs`). A new game without a line here gets a general title; add one (at most 60 characters, not used by another page). Titles in shared links stay the game's own name.
- `topics`: the pages `topics/<slug>/`. Each has an introduction, the games, levels, example sentences and lesson ideas. `home/topics.php` draws them; `scripts/copy-php.mjs` writes a small `index.php` for each address into `dist/topics/`. `levels` belong to the first game of the topic. A topic goes into the list and `sitemap.php` by itself. Do not change a published `slug`.
- When a game's levels or tasks change, check its texts here. Write only what the game really does.
- `home/games.json` (AG-073): one guide per game, required (a test fails without it): `about` (description, at most 160 characters), `teaches`, `intro`, `play`, `good`. The build puts it behind the round "i" button on the start screen of every game (`guide` in `scripts/share-tags.mjs`), with links to the topic pages, and writes the schema.org data (`gameData`). The button shows only while `section#title`, `main#menu` or `main#home` is not `hidden`; a new game must use one of these for its start screen and keep the top left corner free, or be added to `LOWER`. The text is for players too: never write text that only search engines can see.
- Game pages and topic pages must not compete: game titles say "… Game", topic titles say "… Lesson Ideas and Games".
- The front page is still not organised by topic (owner decision): it has one link, "Games by topic", next to the "Türkiye" button (AG-078; it was at the bottom).
- Without 3D graphics (search robots usually have none) `noGraphics` in `engine/world.ts` opens the guide under its note, so the page is not only an error text (AG-078). A new 3D game should call it.
- `sitemap.php` writes the day a page's files last changed (`lastmod`). `www` goes to the main address (`scripts/host.mjs`).
- `class`: one Turkish line per class game for "Oyunları sınıfta kullanma" on the unit pages.
- Unit pages (`index.php?sinif=4&unite=4`) show the unit's approved words, 12 sentences and these lines under the games. Words come from the bank, so a change in the dashboard shows there at once.
- Titles of the class pages (grade and unit) are made in `index.php` (`$tag`, `$about`).

Not done here: adding the site to Google Search Console and Bing (needs the owner's account), links from other sites.
