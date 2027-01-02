# Addresses and menus (AG-091)

The owner approved this on 2027-01-01 and wants it settled once: **do not rename, move or reorder any of it.** New things get a new place in the same scheme. Search engines, shared links and printed QR codes depend on it.

| Address | Page |
|---|---|
| `/` | games for the whole world, English |
| `/vocabulary-games/`, `/grammar-games/`, `/listening-games/` | games by skill, English (AG-096) |
| `/topics/`, `/topics/<topic>/` | games by topic, English |
| `/worksheets/`, `/worksheets/<topic>/` | printables for the whole world, English, by skill and topic (AG-106). Same topic names as `/topics/` |
| `/games/<game>/` | a game |
| `/turkiye/` | grades |
| `/turkiye/4-sinif/` | units of a grade |
| `/turkiye/4-sinif/4-unite/` | games, words and sentences of a unit |
| `/turkiye/4-sinif/4-unite/kartlar/` | printable word cards |
| `/turkiye/4-sinif/4-unite/calisma-kagidi/` | printable worksheets |
| `/turkiye/4-sinif/4-unite/dinleme/` | the QR code of the listening sheet; opens the unit until there is a recording, then plays it |
| `/rss/games/`, `/rss/reading/`, `/rss/4-sinif/` | Pinterest feeds, one for each board (AG-101, AG-102); later `/rss/2-sinif/` and so on. Pasted into Pinterest: never change them. [PINTEREST.md](PINTEREST.md) |
| `/turkiye/kartlar/` | everything printable |
| `/turkiye/ogretmenler/` | for teachers in Türkiye |

- A new skill page has the same form and opens when it has at least three games: `/spelling-games/`, `/reading-games/`, `/phonics-games/`. People search for these words (Google Trends, 2027-01-01). Levels and play styles get no address.
- No unit names in addresses: a new curriculum changes names and the address must stay.
- Every address ends with `/`. The folders are written by the build (`scripts/class-pages.mjs`, room for 8 grades and 12 units); the pages are in `home/turkiye.php`, `home/print.php` and `home/ogretmenler.php`.
- Old addresses (`index.php?siniflar=1`, `index.php?sinif=4&unite=4`, `ogretmenler.php`) redirect for good (301, `index.php`). The first printed sheets carry `index.php?sinif=4&unite=4`. Never remove these redirects.

## Menus
- Top menu, the same on every page (`site_menu()` in `home/site.php`). Turkish: Oyunlar, Kartlar ve Çalışma Kâğıtları, Öğretmenler İçin, English. English: Games, Topics, Worksheets (only when `print/world.json` has something; it opens `/worksheets/`, never the Turkish printables; owner, 2027-01-02), Türkiye. On phones it opens with a button at the far left and the name is in the middle (owner, 2027-01-02); on an open foldable phone (600 px and wider, 480 px and higher) the links stand in a second row under the name (owner, 2027-01-02). The logo opens the front page `/` from every page (owner, 2027-01-01).
- Side menu on **every page** outside the games (owner, 2027-01-02), from 540 px if the screen is at least 480 px high, so also on an open foldable phone and in its desktop mode. Türkiye: grades (units on a unit page), printables, teachers. World: games by skill, worksheets when there are any, topics. Narrow phones have the top button, and "4. Sınıf üniteleri" on unit pages. Code: `side_list()` in `home/site.php`, `class_side()`, `world_side()`.
- Tabs on a unit: Oyunlar, Kelimeler, Kartlar, Çalışma kâğıdı. The last two show only when the unit has them.
- Printables are also linked from the pages themselves (AG-103, the owner could not find them): a banner on `/turkiye/`, buttons under each unit on the grade page, two picture links at the top of a unit page. All follow `print/print.json`.
- No menu inside games: the whole screen belongs to the game. Their way back is `homeUrl` in `engine/world.ts`.

## Printables
`print/print.json` lists each unit's files, page pictures and texts; PDF and WebP files are in `print/g2u1/`, `print/g4u4/` and so on. Adding a unit there is enough: its folders, tabs, the list and the sitemap follow. The apps that install releases refuse `.pdf`, so the build stores them as `.bin` and `home/print.php` sends them as PDF (`?pdf=<file>`). Every PDF is one entry under `files` with its own `pages`; the unit page shows it as one box with a gallery (`print_pack`), so several packs fit under each other. A picture opens large by its address (`#calisma-kagidi-2`, CSS `:target`, no script). Each picture also needs a 360x509 copy named `…-kucuk.webp`. Page pictures have descriptive names (`4-sinif-ingilizce-free-time-calisma-kagidi-2.webp`, 1000x1414) and are in the sitemap for Google Images; do not rename them. Making the files: `scripts/print/README.md`. QR codes must hold addresses from the table above.

## Worksheets for the world (AG-106)
`print/world.json` lists them, the files are in `print/world/<topic>/`; the form is described in `home/worksheets.php`. While the list is `{}` nothing about worksheets shows on the English pages and `/worksheets/` does not exist. One entry opens everything: page, menu, side menu, the button on `/`, the link on the topic page, page pictures and PDFs in the sitemap. Then run `scripts/pins/make.py`: every page becomes a pin on the board "English Worksheets for Kids" (`/rss/worksheets/`). No Turkish on these sheets, and their QR code opens `/worksheets/<topic>/`. PDF files of both halves are in the sitemap.
