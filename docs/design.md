# ApplyLedger's look: a blue sheet and a ledger

Read this before adding or restyling any part of the interface. A new part should look as if it was always there.

## The idea

The person asks two things when they open the app: what needs me, and where is everything. The first is a deep blue
sheet on the left; the second is the white ledger beside it, every record grouped by day.

- **The sheet** holds only what needs the person: an answer from an employer, a hand-off step, a code or an account a
  form waits for, what closes soonest. Nothing else is blue.
- **The ledger** is rows in columns: time, employer, title, where it stands. No cards, no boxes inside boxes;
  hairlines part the rows and each day or group has a heading with its count.
- **A record is a page**, not a dialog: what matters if they call, what was sent, the stamp that says whether it went,
  and where it stands.

- **Find jobs, Papers and Numbers** have no boxes either: the place's name with its parts beside it, then headings,
  rows and space. A kit opens with the same head as a record; its step for the person is the only blue on it.

## Where things are

| File | Holds |
|---|---|
| `today.css` | The header, the Today page, the record page, and every breakpoint of them. Start here. |
| `desk.css` | The tokens (light, dark, the two other palettes) and the views kept from before. |
| `ledger.css` | Layout kept from before for kit answers and dialogs. |
| `app.css`, `design-tokens.css` | The shared base. Do not edit them for looks. |
| `assets/fonts/ledger/` | Instrument Sans (interface) and IBM Plex Mono (the stamp). See `SOURCES.md`. |

## Rules

1. **White ground**, also under the two other palettes, which change the sheet and accent only. Dark theme follows
   the person's choice or the device.
2. **Nothing smaller than 0.75 rem**; text in fields is 16 px on touch screens. From 1700 px the root size steps up.
3. **One column grid per page.** Rows in every group start on the same columns. Under 760 px a row is two lines.
4. **Colour carries meaning only.** Accent for links, "Talking" and "Offer"; red for the stamp, errors and deleting.
   A silent application gets no colour.
5. **Every record stays reachable from the first page.** Long histories fold by week; a fold shows its employers.
6. **Words**: plain, in the person's terms, both languages written for their reader. No taglines.
7. **Motion**: `transform` and `opacity` only, and it never blocks input; under reduced motion it only fades.

## Checks before a change ships

- `node build.mjs --check`, `npm test`, and the browser suites in `test/` (see `test/README.md`).
- Look at 390, 1230, 1440 and 1920 px, light and dark, English and Chinese.
- `test/pipeline-gaps.browser.mjs` checks that the columns of the list line up; a new row should carry `data-entry`.
- Text contrast at least 4.5:1 and control outlines at least 3:1 against their surface, in both themes.
