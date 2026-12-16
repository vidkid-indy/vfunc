# Evaluation results — Claude Sonnet 5

| | |
|---|---|
| Model | Claude Sonnet 5 (claude-sonnet-5) |
| Service | Claude Code CLI 2.1.319, print mode (reads the bundle, writes the answer; no tools) |
| Run date | 2026-12-16 |
| Language | en |
| Kit version (run) | 1.4.0+unreleased |
| Graded | 2026-12-16 with vfunc.js 1.4.0 in chromium, firefox, webkit |
| Settings | Fourteen tasks with the unreleased kit after 1.4.0: the notes of commit 4c482a8 plus one line in llms saying that a message key built at run time needs a message for every value in every locale. That line was added after a task 05 failure seen in a trial run (with another model, not published), so it tunes the kit to a task of this set. One new session per task (--safe-mode, --tools "", no memory or project files), default system prompt and effort, no follow-up messages, unedited answers. Same command line as the runs of 2026-12-07 and 2026-12-10. No manual scores. |

**13 / 14 tasks passed · 109 / 109 checks passed**

| Task | Checks | Static errors | Follow-ups | Manual | Pass |
|---|---|---|---|---|---|
| 01-counter-greeting | 8 / 8 | 0 | — | — | yes |
| 02-todo | 9 / 9 | 0 | — | — | yes |
| 03-dashboard-conversion | 10 / 10 | 0 | — | — | yes |
| 04-signup-form | 8 / 8 | 0 | — | — | yes |
| 05-server-list | 8 / 8 | 0 | — | — | yes |
| 06-spa-scaffold | 8 / 8 | 0 | — | — | yes |
| 07-react-port | 9 / 9 | 0 | — | — | yes |
| 08-chartjs | 6 / 6 | 0 | — | — | yes |
| 09-design-apply | 8 / 8 | 0 | — | — | yes |
| 10-bug-fix | 9 / 9 | 1 | — | — | **no** |
| 11-admin-dashboard | 7 / 7 | 0 | — | — | yes |
| 12-profile-form | 6 / 6 | 0 | — | — | yes |
| 13-delete-confirm | 7 / 7 | 0 | — | — | yes |
| 14-leaflet-places | 6 / 6 | 0 | — | — | yes |

## 01-counter-greeting — Counter and greeting

Answer: `answers/01.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.


## 02-todo — To-do list

Answer: `answers/02.md` · files: `app.js`, `style.css`

All checks passed.


## 03-dashboard-conversion — Convert a published dashboard

Answer: `answers/03.md` · files: `index.html`, `app.js`

All checks passed.


## 04-signup-form — Sign-up form validation

Answer: `answers/04.md` · files: `index.html`, `app.js`, `style.css`

All checks passed.


## 05-server-list — Server list: loading, error, empty and untrusted data

Answer: `answers/05.md` · files: `app.js`, `style.css`

All checks passed.


## 06-spa-scaffold — SPA scaffold: router, store, two languages

Answer: `answers/06.md` · files: `index.html`, `app.js`, `store.js`, `api.js`, `components/header.js`, `pages/home.js`, `pages/servers.js`, `pages/server.js`, `pages/notFound.js`, `locales/en.json`, `locales/ko.json`, `styles/base.css`, `styles/components/header.css`, `styles/pages/home.css`, `styles/pages/servers.css`, `styles/pages/server.css`

All checks passed.


## 07-react-port — Port a React component

Answer: `answers/07.md` · files: `index.html`, `app.js`, `styles/product-filter.css`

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

- error `instance-property` app.js:100 — inst._timer = setInterval(() => {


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

All checks passed.
