# Form templates

The layout templates of layer 3 (`vfunc-class`): screen frames such as a search line with a grid, the record form, toolbar, error screen and sign-in. The controls are in [V* controls and containers](class-controls.md).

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
    return fetch('/api/customers?q=' + encodeURIComponent(this.name.getValue() || ''))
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

Showing in the detail what was chosen in the master is **not automatic**: the click hooks are empty, so connect them like this.

```js
class Orders extends vf.VSearchGridGridForm {
  getSearchFields() {                                  // one child: wrap several in a VHBox
    this.name = new vf.VInput({ label: 'Name' });
    this.status = new vf.VSelect({ label: 'State', value: '', options: STATES });
    const box = new vf.VHBox({ gap: 'sm' });
    box.add(this.name);
    box.add(this.status);
    return box;
  }
  getMasterGridColumns() { return ORDER_COLUMNS; }
  getMasterGridData() { return api.orders(this.name.getValue(), this.status.getValue()); }
  getDetailGridColumns() { return LINE_COLUMNS; }
  getDetailGridData() { return this.master ? api.lines(this.master.id) : []; }
  onMasterRowClick(row) { this.masterSelected(row); }   // keeps it as this.master
  onMasterSelect() { return this.refreshDetailGrid(); }
  onReset() {                                          // empty by default: what the Reset button does
    this.name.setValue('');
    this.status.setValue('');
    return this.search();
  }
}
```

- The hook of a place (`getSearchFields()`, `getBodyLayout()` …) returns **one** child. An array gives a `TypeError`.
- Hooks are not the events of `on()`. They get their values one by one, not `{ sender, event, data }`: `onMasterRowClick(row, index, event)`, `onMasterSelect(item)`, `onTabSelect(id, index)`. The signatures are in `ai/en/classes.md`.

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
