# From a change to the live site (AG-071)

One workflow, `.github/workflows/engine.yml`:

1. **check**: unit tests, build, packaging. Also computes the "code hash" (`scripts/code-hash.sh`): all files except `COORDINATION.md`, `README.md` and `docs/`.
2. **browser**: the browser tests, split over 8 machines (owner decision, 2026-12-29; 5 machines were tried and took 20 minutes) (`scripts/test-part.mjs` shares the files out by measured time). Inside one machine the games still run one after another, because there is no graphics card.
3. **tested**: when every part passed, an artifact `tested-<code hash>` is kept for 14 days.
4. **publish** (main only): builds, uploads the release and publishes it.

Two rules save time:

- After a merge, if a pull request run from this repository already passed with exactly the same code hash, the browser tests are not repeated. If main moved on after that run, the hash differs and everything is tested again.
- A commit that only changes the notes above does not stop a release that is being prepared. Ledger commits may be pushed to main at any time.

If newer code reaches main during a publish run, the older release stays a draft and the newer run publishes everything. Starting the workflow by hand on main always runs all tests.

A file stays on one machine, except the long ones in `SPLIT` (`scripts/test-part.mjs`: Sentence Train and Food Truck): their tests are shared out one by one (`train.spec.ts:35`). If another file gets long, add it there; its tests must start at the beginning of a line. New files count as 200 seconds until their time is added to `scripts/test-part.mjs`.

Measured on 2026-12-29: 56 minutes before, about 10 minutes with 8 balanced parts.
