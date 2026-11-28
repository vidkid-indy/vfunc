# Class apps (layer 3)

Layer 3 (`vfunc-class`) is a set of classes on top of the engine and layer 2. You write one class per screen and put controls, containers, templates and the app shell together into an app. Use it where it helps; plain HTML with layers 1 and 2 stays fine. Layer 3 is the npm package `vfunc-class`, with its own version; it needs vfunc 1.3.0 or newer. It is not released yet (planned as vfunc-class 0.8.0), so for now load `layer3/dist/vfunc-class.js` from the repository.

## Loading

{{class-install}}

All the files and their order are below. `vfunc-ui*` and `vfunc-editor-sun*` are in the package `vfunc`, `vfunc-class*` in the package `vfunc-class`.

```html
<link rel="stylesheet" href="css/vfunc.tokens.css">
<link rel="stylesheet" href="css/vfunc-ui.css">
<link rel="stylesheet" href="css/vfunc-class.css">

<script src="dist/vfunc.min.js"></script>
<script src="dist/vfunc-ui.min.js"></script>
<script src="dist/vfunc-class.min.js"></script>
<!-- when you need VGrid, VChart, VTree, VTransfer or the forms with a grid, chart or tree -->
<script src="dist/vfunc-ui-data.min.js"></script>
<script src="dist/vfunc-class-data.min.js"></script>
<!-- third-party wrappers (VGridAg, VChartEcharts, VEditorSun, VExcelSheetjs …): the vendor library, its layer 2 adapter, then this file -->
<script src="https://cdn.jsdelivr.net/npm/suneditor@2.47.12/dist/suneditor.min.js" integrity="sha384-rtrBf5yTqCNsP2AdLoRVQYBZCwqwX5VF8dfITzV98wTXGGJ9cxv7h/6Plq8dsmB+" crossorigin="anonymous"></script>
<script src="dist/vfunc-editor-sun.min.js"></script>
<script src="dist/vfunc-class-thirdparty.min.js"></script>
<!-- the sign-in screen VLoginForm -->
<script src="dist/vfunc-class-auth.min.js"></script>
<!-- built-in Korean texts -->
<script src="dist/vfunc-class.locale.ko.js"></script>
```

