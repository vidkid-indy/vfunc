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

Next: [V* controls and containers](class-controls.md), [Form templates](class-forms.md), [App shell and metadata](class-app.md).
