# V* controls and containers

The `V*` controls of layer 3 (`vfunc-class`, wrappers of the layer 2 components), containers and tabs. How to load it and the basics of a class are in [Class apps](class.md).

## The V* controls

Each layer 2 component has a `V*` control, except the vfunc mark `vsMark`, which the `mark` prop of the shell stands for (`vsInput` → `VInput`, `vfTabs` → `VTabs`, `vfModal` → `VModal` …), all with one shape.

```js
const date = new vf.VDatePicker({ label: 'Due', value: '2026-11-12' });
date.on('change', (e) => console.log(e.data.value));   // the handler gets { sender, event, data }
date.setProps({ min: '2026-01-01' });                  // draws again
date.setValue('2026-12-01');                           // fires no event; select(id) of VTabs fires change
```

- `VFrame` and the boxes (`VBox`, `VVBox`, `VHBox`), which are not controls, also take `getProp` / `setProp` / `setProps`. Your own class (`VClass`) uses `setState`.
- **Choosing files:** `VFileInput` (the one control with no layer 2 function behind it) opens the file dialog with a button and also takes files dropped on the area around it. `accept` (`".xlsx,image/*"`), `maxSize` (bytes), `maxFiles` and `multiple` filter what is taken; a refused file is told by the `reject` event and an error text. `getValue()` is an array of `File`s; reading or sending them is the app's job: `file.on('change', (e) => upload(e.data.files))`.
- `getProp` / `setProp` / `setProps`, `on` / `off`, `getValue` / `setValue`, and the methods of the component (`open()`, `next()` …).
- `setProps` and `setValue` draw on the next tick. To read the value right after, use `getValue()`, not the DOM.
- Development builds report a prop the class does not list when it is given to the constructor or to `setProp` / `setProps`, and an unknown event given to `on`. The constructor of a subclass of your app (one without a `meta` of its own) is not checked.
- A prop may be named differently from the layer 2 function it wraps. `VTable` takes its rows as `data`, as `VGrid` does, not as the `rows` of `vsTable`: `new vf.VTable({ columns, data })`. Given `rows`, it draws an empty table and the development file warns. The exact names are in `ai/en/classes.md`.
- Events are not given as props: `new vf.VGrid({ onRowClick })`, as in layer 2, is ignored, and the development file warns about it. Use `grid.on('rowClick', fn)`.
- Overlays (`VModal`, `VDrawer`, `VConfirm`, `VToast`) put themselves in `document.body` when they open. A call before `ready` returns a promise.
- To put a class of your own in a dialog, `VModal.open(YourClass, props, { title, size })`. The class closes it by calling the `finish(value)` it gets in its props, and the promise ends with that value (`undefined` when the dialog was just closed). For a short message, `VToast.notify('Saved', 'success')` uses one message region for the whole app (plain text).
- To wrap a layer 2 style function of your own the same way, use `vf.VControl.define({ meta, tier })`.

## Containers and tabs

- `VVBox` / `VHBox` (both extend `VBox`) lay children out in a column or a row (`gap`, `align`, `justify`, `wrap`, `fill`). `VFrame` is an area with a title; `VSplitter` is two areas with a bar that moves by drag or arrow keys.
- `VContainer.load(Form or name, props)` destroys the form that is in and puts the new one in.
- Several tab classes are easy to mix up. `VTabBar` (`VHTabBar` / `VVTabBar`) is **only the bar**: you switch the panels yourself. `VTab` has the bar **and the panels**, and `VSideTab` is a `VTab` with the bar at the side. `VTabs` is the control around layer 2 `vfTabs`, and `VTabFrameForm` is the screen template with tabs (`static Tab` may be `VSideTab`).
- `VTab` is a tab bar above one panel per tab. The places are the tab ids: `tab.add(child, 'profile')`. Children of hidden tabs stay alive. With the bar at the side it is `VSideTab`.
