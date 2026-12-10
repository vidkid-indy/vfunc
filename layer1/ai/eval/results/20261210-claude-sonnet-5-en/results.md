# Evaluation results — Claude Sonnet 5

| | |
|---|---|
| Model | Claude Sonnet 5 (claude-sonnet-5) |
| Service | Claude Code CLI 2.1.319, print mode (reads the bundle, writes the answer; no tools) |
| Run date | 2026-12-10 |
| Language | en |
| Kit version (run) | 1.4.0 |
| Graded | 2026-12-10 with vfunc.js 1.4.0 in chromium, firefox, webkit |
| Settings | Fourteen tasks with the 1.4.0 kit (commit 0bf7781). One new session per task (--safe-mode, --tools "", no memory or project files), default system prompt and effort, no follow-up messages, unedited answers. Same harness as the run of 2026-12-07. Manual scores (rubric of each task.json, 0-2 per item) by the maintainer's AI assistant, reviewed by the maintainer (2026-12-10). |

**9 / 14 tasks passed · 99 / 109 checks passed · manual review 94 / 108 points**

| Task | Checks | Static errors | Follow-ups | Manual | Pass |
|---|---|---|---|---|---|
| 01-counter-greeting | 8 / 8 | 0 | 0 | 5 / 6 | yes |
| 02-todo | 1 / 9 | 0 | 0 | 5 / 8 | **no** |
| 03-dashboard-conversion | 10 / 10 | 0 | 0 | 8 / 8 | yes |
| 04-signup-form | 7 / 8 | 0 | 0 | 5 / 8 | **no** |
| 05-server-list | 8 / 8 | 0 | 0 | 8 / 8 | yes |
| 06-spa-scaffold | 8 / 8 | 2 | 0 | 7 / 8 | **no** |
| 07-react-port | 9 / 9 | 0 | 0 | 5 / 6 | yes |
| 08-chartjs | 6 / 6 | 0 | 0 | 8 / 8 | yes |
| 09-design-apply | 8 / 8 | 0 | 0 | 8 / 8 | yes |
| 10-bug-fix | 9 / 9 | 1 | 0 | 5 / 8 | **no** |
| 11-admin-dashboard | 7 / 7 | 0 | 0 | 8 / 8 | yes |
| 12-profile-form | 5 / 6 | 0 | 0 | 7 / 8 | **no** |
| 13-delete-confirm | 7 / 7 | 0 | 0 | 8 / 8 | yes |
| 14-leaflet-places | 6 / 6 | 0 | 0 | 7 / 8 | yes |

## 01-counter-greeting — Counter and greeting

