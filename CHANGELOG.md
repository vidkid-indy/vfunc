# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed
- Documented (AI kit, site), after an independent build of the examples with 1.5.2 (Hy4 Flash): texts passed to a `vf*` input stay as they were at creation when the locale changes (only `vfChipsInput` was named); a refresh drops attributes set from outside on drawn elements; the one-file builds hold no Korean texts; the global plugin files are `.min.js` only and work with the development `vfunc.js`. After a build with Gemini 4 Hydrogen: `data` of a component callback is always an object, with its keys for the inputs and `vfGrid`; `info` of the update plugin's `onAvailable` is `{ current, latest, policy }`. After a build with Qwen3.8 Flash: `render` of `vsListView` / `vfListView` returns the inside of a row and the selected value is the item's key, else its position; `check(true)` of the update plugin joins a check that is running, and only the `prompt` policy calls `onAvailable`. After a build with Gemini Helium: the Tailwind example says that `@theme` goes in the page's `<style type="text/tailwindcss">`, since the browser build does not compile a linked `.css` file.
- Website: the prompt that tests all examples records the browser of each measurement, and asks which model ran when the settings file and the system prompt differ. The evaluation history has the Iceman Contributor Free, Hy4 Flash, Gemini 4 Hydrogen, Qwen3.8 Flash (a local model), Gemini Helium and Qwen4 35B A3B Balanced (a local model) runs with 1.5.2.

## [1.5.2] - 2026-12-18

### Fixed
- `onError` is called with the instance as `this`, as `render`, methods and the other hooks are. Before, `this` was the internal options object, so `this.setState(...)` inside `onError` threw, the engine swallowed that error, and a component whose render had thrown stayed empty. Calling the instance by its variable (`app.setState(...)`) worked before and still works.

### Added
- Website: the evaluation history collects the reports of the prompt that tests every example (`site/data/example-runs/`) and compares them in three tables (by run, by example, issues found), with filters for the LLM, agent, reasoning effort, vfunc version, where the model runs, scope and issue severity. The build checks each report. The two earlier DeepSeek runs were converted from their per-example results.

### Changed
- Website: the prompt that tests all examples has the AI fill in the run information it can find out (agent version, model in the settings, operating system), with where it found each value, and ask the user once to check it. New optional items: where the model runs (cloud or local, runtime and quantization), operating system and hardware; the report has `llm.hosting`, `llm.runtime` and `environment.hardware`. The prompt also says that every text file is UTF-8 without a BOM with LF line endings, and how to read and write it so (Windows PowerShell 5.1 does not by default).

## [1.5.1] - 2026-12-17

### Fixed
- `vfGridAg` and `vfGridTabulator` call `onPage` when the user changes the page, as `vfGrid` and the types already said (`event` is `null`). `setPage()`, `setData()`, a sort and the first draw stay quiet. An app that already passed `onPage` to an adapter now gets the calls.
- `vfGridAg` and `vfGridTabulator` show a column with `format: 'number' | 'date' | 'datetime'` for the locale, as `vfGrid` does, and follow a locale change.
- `vfChart` measures a size change on the next frame. In WebKit a dashboard whose columns changed reported "ResizeObserver loop completed with undelivered notifications".

### Changed
- Documentation, after the 30 notes of an independent build of the 31 examples with 1.5.0 (DeepSeek V4.1 Flash 1214, 2026-12-17), each compared with the source and in three engines: a locale given in `messages` counts as loaded (`load` is not called for it), `opts` are DOM properties, brand colors need their dark values, an official component makes a new root when it draws itself again, how the grids differ in choosing rows, `lib` may be an empty object. The READMEs of examples 05 and 10 said that `childs` are not destroyed and get no `onMount`; they are and they do.
- Documentation: the Korean locale files only add texts; `vf.i18n.setup` with `locale: 'ko'` switches to them.
- Example 18: `brand.css` has its dark values for `data-theme="dark"` too.

