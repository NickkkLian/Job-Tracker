# ApplyLedger

![ApplyLedger](.github/header.png)

A job-application tracker for people applying in several countries at once. Every region (Canada, US, UK,
Hong Kong, Mainland China, …) keeps its own pipeline and its own tailored documents; your profile, resume library
and glossary are shared. Everything is kept in a **private GitHub repo you own**.

**Live demo:** https://nickkklian.github.io/Job-Tracker/?demo=1 (add `&tab=tracker` or `&tab=insights` for another view,
`&region=usa` for another region) — sample data, nothing is saved. English by default, 中文 in the top bar.

![Today: what needs you on the left, every sent application beside it, grouped by day](docs/screenshot-now.png)

![An application: what to say if they call, what was sent, and where it stands](docs/screenshot-tracker.png)

**Interviews:** for each application it shows the usual steps at that kind of employer and the twelve questions most likely to come, then lets
you practise them aloud, one at a time. The demo carries 24 made-up rows; your own question bank is a file in your private repo ([DOCS.md](DOCS.md)).

## Try it

**In the browser, nothing to install:** [the tracker with sample data](https://nickkklian.github.io/Job-Tracker/?demo=1&tab=tracker),
or [the Ghost check on 20 made-up postings](https://nickkklian.github.io/Job-Tracker/?demo=1&tab=ghost), which flags postings that
look abandoned.

**From a clone, one command** (Node, nothing to install, no network):

```bash
node ghost-check.mjs examples/ghost-links.txt
```

[`examples/ghost-links.txt`](examples/ghost-links.txt) holds four made-up postings. Three lines give the link and what
the posting says (company, title, posted date); the fourth is a link on its own. The one posted 52 days ago and only on a
job board comes back *probably not hiring*; the one on the employer's own applicant system comes back *no warning signs
found*:

```
PROBABLY NOT HIRING  https://www.linkedin.com/jobs/view/4000000002
  x Posted 52 days ago; more than 30.
  x Only on a job board (linkedin.com); no link for it on the employer's own site or applicant system in this list.
  . Only one link for this role on linkedin.com in this list.
  ? Not checked whether the posting is still up (run ghost-check.mjs --live).
CHECK FIRST  https://www.indeed.com/viewjob?jk=a1b2c3d4e5f60001
  x Only on a job board (indeed.com); no link for it on the employer's own site or applicant system in this list.
  . Posted 12 days ago.
  . Only one link for this role on indeed.com in this list.
  ? Not checked whether the posting is still up (run ghost-check.mjs --live).
NO WARNING SIGNS FOUND  https://boards.greenhouse.io/quillworks/jobs/5000001
  . Posted 6 days ago.
  . Only one link for this role on boards.greenhouse.io in this list.
  . On the employer's applicant system (boards.greenhouse.io).
  ? Not checked whether the posting is still up (run ghost-check.mjs --live).
NOT ENOUGH TO TELL  https://www.linkedin.com/jobs/view/4000000007
  ? Not checked whether the posting is still up (run ghost-check.mjs --live).
  ? Posting date unknown.
  ? Company or title unknown, so reposts cannot be matched.
  ? Company unknown, so the employer's own site cannot be matched.

4 lines: 1 probably not hiring, 1 check first, 1 no warning signs found, 1 not enough to tell, 0 unreadable
1 line was a link with nothing after it. Nothing is opened without --live, so the rules had nothing to read: add " | company: … | title: … | posted: …" after the link (the posting date matters most), or run with --live to see which postings are closed.
```

The check reads what you write after each link. It opens a link only with `--live`, so each result notes that the
posting's page was not checked, and a link on its own comes back *not enough to tell*. The rules and their limits are
under [Ghost check](#ghost-check-is-anyone-actually-hiring).

## What's in it

The bar has Today, Find jobs (Add job, Alerts, Ghost check), Papers (Apply kits, Resumes, My profile, Diagnosis) and
Numbers. Today, Numbers, Alerts and the apply kits belong to the region you are in; the others are shared by every region. The number beside a region's name is what Today calls Sent. A kit linked to no record counts for Canada.

| View | What it does |
|---|---|
| **Today** | A blue sheet with only what needs you (someone answered, a hand-off step in a kit, a code or account a form waits for, what closes soonest), and beside it every record in four groups: **Sent** (by day, older weeks folded, a strip of sends per day), **Not sent yet**, **Held back** and **Saved** (by tier). Search looks through all four; filters and the batch tools sit under *Filters & tools*; every row has a Move to… menu. A kit marked sent that has no record of its own is listed and counted under **Sent** too (here and on the numbers page); its row opens the kit and has no time or Move to… menu. A record opens as a page: what the employer holds (with your notes and the posting for a call), details, files and prompt generators for a tailored resume, cover letter, interview prep and translation |
| **Add job** | Paste a job description or upload one (`.txt/.md/.docx/.pdf`). An upload fills the empty fields — company, role, location, salary, deadline — from the text, heuristically; for pasted text, *Fill fields from the description* does the same. You check them before saving. Tier (T1–T4) and status are on the same form |
| **Numbers** | One bar, or a table, showing how many applications are at each stage; response and offer rates; upcoming deadlines; and the companies you applied to most |
| **Alerts** | Optional, needs an Anthropic key: paste a LinkedIn job-alert email; Claude looks up each posting on the company's careers page and scores it against your profile, and the ones you tick go into the tracker. *Discover new jobs* has Claude run up to five web searches for postings from the last 24 hours that fit your profile and score them the same way. It searches the region picked at the top: each of the twelve regions names its own place and main cities in the search (Remote / Global asks for fully remote roles open to any country) |
| **My profile** | A sectioned profile (upload files, or start from a skeleton and per-role skills blocks), a translation glossary, and formatting rules that go into every resume prompt |
| **Diagnosis** | A six-step check before applying: stage → strengths → target profile → reality check against real postings → resume narrative → high-stakes decisions |
| **Resumes** | Type an employer's name and see the exact page they hold, what they may ask, and which printed words you say differently today. *Facts* shows one job or project on every resume that carries it. These pages are read from [files you add to your data repository](DOCS.md#resume-files), and a copy stays on the device for when there is no connection. Without those files it is a library of uploaded resumes: preview, rename, download, delete, or use one as your profile |
| **Ghost check** | One line per posting: the link, then what the posting says (company, title, posted date). Each line gets *probably not hiring*, *check first*, *not enough to tell* or *no warning signs found*, with the reasons and the evidence behind it. A link on its own comes back *not enough to tell*, because the page does not open links. No score, no AI, no account needed (below) |

**Three optional fields** on a record decide its group, so a preparation tool can fill the page. The app reads them and
never writes them: `prepared` (a date: the papers are ready, not sent), `need` (what only you can do: `account`,
`signin`, `code`, `consent`, `check` or `ready`) and `hold` (a short text: why it waits). Once a record is marked sent
they no longer count.

**Apply kits** collects reviewed private application kits, resume downloads, exact-text
copy controls, preparation actions and saved application/follow-up dates. Each kit
has a direct `#apply/<id>` link. See [private kit storage and setup](docs/apply-kits.md)
and [the additional browser checks](test/README.md). Kit content and selected resumes
are supplied through the private data repository and are never bundled in this app.
The header keeps save state visible on every page: the time of the last save, or a plain reason and Retry when a
save fails.

### Batch tailoring (optional, needs an Anthropic key)

For every saved job with a job description, one API call returns the tailored resume as **structured
JSON** (sections → entries → bullets); a small jsPDF renderer lays it out as a one-page Letter PDF
with the same column geometry the Claude.ai prompts specify. Results are pushed to the repo and
cached locally. A job whose resume is already in the repo is skipped before any API call, so a run in
another browser never replaces it; to tailor that job again, delete its resume first.

### Ghost check: is anyone actually hiring?

Some postings stay up long after the job is gone, or were never meant to be filled. The Ghost check gives each posting
you list a flag and says why, in plain words. There is no score and no model: four rules, each of which either fires with the
evidence it saw or says what it could not check.

**Demo:** https://nickkklian.github.io/Job-Tracker/?demo=1&tab=ghost opens it with 20 made-up postings: 7 come out
*probably not hiring*, 6 *check first*, 1 *not enough to tell*, 6 *no warning signs found*.

![Ghost check on the 20 sample links (the input box above the results is trimmed out of this image)](docs/screenshot-ghost.png)

**What to paste.** One line per posting: the link first, then what the posting says, as `company:`, `title:`, `posted:`
(a date or "12 days ago") and `live:`, separated by ` | `. The rules read these fields, not the page behind the link:
with the link alone none of them can look, and the flag is *not enough to tell*. Give at least the posting date;
company and title let the repost rule and the employer-site rule look. An applicant-system link (Greenhouse, Lever,
Workday, Ashby, …) already carries the company name, and so does a LinkedIn link of the long form
(`…/jobs/view/data-analyst-at-northgate-datalab-4000000001`).

```
https://www.linkedin.com/jobs/view/4000000002 | company: Larkspur Mutual | title: Claims Analyst | posted: 52 days ago
```

That line comes back *probably not hiring*: posted 52 days ago, and only on a job board. The same link with nothing
after it comes back *not enough to tell* ([both are in the example above](#try-it)).

**What it checks**

| Rule | Fires when | Evidence shown |
|---|---|---|
| Liveness | the posting's page says it is closed or gone (HTTP 404/410, Job Bank's expired page, LinkedIn's "No longer accepting applications", "position has been filled" and similar) | the status or the words found |
| Age | it was posted more than 30 days ago | the number of days and the date |
| Repost | the same company and title appear more than once on the same site, under different links | the other links |
| Not on the employer's site | it is only on a job board (LinkedIn, Indeed, Job Bank, Glassdoor, …) and the list has no link for it on the employer's own site or applicant system | the board it was found on |

Liveness alone makes *probably not hiring*; so do any two of the other three. One makes *check first*. When three or
four rules could not look (no date, no company, not checked), the flag is *not enough to tell*, never a clean bill.
The 30 days and the two-of-three are choices, not numbers learned from data. Age and repost follow two of the
posting-behaviour features (posting lifecycle, repost rate) in
[Vacancy Signal](https://github.com/NickkkLian/Ghost-Job-Detection-And-Trading-Signal), which studied ghost posting
across whole firms rather than single postings. The Job Bank and LinkedIn liveness markers come from an earlier checker
that was run on real postings after they came down; the markers for other sites have only been tested on made-up pages.

**What it can't know**

- What the employer intends. A flag says the posting *looks* abandoned; a role can still be real, and a fresh posting on
  the employer's own site can still be a formality or already promised to someone.
- Whether a job board's date is right: boards refresh dates, so "posted 3 days ago" may be a repost it did not show.
- Anything outside the list you paste: *not on the employer's site* means no such link was in the list, not that the
  rule searched the employer's site.
- Liveness, from the page. A browser page may not read other sites' pages, so the page never opens the links. To check
  them, run the same rules from the command line, which also opens each posting once (1.5 s apart) and prints the lines
  with a `live:` field to paste back:

```bash
node ghost-check.mjs links.txt --live     # or without --live: the rules only, no network
```

`--live` answers one question, whether the page says the posting is closed. It does not read the posting date or the
company off the page, so a bare link that is still up stays *not enough to tell*. A page that is still up proves nothing
either way, and LinkedIn is read through its public guest view, which can change without notice.

## How it's built

| Concern | Approach |
|---|---|
| Runtime | Built from `src/` by `build.mjs`: the JSX is compiled ahead of time with esbuild (pinned). React 18, ReactDOM, mammoth, jsPDF and pdf.js are served from `vendor/`; the styles are plain CSS on shared design tokens, with light/dark and three palettes. CI rebuilds the page and fails if it differs from the committed one or if any script would load from another host ([details](DOCS.md#runtime)) |
| Storage | GitHub Contents API against a private repo. Each write sends the file's last known SHA; if the file changed since (another tab or device saved first, GitHub answers 409), it reads the file again and merges: what changed on one side only is kept from both, and when both sides changed the same value it asks which to keep. A page that never read a file does not write over it |
| Files | PDFs are stored as raw base64 under `data/files/` and cached in localStorage for instant preview; on a new device they're pulled from the repo on first open |
| JD parsing | Regex heuristics over the first 80 cleaned lines (noise such as contact lines, EEO boilerplate and URLs is stripped first); the raw JD is always stored unmodified |
| Prompts | Long, explicit reportlab instructions (column widths, table styles, one-page enforcement, a banned-word list for junior résumés) so Claude.ai's Analysis tool produces a consistent PDF |
| Secrets | GitHub token and Anthropic key live only in this browser's localStorage |
| Language | English by default, 中文 via the top bar; stored ids and prompt templates are never translated |

## Running it

Open `index.html` from any static server — every script the page uses is in this repository, including pdf.js
for reading `.pdf` job descriptions. To serve it locally:

```bash
python3 -m http.server 8732        # then http://localhost:8732/?demo=1&tab=tracker
```

To change it, edit `src/app.jsx` (the app) or `src/index.template.html` (the page around it), install the one
build dependency with `npm install` (esbuild 0.27.7), then:

```bash
node build.mjs            # writes index.html
node build.mjs --check    # what CI runs: index.html must be exactly what src/ builds to, and vendor/ match its hashes
node --test test/ghost-flags.test.mjs   # CI too: the Ghost check's rules (src/ghost-flags.js, which build.mjs puts in front of the app)
```

The other CI checks (scripts from other hosts, model settings, rule mutations) are in [DOCS.md](DOCS.md#ci-checks).

A link can open a region: `?region=usa` (the ids are the `REGIONS` list in `src/app.jsx`); the region picker still
changes it.

To use it for real, create a private repo, generate a classic token with the `repo` scope, and
enter both in Settings (the gear in the top bar). The optional features (Batch Tailor, Alerts) take an Anthropic
API key in the same dialog.

## Limitations

- Calling the Anthropic API from the browser requires the `anthropic-dangerous-direct-browser-access`
  header. The key is stored only in this browser and sent only to Anthropic's API, which suits one person's own copy
  but not a shared deployment.
- The JD extractor is heuristic and tuned for English postings; it fills, you check.

## License

MIT.
