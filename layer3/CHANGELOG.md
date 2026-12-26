# Changelog — vfunc-class (layer 3)

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the package uses [Semantic Versioning](https://semver.org/). The changes of `vfunc` (layers 1 and 2) are in the changelog at the root of the repository.

## [Unreleased]

## [0.9.3] - 2026-12-26

### Fixed
- Development files no longer warn four times (`"params" is not in meta.props` and the like) when a control such as `VCard` is a route of `VApplication`: these are the props of the router. The warning came with 0.9.2. Other unknown props are still reported; the minified files never had it.

### Changed
- Documented (types, class list), after an independent build of the examples with 0.9.2 (Qwen3.8 Flash): `render` of `VListView` returns the inside of a row, not the `<li>`, and `value` of its `select` event is the key of the item (`itemKey`, else the position as a string).
- Documented (types, AI kit), after a build with Gemini Helium: `VClass.list()` gives the metadata objects, not names; `canEnter` of `VApplication` is asked for the paths of `routes`, and for other paths only when `notFound` is given (a path in neither loads nothing, so a path to refuse belongs in `routes`).
- Documented (types, AI kit, site): the values of `toJSON()` are those of the state, so functions in them (the classes in `routes`) are dropped by `JSON.stringify`.

## [0.9.2] - 2026-12-18

### Added
- Development files warn about a prop given to the constructor of a control that is not in its `meta.props`, as `setProp` / `setProps` already did, such as `new vf.VTable({ rows })` (it takes `data`). As with the warning about `onRowClick`, only a class with metadata of its own is checked; a subclass of your app is not. The vendor library `lib` of the third-party wrappers is accepted. The minified files carry no new message.

### Changed
- Documented (AI kit, site), after an independent build of the examples with 1.5.1 (Gemini 4 Hydrogen): the items of the `VApplication` menu take `route` (a path of `routes`), not `href`, which makes a button; `meta.props` is an object while `methods`, `events`, `hooks` and `regions` are arrays; `VTable` takes `data`, not the `rows` of `vsTable`.

## [0.9.1] - 2026-12-17

### Added
- Development files warn when a control gets a callback prop named after one of its events, such as `new vf.VGrid({ onRowClick })`: it is ignored, and the message names the `on('rowClick', fn)` to use. The minified files do not change.

### Fixed
- `VNavTree.setValue(id)` makes the item current and opens its groups, without an event. It did nothing but warn.
- `toJSON()` follows the setters of a control that are named after a prop: `setData` and `setColumns` of the grids, `setItems` of `VTree`, `VTransfer` and `VListView`, `setType` of the charts and the like. It returned the first values.
- With `vfunc` 1.5.1: `VGridAg` and `VGridTabulator` fire `page` and show a column `format`, and `VDashboardForm` with charts no longer reports a ResizeObserver error in WebKit when its columns change.

### Changed
- `dist/vfunc-full.*` holds `vfunc` 1.5.1 (it held 1.5.0). It still runs on `vfunc` 1.5.0 or newer.
- Documented (types, AI kit, site): the hook of a place returns one child, the detail of a master-detail form is loaded by your `onMasterRowClick` / `onMasterSelect`, `onReset()` is empty, hooks get plain arguments (`classes.md` now has their signatures), props that are read only once, the places of `VApplication`. Events are not props of a control (`grid.on('rowClick', fn)`, not `onRowClick`), and Korean texts need `vf.i18n.setup`. The summaries of the master-detail forms said the detail loads by itself.

## [0.9.0] - 2026-12-16

### Changed
- Needs `vfunc` 1.5.0 or newer (it was 1.3.0), and `dist/vfunc-full.*` holds `vfunc` 1.5.0.
- **Behaviour change, from `vfunc` 1.5.0:** methods of a control that do what the user can do now fire its event (`event: null`) when something changes, such as `select` of `VTabs` and the tab bars (`change`), `open` / `close` / `toggle` of `VAccordion`, `expand` / `collapse` of `VTree`, `next` / `prev` / `goTo` of `VCarousel` and `VStepper`, `moveAll` of `VTransfer` and `clearSelection` of the grids. `setValue` still fires nothing.
- Moving: a `change`, `toggle` or `select` handler that must react to the user only can return early when `event` is `null`; code that restores a view calls `setValue`.

## [0.8.2] - 2026-12-16

### Changed
- `dist/vfunc-full.*` holds `vfunc` 1.4.1 (it held 1.4.0).
- Documented (types, AI kit, site): `select(id)` of `VTabs`, `VTabBar`, `VHTabBar` and `VVTabBar` fires no `change` event, like `setValue`. The behaviour is the same as before.
- With `vfunc` 1.4.1, without a change here: `setValue(keys)` of `VGridAg` and `VGridTabulator` works (it threw), rows of `VGrid` take keyboard focus (Enter or Space fires `rowClick`), and `VTree` keeps the focus when it opens or closes.

## [0.8.1] - 2026-12-10

### Changed
- `dist/vfunc-full.*` holds `vfunc` 1.4.0 (it held 1.3.0): `delegates` hear `blur` and `focus`, and `mount()` on a `vf.attach` instance that is already in the page only warns. The classes of vfunc-class did not change, and it still runs on `vfunc` 1.3.0 or newer.

## [0.8.0] - 2026-11-29

The first release. Needs `vfunc` 1.3.0 or newer. Before 1.0.0 the public API may still change in a new minor version.

### Added
- `dist/vfunc-class.*` (needs `vfunc.js` and `vfunc-ui.js` first), `dist/vfunc-full.*` (layers 1 to 3 in one file) and `dist/vfunc-class.css`. `VClass` (a thin class on `vf.vfunc`; owned and borrowed children; `ready`; `VClass.extend` for ES5), `VControl`, a `V*` control for each of the 51 layer 2 components (`VButton`, `VInput`, `VTabs`, `VModal` …; `VGrid` and `VChart` in `vfunc-class-data.js`; each has `getProp / setProp / setProps`, `on / off`, `getValue / setValue` and the methods of the component; `VControl.define` makes one for your own function), the containers `VBox`, `VVBox`, `VHBox`, `VFrame`, `VSplitter`, `VContainer`, and the class registry with the metadata an editor reads (`VClass.register / get / list / create`, `layer3/catalog.json`). The tab classes (`VTabBar`, `VHTabBar`, `VVTabBar`, `VTab`, `VSideTab`: a panel per tab, the places are the tab ids), the layout templates (`VLayoutForm`, `VSingleBodyForm`, `VSearchBodyForm` with a search bar, `VMultiBodyForm` for master-detail, `VDashboardForm`, `VTabFrameForm`) and the shell: `VApplication` (header, sidebar menu, main area with a `vf.router`, `canEnter(ctx)` before a form is loaded, no login stored) and `VNavTree` (the menu as a tree of links with `aria-expanded` / `aria-current` and arrow keys). The messages are `layoutForm.*`, `splitter.label`, `app.toggleMenu` and `nav.label` (Korean in `vfunc-class.locale.ko.js`). `dist/vfunc-class.meta.json` lists every class with its summary (English and Korean), props, methods, events, hooks and places, for an editor; `classes.md` and `prompt-build-app.md` are the AI kit of layer 3, and the example `layer3/examples/admin-app/` shows the shell with a form per screen. ES modules: `import 'vfunc-class'`.
- `VModal.open(YourClass, props, { title, size })` opens a class of your own in a dialog and resolves with what it gives to `finish(value)`; `VToast.notify(message, variant)` shows a short message in one region for the whole app; `VApplication.onLoadError(err, ctx, target)` is called when a form cannot be loaded, and by default shows a message with a "Try again" button instead of the half-drawn form. `VFrame` and the boxes (`VBox`, `VVBox`, `VHBox`) have `getProp`, `setProp` and `setProps`. A class that defines a method named like one of the engine (`add`, `remove`, `refresh`, `search` …) now fails with a `TypeError` when it is made, in the production files too. `VFileInput` chooses one file or several: a button opens the file dialog, the area around it takes dropped files, `accept` / `maxSize` / `maxFiles` filter them, and `reject` tells why a file was not taken (the one control with no layer 2 function behind it; 1.5 KB gzip more in `vfunc-class.min.js`).
- Data file `vfunc-class-data.js`: `VTree` and `VTransfer`, and the forms that fill their body with a grid, a chart, a frame or a tree, with the names of the pilot: `VSearchGridForm`, `VSearchChartForm`, `VSearchFrameForm`, `VSearchGridGridForm`, `VSearchGridChartForm`, `VSearchChartGridForm`, `VSearchChartChartForm`, `VSearchGridFrameForm`, `VSearchChartFrameForm` and `VTreeMasterForm`. They are thin classes on `VSearchBodyForm` / `VMultiBodyForm` with the same hook names in every form (`getGridColumns`, `getMasterGridData`, `onDetailRowClick` …; `selectable` / `detailSelectable` give the grids check boxes or radios); the grid, chart or tree class of a place is `static Grid` / `Chart` / `Tree`, so a third-party class can take its place.
- Forms of the data file: `bodyTitle` and `body2Title` (a small label above a body) and the hooks `onGridSelect(rows, keys, event)`, `onMasterGridSelect` and `onDetailGridSelect` for rows chosen with `selectable`.
- `vfunc-class-thirdparty.js` (needs `vfunc-class.js`, the vendor library and its layer 2 adapter; no vendor inside): `VGridAg`, `VGridTabulator`, `VChartEcharts`, `VChartChartjs` (the props, methods and events of `VGrid` / `VChart`, so a form's `static Grid` / `Chart` can take them), `VEditorSun`, and `VExcelSheetjs` (`exportRows` / `importRows` of `.xlsx` on SheetJS; text that starts like a formula is written as text). Names are V + kind + vendor. `third-party.json` has suneditor 2.47.12 (MIT) and xlsx 0.18.5 (Apache-2.0). ES module: `vfunc-class/thirdparty`.
- `vf.VClass.version` is the version of vfunc-class (`vf.version` is the version of vfunc). A development file warns when the vfunc loaded is older than the one it needs.

- `VSectionForm`: a title and any number of sections one under the other (heading, buttons, body) for a long detail screen. Each section loads on its own, shows that it is busy, offers a retry when it fails, and ignores a late answer (`show(body, data)` gets the latest load only). `reload`, `section`, `addSection`, `removeSection`, `showSection`, `scrollToSection`; messages `sectionForm.*` (en, ko).

- `VRecordForm` (a form for one record from a list of fields), `VToolbar` (a row of buttons with start, center and end places and presets), `VErrorForm` (a screen that cannot be shown; `VApplication.ErrorForm`, `showError`, `onUnauthorized`).
- `vfunc-class-auth.js` (ES module `vfunc-class/auth`): `VLoginForm`, with the functions of the app for the server calls and an optional code step.
- `VTabFrameForm`: places above and below the tabs, `getTabPanels()`, `getTabContent(id)`, `refreshTab(id)`. `VDashboardForm`: `getKpiCards()`, `getWidgets()`, `refreshDashboard()`; one column on a phone. A search form with `static searchOptional` (as `VTreeMasterForm`) has no search bar without search fields.

- A `VToolbar` button that had the focus gets it back after its work (a dialog it opened would leave it nowhere). The error boxes of `VRecordForm` and `VLoginForm` have `data-ref="error"`. `VLoginForm` makes the code step only when `auth.verifyCode` is given.

- `VToolbar` items take `busy: false`: no busy look while the promise of `onClick` runs (for a button that opens a dialog); it still does not run twice.
- `VApplication` prop `mark` (default false): `true` shows the vfunc mark (`vf.vsMark('class')` of layer 2) after the title (D-062).
- `ai/{en,ko}/prompt-build-screen.md` (one screen on the right layout template) and `ai/{en,ko}/prompt-port-screen.md` (move an old screen: a pilot class, jQuery, JSP), next to `prompt-build-app.md`.

### Security
- `VLoginForm`: an answer that is not a user never counts as a sign-in. A second step (`{ next: 'code' }`) without `auth.verifyCode`, an unknown step, or an empty answer of `login` or `verifyCode` is a failure (with a development warning for the missing `verifyCode`). After a sign-in the code and what the second step needed are cleared.
- `rootAttrs()` sends `href`, `src`, `action`, `formaction` and `poster` through `vf.safeUrl` and never sets `srcdoc`; `VExcelSheetjs.importRows` drops headers named `__proto__`, `constructor` or `prototype`.
