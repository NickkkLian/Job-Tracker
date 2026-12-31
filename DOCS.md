# ApplyLedger: build and save details

## Runtime

One `index.html`, built from `src/` by `build.mjs`: the JSX is compiled ahead of time with esbuild (pinned) and inlined. React 18, ReactDOM, mammoth, jsPDF and pdf.js (loaded the first time a `.pdf` is read) are served from `vendor/` (sources and hashes in `vendor/SOURCE.md`; CI fails if a file there does not match its hash); the styles are plain CSS (`app.css`) on the family's design tokens (`design-tokens.css`), with light/dark and three palettes from `appearance.js`. CI rebuilds the page and fails if it differs from the committed one. It also fails on every way of loading a script from another host that `check-scripts.mjs` lists at its top, among them a `<script>` whose `src` is not a path in this repository (in any case, quoting, spacing or line breaks, with character references, or written inside a string in the code), a `<base href>`, a `<link>` that preloads a script, an import map, `import()`, `importScripts`, workers or a `src` set in code unless the address is a plain path, code that runs text as code (`eval`, `Function`), and any address ending in `.js` or `.mjs`. It reads `index.html` and the page's own scripts outside `vendor/`, after a self-test that catches one sample of each form and passes the real page. Ways a static check cannot see, such as code text held in a variable and given to `setTimeout`, or names built while the page runs, are stopped by the browser instead: the page's Content-Security-Policy (written by `build.mjs`) lets scripts come only from this site and from the page's own inline scripts by their sha256, with no `'unsafe-eval'`, so text run as code and scripts from other hosts are refused while the page runs. `check-scripts.mjs` fails CI if that policy is missing, moved after a script, or loosened in any way

## CI checks

```bash
node check-scripts.mjs    # CI too: no script from another host, and the page's script policy intact (--self-test: each form and each loosened policy is caught)
node check-models.mjs     # CI too: the page asks for Claude Opus 5.5, Sonnet 5.5 or Haiku 5.5 only, with max_tokens >= 16000, and reads replies by block type (--self-test: each rule is caught)
node ghost-mutants.mjs    # CI too: breaks each rule in a copy, one at a time; a test must fail for every break
```

## Header save status

The header keeps save state visible across pages. “Saved HH:MM” appears after a repository write succeeds.
Failures show a plain reason and Retry, while keeping the last successful time. Multiple files are combined so
one saved file cannot conceal another pending or failed save. Offline text distinguishes matching PDF recovery
bytes kept in this browser from edits held only in the current page. Form drafts still need their Save action.

## Resume files

Papers > Resumes shows the resume each employer holds. The app only reads these files; a script or a person writes them into the private data repository. Without `index.json` the page shows the library of uploaded resumes. The library stays reachable under *Uploaded* while it has entries.

- `data/resumes/index.json`: `version` (1) and `items`, one for each version: `k` (the key in the file names), `emp`, `title`, `url` (the posting), `sent` (local date and time, or null), `got` (a receipt exists), `kind`, `lead` (the first thing on the page), `branch`, `rev` (changes when the version's files change), and optionally `head` (a short employer name for the search), `does`, `qa` (pairs of question and answer) and `ask`.
- `data/resumes/<key>.json`: `rows` are the printed lines (`t` text, `d` date, `kind` one of `sec`, `head`, `sub`, `line`, `skill`, `th` the thing it belongs to, `f` the source line, `b` its box in thousandths of the page), `geo` the boxes of all printed lines, `letter`, `ls` (`sent`, `not sent`, `unsure`, `later rewrite`, `draft` or `none`) and `ans` (form questions and answers).
- `data/resumes/pages/<key>.webp`: the page as a picture.
- `data/resumes/facts.json`: `things` by id (`name`, `full`, `when`, `say`, `never`, `now`, optional `neverIf`; `basic` ones have no page of their own), `changed` (a pattern in a printed line or job title, what to say now, the thing) and `letter` (a pattern in a letter, the words to use now).
- `data/resumes/words.json`: every different line once (`lines`), and for each version where its lines stand (`pages`). Read only for *Facts*.

An application finds its version by the posting link, then by employer and title. Status, place and pay come from the application. Files that were read are kept in the browser's Cache Storage; when GitHub cannot be reached the page shows that copy and says when it was loaded. The app's backup includes these files. A restore writes back only the ones that are missing, so it never replaces a newer version.

The demo at `?demo=1&tab=library` uses an invented person and invented employers.

## Interview files

Connect your private GitHub data repository in Settings. Add `data/interview-bank.json` to that repository to use Interviews. The app reads the bank when Interviews, an application’s Interview tab, or practice opens, and keeps it in memory for the visit.

- `data/interview-bank.json` is read-only. It has `version` (currently 1), `made` (the date the bank was built), and `rows`. Rows have a stable `id`, `type` (`question`, `process`, `difference`, `ask`, or `rule`), `text`, and `where` (industry and size pairs). Questions carry `topic`, `families` when present, `weight`, `n` (the total source count), optional `named` employer, and the answer guidance `shows`, `sinks`, and `model`. Process rows carry `steps` (each with a `name` and optional `note`), `length`, and may flag `only_step` for a single stage. The `sources` list links up to three examples with their evidence type and date when available. The app uses the Git Blobs API when the Contents API omits the file content.
- `data/interview-practice.json` has `version: 1` and three maps. `apps` is keyed by application ID. Its fields are `industry`, `size`, `at` (a local date and time), `how` (`phone`, `video`, `in_person`, or `recorded`), and `step` (free text). `marks` is keyed by question ID and stores `mark` (`again` or `good`) and `at` (an ISO timestamp). `answers` is keyed by question ID and stores `text` and `at` (an ISO timestamp). The first edit creates this file if it is missing. Changes use the shared header save status, three-way merge, and browser recovery for unacknowledged edits. Existing application records keep their existing shape.

The offline demo at `?demo=1&tab=interviews` uses 24 fictional rows and keeps edits in memory.
