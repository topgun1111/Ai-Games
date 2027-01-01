# Verified game deployments

Main pushes build and browser-test the website and package only compiled `dist` files as immutable `game-deploy-<40-character source commit SHA>` private GitHub releases. Pull requests test the same packaging without release write permission. A release has `game-manifest.json` (schema 1, releaseId, files with relative path, size, sha256 and asset) and deduplicated `file-<sha256>` assets. The manifest is uploaded after all file assets and a draft is published only once verified; published assets are never overwritten. No Actions artifacts. Publishing also marks the release as GitHub's "latest": the apps (0.2.21) ask for `/releases/latest`, because the release list does not sort releases of one day by time.

Clients fetch release metadata from GitHub REST, use a read-only fine-grained token scoped to this private repository, fetch release assets via their exact API IDs, validate each path/size/SHA-256, reuse verified local bytes, and install only complete versions into an app-owned game root. Never cache credentials in public folders or log them. Static files only, 512 MiB per file and 4 GiB total, up to 800 paths in the loose format and 20,000 in packs; no symlinks or private folders. The root index points to immutable game/releases/<id>/index.html. Previous versions remain available during ongoing play. A failed transfer must leave the previous selector intact. No student records, server sessions, or private school portal are included.

No change to live domain routing. Physical device testing and activation of the managed game root are separate from this pipeline.

## Packs (AG-039)
A GitHub release may hold 1,000 assets, so one asset per file stops at about 800 files. `packageDeployment` can instead put the files one after another, in path order, into `pack-<sha256>` assets of about 64 MB. The manifest is then `schema: 2` and every file has its pack in `asset` and its place in `offset`; identical files are stored once. The Rust apps ask GitHub only for the byte ranges of files they lack, so a small change stays a small download, and unpack everything into normal folders: nothing changes for the games or the browser.

- Needs Rust Web Server Advanced **0.2.20** on the phone and the PC. Older apps refuse schema 2 and keep the version they have.
- Switch: `PACKED` in `scripts/game-deployment.mjs`, on since 2026-12-25 (the owner said that 0.2.20 is installed). `false` goes back to one asset per file; a build of more than 800 files is packed in any case.
- On ordinary PHP hosting neither format is needed: upload the contents of `dist` and keep the server's own `data` folder.

## PHP in releases (AG-012)
`*.php` files in the repository root (for example `index.php`, the game list page) are copied into `dist` by `scripts/copy-php.mjs` during `npm run build` and ship in the release. The publisher and both Rust Advanced clients accept the `.php` extension only; `.phtml`, `.phar`, `.sh`, `.exe` and the like stay rejected, and the private-folder and path rules (`data`, `sessions`, `node_modules`, backups, traversal, symlinks, reserved names) are unchanged. Games stay static, one folder each under `games/<name>/`. Old clients reject a release that contains `.php` and keep their previous version, so update the apps before merging a change that adds PHP to the build.

The clients always open the release's `index.html`. When a root `index.php` exists, the build therefore writes an `index.html` that redirects to `index.php`.

## Front page: grades, units, games
`index.php` is the public page for players anywhere (AG-036): English, no grades, units or themes. It lists the games that have `"world": {"description": "..."}` in `game.json` and opens them without a grade or unit (`games/taxi/`); old `?world=1` links still work; see `engine/world.ts` for what a game must do then (no Turkish, a level instead of a unit). If the preview shows Turkish words, add `games/<name>/preview-world.webp`. A game without `world` appears only under its units.

The grade and unit pages for classes in Türkiye are behind "Türkiye" in the menu ([ADDRESSES.md](ADDRESSES.md)): `turkiye/` shows the grades, `turkiye/2-sinif/` that grade's units, and `turkiye/2-sinif/1-unite/` the unit's games with preview pictures. Grades and unit names come from the word bank (`bank/`), so a name changed in the dashboard changes here too. A game appears under a unit when its `games/<name>/game.json` lists it:

    { "title": "...", "description": "...", "picker": true, "units": [ { "grade": 2, "unit": 1 } ] }

- Preview: `games/<name>/preview.webp` (or `.png`, `.jpg`), 1280x720, a real picture of the game without buttons at the edges. Without it the unit's picture is shown.
- Unit pictures: `home/units/g<grade>u<unit>.webp`, written by `scripts/art/unit_pictures.py`. A unit without one shows only its number.
- A game without `units` is shown on the first page under "Deneme oyunları".
- The browser's forced dark mode (Vivaldi) turns dark text white, so notebook cover colours must be dark enough for white text.

`node --test scripts/games-index.test.mjs` and `tests/browser/home.spec.ts` check the page with real PHP.

## Link previews (WhatsApp and others) (AG-056)
Shared links show a title, a sentence and a picture. `scripts/share-tags.mjs` writes the tags into every game page during the build, `index.php` has its own. The picture must have a full address, but the site can stand at any address, so it is read from this public repository (`games/<name>/share.jpg`, `home/share.jpg` on main); if the repository becomes private, change `IMAGES` there and `SHARE_IMAGE` in `index.php`. After adding a game or changing a preview run `python scripts/art/share.py`; `tests/share.test.ts` checks that every game has a picture of 1200x630 under 300 KB. An app can show the preview only if it can open the page without a password. Apps remember a preview for days; add `&v=2` to the link to see a new one.

## No `.bin` files on the site (AG-063)
Download managers such as IDM may take a `.bin` file away from the page that asks for it; the game then says "Failed to fetch" and does not open (reported in Opera and Vivaldi while Chrome was fine, 2026-12-27). `assetName` in `vite.config.ts` publishes every imported `.bin` as `.glb`, a type the server knows (`model/gltf-binary`). The content is unchanged and is still our own format, not a real glTF file. Keep `.bin` in the source folders; do not put `.bin` files into `dist` by any other way.

## Public address (AG-066)
`site.json` holds the site's name, address and contact email. While `url` is empty, share pictures come from this repository as before; with an address, canonical tags, the sitemap and share pictures use it. See [PUBLISHING.md](PUBLISHING.md).