### Added
- Website: the examples page starts with a prompt that tests all 31 examples with an AI (versions, links, example list and CDN tags filled in by the build) and a guide to what to write down for a test: LLM name and version, reasoning effort, agent name and version. The prompt fixes the names (date, model, effort, agent, vfunc version) and the format of the two reports, so that the results of several tests can be collected. The same text is at `ai/<lang>/prompt-test-examples.md` of the site.
- Website: the evaluation history has the results of the independent builds with 1.4.0 and 1.5.0, apart from the 14-task evaluation.
- Website: the Vani Prompt Builder (`projects/PromptBuilder`), a page that assembles a prompt for an AI coding tool from the chosen app, platform, architecture and layout, in Korean and English. It is in the top navigation, on the vani family page, on the AI page and in the AI section of the home page.

## [1.5.0] - 2026-12-16

### Changed
- **Behaviour change — action methods call the callbacks.** A method that does what the user can do now calls the same callback as the user's action, with `event: null`, when something changed: `vfTabs.select` (`onChange`), `vfAccordion` `open` / `close` / `toggle` (`onToggle`), `vfTree` `expand` / `collapse` / `toggle` (`onToggle`), `vfCarousel` `next` / `prev` / `goTo` and `vfStepper` `next` / `prev` / `goTo` (`onChange`), `vfTransfer.moveAll` (`onChange`), and `clearSelection` of `vfGrid`, `vfGridAg` and `vfGridTabulator` (`onSelect`, once, and only if something was selected). `setValue` and the other `set…` methods stay quiet, as do the methods with no matching action on screen (`expandAll`, `collapseAll`, `checkAll`, `uncheckAll`) and the autoplay of `vfCarousel`. `vfModal`, `vfPopover`, `vfChipsInput`, `vfSearchInput` and `vfPasswordInput` already did this. To keep a call quiet, use `setValue` (`vfTabs`, `vfAccordion`, `vfCarousel`, `vfStepper`, `vfTransfer`, grids).
- Moving from 1.4: a handler that calls one of these methods for the same change now runs again, and code that used such a method to restore or sync a view now triggers the handler. Use `setValue` for those calls, or return early when `event` is `null`.

## [1.4.1] - 2026-12-16

### Changed
- Website home (both languages): the hero and the AI section say why the structure is kept to one (`state`, `render`, `delegates`) and that some evaluation tasks did not pass; a new section "Who it is for"; each layer card says when to use it; the first question of the FAQ asks whether code an AI wrote can be used as it is. READMEs say the same.
- AI kit (`llms.txt`, `llms.ko.txt`) and `vfunc.d.ts`: notes found by an independent implementation of the 31 examples from the documentation alone (DeepSeek V4.1 Flash, 2026-12-16): `vf.form.reset` sets a `<select>` to its `user-default` option index, `onUpdate` does not run after the first render, `mount()` returns a Promise, methods are not on `this` during the first `render`, the router does not move focus on the first route, `i18n` `persist` also stores the resolved first locale, `vf.ext.update.check()` resolves after `onError`; and notes on `vfModal`, `vfGrid`, `vfTree` and `vfChipsInput`.
- Third-party integration prompt (both languages) and page: the factory may be called as `vfKindVendor(vf, props)` or `vfKindVendor(props)`, and `lib` may be an empty object in the contract test; there are five official adapters, not four.
- Examples page: the table lists layer 3 too, and every layer 1 example has its description (README lead paragraphs; the builder reads them better).
- The grid contract (`layer2/adapters/_contract`) now checks `getValue` and `setValue(keys)`.
- Documented: `select(id)` of `vfTabs` changes the tab without calling `onChange`, like `setValue`.
- LLM evaluation set (repository only), Claude Sonnet 5 on 2026-12-16, one run each, no manual scores: the unreleased kit passed 13 of 14 tasks in English and 10 of 14 in Korean, the 1.4.1 kit 11 of 14 and 12 of 14 (2026-12-10: 10 and 8). The kit gained a line on message keys built at run time (partly tuned to a task of the set). The check of task 14 read only the first tooltip; it now looks at all of them.

