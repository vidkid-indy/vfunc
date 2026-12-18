# Core concepts

## Components

`vf.vfunc(options)` creates a component, with or without `new`.

```js
const box = vf.vfunc({
  tag: 'section',                         // root element, default 'div'
  state: { open: false },                 // state
  render: (s) => vf.html`<button type="button" data-action="toggle"
    aria-expanded="${s.open ? 'true' : 'false'}">Details</button>
    ${s.open ? vf.html`<p data-ref="body">More text</p>` : ''}`,
  methods: { close() { this.open = false; } },
  delegates: [{ selector: '[data-action="toggle"]', eventType: 'click',
                onEvent: (e) => { e.sender.open = !e.sender.open; } }]
});
box.mount('#app');
```

- **State**: `box.open` is `box.state.open`. Assigning it or calling `setState({…})` schedules a render; changes in the same tick render once.
- **Methods** are bound to the instance: call `box.close()`, or pass it around as a callback.
- **Elements**: `data-ref="body"` → `box.refs.body`, `id="save"` → `box.ids.save`. Only inside the component's root; find elements outside it with `vf.$('#id')`.

## Events

| Kind | Use for |
|---|---|
| `delegates: [{ selector, eventType, onEvent }]` | one listener on the root, matched with `closest(selector)` inside the root — one for every row of a list |
| `events: [{ id, eventType, onEvent }]` | directly on one element (scroll, focus) |

The event object is `{ sender, event, eventType, target, id, data }`. **Hang selectors on `data-action`, `data-ref` or `id` only.** Selectors on CSS classes break when the design changes.

## Existing HTML — `vf.attach`

Keep the publisher's HTML and add behaviour to it.

```js
// Without render: adopt the element as it is (markup, typed values and styles stay)
vf.attach('#search', {
  delegates: [{ selector: '[data-action="search"]', eventType: 'submit',
                onEvent: (e) => { e.event.preventDefault(); run(vf.form.values(e.sender.$node)); } }]
});

// With render: the element stays, render fills its inside (areas that change with data)
const results = vf.attach('#results', { state: { items: [] }, render: (s) => vf.html`…` });
```

## Safe HTML — `vf.html`

`vf.html` looks at **where** each value lands.

| Position | Handling |
|---|---|
| element content `<p>${x}</p>` | HTML-escaped; arrays joined; `vf.html` results inserted as markup |
| quoted attribute `title="${x}"` | escaped; `false`/`null` empty, but `aria-*`/`data-*` keep `"true"`/`"false"` |
| URL attribute `href`, `src`, `action` … | escaped + `vf.safeUrl` (`javascript:` refused) |
| inside a tag `<button ${x}>` | bare attribute names such as `disabled` only |
| `on*` attributes, `<script>`, unquoted attributes | **refused**: the value is dropped and reported (an error with `vf.config({ strict: true })`) |

- In ES5 code without template literals, `vf.tpl('<a href="{url}">{label}</a>', data)` gives the same protection.
- `vf.unsafeHtml(markup)` is for markup **you wrote** (icon SVG), with a comment explaining why it is safe.

## Lifecycle and third-party widgets

| Hook | When | Do |
|---|---|---|
| `onMount` | right after `mount()` / `vf.attach()` put it in the page (instances in `childs`: once, before their parent) | create charts and editors, load data, subscribe |
| `onUpdate` | after every render (without `render`, after every state change) | push the new state into widgets or adopted markup; set attributes again that you put on drawn elements from outside (such as `aria-current`) |
| `onDestroy` | in `destroy()`, after the instances in `childs` are destroyed | release widgets, timers, subscriptions |

Mark elements that must survive renders (a chart canvas) with `data-vf-keep="chart"`: the element is moved, not rebuilt. See [example 15](examples.md).

## Children and slots

`childs: [{ targetId: 'main', component: child }]` puts a child into the element with `id="main"`, and moves it back after every parent render so its state survives. Child instances get `onMount` when the parent enters the page and are destroyed with the parent. Instances you create and attach yourself, outside `childs`, are yours to `destroy()` in the parent's `onDestroy`.

## Reuse and composition

The same code as the demo on the [home page](index.md). All of it uses layer 1 (`vfunc.js`) only.

### Make one

The state, the drawing function (`render`) and the delegated events are in one object.

```js
const demo = vf.vfunc({
  state: { name: 'vfunc', count: 0 },
  render: (s) => vf.html`
    <label>Name
      <input id="demo-name" value="${s.name}" data-action="name">
    </label>
    <p>Hello, <strong>${s.name}</strong>!</p>
    <button type="button" data-action="add">+1</button> ${s.count} clicks`,
  delegates: [
    { selector: '[data-action="name"]', eventType: 'input',
      onEvent: (e) => { e.sender.name = e.target.value; } },
    { selector: '[data-action="add"]', eventType: 'click',
      onEvent: (e) => { e.sender.count++; } }
  ]
});
demo.mount('#demo');
```