- For the three layers in one file use `dist/vfunc-full.min.js` (the data files stay separate). With ES modules, `import 'vfunc-class'` (and `'vfunc-class/data'`, `'vfunc-class/thirdparty'`).
- The third-party file has no vendor library in it (rule 23): load the library (a CDN `<script>` with an exact version, SRI and `crossorigin`) and the layer 2 adapter file (`vfunc-grid-ag.js`, `vfunc-grid-tabulator.js`, `vfunc-chart-echarts.js`, `vfunc-chart-chartjs.js`, `vfunc-editor-sun.js`), or pass the library to the control as `lib`. SheetJS (`VExcelSheetjs`) needs no adapter. The wrappers take the place of `VGrid` / `VChart` with the same props, methods and events (a form's `static Grid` / `Chart`).
- IE11 uses `vfunc-class.legacy.min.js` and `vfunc-class.legacy.css`, or `vfunc-full.legacy.min.js`. The source has no `class` keyword, so you can subclass in ES5 too (`VClass.extend`).
- A missing file before it gives an error that says which one.
- The paths above show the file names only; on npm they are split between the packages `vfunc` and `vfunc-class`. Straight from the repository they are `layer1/css/vfunc.tokens.css`, `layer2/dist/vfunc-ui.css`, `layer3/dist/vfunc-class.css` and the JS files in `layer1/dist/`, `layer2/dist/`, `layer3/dist/` (`projects/SimpleFrontend01/index.html` is an example).
- The Korean file only **registers** the texts. To use them set the locale before you make the app, `await vf.i18n.set('ko')`; otherwise `Search`, `Reset` and the rest stay in English.

## A first class

```js
class Hello extends vf.VClass {
  template(state) {
    return vf.html`<h2>Hello ${state.name}</h2><div data-ref="body" data-vf-keep="body"></div>`;
  }
  makeControls() {
    const save = new vf.VButton({ label: 'Save', variant: 'primary' });
    save.on('click', () => this.setState({ name: 'saved' }));
    this.add(save, 'body');
  }
}
new Hello({ name: 'vfunc' }).mount('#app');
```

- `props` become the state (functions are left out). `template(state)` builds markup with `vf.html`.
- `this.slot('body')` makes a place for children (an element with `data-ref` and `data-vf-keep`). The place and what is in it survive a redraw.
- Delegate events with `delegates() { return { 'click save': 'onSave' }; }`: it matches `[data-action="save"]`, never a class.

## Lifecycle and children

The hooks run in order: `onInit` → first draw (`template`) → `makeControls` → `makeLayout` → `refreshControls` → `ready`. A hook may return a promise; one that throws goes to `onError` and `ready` rejects. `mount(parent)` waits for `ready`.

- `add(child, place)` **owns** the child: it is destroyed with the parent.
- `add(child, place, { keep: true })` **borrows** it: when the parent goes, the child is only taken out of the page and stays alive, so you can `mount` it elsewhere.
- A child can be a `VClass`, a `vf.vfunc` instance or a DOM node (a node is always borrowed).
- `listen(document, 'keydown', fn)` adds a listener outside the root; `destroy()` removes it.
- An `onInit` that returns a promise does not hold back the first draw: `template(state)` runs at once with the state it has, so write it to cope with data that is not there yet (the state is merged when the promise settles, and the root draws again).
- **Names you must not use for your own methods**: `add`, `remove`, `slot`, `area`, `children`, `place`, `listen`, `mount`, `destroy`, `setState`, `refresh`, `search`, `rootTag`, `rootAttrs`. The engine and the templates call them; a class that defines one fails at once with a `TypeError` when it is made (in the production `.min.js` too). Name yours `addPost`, `removeRows` …

## The V* controls

Each layer 2 component has a `V*` control (`vsInput` → `VInput`, `vfTabs` → `VTabs`, `vfModal` → `VModal` …), all with one shape.

```js
const date = new vf.VDatePicker({ label: 'Due', value: '2026-11-12' });
date.on('change', (e) => console.log(e.data.value));   // the handler gets { sender, event, data }
date.setProps({ min: '2026-01-01' });                  // draws again
date.setValue('2026-12-01');                           // fires no event
```

- `VFrame` and the boxes (`VBox`, `VVBox`, `VHBox`), which are not controls, also take `getProp` / `setProp` / `setProps`. Your own class (`VClass`) uses `setState`.
- **Choosing files:** `VFileInput` (the one control with no layer 2 function behind it) opens the file dialog with a button and also takes files dropped on the area around it. `accept` (`".xlsx,image/*"`), `maxSize` (bytes), `maxFiles` and `multiple` filter what is taken; a refused file is told by the `reject` event and an error text. `getValue()` is an array of `File`s; reading or sending them is the app's job: `file.on('change', (e) => upload(e.data.files))`.
- `getProp` / `setProp` / `setProps`, `on` / `off`, `getValue` / `setValue`, and the methods of the component (`open()`, `next()` …).
- A prop or event the class does not list is reported by development builds.
- Overlays (`VModal`, `VDrawer`, `VConfirm`, `VToast`) put themselves in `document.body` when they open. A call before `ready` returns a promise.
- To put a class of your own in a dialog, `VModal.open(YourClass, props, { title, size })`. The class closes it by calling the `finish(value)` it gets in its props, and the promise ends with that value (`undefined` when the dialog was just closed). For a short message, `VToast.notify('Saved', 'success')` uses one message region for the whole app (plain text).
- To wrap a layer 2 style function of your own the same way, use `vf.VControl.define({ meta, tier })`.

## Containers and tabs

- `VVBox` / `VHBox` (both extend `VBox`) lay children out in a column or a row (`gap`, `align`, `justify`, `wrap`, `fill`). `VFrame` is an area with a title; `VSplitter` is two areas with a bar that moves by drag or arrow keys.
- `VContainer.load(Form or name, props)` destroys the form that is in and puts the new one in.
- Several tab classes are easy to mix up. `VTabBar` (`VHTabBar` / `VVTabBar`) is **only the bar**: you switch the panels yourself. `VTab` has the bar **and the panels**, and `VSideTab` is a `VTab` with the bar at the side. `VTabs` is the control around layer 2 `vfTabs`, and `VTabFrameForm` is the screen template with tabs (`static Tab` may be `VSideTab`).
- `VTab` is a tab bar above one panel per tab. The places are the tab ids: `tab.add(child, 'profile')`. Children of hidden tabs stay alive. With the bar at the side it is `VSideTab`.

## Layout templates

A template is a screen of places (title, search, body, second body, buttons, footer). A subclass makes its controls in `makeControls()` and returns them from the hooks of the places (`getBodyLayout()` …). The layout (`makeLayout()`) is sealed; overriding it gives a development warning.

```js
class Customers extends vf.VSearchBodyForm {
  makeControls() {
    this.name = new vf.VInput({ label: 'Name' });
    this.table = new vf.VTable({ columns: [{ key: 'name', label: 'Name' }], data: [] });
  }
  getSearchFields() { return this.name; }
  getBodyLayout() { return this.table; }
  refreshControls() {                       // at the start and on every Search or Enter
    return fetch('/api/customers?q=' + encodeURIComponent(this.name.getValue()))
      .then((r) => r.json()).then((rows) => this.table.setProps({ data: rows }));
  }
}
```

- `VSingleBodyForm` (one body), `VSearchBodyForm` (a search bar with Search and Reset, `onSearch()`), `VMultiBodyForm` (master-detail, `masterSelected(item)`), `VDashboardForm` (a grid of cards), `VTabFrameForm` (a panel per tab), `VSectionForm` (sections one under the other, below).
- `VTabFrameForm` has `bodyInfo` and `bodyInfoButtons` above the tabs and the global buttons below, and calls `getTabContent(id)` when a tab is first shown (`refreshTab(id)` makes it again). `VDashboardForm` can be filled by `getKpiCards()` (props of `VStatCard`) and `getWidgets()` (`{ title, body, span }`), again with `refreshDashboard()`. `VTreeMasterForm` has no search bar when there are no search fields.
- The hooks of the places do not use promises. Do asynchronous preparation in `makeControls()`.
- The forms of the data file (`VSearchGridForm` …) have `bodyTitle` and `body2Title` (a small label above a body), and a hook when rows are chosen with check boxes or radios (`selectable`): `onGridSelect(rows, keys, event)`, `onMasterGridSelect`, `onDetailGridSelect`. A column of a grid can say `format: 'number' | 'date' | 'datetime'` to show its value for the locale.
- The data forms are named `VSearch<Master><Detail>Form`. The first word is the **master** (the first body under the search bar), the second the **detail** (the second body, which shows what was chosen in the master). For a master-detail screen use this table, or `VMultiBodyForm` (two bodies you fill yourself).

  | Bodies | Master → detail | Class |
  |---|---|---|
  | one | grid / chart / frame | `VSearchGridForm` / `VSearchChartForm` / `VSearchFrameForm` |
  | two | grid → grid | `VSearchGridGridForm` |
  | two | grid → chart | `VSearchGridChartForm` |
  | two | chart → grid | `VSearchChartGridForm` |
  | two | chart → chart | `VSearchChartChartForm` |
  | two | grid → frame | `VSearchGridFrameForm` |
  | two | chart → frame | `VSearchChartFrameForm` |
  | tree + detail | tree → detail | `VTreeMasterForm` |

### A detail screen of many sections

A screen that goes on with "heading + body (table, grid, chart)", like the detail of a member, is a `VSectionForm`. `getSections()` returns the sections.

```js
class MemberDetail extends vf.VSectionForm {
  getSections() {
    return [
      { id: 'basic', title: 'Basic', body: new vf.VDescriptions({ columns: 2 }),
        load: () => api.member(this.state.memberId),
        show: (view, member) => view.setProps({ items: toItems(member) }) },
      { id: 'career', title: 'Career', buttons: new vf.VButton({ label: 'Add' }),
        body: new vf.VGrid({ columns: CAREER, height: 240 }),      // vfunc-class-data.js
        load: () => api.careers(this.state.memberId),
        show: (grid, rows) => grid.setData(rows) },
      { id: 'memo', title: 'Memo', body: new vf.VTextarea({ label: 'Memo' }) }
    ];
  }
}
const detail = new MemberDetail({ title: 'Member', memberId: 7 });
detail.mount('#app');
// another member was chosen: detail.setState({ memberId: 8 }); detail.reload();
```

- A section is `{ id, title, body, buttons, load, show, visible }`; apart from `id` and `body` use what you need. An `id` starts with a letter and has letters, digits, `_` and `-`.
- Every section loads on its own: it shows that it is busy, and a failure stays in that section with a button to try again. `ready` does not wait for the loads, so the screen is there at once.
- `show(body, data)` gets the result of the **latest** load of the section only, so a late answer cannot overwrite a newer one when the subject changes quickly. If you change the body inside `load` yourself, there is no such protection.
- Methods: `reload(id?)`, `section(id)` (the body), `addSection(spec)`, `removeSection(id)`, `showSection(id, visible)`, `scrollToSection(id)`. A failure also comes to `onSectionError(id, err)`.
- It scrolls with the page. In a pane with a height of its own (the second body of a `VMultiBodyForm`, for example) it scrolls inside the pane.
- If you override `refreshControls()`, call `reload()` yourself.

### Record form, toolbar, error screen, sign-in

**`VRecordForm`** — a form that adds or changes one record, made from a list of fields.

```js
class MemberEdit extends vf.VRecordForm {
  getFields() {
    return [
      { key: 'name', label: 'Name', required: true },
      { key: 'age', label: 'Age', type: 'number' },
      { key: 'role', label: 'Role', type: 'select', options: ROLES }
    ];
  }
  save(values) { return api.saveMember(values); }
}
const result = await vf.VModal.open(MemberEdit, { values: member }, { title: 'Edit member' });
```

- Types: `text`, `email`, `number`, `tel`, `url`, `date`, `password`, `textarea`, `select`, `radio`, `checkbox`, `switch`. For anything else (an editor, a tree, a transfer list) give `control`, an instance with `getValue` / `setValue`. `validate(value, values)` returns a sentence when something is wrong.
- When `save` fails the form stays. The `fields` of the error ({ key: sentence }) go to the fields, its `userMessage` to the top; no other text of the server is shown. The checks on the screen are a convenience: check again on the server.
- Methods: `submit()`, `getValues()`, `setValues()`, `field(key)`, `showErrors()`. Two columns with `columns: 2` and `span: 2` on a field.

**`VToolbar`** — a row of buttons with start, center and end places. It stands anywhere and is not tied to a grid.

```js
this.bar = new vf.VToolbar({ items: [
  { key: 'add', preset: 'add', onClick: () => this.addRow() },
  { key: 'del', preset: 'remove', confirm: true, disabled: true, onClick: () => this.removeRows() },
  { key: 'down', preset: 'excelDownload', align: 'end', onClick: () => this.download() },
  { key: 'up', preset: 'excelUpload', align: 'end', onClick: (file) => this.upload(file) }
] });
this.bar.setDisabled('del', chosen.length === 0);
```

- A preset (`add`, `remove`, `save`, `refresh`, `excelDownload`, `excelUpload`) gives a label and a look only. An upload button opens the file dialog and hands the file to `onClick`; reading it is the app's work.
- While `onClick` returns an unsettled promise the button is busy. A button that needs no busy look, one that opens a dialog for example, takes `busy: false` (it still does not run twice). `confirm` (true or a sentence) asks first.

**`VErrorForm`** — for when the screen itself cannot be shown (not allowed, not found, server or network failure).

- When `VApplication` cannot load a form it shows its `static ErrorForm` (default `VErrorForm`). Give a subclass its own `static ErrorForm` to change it for the whole app. Call `app.showError(err, { retry })` yourself; the address stays.
- Send a 401 to the login in `onUnauthorized(ctx, err)` and return `true`.
- Do not use it for a failed save or for one part of a screen: what was typed would be lost.

**`VLoginForm`** (`vfunc-class-auth.js`, ES module `vfunc-class/auth`) — the sign-in screen. The app gives the functions that talk to its server.

```js
new vf.VLoginForm({
  auth: {
    login: ({ userId, password }) => api.login(userId, password),   // the user, or { next: 'code' }
    verifyCode: ({ userId, code }) => api.verify(userId, code),
    forgotPassword: () => showForgot()
  },
  onSignedIn: (user) => start(user)
}).mount('#app');
```

- Optional: `register`, `sendCode`, `providers` with `providerLogin`, and the place `extra` (links to the terms …).
- The password is not stored and is cleared after a failure. The default failure text does not say whether the id exists. Keep the session in an HttpOnly cookie; locking and limits belong to the server.
- Make the screens for a new account or a new password with `VRecordForm`.

## The app shell and routes

```js
class Admin extends vf.VApplication {
  canEnter(ctx) { return ctx.path !== '/admin'; }   // only a convenience for the screen
}
new Admin({
  title: 'Admin',
  menu: [{ id: 'home', label: 'Home', route: '/' }, { id: 'customers', label: 'Customers', route: '/customers' }],
  routes: { '/': Dashboard, '/customers': Customers, '/customers/:id': CustomerView },
  notFound: Missing,
  deniedRoute: '/denied'
}).mount('#app');
```

- A header, a sidebar menu (`VNavTree`), the main area (`VContainer`) and a footer. The menu button closes the sidebar. On a narrow screen (48rem or less) the menu starts closed, opens over the main area, and closes again when a link is followed. A form gets `{ params, query, path, route }` as props.
- When a form cannot be loaded (its `makeControls` is rejected, a 403 of the server …) the shell shows a message with a "Try again" button instead of the half-drawn form. Override `onLoadError(err, ctx, target)` to do something else (send a 401 to the login page, for example).
- To let the app use the whole screen with only the main area scrolling, give `html, body, #app { block-size: 100%; }`. Without it the layouts are drawn at the height of their content.
- Do not define methods named `add`, `remove`, `slot`, `area`, `children`, `place`, `listen`, `mount`, `destroy`, `setState`, `refresh`, `search`, `rootTag` or `rootAttrs` in a class. The engine calls them, so making the class fails at once with a `TypeError` (in the development and the production file). Use other names such as `addPost`, `removeRow`.
- The router is `vf.router`, in hash mode by default. Keep one shell on a page.
- `canEnter(ctx)` is asked before a form is loaded (`true`, `false`, a path to go to, or a promise of one). **A client-side check is not access control.** Authorize on the server and keep the login in an HttpOnly cookie. The shell stores no login.
- `VNavTree` is a native list of links and buttons. One item is in the tab order and the arrow keys move between items.

## Metadata for editors

Every class has its name, props (type, editor, default), methods, events, hooks and places in `static meta`. It is shaped so a form editor can list the components and draw a property panel.

```js
vf.VClass.list({ category: 'input' });           // the metadata
const input = vf.VClass.create('VInput', { label: 'Name' });
input.toJSON();                                    // { name: 'VInput', props: { label: 'Name' }, regions: {} }
```

- The registry has `register(Class)` (a name is never replaced), `get`, `list` and `create`. Your own class needs a `static meta` to be registered (prefix its name with `ext.`).
- `dist/vfunc-class.meta.json` has every class with summaries in Korean and English. `examples/gallery` draws its property panel and log from this data alone.

## Moving from the pilot

What changes when you move a pilot `VClass` family.

| Pilot | Now |
|---|---|
| `new VClass($pnodeOrId, options)` | `new VClass(props)`; the parent through `mount(parent)` |
| `getTemplate()` string | `template(state)` → `vf.html` |
| `events() { 'click .sel': 'm' }` | `delegates() { 'click save': 'onSave' }` (matches `data-action`) |
| `onInit` → `onRender` → `makeControls` → `makeLayout` → `refreshControls` | `onInit` → first draw → `makeControls` → `makeLayout` → `refreshControls` |
| `initPromise` | `ready` |
| `registerChild(child)` | `add(child, place)` owns, `{ keep: true }` borrows |
| `setTheme()`, `setStyle()` | gone: tokens and `data-*` |
| `localStorage` login | gone: the `canEnter` hook and a check on the server |
| `VVBox`, `VHBox` | the same (both extend `VBox`) |
| `VTab`, `VHTabBar`, `VVTabBar` | `VTab`, `VHTabBar`, `VVTabBar` (the bars extend `VTabBar`), and `VSideTab` for a bar at the side |
| 15 `VLayoutForm` classes | 16 with the same names: 6 in the core (`VLayoutForm`, `VSingleBodyForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`) and, in the data file, `VSearch{Grid,Chart,Frame}Form`, `VSearch{Grid,Chart}{Grid,Chart,Frame}Form` and `VTreeMasterForm`; the grid, chart or tree class of a place is `static Grid` / `Chart` / `Tree` |
| `VDataTable`, `VConfirmDialog`, `VToast` | `VGrid`, `VConfirm`, `VToast` (the layer 2 name without `vs` / `vf`) |
| `VValueControl`, `VOverlayControl`, `VDataControl` | gone: `VControl` and layer 2 do the work |
| three catalogs (`class-catalog.js` …) | one `static meta` (`catalog.json` is the source) |

## The sample project

`projects/SimpleFrontend01` is a complete admin site on layer 3: every screen of the pilot, written anew. It runs from the repository root (`python -m http.server 8080`, then `/projects/SimpleFrontend01/`) with a mock server in the page (SQLite compiled to WebAssembly) and no network: its third-party code is in `vendor/` with the licenses. All calls to the server go through one file, `js/api/client.js`, and `js/api/routes.js` lists them with their method and path; a back end that answers those paths can replace the mock server (`?mode=http`). Its README has the table from the pilot screens to the layer 3 classes. Its pair, `projects/SimpleBackend01` (Spring Boot, MyBatis, an embedded H2 database by default), answers all 67 calls, serves the front end from the same origin and keeps the cookie session, the default-deny call table, the CSRF guard and the server-side HTML cleaning described in its README; the 49 browser tests of the front end pass against the mock server and against this one.

## All classes

{{classes}}

Every prop, method, event and place is in `ai/en/classes.md` (for AI, generated) and `dist/vfunc-class.meta.json`. The examples are in `layer3/examples` (`admin-app`, `gallery`) on the [examples](examples.md) page.
