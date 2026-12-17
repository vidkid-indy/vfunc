// SPDX-License-Identifier: Apache-2.0
//
// The grid contract (G-1): props columns, data, pageSize, selectable, height, onRowClick, onSelect,
// onSort, options, lib; methods setData, getData, setColumns, getSelection, clearSelection,
// getValue, setValue (the selected keys), setPage, refresh, destroy; `.instance`. setData updates without creating a new vendor object.
// The caller gives `actions` that press the UI (sort by a column, select a row, click a row), so the
// same suite runs for vfGrid and for adapters (vfGridAg, vfGridTabulator).

import { baseContract, assertEvent } from './base.contract.js';

export const GRID_METHODS = ['setData', 'getData', 'setColumns', 'getSelection', 'clearSelection', 'getValue', 'setValue', 'setPage', 'refresh', 'destroy'];

export const SAMPLE_ROWS = [
  { id: 'a', name: 'Ada', age: 36 },
  { id: 'b', name: 'Grace', age: 45 },
  { id: 'c', name: 'Linus', age: 28 }
];
export const SAMPLE_COLUMNS = [{ key: 'name', label: 'Name', sortable: true }, { key: 'age', label: 'Age', sortable: true, align: 'end' }];

/**
 * @param {Object} o - baseContract options (props default to the sample), plus:
 * @param {{sort: function(Object, string): (void|Promise), selectRow: function(Object, string): (void|Promise),
 *   clickRow: function(Object, string): (void|Promise), page: function(Object, number): (void|Promise)}} o.actions
 *   - press the UI of an instance (page: the user goes to that 1-based page)
 * @param {function(Object): string[]} o.visibleKeys - the row keys shown now, in order
 * @param {boolean} [o.refreshOnLocale] - the instance needs refresh() to show a new locale (the built-in grid; vendors follow it by themselves)
 * @param {function(Object, string, string, number): string} [o.cellText] - the text of a cell: (instance, row key, column key, column index)
 */