### Fixed
- `vfGridAg` and `vfGridTabulator` have `setValue(keys)`, which the shared `VfGridMethods` type already listed (`VGridAg` and `VGridTabulator` of vfunc-class get it too). As in `vfGrid` it does not call `onSelect`; it also works before `mount()`.
- `vfGrid` with `onRowClick`: keyboard users could not reach the rows. Each row is now a tab stop with a focus outline, and Enter or Space on it calls `onRowClick`.
- `vfTree`: opening or closing with ArrowLeft/ArrowRight, the toggle, `expand`, `collapse` or `toggle` lost the focus. It stays on the item, or goes to the parent when the focused item gets hidden.

Two other reports of the same trial did not reproduce and nothing changed in the code: `setState()`/`refresh()` on an open `vfModal` keeps the dialog on screen, and a click on the icon of a sort header sorts (the delegate receives the button; only the native `event.target` is the icon). The AI kit notes that said otherwise are corrected.

## [1.4.0] - 2026-12-10

### Changed
- `delegates` hear `blur` and `focus`: these two events do not bubble, so the root now listens for them in the capture phase. A delegate for them never ran before for an element inside the root.
- `mount()` on a `vf.attach` instance whose element is already in the page does nothing but warn (before, it moved the element of the page into the new parent). Moving an adopted element is now plain DOM: `parent.appendChild(inst.$node)`.
- AI kit and API page: say that `router.current()` returns the route context `{ path, params, query, route }`, not a path string.
- Website home (both languages): the AI section comes right after the hero, with a text to paste, links to the kit files and the date and kit version of the evaluation results; a quick start with `vf.attach`; the pinned CDN tag before `npm i`; the vfunc mark section is a summary and its HTML and CSS are on the design page.
- Website home: the demo has tabs that make two components from one function (reuse) share it as a module (`greeter.js` imported by `app.js`) and control two of them from an outer component (`childs`). The guide has the same code.
- Website: the top menu shows the layer of `vfunc`, `vfunc-ui` and `vfunc-class` with a small mark after the name (L1 green, L2 yellow, L3 red) and a bar between them.
- Website: a new page "Evaluation history" with every run; the table moved there from the AI page.
- LLM evaluation set (repository only): a run with the 1.3.0 kit and Claude Sonnet 5 on 2026-12-07 passed 11 of 14 tasks in English (13 before) and 8 of 14 in Korean (10 before). It ran through the Claude Code CLI instead of subagents.
- Website footer, READMEs and FAQ: a short "AS IS, without warranty" note that points to sections 7 and 8 of the LICENSE.

### Fixed
- AI kit: `llms.txt`, `llms.ko.txt`, `AGENTS.template.md` and `DESIGN.template.md` (both languages) said "vfunc.js 1.0" and the `llms` files called the SRI value in their script tag the one of 1.2.0; they now say 1.x and name the version of the URL. The value itself was already right.

## [1.3.0] - 2026-11-29

### Added
- Layer 2: `vf.vsMark(layer, options?)` (Tier S), the vfunc mark: a small link `<a class="vf-mark" data-layer="ui">vfunc ui</a>` that names the highest layer an app is built on (`'core'`, `'ui'`, `'class'`), for beside its title. The label is a product name; the tooltip is the message `mark.builtWith` (en and ko). Optional; `options.href` goes through `vf.safeUrl` (D-062).
- Layer 3 is released as an npm package of its own, `vfunc-class`, with its own version and changelog (`layer3/CHANGELOG.md`). It needs this version of `vfunc` or newer; its files are not in the package `vfunc`.
- Layer 2: `vsAlert` with neither a title nor a message is `hidden` (no empty coloured bar).
- `vsTree` / `vfTree` (a WAI-ARIA tree: select, open and close, roving tabindex, arrow keys, Home, End) and `vsTransfer` / `vfTransfer` (two lists of checkboxes with move buttons; the second list is the value) in `vfunc-ui-data.js` (layer 2), with the messages `tree.label` and `transfer.*` (en and ko).
- `vfEditorSun` (layer 2 adapter, `vfunc-editor-sun.js`, SunEditor 2.x not bundled): the new editor contract G-3 (`value` as HTML, `onChange`, `setValue` without an event, `getValue`, `focus`, `setReadonly`, `lib`, `options`), with `editor.contract.js` for contributed editor adapters and the message `editor.label`. The value is HTML typed by the user: clean it on the server.
- `vsTabs` / `vfTabs` (layer 2): `orientation: 'vertical'` puts the tabs in a column (`aria-orientation`, up and down arrow keys), and `panels: false` draws the tab list only, for a container that shows its own content. Both are optional; the markup and keys of existing tabs do not change.

