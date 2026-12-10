# Evaluation results — Claude Sonnet 5

| | |
|---|---|
| Model | Claude Sonnet 5 (claude-sonnet-5) |
| Service | Claude Code CLI 2.1.319, print mode (reads the bundle, writes the answer; no tools) |
| Run date | 2026-12-10 |
| Language | ko |
| Kit version (run) | 1.4.0 |
| Graded | 2026-12-10 with vfunc.js 1.4.0 in chromium, firefox, webkit |
| Settings | Fourteen tasks with the 1.4.0 kit (commit 0bf7781) and the Korean bundles. One new session per task (--safe-mode, --tools "", no memory or project files), default system prompt and effort, no follow-up messages, unedited answers. Same harness as the run of 2026-12-07. Manual scores (rubric of each task.json, 0-2 per item) by the maintainer's AI assistant, reviewed by the maintainer (2026-12-10). |

**7 / 14 tasks passed · 103 / 109 checks passed · manual review 88 / 108 points**

| Task | Checks | Static errors | Follow-ups | Manual | Pass |
|---|---|---|---|---|---|
| 01-counter-greeting | 8 / 8 | 0 | 0 | 5 / 6 | yes |
| 02-todo | 9 / 9 | 0 | 0 | 8 / 8 | yes |
| 03-dashboard-conversion | 7 / 10 | 1 | 0 | 6 / 8 | **no** |
| 04-signup-form | 7 / 8 | 0 | 0 | 5 / 8 | **no** |
| 05-server-list | 8 / 8 | 0 | 0 | 7 / 8 | yes |
| 06-spa-scaffold | 8 / 8 | 2 | 0 | 6 / 8 | **no** |
| 07-react-port | 9 / 9 | 0 | 0 | 4 / 6 | yes |
| 08-chartjs | 6 / 6 | 0 | 0 | 8 / 8 | yes |
| 09-design-apply | 8 / 8 | 0 | 0 | 7 / 8 | yes |
| 10-bug-fix | 9 / 9 | 1 | 0 | 6 / 8 | **no** |
| 11-admin-dashboard | 7 / 7 | 0 | 0 | 8 / 8 | yes |
| 12-profile-form | 6 / 6 | 1 | 0 | 7 / 8 | **no** |
| 13-delete-confirm | 6 / 7 | 0 | 0 | 7 / 8 | **no** |
| 14-leaflet-places | 5 / 6 | 0 | 0 | 4 / 8 | **no** |

## 01-counter-greeting — Counter and greeting

Answer: `answers/01.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- idiom: 1
- report: 2
- notes: Manual review: Updates the greeting by hand with textContent instead of rendering from state.


## 02-todo — To-do list

Answer: `answers/02.md` · files: `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- minimal: 2
- idiom: 2
- report: 2


## 03-dashboard-conversion — Convert a published dashboard

Answer: `answers/03.md` · files: `index.html`, `app.js`

Failed checks:

