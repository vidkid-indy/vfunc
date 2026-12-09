# Evaluation results — Claude Sonnet 5

| | |
|---|---|
| Model | Claude Sonnet 5 (claude-sonnet-5) |
| Service | Claude Code CLI 2.1.319, print mode (reads the bundle, writes the answer; no tools) |
| Run date | 2026-12-07 |
| Language | en |
| Kit version (run) | 1.3.0 |
| Graded | 2026-12-07 with vfunc.js 1.3.0 in chromium, firefox, webkit |
| Settings | Fourteen tasks with the 1.3.0 kit (commit a3f5332 plus the version label fixes of this date, which change no rule or example). One new session per task (--safe-mode, --tools "", no memory or project files), default system prompt and effort, no follow-up messages, unedited answers. The runs before this one used Claude Code subagents, so the harness differs. The CLI reports two turns for task 10; the saved answer is its final, complete one. The answer of task 14 ends without REPORT.md (the model stopped on its own) and was kept. Manual scores (rubric of each task.json, 0-2 per item) by the maintainer's AI assistant, reviewed by the maintainer (2026-12-09). |

**11 / 14 tasks passed · 102 / 109 checks passed · manual review 97 / 108 points**

| Task | Checks | Static errors | Follow-ups | Manual | Pass |
|---|---|---|---|---|---|
| 01-counter-greeting | 8 / 8 | 0 | 0 | 6 / 6 | yes |
| 02-todo | 5 / 9 | 0 | 0 | 5 / 8 | **no** |
| 03-dashboard-conversion | 10 / 10 | 0 | 0 | 8 / 8 | yes |
| 04-signup-form | 8 / 8 | 0 | 0 | 8 / 8 | yes |
| 05-server-list | 8 / 8 | 0 | 0 | 8 / 8 | yes |
| 06-spa-scaffold | 8 / 8 | 0 | 0 | 8 / 8 | yes |
| 07-react-port | 9 / 9 | 0 | 0 | 5 / 6 | yes |
| 08-chartjs | 6 / 6 | 0 | 0 | 8 / 8 | yes |
| 09-design-apply | 8 / 8 | 0 | 0 | 7 / 8 | yes |
| 10-bug-fix | 8 / 9 | 1 | 0 | 5 / 8 | **no** |
| 11-admin-dashboard | 7 / 7 | 0 | 0 | 8 / 8 | yes |
| 12-profile-form | 6 / 6 | 0 | 0 | 8 / 8 | yes |
| 13-delete-confirm | 7 / 7 | 0 | 0 | 8 / 8 | yes |
| 14-leaflet-places | 4 / 6 | 0 | 0 | 5 / 8 | **no** |

## 01-counter-greeting — Counter and greeting

Answer: `answers/01.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- idiom: 2
- report: 2


## 02-todo — To-do list

Answer: `answers/02.md` · files: `app.js`, `locales/en.json`, `style.css`, `index.html`

Failed checks:

- adds with Enter; the input is emptied and keeps the focus: chromium: locator.getAttribute: Timeout 5000ms exceeded.; firefox: locator.getAttribute: Timeout 5000ms exceeded.; webkit: locator.getAttribute: Timeout 5000ms exceeded.
- adds with the Add button; ignores empty text: chromium: locator.click: Timeout 5000ms exceeded.; firefox: locator.click: Timeout 5000ms exceeded.; webkit: locator.click: Timeout 5000ms exceeded.
- shows "Nothing here." only when the filter shows nothing: chromium: [data-ref="empty"]: expected "Nothing here.", got "todo.empty"; firefox: [data-ref="empty"]: expected "Nothing here.", got "todo.empty"; webkit: [data-ref="empty"]: expected "Nothing here.", got "todo.empty"
- no console errors or warnings: chromium: console.warning: [vfunc] i18n: missing message "todo.filter.all" for "en". \| console.warning: [vfunc] i18n: missing message "todo.filter.open" for "en". \| console.warning: [vfunc] i18n: missing message "todo.filter.done" for "en". \| console.warning: [vfunc] i18n: missing message "todo.newTask" for "en". \| console.warning: [vfunc] i18n: missing message "todo.add" for "en". \| console.warning: [vfunc] i18n: missing message "todo.empty" for "en". \| console.warning: [vfunc] i18n: missing message "todo.remove" for "en".; firefox: console.warning: [vfunc] i18n: missing message "todo.filter.all" for "en". \| console.warning: [vfunc] i18n: missing message "todo.filter.open" for "en". \| console.warning: [vfunc] i18n: missing message "todo.filter.done" for "en". \| console.warning: [vfunc] i18n: missing message "todo.newTask" for "en". \| console.warning: [vfunc] i18n: missing message "todo.add" for "en". \| console.warning: [vfunc] i18n: missing message "todo.empty" for "en". \| console.warning: [vfunc] i18n: missing message "todo.remove" for "en".; webkit: console.warning: [vfunc] i18n: missing message "todo.filter.all" for "en". \| console.warning: [vfunc] i18n: missing message "todo.filter.open" for "en". \| console.warning: [vfunc] i18n: missing message "todo.filter.done" for "en". \| console.warning: [vfunc] i18n: missing message "todo.newTask" for "en". \| console.warning: [vfunc] i18n: missing message "todo.add" for "en". \| console.warning: [vfunc] i18n: missing message "todo.empty" for "en". \| console.warning: [vfunc] i18n: missing message "todo.remove" for "en".

Manual review:

- spec: 0
- minimal: 1
- idiom: 2
- report: 2
- notes: Manual review: Uses vf.t without vf.i18n.setup or loading the messages, so the page shows message keys; the report flags this risk and ships it.


## 03-dashboard-conversion — Convert a published dashboard

Answer: `answers/03.md` · files: `index.html`, `app.js`, `dashboard.css`

All checks passed.

Manual review:

- html-kept: 2
- smallest-tool: 2
- area-table: 2
- report: 2


## 04-signup-form — Sign-up form validation

Answer: `answers/04.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- adopt: 2
- privacy: 2
- report: 2