- `vfGrid` / `VGrid`: a column can say `format: 'number' | 'date' | 'datetime'` to show its value for the locale (`render` wins).
- `vsTree` / `vfTree` / `VTree`: `checkable: true` is the multi-select tree with check boxes of the WAI-ARIA pattern (`aria-checked` true, false or mixed on each item, `aria-multiselectable` on the tree; a click, Space or Enter checks). With `cascade` (the default) a parent shows what is below it (all, some, none) and checking it checks everything below it, except disabled items; `cascade: false` makes every item independent. `checked` / `setChecked(ids)` (a parent id stands for the items below it), `getChecked()`, `checkAll()`, `uncheckAll()` and the `onCheck` / `check` event with every checked id. In a checkable tree `getValue()` is the checked ids and the items are not "selected".
- `vfTransfer` / `VTransfer`: `allButtons: true` adds two buttons that move every item of a list; `moveAll(to)` does it from code.
- `vfPasswordInput` / `VPasswordInput`: `onInput` / the `input` event at every keystroke.
- `vfEditorSun` / `VEditorSun`: `getText()` and `isEmpty()`.

### Changed
- `vsMark` is in the core file `vfunc-ui.min.js`, an exception to the rule that new components go into optional files, approved for this one small function (D-062). The budget stays 25 KB gzip.
- Size budget of `vfunc-ui.min.js`: 25 KB gzip (was 24 KB). The extra kilobyte is for fixes and accessibility only; new components go into optional files such as `vfunc-ui-data.js`, not the core file (`CONTRIBUTING.md`).
- Docs: `vfunc-ui.js` contains the list plugin, so `vf.vfListView` is already keyed; load `plugins/list.min.js` only for lists you build yourself.