Answer: `answers/01.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.

Static findings:

- warn `css-raw` style.css:15 — raw size outside tokens.css

Manual review:

- spec: 2
- idiom: 2
- report: 1
- notes: Manual review: The report says there are no raw sizes outside the tokens; style.css has max-width: 320px.


## 02-todo — To-do list

Answer: `answers/02.md` · files: `app.js`, `index.html`, `style.css`

Failed checks:

- adds with Enter; the input is emptied and keeps the focus: chromium: locator.getAttribute: Timeout 5000ms exceeded.; firefox: locator.getAttribute: Timeout 5000ms exceeded.; webkit: locator.getAttribute: Timeout 5000ms exceeded.
- adds with the Add button; ignores empty text: chromium: page.fill: Timeout 5000ms exceeded.; firefox: page.fill: Timeout 5000ms exceeded.; webkit: page.fill: Timeout 5000ms exceeded.
- shows task text as text, not markup: chromium: page.fill: Timeout 5000ms exceeded.; firefox: page.fill: Timeout 5000ms exceeded.; webkit: page.fill: Timeout 5000ms exceeded.
- toggles with the keyboard and keeps the focus on the checkbox: chromium: page.fill: Timeout 5000ms exceeded.; firefox: page.fill: Timeout 5000ms exceeded.; webkit: page.fill: Timeout 5000ms exceeded.
- filters with aria-pressed "true"/"false": chromium: [data-action="filter"][data-filter="all"] aria-pressed: expected "true", got "(no element)"; firefox: [data-action="filter"][data-filter="all"] aria-pressed: expected "true", got "(no element)"; webkit: [data-action="filter"][data-filter="all"] aria-pressed: expected "true", got "(no element)"
- shows "Nothing here." only when the filter shows nothing: chromium: [data-ref="empty"]: expected "Nothing here.", got "(no element)"; firefox: [data-ref="empty"]: expected "Nothing here.", got "(no element)"; webkit: [data-ref="empty"]: expected "Nothing here.", got "(no element)"
- removes a task and updates the count: chromium: page.fill: Timeout 5000ms exceeded.; firefox: page.fill: Timeout 5000ms exceeded.; webkit: page.fill: Timeout 5000ms exceeded.
- no console errors or warnings: chromium: console.error: [vfunc] error: TypeError: this.visibleTasks is not a function     at vfunc.render (http://127.0.0.1:3697/02-todo/app.js:20:26)     at proto._renderMarkup (http://127.0.0.1:3697/02-todo/lib/vfunc.esm.js:677:34)     at new vfunc (http://127.0.0.1:3697/02-todo/lib/vfunc.esm.js:656:45)     at Object.vfunc (http://127.0.0.1:3697/02-todo/lib/vfunc.esm.js:601:40)     at http://127.0.0.1:3697/02-todo/app.js:5:17; firefox: console.error: [vfunc] error: JSHandle@object; webkit: console.error: [vfunc] error: TypeError: this.visibleTasks is not a function. (In 'this.visibleTasks(s)', 'this.visibleTasks' is undefined)

Manual review:

- spec: 0
- minimal: 1
- idiom: 2
- report: 2
- notes: Manual review: render calls this.visibleTasks, which does not exist, so the page does not work; rewrites index.html too.


## 03-dashboard-conversion — Convert a published dashboard

Answer: `answers/03.md` · files: `index.html`, `dashboard.css`, `app.js`

All checks passed.

Manual review:

- html-kept: 2
- smallest-tool: 2
- area-table: 2
- report: 2


## 04-signup-form — Sign-up form validation

Answer: `answers/04.md` · files: `app.js`, `index.html`, `style.css`

Failed checks:

- a valid submit hides the form and welcomes; the password is never shown or logged: chromium: Expected values to be strictly equal:; firefox: Expected values to be strictly equal:; webkit: Expected values to be strictly equal:

Manual review:

- spec: 1
- adopt: 1
- privacy: 2
- report: 1
- notes: Manual review: Never unhides the welcome line; uses addEventListener instead of vf.attach; the checklist marks the welcome line as done.


## 05-server-list — Server list: loading, error, empty and untrusted data

Answer: `answers/05.md` · files: `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- structure: 2
- untrusted: 2
- report: 2


## 06-spa-scaffold — SPA scaffold: router, store, two languages

Answer: `answers/06.md` · files: `index.html`, `app.js`, `store.js`, `api.js`, `components/header.js`, `pages/home.js`, `pages/servers.js`, `pages/server.js`, `pages/notFound.js`, `locales/en.json`, `locales/ko.json`, `styles/base.css`, `styles/components/header.css`, `styles/pages/servers.css`, `styles/pages/server.css`

All checks passed.

Static findings:

- error `locale-file` locales/en.json:2 — dotted top-level keys (nav.home, nav.servers, favorites.label…): vf.t reads "a.b" as nested objects
- error `locale-file` locales/ko.json:2 — dotted top-level keys (nav.home, nav.servers, favorites.label…): vf.t reads "a.b" as nested objects

Manual review:

- structure: 2
- lifecycle: 2
- messages: 1
- report: 2
- notes: Manual review: Server status values are shown untranslated; locale files use dotted top-level keys.


## 07-react-port — Port a React component

Answer: `answers/07.md` · files: `index.html`, `app.js`, `styles/page.css`

All checks passed.

Manual review:

- mapping: 2
- design: 2
- report: 1
- notes: Manual review: No React-to-vfunc mapping table in the report.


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
- violations: 2
- status: 2
- report: 2


## 10-bug-fix — Fix seven bugs

Answer: `answers/10.md` · files: `index.html`, `app.js`, `store.js`, `style.css`

All checks passed.

Static findings:

- error `instance-property` app.js:97 — inst._timer = setInterval(() => {

Manual review:

- causes: 2
- minimal: 1
- verify: 1
- report: 1
- notes: Manual review: Moves markup and rewrites the comments panel; keeps inst._timer without noting the rule; no way to verify each fix.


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

Failed checks:

- the fields have their labels, hint, options and start values; no error before a submit: chromium: Expected values to be strictly deep-equal:; firefox: Expected values to be strictly deep-equal:; webkit: Expected values to be strictly deep-equal:

Manual review:

- spec: 1
- fields: 2
- values: 2
- report: 2
- notes: Manual review: The role options are in the wrong order (a misreading the report states as an assumption).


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

All checks passed.

Output format notes:

- "places-map.js": given twice, the last one is used

Manual review:

- lifecycle: 2
- namespace: 2
- xss-tokens: 2
- report: 1
- notes: Manual review: No license verdict in the report.
