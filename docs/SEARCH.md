# Search titles and topic pages (AG-068)

Everything that is written for search engines is in one file, `home/search.json`, so game folders are not touched.

- `games`: the words people search for, one title per game folder. The build writes `<title>Giving Directions Game for ESL Kids | Taxi Town</title>` (`scripts/share-tags.mjs`). A new game without a line here gets a general title; add one (at most 60 characters, not used by another page). Titles in shared links stay the game's own name.
- `topics`: the pages `topics/<slug>/`. Each has an introduction, the games, levels, example sentences and lesson ideas. `home/topics.php` draws them; `scripts/copy-php.mjs` writes a small `index.php` for each address into `dist/topics/`. `levels` belong to the first game of the topic. A topic goes into the list and `sitemap.php` by itself. Do not change a published `slug`.
- When a game's levels or tasks change, check its texts here. Write only what the game really does.
- The front page is still not organised by topic (owner decision): it has one link, "Games by topic", at the bottom.
- `class`: one Turkish line per class game for "Oyunları sınıfta kullanma" on the unit pages.
- Unit pages (`index.php?sinif=4&unite=4`) show the unit's approved words, 12 sentences and these lines under the games. Words come from the bank, so a change in the dashboard shows there at once.
- Titles of the class pages (grade and unit) are made in `index.php` (`$tag`, `$about`).

Not done here: adding the site to Google Search Console and Bing (needs the owner's account), links from other sites.
