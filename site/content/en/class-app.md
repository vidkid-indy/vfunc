# App shell and metadata

The app shell `VApplication` and routes of layer 3 (`vfunc-class`), the metadata for editors, moving from the pilot, the sample project and the list of all classes. The screen templates are in [Form templates](class-forms.md).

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
- The shell has no hooks for its places as the templates do (`getHeaderLayout` is ignored). Put what goes in the header and footer there in `makeControls()`: `this.add(child, 'header')`, `this.add(child, 'footer')`.
- When you override `onDenied(ctx)`, call `super.onDenied(ctx)` too; without it the shell does not go to `deniedRoute`. On a screen that is not in the menu (`/denied`) the last chosen menu item stays the current one.
- Some props are read once, when the instance is made: `menu`, `routes`, `notFound`, `mode` and `base` of `VApplication`, `items` of `VToolbar`, `fields` and `values` of `VRecordForm`, `auth` of `VLoginForm`, the button functions of `VErrorForm`. Changing them later with `setState` does nothing: make a new instance or use a method (`setValues()`, `setDisabled()`).
- `canEnter(ctx)` is asked before a form is loaded (`true`, `false`, a path to go to, or a promise of one). **A client-side check is not access control.** Authorize on the server and keep the login in an HttpOnly cookie. The shell stores no login.
- `VNavTree` is a native list of links and buttons. One item is in the tab order and the arrow keys move between items.
- A `menu` item is `{ id, label, route?, disabled?, children? }`. `route` is a path of `routes`; the shell makes it a link (`router.href(route)`) for its `VNavTree`. It is not the `href` of a `VNavTree` you use yourself: a shell menu item with only `href` becomes a button, not a link.
- `mark: true` adds the vfunc mark (`vf.vsMark('class')` of layer 2) after the title, so the app says it is built on layer 3. The title is escaped as before. It is off by default; the app decides whether to show it.

## Metadata for editors

Every class has its name, props (type, editor, default), methods, events, hooks and places in `static meta`. It is shaped so a form editor can list the components and draw a property panel.

```js
vf.VClass.list({ category: 'input' });           // the metadata
const input = vf.VClass.create('VInput', { label: 'Name' });
input.toJSON();                                    // { name: 'VInput', props: { label: 'Name' }, regions: {} }
```

- In `vf.VClass.get('VButton').meta`, `props` is an object `{ propName: spec }`, while `methods`, `events`, `hooks` and `regions` are arrays (absent when a class has none). A property panel goes through `Object.keys(meta.props)` (`for…of` over it throws a `TypeError`).
- The registry has `register(Class)` (a name is never replaced), `get`, `list` and `create`. Your own class needs a `static meta` to be registered (prefix its name with `ext.`).
- `dist/vfunc-class.meta.json` has every class with summaries in Korean and English. `examples/gallery` draws its property panel and log from this data alone.
- The values of `toJSON()` are those of the state. Functions in them, such as the classes in the `routes` of `VApplication`, are dropped by `JSON.stringify` (`routes` becomes `{}`): keep their names yourself when you save a screen.
- Not in the metadata: static functions such as `VModal.open`, `VToast.notify` and `VClass.register`, and `getProp` / `setProp` / `setProps` of the boxes (`VBox`, `VVBox`, `VHBox`). `VExcelSheetjs` is in the registry but is a tool with nothing on the screen, so it has no `mount` or `toJSON`.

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