export function gridContract(o) {
  const props = o.props || { columns: SAMPLE_COLUMNS, data: SAMPLE_ROWS, pageSize: 10, selectable: 'multiple' };
  const { name, factory, test, assert, window } = o;
  // Some vendors build or redraw asynchronously: wait for a returned promise, then a moment.
  const flush = (value) => Promise.resolve(value).then(() => new Promise((resolve) => setTimeout(resolve, o.wait || 0)));
  baseContract(Object.assign({}, o, { props: props }));

  test(name + ' · grid: every contract method is there', () => {
    const inst = factory(props);
    for (const m of GRID_METHODS) assert.equal(typeof inst[m], 'function', m);
    inst.destroy();
  });

  test(name + ' · grid: setData / getData, and the vendor object is kept', async () => {
    const inst = factory(props);
    await inst.mount(window.document.body);
    await flush();
    const vendor = inst.instance;
    await flush(inst.setData(SAMPLE_ROWS.slice(0, 2)));
    assert.deepEqual(inst.getData().map((r) => r.id), ['a', 'b']);
    assert.deepEqual(o.visibleKeys(inst), ['a', 'b']);
    assert.equal(inst.instance, vendor, 'setData does not create a new vendor object');
    inst.destroy();
  });

  test(name + ' · grid: onSort, onSelect and onRowClick get { sender, event, data }', async () => {
    const calls = { sort: [], select: [], row: [] };
    const inst = factory(Object.assign({}, props, {
      onSort: (e) => calls.sort.push(e),
      onSelect: (e) => calls.select.push(e),
      onRowClick: (e) => calls.row.push(e)
    }));
    await inst.mount(window.document.body);
    await flush();
    await o.actions.sort(inst, 'age');
    await flush();
    assertEvent(assert, calls.sort[0], inst, ['key', 'dir']);
    assert.equal(calls.sort[0].data.key, 'age');
    assert.deepEqual(o.visibleKeys(inst), ['c', 'a', 'b'], 'sorted by age');
    await o.actions.selectRow(inst, 'b');
    await flush();
    assertEvent(assert, calls.select[0], inst, ['keys', 'rows']);
    assert.deepEqual(inst.getSelection().map((r) => r.id), ['b']);
    await flush(inst.clearSelection());
    assert.deepEqual(inst.getSelection(), []);
    await o.actions.clickRow(inst, 'a');
    await flush();
    // Some vendors also report the row click of the selection above: look at the last one.
    const last = calls.row[calls.row.length - 1];
    assertEvent(assert, last, inst, ['row']);
    assert.equal(last.data.row.id, 'a');
    inst.destroy();
  });

  test(name + ' · grid: setValue(keys) selects rows by key and does not report onSelect', async () => {
    const select = [];
    const inst = factory(Object.assign({}, props, { onSelect: (e) => select.push(e) }));
    await inst.mount(window.document.body);
    await flush();
    const picked = () => inst.getSelection().map((r) => r.id).sort();
    await flush(inst.setValue(['a', 'c']));
    assert.deepEqual(picked(), ['a', 'c']);
    assert.deepEqual(inst.getValue().slice().sort(), ['a', 'c']);
    await flush(inst.setValue(['b']));
    assert.deepEqual(picked(), ['b'], 'setValue replaces the selection');
    await flush(inst.setValue([]));
    assert.deepEqual(picked(), []);
    assert.equal(select.length, 0, 'code changes are not reported');
    // clearSelection() is an action, like unchecking everything: reported once, only if it changed.
    await flush(inst.clearSelection());
    assert.equal(select.length, 0, 'nothing was selected');
    await flush(inst.setValue(['a']));
    await flush(inst.clearSelection());
    assert.deepEqual(picked(), []);
    assert.deepEqual(select.map((e) => e.data.keys), [[]], 'clearSelection reports the empty selection once');
    inst.destroy();
  });

  test(name + ' · grid: setValue before mount and right after setData', async () => {
    const inst = factory(props);
    inst.setValue(['b']);
    await inst.mount(window.document.body);
    await flush();
    assert.deepEqual(inst.getValue(), ['b']);
    assert.deepEqual(inst.getSelection().map((r) => r.id), ['b']);
    inst.setData(SAMPLE_ROWS.slice(0, 2));
    await flush(inst.setValue(['a']));
    assert.deepEqual(inst.getSelection().map((r) => r.id), ['a']);
    inst.destroy();
  });

  test(name + ' · grid: setValue in single selection keeps one row', async () => {
    const inst = factory(Object.assign({}, props, { selectable: 'single' }));
    await inst.mount(window.document.body);
    await flush();
    await flush(inst.setValue(['c']));
    assert.deepEqual(inst.getSelection().map((r) => r.id), ['c']);
    await flush(inst.setValue(['a']));
    assert.deepEqual(inst.getSelection().map((r) => r.id), ['a']);
    inst.destroy();
  });

  test(name + ' · grid: setPage and setColumns', async () => {
    const rows = [];
    for (let i = 0; i < 25; i++) rows.push({ id: 'r' + i, name: 'Row ' + i, age: i });
    const inst = factory(Object.assign({}, props, { data: rows, pageSize: 10 }));
    await inst.mount(window.document.body);
    await flush();
    await flush(inst.setPage(3));
    assert.deepEqual(o.visibleKeys(inst), ['r20', 'r21', 'r22', 'r23', 'r24']);
    await flush(inst.setColumns([{ key: 'name', label: 'Name' }]));
    assert.deepEqual(o.visibleKeys(inst), ['r20', 'r21', 'r22', 'r23', 'r24'], 'columns change, the page stays');
    inst.destroy();
  });

  test(name + ' · grid: onPage reports the page the user chose, and only that', async () => {
    const rows = [];
    for (let i = 0; i < 25; i++) rows.push({ id: 'r' + i, name: 'Row ' + i, age: i });
    const pages = [];
    const inst = factory(Object.assign({}, props, { data: rows, pageSize: 10, onPage: (e) => pages.push(e) }));
    await inst.mount(window.document.body);
    await flush();
    assert.equal(pages.length, 0, 'the first draw is not a page change');
    await flush(inst.setPage(3));
    await flush();
    assert.equal(pages.length, 0, 'setPage from code is not reported');
    await o.actions.sort(inst, 'name');
    await flush();
    assert.equal(pages.length, 0, 'a sort is not a page change');
    await flush(inst.setPage(2));
    await flush(inst.setData(rows.slice(0, 22)));
    await flush();
    assert.equal(pages.length, 0, 'setData is not reported');
    await flush(inst.setColumns([{ key: 'name', label: 'Name' }]));
    await flush();
    assert.equal(pages.length, 0, 'setColumns is not reported');
    await o.actions.page(inst, 3);
    await flush();
    assert.equal(pages.length, 1, 'one report for the user');
    assertEvent(assert, pages[0], inst, ['page']);
    assert.equal(pages[0].data.page, 3);
    await o.actions.page(inst, 2);
    await flush();
    assert.deepEqual(pages.map((e) => e.data.page), [3, 2]);
    await flush(inst.setPage(1));
    await flush();
    assert.equal(pages.length, 2, 'setPage after a user change is still quiet');
    await o.actions.page(inst, 2);
    await flush();
    assert.deepEqual(pages.map((e) => e.data.page), [3, 2, 2]);
    inst.destroy();
  });

  test(name + ' · grid: column format shows numbers and dates for the locale; render wins; locale changes follow', async () => {
    if (!o.cellText) return;
    const vf = o.vf;
    const columns = [
      { key: 'name', label: 'Name' },
      { key: 'n', label: 'N', format: 'number' },
      { key: 'd', label: 'D', format: 'date' },
      { key: 't', label: 'T', format: 'datetime' },
      { key: 'r', label: 'R', format: 'number', render: (row) => 'mine ' + row.r }
    ];
    const data = [
      { id: 'a', name: 'Ada', n: 1234567.5, d: '2026-11-12', t: '2026-11-12 09:05:00', r: 5 },
      { id: 'b', name: 'Grace', n: null, d: 'soon', t: '', r: 6 }
    ];
    const norm = (v) => String(v).replace(/\s+/g, ' ').trim();
    const inst = factory({ columns, data, pageSize: 10 });
    const text = (key, col, i) => norm(o.cellText(inst, key, col, i));
    await inst.mount(window.document.body);
    await flush();
    const date = (v, withTime) => norm(vf.fmt.date(new Date(v.replace(' ', 'T')), withTime
      ? { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }
      : { year: 'numeric', month: '2-digit', day: '2-digit' }));
    try {
      assert.equal(text('a', 'n', 1), norm(vf.fmt.number(1234567.5)));
      assert.equal(text('a', 'd', 2), date('2026-11-12', false));
      assert.equal(text('a', 't', 3), date('2026-11-12 09:05:00', true));
      assert.equal(text('a', 'r', 4), 'mine 5', 'render wins over format');
      assert.equal(text('b', 'n', 1), '', 'an empty value stays empty');
      assert.equal(text('b', 'd', 2), 'soon', 'text that is no date stays as it is');
      assert.equal(text('b', 't', 3), '');
      const before = text('a', 'd', 2);
      await flush(vf.i18n.set('ko'));
      if (o.refreshOnLocale) inst.refresh(); // the built-in grid is drawn by the app's refresh, like its other texts
      await flush();
      await flush();
      assert.notEqual(text('a', 'd', 2), before, 'the locale really changed the date');
      assert.equal(text('a', 'd', 2), date('2026-11-12', false), 'the date follows the locale');
      assert.equal(text('a', 'n', 1), norm(vf.fmt.number(1234567.5)));
      assert.equal(text('a', 't', 3), date('2026-11-12 09:05:00', true));
    } finally {
      await vf.i18n.set('en');
      inst.destroy();
    }
  });
}