### Wrap it in a function and make several

Wrap the code that makes it in a function and make as many as you like. Each instance keeps its own state. When you make several, use `name` instead of `id`, so the same `id` never appears twice.

```js
const greeter = (name) => vf.vfunc({
  state: { name: name, count: 0 },
  render: (s) => vf.html`
    <label>Name
      <input name="name" value="${s.name}" data-action="name">
    </label>
    <p>Hello, <strong>${s.name}</strong>!</p>
    <button type="button" data-action="add">+1</button> ${s.count} clicks`,
  delegates: [
    { selector: '[data-action="name"]', eventType: 'input',
      onEvent: (e) => { e.sender.name = e.target.value; } },
    { selector: '[data-action="add"]', eventType: 'click',
      onEvent: (e) => { e.sender.count++; } }
  ]
});

const demo1 = greeter('vfunc');
const demo2 = greeter('Vani');
demo1.mount('#demo1');
demo2.mount('#demo2');
```

### Share it as a module

Keep the function in `greeter.js` and `import` it. Copy `vfunc.esm.min.js` into a `lib/` folder. Modules need to be opened through a web server.

`greeter.js`

```js
import vf from './lib/vfunc.esm.min.js';

export function greeter(name) {
  return vf.vfunc({
    state: { name: name, count: 0 },
    render: (s) => vf.html`
      <label>Name
        <input name="name" value="${s.name}" data-action="name">
      </label>
      <p>Hello, <strong>${s.name}</strong>!</p>
      <button type="button" data-action="add">+1</button> ${s.count} clicks`,
    delegates: [
      { selector: '[data-action="name"]', eventType: 'input',
        onEvent: (e) => { e.sender.name = e.target.value; } },
      { selector: '[data-action="add"]', eventType: 'click',
        onEvent: (e) => { e.sender.count++; } }
    ]
  });
}
```

`app.js`

```js
import { greeter } from './greeter.js';

greeter('vfunc').mount('#demo1');
greeter('Vani').mount('#demo2');
```

`index.html`

```html
<meta charset="utf-8">
<div id="demo1"></div>
<div id="demo2"></div>
<script type="module" src="app.js"></script>
```

### Control child components

The outer component keeps the inner instances in variables and attaches them with `childs`. Drawing the outer one again moves the inner instances instead of making new ones, so typed values stay. Give each radio its own `id`, so the focus stays where it was after the redraw.

`panel.js`

```js
import vf from './lib/vfunc.esm.min.js';
import { greeter } from './greeter.js';

export function greeterPanel() {
  const greeter1 = greeter('vfunc');
  const greeter2 = greeter('Vani');

  return vf.vfunc({
    state: { layout: 'column' },
    render: (s) => vf.html`
      <label><input type="radio" id="layout-row" name="layout" value="row"
        data-action="layout" ${s.layout === 'row' ? 'checked' : ''}> Side by side</label>
      <label><input type="radio" id="layout-column" name="layout" value="column"
        data-action="layout" ${s.layout === 'column' ? 'checked' : ''}> Stacked</label>
      <div class="greeters" data-layout="${s.layout}">
        <div id="slot1"></div>
        <div id="slot2"></div>
      </div>`,
    childs: [
      { targetId: 'slot1', component: greeter1 },
      { targetId: 'slot2', component: greeter2 }
    ],
    delegates: [
      { selector: '[data-action="layout"]', eventType: 'change',
        onEvent: (e) => { e.sender.layout = e.target.value; } }
    ]
  });
}
```

`app.js`

```js
import { greeterPanel } from './panel.js';

greeterPanel().mount('#demo');
```

`style.css`

```css
.greeters { display: flex; flex-direction: column; gap: 1rem; }
.greeters[data-layout="row"] { flex-direction: row; }
```

## Forms

`vf.form.values(form)` reads every input with an id as `{ id: value }` (checkboxes as booleans). `vf.form.reset(form)` clears them. Never log form values; leave passwords out with `{ skipPassword: true }` when you show them.

## Common mistakes

- Building strings without `vf.html` in `render` → nothing is escaped.
- One component per list row → use one delegated listener.
- `setState` on every keystroke → store the value, render on submit.
- Rendering table rows without `tag: 'table'` → the `<tr>` elements disappear.
- Believing client routes protect anything → check permissions on the server.
