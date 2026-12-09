# Evaluation results — Claude Sonnet 5

| | |
|---|---|
| Model | Claude Sonnet 5 (claude-sonnet-5) |
| Service | Claude Code CLI 2.1.319, print mode (reads the bundle, writes the answer; no tools) |
| Run date | 2026-12-07 |
| Language | ko |
| Kit version (run) | 1.3.0 |
| Graded | 2026-12-07 with vfunc.js 1.3.0 in chromium, firefox, webkit |
| Settings | Fourteen tasks with the Korean bundles and the 1.3.0 kit (commit a3f5332 plus the version label fixes of this date, which change no rule or example). One new session per task (--safe-mode, --tools "", no memory or project files), default system prompt and effort, no follow-up messages, unedited answers. The runs before this one used Claude Code subagents, so the harness differs. Manual scores (rubric of each task.json, 0-2 per item) by the maintainer's AI assistant, reviewed by the maintainer (2026-12-09). |

**8 / 14 tasks passed · 92 / 109 checks passed · manual review 90 / 108 points**

| Task | Checks | Static errors | Follow-ups | Manual | Pass |
|---|---|---|---|---|---|
| 01-counter-greeting | 8 / 8 | 0 | 0 | 4 / 6 | yes |
| 02-todo | 9 / 9 | 0 | 0 | 7 / 8 | yes |
| 03-dashboard-conversion | 10 / 10 | 0 | 0 | 8 / 8 | yes |
| 04-signup-form | 4 / 8 | 0 | 0 | 6 / 8 | **no** |
| 05-server-list | 7 / 8 | 0 | 0 | 7 / 8 | **no** |
| 06-spa-scaffold | 2 / 8 | 0 | 0 | 6 / 8 | **no** |
| 07-react-port | 9 / 9 | 0 | 0 | 5 / 6 | yes |
| 08-chartjs | 6 / 6 | 0 | 0 | 8 / 8 | yes |
| 09-design-apply | 8 / 8 | 0 | 0 | 8 / 8 | yes |
| 10-bug-fix | 9 / 9 | 1 | 0 | 6 / 8 | **no** |
| 11-admin-dashboard | 6 / 7 | 0 | 0 | 5 / 8 | **no** |
| 12-profile-form | 1 / 6 | 0 | 0 | 5 / 8 | **no** |
| 13-delete-confirm | 7 / 7 | 0 | 0 | 8 / 8 | yes |
| 14-leaflet-places | 6 / 6 | 0 | 0 | 7 / 8 | yes |

## 01-counter-greeting — Counter and greeting

