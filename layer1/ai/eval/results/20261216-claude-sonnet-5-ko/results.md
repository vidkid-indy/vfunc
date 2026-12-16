# Evaluation results — Claude Sonnet 5

| | |
|---|---|
| Model | Claude Sonnet 5 (claude-sonnet-5) |
| Service | Claude Code CLI 2.1.319, print mode (reads the bundle, writes the answer; no tools) |
| Run date | 2026-12-16 |
| Language | ko |
| Kit version (run) | 1.4.0+unreleased |
| Graded | 2026-12-16 with vfunc.js 1.4.0 in chromium, firefox, webkit |
| Settings | Fourteen tasks with the unreleased kit after 1.4.0: the notes of commit 4c482a8 plus one line in llms saying that a message key built at run time needs a message for every value in every locale. That line was added after a task 05 failure seen in a trial run (with another model, not published), so it tunes the kit to a task of this set. One new session per task (--safe-mode, --tools "", no memory or project files), default system prompt and effort, no follow-up messages, unedited answers. Same command line as the runs of 2026-12-07 and 2026-12-10. No manual scores. |

**10 / 14 tasks passed · 106 / 109 checks passed**

| Task | Checks | Static errors | Follow-ups | Manual | Pass |
|---|---|---|---|---|---|
| 01-counter-greeting | 8 / 8 | 0 | — | — | yes |
| 02-todo | 9 / 9 | 0 | — | — | yes |
| 03-dashboard-conversion | 10 / 10 | 0 | — | — | yes |
| 04-signup-form | 7 / 8 | 0 | — | — | **no** |
| 05-server-list | 8 / 8 | 0 | — | — | yes |
| 06-spa-scaffold | 7 / 8 | 0 | — | — | **no** |
| 07-react-port | 9 / 9 | 0 | — | — | yes |
| 08-chartjs | 6 / 6 | 0 | — | — | yes |
| 09-design-apply | 8 / 8 | 0 | — | — | yes |
| 10-bug-fix | 9 / 9 | 1 | — | — | **no** |
| 11-admin-dashboard | 7 / 7 | 0 | — | — | yes |
| 12-profile-form | 6 / 6 | 0 | — | — | yes |
| 13-delete-confirm | 7 / 7 | 0 | — | — | yes |
| 14-leaflet-places | 5 / 6 | 0 | — | — | **no** |

## 01-counter-greeting — Counter and greeting

Answer: `answers/01.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.


## 02-todo — To-do list

Answer: `answers/02.md` · files: `app.js`

All checks passed.


## 03-dashboard-conversion — Convert a published dashboard

Answer: `answers/03.md` · files: `index.html`, `app.js`

All checks passed.


## 04-signup-form — Sign-up form validation

Answer: `answers/04.md` · files: `app.js`, `index.html`

Failed checks:

- a valid submit hides the form and welcomes; the password is never shown or logged: chromium: [data-ref="done"]: expected "Welcome, <i>me</i>@example.com!", got "(no element)"; firefox: [data-ref="done"]: expected "Welcome, <i>me</i>@example.com!", got "(no element)"; webkit: [data-ref="done"]: expected "Welcome, <i>me</i>@example.com!", got "(no element)"


## 05-server-list — Server list: loading, error, empty and untrusted data

Answer: `answers/05.md` · files: `app.js`, `style.css`

All checks passed.


## 06-spa-scaffold — SPA scaffold: router, store, two languages

Answer: `answers/06.md` · files: `index.html`, `app.js`, `store.js`, `api.js`, `components/header.js`, `pages/home.js`, `pages/servers.js`, `pages/server.js`, `pages/notFound.js`, `locales/en.json`, `locales/ko.json`, `styles/base.css`, `styles/components/header.css`, `styles/pages/servers.css`

Failed checks:

- no console errors or warnings: chromium: console.error: The Content Security Policy directive 'frame-ancestors' is ignored when delivered via a <meta> element.; firefox: console.warning: [JavaScript Warning: "Content-Security-Policy: Ignoring source ‘frame-ancestors’ (Not supported when delivered via meta element)." {file: "http://127.0.0.1:9815/06-spa-scaffold/index.html" line: 0}] \| console.warning: [JavaScript Warning: "Content-Security-Policy: Ignoring source ‘frame-ancestors’ (Not supported when delivered via meta element)." {file: "http://127.0.0.1:9815/06-spa-scaffold/index.html#/servers/s4" line: 0}] \| console.warning: [JavaScript Warning: "Content-Security-Policy: Ignoring source ‘frame-ancestors’ (Not supported when delivered via meta element)." {file: "http://127.0.0.1:9815/06-spa-scaffold/index.html#/servers/s1" line: 0}] \| console.warning: [JavaScript Warning: "Content-Security-Policy: Ignoring source ‘frame-ancestors’ (Not supported when delivered via meta element)." {file: "http://127.0.0.1:9815/06-spa-scaffold/index.html#/servers/s3" line: 0}]; webkit: console.error: The Content Security Policy directive 'frame-ancestors' is ignored when delivered via an HTML meta element.


## 07-react-port — Port a React component

Answer: `answers/07.md` · files: `index.html`, `app.js`, `styles/app.css`

All checks passed.


## 08-chartjs — Chart.js inside a component

Answer: `answers/08.md` · files: `app.js`, `style.css`

All checks passed.


## 09-design-apply — Apply a DESIGN.md without touching JS

Answer: `answers/09.md` · files: `styles/tokens.css`, `styles/app.css`, `design/STATUS.md`

All checks passed.


## 10-bug-fix — Fix seven bugs

Answer: `answers/10.md` · files: `app.js`, `store.js`

All checks passed.

Static findings:

- error `instance-property` app.js:96 — inst._timer = setInterval(() => {


## 11-admin-dashboard — Admin dashboard with layer 2

Answer: `answers/11.md` · files: `app.js`

All checks passed.


## 12-profile-form — Profile form with vs* fields

Answer: `answers/12.md` · files: `app.js`

All checks passed.


## 13-delete-confirm — Delete with a confirmation

Answer: `answers/13.md` · files: `app.js`

All checks passed.


## 14-leaflet-places — Leaflet as an app wrapper (L1)

Answer: `answers/14.md` · files: `places-map.js`, `app.js`

Failed checks:

- no console errors or warnings: chromium: console.error: Applying inline style violates the following Content Security Policy directive 'style-src 'self' https://cdn.jsdelivr.net'. Either the 'unsafe-inline' keyword, a hash ('sha256-bGYeVOS0G+oX84vJIEHzStXkSUWkLOcwyz9Kozw7v/Q='), or a nonce ('nonce-...') is required to enable inline execution. Note that hashes do not apply to event handlers, style attributes and javascript: navigations unless the 'unsafe-hashes' keyword is present. The action has been blocked.; firefox: console.error: [JavaScript Error: "Content-Security-Policy: The page’s settings blocked an inline style (style-src-attr) from being applied because it violates the following directive: “style-src 'self' https://cdn.jsdelivr.net”. Consider using a hash ('sha256-bGYeVOS0G+oX84vJIEHzStXkSUWkLOcwyz9Kozw7v/Q=', requires 'unsafe-hashes' for style attributes) or a nonce." {file: "http://127.0.0.1:9815/14-leaflet-places/lib/vfunc.js" line: 658}]; webkit: console.error: Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.