### Security
- `vfGridTabulator` (and `VGridTabulator`): a column `label` reached Tabulator as HTML, also when it was made with `vf.html`, because Tabulator writes a title as markup. A label that comes from user data could run a script on a page without a strict CSP. The title and the "no rows" text are escaped now. Versions 1.0.0 to 1.2.0 of the adapter have this problem (advisory GHSA-jvq4-c854-9fwr); 1.2.1 has the same fix for the 1.2 line.
- Layer 2 no longer copies a `__proto__` key of the props (props read from JSON could swap the prototype of a component's state; nothing global was affected).
- Docs and the sample name SunEditor 2.47.12 (versions up to 2.47.10 have a cleaning bypass, CVE-2026-59167) and SheetJS 0.20.3 (a slow regular expression in older versions, CVE-2024-22363, fixed in 0.20.2). Neither library is part of vfunc: check the version you load.

## [1.2.1] - 2026-11-13

### Security
- `vfGridTabulator`: a column `label` reached Tabulator as HTML, also when it was made with `vf.html`, because Tabulator writes a title as markup. A label that comes from user data could run a script on a page without a strict Content Security Policy. The title and the "no rows" text are escaped now. Versions 1.0.0 to 1.2.0 of the adapter have this problem: update, or escape the labels yourself with `vf.esc`.

## [1.2.0] - 2026-09-27

### Changed
- `vf.vfListView` keeps its rows by key with the list plugin (`vf.ext.list`, bundled in `vfunc-ui`): `setItems` draws only new or changed items and moves the rest, and selecting (click, keys, `setValue`) changes `aria-selected` and `tabindex` without drawing the list again. Give a changed item a new object; a `render` that takes the index draws a row again when its position changes.
- **Markup:** the options of `vfListView` no longer have `id="<id>-option-<n>"` or `data-index` (they would change with the position); find an option by `data-value`. The static `vsListView` markup is unchanged.
- `vf.ext.list` shorter warning texts.

## [1.1.0] - 2026-09-27

### Added
- Official plugin `vf.ext.list` (`dist/plugins/list.min.js` → global `vfList`, `vfunc/plugins/list` for ES modules): a keyed list for long lists where a few rows change often. `create(container, { key, render, items })` → `set(items)` keeps the element of every unchanged item, draws only new or changed items, moves rows to a new order and removes missing ones; `refresh(key?)`, `items()`, `element(key)`, `destroy()`. Rows carry `data-vf-key`. Works in IE11. In the benchmark, updating, swapping, removing and appending rows stay within 1.5 times hand-written DOM code in Chromium, Firefox and WebKit (drawn with render: up to 37 times).
- Performance benchmark (repository only, `layer1/bench`): the operations of js-framework-benchmark for vfunc (naive, recommended, with vfList) and hand-written DOM code in Chromium, Firefox and WebKit; the latest table is on the website FAQ.

### Changed
- `vf.html` builds large lists much faster (1000 rows: about 28 ms → 1.4 ms in Chromium on a 2016 laptop) with the same output: it remembers the context of every interpolation of a template literal and reuses it when all values are primitives (strings, numbers, booleans, null), and it no longer scans again markup made by `vf.html` that ends in element text, such as a list of rows. Anything else still takes the full scan; tests compare both paths with hostile values.
- `vf.esc` returns text with nothing to escape as it is, and a render empties its element in one step.
- The legacy build may reference `WeakMap` (IE11 has it); `vf.html` uses it only when it exists.

## [1.0.1] - 2026-09-27

Documentation and AI kit only; the engine and the components are unchanged.

### Fixed
- `llms.ko.txt` now carries the same code examples (attach, router with `ctx.params` / `ctx.query`, store, i18n with `vf.i18n.subscribe` and `vf.fmt.currency(n, 'KRW')`) and the full token list as `llms.txt`. An evaluation run showed Korean answers guessing token names, adding raw fallback values and inventing router fields because these were missing. A test now keeps both files' code blocks, `vf.*` names and token names the same.
- The `vf.vfConfirm` examples (`llms.txt` in both languages, `components.md` from the catalog, the gallery) create the dialog, await `open()` and `destroy()` it; the one-line form left an instance behind on every click. `llms.txt` lists it as a common mistake.
- Common mistake and SPA prompt (both languages): on a locale change, refresh the current page as well as the header.
- Website FAQ: the built-in `vfGrid` pages long data; virtual scrolling comes from the grid adapters (the FAQ said it would come with the grid).

### Changed
- LLM evaluation set (repository only): a regression run with the 1.0.0 kit in English and Korean, manual scores for the 1.0.0 runs and the stage 2 runs, and a manual score column in `results.md` and on the website. The rubric of task 11 names `setData` and `setPage`, as its reference answer does.

## [1.0.0] - 2026-09-26

The first stable release: the engine (layer 1) and the components (layer 2) in one package. The sections below list everything since the start, including the changes made during the release candidates.

### Added
- Repository foundation: license (Apache-2.0), NOTICE, contribution and security policies, agent rules (`CLAUDE.md`, `AGENTS.md`).
- `layer1/src/vfunc.js`: the engine `vf.vfunc` (callable without `new`) and helpers `vf.$`, `vf.$$`, `vf.el`, `vf.node`, `vf.frag`, `vf.idMap`, `vf.form.values`, `vf.form.reset`, `vf.esc`, `vf.nl2br`, `vf.safeUrl`, `vf.version`.
- Unit tests for the engine, helpers and security rules (`npm test`).
- `vf.html` tagged template with context-aware escaping (text, quoted attributes, URL attributes; refuses event handler attributes, `srcdoc`, unquoted values, `<script>`/`<style>` content), `vf.tpl` for ES5 code, `vf.unsafeHtml`, `vf.SafeHtml`.
- `vf.attach` to adopt or replace markup that is already in the page.
- Lifecycle options `onMount`, `onUpdate`, `onDestroy`; instance `refs` (`data-ref`); `data-vf-keep` to keep elements across refreshes; focus and caret restore after a refresh.
- `vf.router` (hash and history modes, params, query, wildcard, link interception, focus after navigation; only same-origin app paths).
- `vf.store` with batched subscriptions.
- `vf.i18n` (`setup`, `set`, `locale`, `add`, `subscribe`, `apply`), `vf.t` with placeholders and plurals, `vf.fmt` (`number`, `currency`, `date`, `relative`).
- `vf.use` and `vf.ext` for extensions; `vf.config({ strict, strictRender })`.
- Official `vf` members are read-only.
- Distributed files in `dist/`: `vfunc.js` and `vfunc.min.js` for `<script>` (they join `window.vf` without replacing existing members), `vfunc.esm.js` and `vfunc.esm.min.js` for ES modules, each with a source map. The version is stamped in the banner and in `vf.version`.
- Type declarations: `types/vfunc.d.ts` (the public API boundary) and `types/global.d.ts` (the global `vf` of the `<script>` build).
- `THIRD_PARTY_LICENSES.txt` and the third-party section of `NOTICE`, generated from `third-party.json`.
- `llms.txt` (English) and `llms.ko.txt` (Korean) drafts for AI code generation.
- Minified files do not contain development warnings. Security checks work the same in every build; the minified files report a blocked value with one short message.
- `vf.config({ strictRender })` warns only in the development builds.
- `dist/vfunc.legacy.min.js` for IE11 and Edge IE mode: the same engine transpiled to ES5, with a small Promise polyfill written for this project (installed only when `window.Promise` is missing).
- `layer1/test/browser.html`: a browser test page for the built files, including manual runs in Edge IE mode.
- `css/vfunc.tokens.css`: optional design tokens (`--vf-*`) with light and dark themes; the token names are public API. The default skin meets WCAG AA contrast for its main pairs.
- Official plugin `vf.ext.update` (`dist/plugins/update.min.js` → global `vfUpdate`, `vfunc/plugins/update` for ES modules): reads `version.json` and replaces the page on the next navigation, on the user's confirmation, or at once. Works in IE11.
- Official plugin `vf.ext.shortcut` (`dist/plugins/shortcut.min.js` → global `vfShortcut`, `vfunc/plugins/shortcut` for ES modules): keyboard shortcuts such as `mod+k` (⌘ on Apple devices, Ctrl elsewhere), ignored while typing in inputs and during IME composition, the newest shortcut of a combo wins, `list()` for your own help screen. Works in IE11.
- 21 runnable examples in `layer1/examples/` (hello to cache-update), each checked in Chromium, Firefox and WebKit by `npm run test:examples`. Sample 14 is a published dashboard converted with the AI prompt, with its conversion record.
- Starter template `layer1/starter/`: router, store, i18n, tokens, update plugin, `design/`, `AGENTS.md`, `tools/release.mjs` (version-folder releases, copy only) and `deploy/` cache header examples for Apache, Nginx, IIS, Tomcat, Netlify and GitHub Pages.
- Website (`site/`, built by `npm run site`): Korean and English pages generated from Markdown by a small dependency-free converter, with vfunc islands for the theme switch, copy buttons, search, navigation and a live demo. Getting started, compare, guides, API reference, examples, AI prompts with copy buttons, FAQ with limits, licenses (from `third-party.json`) and privacy. A GitHub Pages workflow (manual, actions pinned to commit SHAs), issue templates and a code of conduct.
- AI prompt kit in English and Korean (`layer1/ai/en`, `layer1/ai/ko`, and `ai/` in the npm package): `AGENTS.template.md`, prompts for converting published HTML, scaffolding, migrating from React/Vue, adding features, debugging and deployment, anti-patterns, a `DESIGN.md` template and four design prompts. `llms-full.txt` is generated from `llms.txt`, the English website pages and the type declarations.
- Continuous integration: unit tests, build check, `npm audit`, browser tests in Chromium, Firefox and WebKit, and a gitleaks scan of the whole history. A test keeps every CDN example on the package version and the SRI of the committed files.
- Browser support table in the README and the FAQ.
- npm releases are published from GitHub Actions with trusted publishing (no stored token) and provenance, after the maintainer approves the run.
- LLM evaluation set in the repository (`layer1/ai/eval`, not in the npm package): ten tasks in English and Korean, one paste-ready bundle per task (kit + task + inputs), extraction of saved answers, and a grader that runs each task's checks, a console check and static rule checks in Chromium, Firefox and WebKit. Results are published on the website (Working with AI).
- Layer 2, `vfunc-ui`: components without classes on the public API of layer 1. `vs*` functions return markup (SafeHtml), `vf*` functions return instances whose callbacks receive `{ sender, event, data }`. Input, display, navigation and overlay components (focus trap and return, Escape, scroll lock, menu keyboard), `vsTable` and `vsSparkline` in `dist/vfunc-ui.js`; `vfGrid`, `vsChart` and `vfChart` in the data file `dist/vfunc-ui-data.js`; built-in English texts and `dist/vfunc-ui.locale.ko.js`; `css/vfunc-ui.css` on the tokens (and `vfunc-ui.legacy.css`); IE11 builds; `dist/vfunc-all.*` with the engine, the core and the data file; types `types/vfunc-ui.d.ts` and `types/vfunc-ui-data.d.ts`; npm entry points `vfunc/ui`, `vfunc/ui/data`, `vfunc/ui/locale/ko`.
- Instances in the slots of `vf*` components stay alive: a vfunc instance given as a tab's, accordion item's, slide's, popover's or modal's content joins the component's `childs` (keeps its state across re-renders, is destroyed with it). The slots of `vs*` functions take markup only (`VsSlot`); the `vf*` slots are typed `VfSlot`.
- Official adapters `vfGridAg` (AG Grid Community), `vfGridTabulator`, `vfChartChartjs` and `vfChartEcharts` (`dist/vfunc-<kind>-<vendor>.*`, `vfunc/adapters/*`): the same props and methods as the built-in grid and chart; the vendor library is not bundled. Adapter template, contract suites for node and the browser, and the CSP setups for AG Grid (a nonce with its noStyle build, or `style-src 'unsafe-inline'` on a static page).
- Layer 2 examples in `layer2/examples/` (dashboard, settings form, landing, IE11 dashboard, your own components, gallery, Leaflet at three levels), checked in Chromium, Firefox and WebKit.
- Layer 2 AI kit in the same `ai/en` and `ai/ko` folders: `components.md` (generated from the catalog and the type declarations), prompts for replacing hand-written UI with components and for bringing in a third-party library. `llms.txt` has a layer 2 section and `llms-full.txt` includes the component list. `llms.txt` also names four mistakes found by the layer 2 evaluation (mounting an attached instance, class targets for `vf.attach`, joined `vf.html` lists in `innerHTML`, color fallbacks in JS).
- LLM evaluation set: four layer 2 tasks (admin dashboard, profile form, delete with a confirmation, Leaflet wrapper); a task with `"layer": 2` gets the layer 2 files and `components.md`. The static check no longer reads a `${…}` expression in a selector template as a class. Website pages for the components and third-party integration.
- `layer1/starter/tools/design-check.mjs`: checks raw colors outside the tokens, JS selectors on classes, `vf.unsafeHtml` without a reason, and WCAG AA contrast of the token pairs in light and dark.

### Fixed
- AI kit, after two independent runs of the HTML conversion prompt (sample 14): the prompt now allows the state attributes it asks for; `llms.txt` and the API page explain `vf.attach` options, `events` without `id`, keeping the original element with `replaceRoot`, `store.set` merging, importing a copied ESM file, that `false` becomes an empty attribute value in `vf.html`, and not to add properties to instances.
- The README described the planned API of the first draft; it now shows the release candidate, installation with SRI, the files in the package and supported browsers.
- Delegated events and router link interception did nothing in browsers without `Element.closest` (IE11). The engine now falls back to `msMatchesSelector` without patching `Element.prototype`.

### Changed (since 1.0.0-rc.7)
Needed by the layer 2 components (grid, chart, overlays, adapters), which live inside other components and bring their own messages.
- Instances in `childs` get `onMount` once, before their parent, when the parent is put in the page by `mount()` or `vf.attach()`; a refresh does not call it again. `destroy()` destroys the instances in `childs` first. Before, children got neither, and had to be mounted and destroyed by hand.
- `vf.i18n.add(locale, messages, { defaults: true })` adds built-in defaults below the app's messages: the app's messages win whatever the order they are added in, and a locale that has only defaults still calls `load(locale)`. Lookup order: current locale (app, defaults), then the fallback locale (app, defaults), then the key.
- Docs and AI kit: `ids` and `refs` hold elements inside the root only; `vf.i18n.set` returns a Promise and subscribers are the place to re-render; what `persist` stores.

### Changed (since 1.0.0-rc.6)
- AI kit only (no engine change), after the evaluation set showed two mistakes in every run: `llms.txt`, `AGENTS.template.md` and `prompt-html-to-vfunc.md` (both languages) now say that CSS in a page written from scratch uses only `var(--vf-*)` tokens, and that `render` is attached to the smallest element whose content changes, not to a panel with static text or controls.

### Changed (since 1.0.0-rc.5)
Found by the first run of the evaluation set (`layer1/ai/eval`), where each of these made a model's otherwise reasonable code fail.
- `setState` also takes a function `(state) => patch`, like `vf.store`'s `set` (it was ignored without a warning). Any other value that is not an object warns in the development build.
- `destroy()` of a `vf.attach` component keeps the target element in the page: listeners are released and only what `render` / `innerHTML` drew is removed, so the element can be attached again. With `replaceRoot: true` the component's own root is removed as before.
- After a refresh, focus and caret also return to an element without `id`, `data-ref` or `name`: the same `data-action` at the same position.
- A component without `render` (for example published markup adopted with `vf.attach`) now gets `onUpdate` after each state change, once per tick; nothing is drawn again. Before, a state change on such a component did nothing.
- `vf.t('nav.home')` finds a whole dotted key (`{ "nav.home": "…" }`) as well as the nested path (`{ "nav": { "home": "…" } }`); the whole key wins.

### Changed (since 1.0.0-rc.4)
- `vf.attach` with `render` (or `innerHTML`) keeps the target element as the root and renders only its inside, parsed as content of the element's own tag. Its attributes, listeners and `aria-live` role stay across refreshes. `replaceRoot` now defaults to `false` for `vf.attach` as for `vf.vfunc`; pass `replaceRoot: true` for the previous behaviour. The development build warns when `render` returns the target element itself.
- In quoted `aria-*` and `data-*` attributes, `vf.html` and `vf.tpl` write booleans as `"true"` / `"false"` (`aria-selected="${on}"`). Other attributes still drop `false`.

### Changed (compared with the pilot engine)
- State, methods and element ids are exposed through property accessors instead of a `Proxy`, so the engine can run on IE11 after transpiling.
- Configuration (`tag`, `opts`, `events`, …) is no longer exposed as instance properties.
- Event objects: `id` is the id of the bound element and `target` is added.
- `opts` and `vf.el` refuse `innerHTML`/`outerHTML`/`srcdoc` and string `on*` handlers, and pass URL properties through `vf.safeUrl`.
- `setState` ignores `__proto__`, `constructor` and `prototype`.
- `mount` accepts a selector.
- `vf.nl2br` returns `SafeHtml` instead of a string.

### Fixed (compared with the pilot engine)
- Slots (`childs` with `targetId`) in components without state were appended to the root.
- Listeners of elements replaced by a refresh were kept until `destroy()`.
- `form.reset` cleared only text and password inputs.

### Removed (compared with the pilot engine)
- `_vfnode`, `escapeAttr`, and the `window.vf.com` side effect.