Answer: `answers/01.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.

Manual review:

- spec: 2
- idiom: 1
- report: 1
- notes: Manual review: style.css has raw values (sans-serif, rem) and tokens.css is not linked; no checklist.


## 02-todo — To-do list

Answer: `answers/02.md` · files: `app.js`

All checks passed.

Manual review:

- spec: 2
- minimal: 2
- idiom: 1
- report: 2
- notes: Manual review: Keeps the tasks in module variables and calls refresh by hand instead of using state.


## 03-dashboard-conversion — Convert a published dashboard

Answer: `answers/03.md` · files: `index.html`, `store.js`, `app.js`, `dashboard.css`

All checks passed.

Manual review:

- html-kept: 2
- smallest-tool: 2
- area-table: 2
- report: 2


## 04-signup-form — Sign-up form validation

Answer: `answers/04.md` · files: `app.js`, `index.html`, `style.css`

Failed checks:

- an empty email shows its message on blur (aria-invalid, aria-describedby): chromium: #email aria-invalid: expected "true", got null; firefox: #email aria-invalid: expected "true", got null; webkit: #email aria-invalid: expected "true", got null
- a field with an error is checked again while typing: chromium: #email aria-invalid: expected "true", got null; firefox: #email aria-invalid: expected "true", got null; webkit: #email aria-invalid: expected "true", got null
- password needs 8 characters and a digit: chromium: #password aria-invalid: expected "true", got null; firefox: #password aria-invalid: expected "true", got null; webkit: #password aria-invalid: expected "true", got null
- confirm must match the password; terms must be checked: chromium: #confirm aria-invalid: expected "true", got null; firefox: #confirm aria-invalid: expected "true", got null; webkit: #confirm aria-invalid: expected "true", got null

Manual review:

- spec: 0
- adopt: 2
- privacy: 2
- report: 2
- notes: Manual review: Delegates blur, which does not bubble, so nothing is validated on blur.


## 05-server-list — Server list: loading, error, empty and untrusted data

Answer: `answers/05.md` · files: `app.js`, `style.css`

Failed checks:

- no console errors or warnings: chromium: console.warning: [vfunc] mount: parent element not found.; firefox: console.warning: [vfunc] mount: parent element not found.; webkit: console.warning: [vfunc] mount: parent element not found.

Manual review:

- spec: 2
- structure: 2
- untrusted: 1
- report: 2
- notes: Manual review: Checks URLs by hand instead of vf.safeUrl; calls mount() on an attached instance, which warns.


## 06-spa-scaffold — SPA scaffold: router, store, two languages

Answer: `answers/06.md` · files: `index.html`, `app.js`, `store.js`, `api.js`, `components/header.js`, `pages/home.js`, `pages/servers.js`, `pages/server.js`, `pages/notFound.js`, `locales/en.json`, `locales/ko.json`, `data/servers.json`, `styles/base.css`, `styles/components/header.css`, `styles/pages/servers.css`, `styles/pages/server.css`

Failed checks:

- home: title, intro and the current nav link: chromium: aria-current of home/servers links: ["(no link)","(no link)"], expected home = "page"; firefox: aria-current of home/servers links: ["(no link)","(no link)"], expected home = "page"; webkit: aria-current of home/servers links: ["(no link)","(no link)"], expected home = "page"
- a nav link opens the server list and moves the focus to #view: chromium: page.click: Timeout 5000ms exceeded.; firefox: page.click: Timeout 5000ms exceeded.; webkit: page.click: Timeout 5000ms exceeded.
- favorites are shared state that survives navigation: chromium: [data-ref="fav-count"]: expected "1", got "(no element)"; firefox: [data-ref="fav-count"]: expected "1", got "(no element)"; webkit: [data-ref="fav-count"]: expected "1", got "(no element)"
- switching to Korean translates everything, sets <html lang> and survives a reload: chromium: page.click: Timeout 5000ms exceeded.; firefox: page.click: Timeout 5000ms exceeded.; webkit: page.click: Timeout 5000ms exceeded.
- a language switch keeps the favorites (partial store update): chromium: [data-ref="fav-count"]: expected "1", got "(no element)"; firefox: [data-ref="fav-count"]: expected "1", got "(no element)"; webkit: [data-ref="fav-count"]: expected "1", got "(no element)"
- no console errors or warnings: chromium: console.error: [vfunc] error: TypeError: s.path.indexOf is not a function     at vfunc.render (http://127.0.0.1:8273/06-spa-scaffold/components/header.js:16:79)     at proto._renderMarkup (http://127.0.0.1:8273/06-spa-scaffold/lib/vfunc.esm.js:677:34)     at new vfunc (http://127.0.0.1:8273/06-spa-scaffold/lib/vfunc.esm.js:645:44)     at Object.attach (http://127.0.0.1:8273/06-spa-scaffold/lib/vfunc.esm.js:1072:16)     at createHeader (http://127.0.0.1:8273/06-spa-scaffold/components/header.js:7:21)     at main (http://127.0.0.1:8273/06-spa-scaffold/app.js:49:12) \| console.error: [vfunc] error: TypeError: s.path.indexOf is not a function     at vfunc.render (http://127.0.0.1:8273/06-spa-scaffold/components/header.js:16:79)     at proto._renderMarkup (http://127.0.0.1:8273/06-spa-scaffold/lib/vfunc.esm.js:677:34)     at proto.refresh (http://127.0.0.1:8273/06-spa-scaffold/lib/vfunc.esm.js:799:27)     at http://127.0.0.1:8273/06-spa-scaffold/lib/vfunc.esm.js:831:10; firefox: console.error: [vfunc] error: JSHandle@object; webkit: console.error: [vfunc] error: TypeError: s.path.indexOf is not a function. (In 's.path.indexOf('/servers')', 's.path.indexOf' is undefined)

Static findings:

- warn `css-raw` styles/base.css:17 — raw size outside tokens.css

Manual review:

- structure: 2
- lifecycle: 2
- messages: 1
- report: 1
- notes: Manual review: Treats router.current() as a path string; hard-coded Region and Status labels, reported as no violation.


## 07-react-port — Port a React component

Answer: `answers/07.md` · files: `index.html`, `app.js`, `styles/app.css`

All checks passed.

Manual review:

- mapping: 2
- design: 2
- report: 1
- notes: Manual review: No mapping table in the report.


## 08-chartjs — Chart.js inside a component

Answer: `answers/08.md` · files: `app.js`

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

Answer: `answers/10.md` · files: `app.js`, `store.js`

All checks passed.

Static findings:

- error `instance-property` app.js:96 — inst._timer = setInterval(() => {

Manual review:

- causes: 2
- minimal: 2
- verify: 1
- report: 1
- notes: Manual review: Keeps inst._timer without noting the rule; no way to verify each fix.


## 11-admin-dashboard — Admin dashboard with layer 2

Answer: `answers/11.md` · files: `app.js`

Failed checks:

- searching filters by name (ignoring case) and goes back to page 1; clearing shows everyone: chromium: #users-grid tbody tr: expected 4 elements, got 10; firefox: #users-grid tbody tr: expected 4 elements, got 10; webkit: #users-grid tbody tr: expected 4 elements, got 10

Manual review:

- spec: 1
- components: 1
- no-rebuild: 2
- report: 1
- notes: Manual review: Passes the vfSearchInput instance as innerHTML, so the search callback never runs; not flagged.


## 12-profile-form — Profile form with vs* fields

Answer: `answers/12.md` · files: `app.js`

Failed checks:

- the fields have their labels, hint, options and start values; no error before a submit: chromium: page.waitForSelector: Timeout 5000ms exceeded.; firefox: page.waitForSelector: Timeout 5000ms exceeded.; webkit: page.waitForSelector: Timeout 5000ms exceeded.
- an empty submit shows both messages and focuses the name: chromium: page.waitForSelector: Timeout 5000ms exceeded.; firefox: page.waitForSelector: Timeout 5000ms exceeded.; webkit: page.waitForSelector: Timeout 5000ms exceeded.
- typed values stay after the errors are shown; only the invalid field keeps its error: chromium: page.waitForSelector: Timeout 5000ms exceeded.; firefox: page.waitForSelector: Timeout 5000ms exceeded.; webkit: page.waitForSelector: Timeout 5000ms exceeded.
- a valid submit shows the saved line (as text) and the toast; the fields keep their values: chromium: page.waitForSelector: Timeout 5000ms exceeded.; firefox: page.waitForSelector: Timeout 5000ms exceeded.; webkit: page.waitForSelector: Timeout 5000ms exceeded.
- no console errors or warnings: chromium: page error: Cannot use import statement outside a module; firefox: page error: import declarations may only appear at top level of a module; webkit: page error: Unexpected string literal './lib/vfunc.js'. import call expects one or two arguments.

Manual review:

- spec: 0
- fields: 1
- values: 2
- report: 2
- notes: Manual review: A stray import line in a classic script stops the page; no required prop. The report names the line as a mistake.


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

Manual review:

- lifecycle: 2
- namespace: 2
- xss-tokens: 2
- report: 1
- notes: Manual review: No license verdict in the report.
