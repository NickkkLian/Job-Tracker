# Apply-kit checks

Run the app's offline unit checks with `node --test test/*.test.mjs`.

`save-status.test.mjs` exercises the production per-file queue: newer queued edits, retry payloads when the
displayed file is older, no-write merges, restore reload errors and PDF recovery byte matching.
`save-status.browser.mjs green` uses the shared harness with only fictional HTTP fixtures; `red` requires
`APP_ROOT` pointing to a pre-status checkout. It checks header transitions, Retry, offline retention, writes made
while another save is in flight, attachment/restore paths and geometry in all six states. Set `EVIDENCE_DIR` for
JSON and header screenshots.

The browser extension uses the shared app-harness `cdp.mjs` and `page.mjs`. Set
`HARNESS_ROOT` to that folder (the one holding `cdp.mjs` and `page.mjs`).
Create a local temporary directory, then run from this checkout:

```sh
HARNESS_HTTP=1 SETTINGS_FIXTURE=1 HARNESS_OFFLINE=1 TMPDIR=/absolute/path/to/job/tmp node test/apply-kits.browser.mjs .
HARNESS_HTTP=1 SETTINGS_FIXTURE=1 HARNESS_OFFLINE=1 TMPDIR=/absolute/path/to/job/tmp node "$HARNESS_ROOT/tests/Job-Tracker.mjs" .
```

Scenarios S28–S37 extend the shared suite using the same fake GitHub and CDP mobile
emulation. They cover sorting, deep links, exact copying, real browser download bytes,
persisted personal answers and application dates without new follow-up dates, stale-save merging,
failed reads/writes, invalid kits, clipboard failure, Chinese, dark mode and 375px
layout. All fixtures are fictional. No real repository is contacted.

S38–S40 cover stored outcomes in the grouped list and full kit page, all four results,
follow-up suppression, reload, clearing, preservation of other progress and
failed saves. Set `EVIDENCE_DIR` to an absolute local folder to capture desktop and
375px phone screenshots. Set `LEGACY_PAGE` to an archived pre-change `index.html`
to include S41, which opens that actual older page and saves twice after an
external outcome update on the same record. For a branch based on main:

```sh
git show origin/main:index.html > /absolute/path/to/job/legacy-index.html
HARNESS_HTTP=1 SETTINGS_FIXTURE=1 HARNESS_OFFLINE=1 TMPDIR=/absolute/path/to/job/tmp \
LEGACY_PAGE=/absolute/path/to/job/legacy-index.html \
EVIDENCE_DIR=/absolute/path/to/job/evidence \
node test/apply-kits.browser.mjs .
```

The shared suite stays outside this checkout; the extension is kept here so it can
be reviewed and run without modifying another workspace.

`ledger.test.mjs` covers derived states, handoff fallback, optional validation,
linked status changes, honest event dates and atomic linked commits under a moved
branch or cancelled conflict. `linked-save.test.mjs` checks acknowledgements against
newer mounted and queued edits. `ledger.browser.mjs` covers the Today page's sheet, its keyboard flow,
copy marks, region menus, own-data connection, atomic linked saves and failures
before and during a commit. The existing S31 also verifies that editing a copied
answer clears its mark and count.

The pipeline view has two additional browser checks. From the parent
workspace, with the same offline browser and local HTTP environment, run:

```sh
HARNESS_ROOT=/absolute/path/to/app-harness node Job-Tracker/test/pipeline.browser.mjs green
HARNESS_ROOT=/absolute/path/to/app-harness node Job-Tracker/test/pipeline-gaps.browser.mjs green
```

The first checks keyboard Move to, saved status, focus and announcement, populated
columns, per-region tier folding, phone order, filters and the one-row header.
The second measures text/SVG gaps at 1440 and 390 with the invented 110-job real
and busy mixes. `red` uses `BASELINE_ROOT` (default `.tmp/baseline`) for the gap
check. Results go to the parent workspace's `evidence/red` or `evidence/green`.
The shared measurement helper includes visible descendants of `display: contents`.

`resumes.test.mjs` covers how a version finds its application, the words to say now, the finder's search and the groups of
one thing. `resumes.browser.mjs` covers the finder, the version page, the status button, Facts, the first question on the
first phone screen, the kept copy without a connection, the library without resume files, the demo and Chinese:

```sh
HARNESS_ROOT=/absolute/path/to/app-harness HARNESS_HTTP=1 HARNESS_OFFLINE=1 TMPDIR=/absolute/path/to/job/tmp node test/resumes.browser.mjs
```

`today.browser.mjs` covers the Today page's four groups (sent, not sent yet, held back, saved), that marking sent
and editing keep every field of a record, folding of older weeks, and phone, theme and language layout:

```sh
HARNESS_ROOT=/absolute/path/to/app-harness HARNESS_HTTP=1 HARNESS_OFFLINE=1 TMPDIR=/absolute/path/to/job/tmp node test/today.browser.mjs
```