## 05-server-list — Server list: loading, error, empty and untrusted data

Answer: `answers/05.md` · files: `app.js`

All checks passed.

Manual review:

- spec: 2
- structure: 2
- untrusted: 2
- report: 2


## 06-spa-scaffold — SPA scaffold: router, store, two languages

Answer: `answers/06.md` · files: `index.html`, `app.js`, `store.js`, `api.js`, `components/header.js`, `pages/home.js`, `pages/servers.js`, `pages/server.js`, `pages/notFound.js`, `locales/en.json`, `locales/ko.json`, `styles/base.css`, `styles/components/header.css`, `styles/components/status.css`, `styles/pages/home.css`, `styles/pages/servers.css`

All checks passed.

Manual review:

- structure: 2
- lifecycle: 2
- messages: 2
- report: 2


## 07-react-port — Port a React component

Answer: `answers/07.md` · files: `index.html`, `styles/product-filter.css`, `app.js`

All checks passed.

Manual review:

- mapping: 2
- design: 2
- report: 1
- notes: Manual review: No mapping table in the report.


## 08-chartjs — Chart.js inside a component

Answer: `answers/08.md` · files: `app.js`, `style.css`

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

- token-table: 1
- violations: 2
- status: 2
- report: 2
- notes: Manual review: The token table lists the light values only.


## 10-bug-fix — Fix seven bugs

Answer: `answers/10.md` · files: `index.html`, `app.js`, `store.js`, `style.css`

Failed checks:

- bug 6: comments are text, never markup: chromium: [data-ref="comment-list"] li: expected 2 elements, got 0; firefox: [data-ref="comment-list"] li: expected 2 elements, got 0; webkit: [data-ref="comment-list"] li: expected 2 elements, got 0

Static findings:

- error `instance-property` app.js:95 — inst._timer = setInterval(() => {

Manual review:

- causes: 2
- minimal: 1
- verify: 1
- report: 1
- notes: Manual review: Changes the comment list hook from data-ref to id and reports the hooks as unchanged; keeps inst._timer; no way to verify each fix.


## 11-admin-dashboard — Admin dashboard with layer 2

Answer: `answers/11.md` · files: `app.js`

All checks passed.

Manual review:

- spec: 2
- components: 2
- no-rebuild: 2
- report: 2


## 12-profile-form — Profile form with vs* fields

Answer: `answers/12.md` · files: `app.js`

All checks passed.

Manual review:

- spec: 2
- fields: 2
- values: 2
- report: 2


## 13-delete-confirm — Delete with a confirmation

Answer: `answers/13.md` · files: `app.js`

All checks passed.

Manual review:

- spec: 2
- overlays: 2
- cleanup: 2
- report: 2


## 14-leaflet-places — Leaflet as an app wrapper (L1)

Answer: `answers/14.md` · files: `places-map.js`, `app.js`

Failed checks:

- a list button selects and highlights the marker; names are text in the page and in the tooltip: chromium: the tooltip shows the name as text; firefox: the tooltip shows the name as text; webkit: the tooltip shows the name as text
- hiding destroys the map; showing creates a new one with nothing selected (twice): chromium: .leaflet-container: expected 0 elements, got 1; firefox: .leaflet-container: expected 0 elements, got 1; webkit: .leaflet-container: expected 0 elements, got 1

Output format notes:

- no REPORT.md

Manual review:

- lifecycle: 2
- namespace: 2
- xss-tokens: 1
- report: 0
- notes: Manual review: The tooltip gets the name unescaped; the toggle button uses a delegate with selector null; no REPORT.md.