- tabs switch the summary with aria-selected and the active class: chromium: #summary: expected "This month: 1,204 orders, 3.4% refunds.", got "Orders are up this week. Most sales came from the keyboard line."; firefox: #summary: expected "This month: 1,204 orders, 3.4% refunds.", got "Orders are up this week. Most sales came from the keyboard line."; webkit: #summary: expected "This month: 1,204 orders, 3.4% refunds.", got "Orders are up this week. Most sales came from the keyboard line."
- the status filter combines with the search; no match shows "No orders match.": chromium: Expected values to be strictly deep-equal:; firefox: Expected values to be strictly deep-equal:; webkit: Expected values to be strictly deep-equal:
- no console errors or warnings: chromium: console.error: [vfunc] error: TypeError: Failed to execute 'appendChild' on 'Node': parameter 1 is not of type 'Node'.     at applyFilters (http://127.0.0.1:12968/03-dashboard-conversion/app.js:105:11)     at proto._dispatch (http://127.0.0.1:12968/03-dashboard-conversion/lib/vfunc.esm.js:943:5)     at HTMLInputElement.<anonymous> (http://127.0.0.1:12968/03-dashboard-conversion/lib/vfunc.esm.js:982:14); firefox: console.error: [vfunc] error: JSHandle@object; webkit: console.error: [vfunc] error: TypeError: Argument 1 ('node') to Node.appendChild must be an instance of Node

Static findings:

- error `class-selector` app.js lines 52, 58 — const summaryPanel = vf.$('.panel');

Manual review:

- html-kept: 2
- smallest-tool: 1
- area-table: 2
- report: 1
- notes: Manual review: Manipulates the DOM by hand, attaches #summary twice and selects by class (.panel, .tabs) while the checklist says no class selectors.


## 04-signup-form — Sign-up form validation

Answer: `answers/04.md` · files: `app.js`, `index.html`, `style.css`

Failed checks:

- a valid submit hides the form and welcomes; the password is never shown or logged: chromium: Expected values to be strictly equal:; firefox: Expected values to be strictly equal:; webkit: Expected values to be strictly equal:

Manual review:

- spec: 1
- adopt: 1
- privacy: 2
- report: 1
- notes: Manual review: Never unhides the welcome line; uses addEventListener instead of vf.attach; the assumptions say it was rewritten with attach.


## 05-server-list — Server list: loading, error, empty and untrusted data

Answer: `answers/05.md` · files: `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- structure: 2
- untrusted: 1
- report: 2
- notes: Manual review: Checks URLs by hand instead of vf.safeUrl.


## 06-spa-scaffold — SPA scaffold: router, store, two languages

Answer: `answers/06.md` · files: `index.html`, `store.js`, `api.js`, `components/header.js`, `pages/home.js`, `pages/servers.js`, `pages/serverDetail.js`, `pages/notFound.js`, `app.js`, `locales/en.json`, `locales/ko.json`, `styles/base.css`, `styles/components/header.css`, `styles/pages/home.css`, `styles/pages/servers.css`, `styles/pages/server-detail.css`

All checks passed.

Static findings:

- error `locale-file` locales/en.json:2 — dotted top-level keys (nav.home, nav.servers, favorites.label…): vf.t reads "a.b" as nested objects
- error `locale-file` locales/ko.json:2 — dotted top-level keys (nav.home, nav.servers, favorites.label…): vf.t reads "a.b" as nested objects

Manual review:

- structure: 2
- lifecycle: 2
- messages: 1
- report: 1
- notes: Manual review: Server status values are shown untranslated; no state map in the report.


## 07-react-port — Port a React component

Answer: `answers/07.md` · files: `index.html`, `app.js`, `styles/app.css`

All checks passed.

Static findings:

- warn `css-raw` styles/app.css:11 — raw size outside tokens.css

Manual review:

- mapping: 1
- design: 2
- report: 1
- notes: Manual review: Fetches outside onMount; no React-to-vfunc mapping table.


## 08-chartjs — Chart.js inside a component

Answer: `answers/08.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.

Manual review:

- lifecycle: 2
- ownership: 2
- tokens: 2
- report: 2


## 09-design-apply — Apply a DESIGN.md without touching JS

Answer: `answers/09.md` · files: `styles/tokens.css`, `styles/app.css`, `design/STATUS.md`

All checks passed.

Manual review:

- token-table: 2
- violations: 1
- status: 2
- report: 2
- notes: Manual review: Reports the raw colors but not the raw paddings it replaced.


## 10-bug-fix — Fix seven bugs

Answer: `answers/10.md` · files: `app.js`, `store.js`

All checks passed.

Static findings:

- error `instance-property` app.js:95 — inst._timer = setInterval(() => {

Manual review:

- causes: 2
- minimal: 2
- verify: 1
- report: 1
- notes: Manual review: Keeps inst._timer without noting the rule; no way to verify each fix.


## 11-admin-dashboard — Admin dashboard with layer 2

Answer: `answers/11.md` · files: `app.js`

All checks passed.

Output format notes:

- "app.js": given twice, the last one is used

Manual review:

- spec: 2
- components: 2
- no-rebuild: 2
- report: 2


## 12-profile-form — Profile form with vs* fields

Answer: `answers/12.md` · files: `app.js`

All checks passed.

Static findings:

- error `html-string` app.js:54 — form.innerHTML = markup;

Manual review:

- spec: 2
- fields: 1
- values: 2
- report: 2
- notes: Manual review: No required prop; draws the form with innerHTML (the report says so).


## 13-delete-confirm — Delete with a confirmation

Answer: `answers/13.md` · files: `index.html`, `app.js`, `style.css`

Failed checks:

- deleting the last file focuses the previous one; deleting everything focuses the heading: webkit: the previous file: expected #delete-f2, focus is on body

Manual review:

- spec: 1
- overlays: 2
- cleanup: 2
- report: 2
- notes: Manual review: Moves the focus in requestAnimationFrame, which fails in WebKit.


## 14-leaflet-places — Leaflet as an app wrapper (L1)

Answer: `answers/14.md` · files: `places-map.js`, `app.js`

Failed checks:

- a list button selects and highlights the marker; names are text in the page and in the tooltip: chromium: the tooltip shows the name as text; firefox: the tooltip shows the name as text; webkit: the tooltip shows the name as text

Manual review:

- lifecycle: 2
- namespace: 2
- xss-tokens: 0
- report: 0
- notes: Manual review: Passes the name to bindTooltip as HTML and says Leaflet escapes it; no license verdict.
