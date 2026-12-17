// SPDX-License-Identifier: Apache-2.0
// The third-party file of layer 3 (D-051): the controls on the official adapters of layer 2 (with mock
// vendor libraries, as layer 2 tests its adapters) and VExcelSheetjs (with a mock SheetJS).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass } from '../src/index.js';
import '../../layer2/adapters/grid-ag/index.js';
import '../../layer2/adapters/grid-tabulator/index.js';
import '../../layer2/adapters/chart-chartjs/index.js';
import '../../layer2/adapters/chart-echarts/index.js';
import '../../layer2/adapters/editor-sun/index.js';
import { VGridAg, VGridTabulator, VChartEcharts, VChartChartjs, VEditorSun, VExcelSheetjs } from '../src/thirdparty.js';

const COLUMNS = [{ key: 'name', label: 'Name' }];
const ROWS = [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Linus' }];
const CHART = { labels: ['Jan', 'Feb'], series: [{ name: 'A', data: [1, 2] }] };

/** mount(), not appendChild: the vendor object is made in onMount, which the engine runs when it mounts. */
async function mounted(control) {
  await control.mount(document.body);
  await flush();
  return control;
}

test('the classes are registered, extend VControl and name their adapter', () => {
  const adapters = { VGridAg: 'vfGridAg', VGridTabulator: 'vfGridTabulator', VChartEcharts: 'vfChartEcharts', VChartChartjs: 'vfChartChartjs', VEditorSun: 'vfEditorSun' };
  for (const name of Object.keys(adapters)) {
    const Class = VClass.get(name);
    assert.equal(Class.meta.layer2, adapters[name]);
    assert.equal(Class.meta.extends, 'VControl');
    assert.equal(typeof vf[adapters[name]], 'function', name + ' adapter');
    assert.equal(vf[name], Class);
  }
  assert.equal(VClass.get('VExcelSheetjs'), VExcelSheetjs);
});

test('VGridAg: the library goes in as `lib`, props and callbacks reach AG Grid, the methods answer', async () => {
  const made = [];
  const lib = {
    createGrid(host, options) {
      const api = {
        options, rows: options.rowData.slice(), destroyed: false,
        setGridOption(key, value) { if (key === 'rowData') api.rows = value.slice(); },
        getSelectedRows() { return api.rows.slice(0, 1); },
        deselectAll() {}, paginationGoToPage() {}, getColumnState() { return []; },
        destroy() { api.destroyed = true; }
      };
      made.push(api);
      return api;
    }
  };
  const clicked = [];
  const grid = new VGridAg({ columns: COLUMNS, data: ROWS, pageSize: 5, lib });
  grid.on('rowClick', (e) => clicked.push(e.data.key));
  await mounted(grid);
  assert.equal(made.length, 1);
  assert.equal(made[0].options.paginationPageSize, 5);
  assert.equal(JSON.stringify(grid.toJSON()).indexOf('createGrid'), -1, 'the library is code, not a prop: toJSON() leaves it out');
  assert.equal(grid.constructor.meta.props.lib, undefined);
  await grid.setData([{ id: 'z', name: 'Zed' }]);
  assert.deepEqual(made[0].rows.map((r) => r.id), ['z']);
  made[0].options.onRowClicked({ data: ROWS[1], rowIndex: 1, event: null });
  assert.deepEqual(clicked, ['b']);
  grid.destroy();
  assert.equal(made[0].destroyed, true);
});

test('VGridAg and VChartEcharts: toJSON().props follows setData / setColumns / setType', async () => {
  const lib = {
    createGrid(host, options) {
      return { setGridOption() {}, getSelectedRows() { return []; }, deselectAll() {}, paginationGoToPage() {}, getColumnState() { return []; }, destroy() {}, options };
    }
  };
  const grid = await mounted(new VGridAg({ columns: COLUMNS, data: ROWS, lib }));
  grid.setData([{ id: 'z', name: 'Zed' }]);
  grid.setColumns([{ key: 'id', label: 'Id' }]);
  assert.deepEqual(grid.toJSON().props.data, [{ id: 'z', name: 'Zed' }]);
  assert.deepEqual(grid.toJSON().props.columns, [{ key: 'id', label: 'Id' }]);
  grid.destroy();
  const echarts = { init() { return { setOption() {}, on() {}, resize() {}, dispose() {} }; } };
  const chart = await mounted(new VChartEcharts({ type: 'bar', data: CHART, lib: echarts }));
  chart.setType('line');
  assert.equal(chart.toJSON().props.type, 'line');
  chart.destroy();
});

test('VGridTabulator: the same grid contract on Tabulator', async () => {
  const tables = [];
  class MockTabulator {
    constructor(host, options) { this.options = options; this.handlers = {}; tables.push(this); setTimeout(() => (this.handlers.tableBuilt || []).forEach((fn) => fn()), 0); }
    on(name, fn) { (this.handlers[name] = this.handlers[name] || []).push(fn); }
    setData(rows) { this.rows = rows; return Promise.resolve(); }
    getSelectedData() { return []; }
    destroy() { this.destroyed = true; }
  }
  const grid = new VGridTabulator({ columns: COLUMNS, data: ROWS, lib: MockTabulator, options: { layout: 'fitData' } });
  await mounted(grid);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(tables.length, 1);
  assert.equal(tables[0].options.layout, 'fitData', 'options are merged over the adapter\'s');
  assert.deepEqual(grid.getData().map((r) => r.id), ['a', 'b']);
  grid.destroy();
  assert.equal(tables[0].destroyed, true);
});

test('VChartEcharts and VChartChartjs: the chart contract, click events, value is the data', async () => {
  const echarts = { init(host) { const chart = { handlers: {}, setOption(o) { chart.option = o; }, on(n, fn) { chart.handlers[n] = fn; }, resize() {}, dispose() { chart.disposed = true; } }; echarts.last = chart; return chart; } };
  const a = new VChartEcharts({ type: 'bar', data: CHART, lib: echarts });
  const clicks = [];
  a.on('click', (e) => clicks.push(e.data));
  await mounted(a);
  echarts.last.handlers.click({ seriesIndex: 0, dataIndex: 1, event: { event: null } });
  assert.deepEqual([clicks[0].series, clicks[0].label, clicks[0].value], ['A', 'Feb', 2]);
  assert.deepEqual(a.getValue().labels, ['Jan', 'Feb']);
  a.setType('line');
  a.destroy();
  assert.equal(echarts.last.disposed, true);

  class MockChart { constructor(canvas, config) { this.config = config; this.data = config.data; this.options = config.options; MockChart.last = this; } update() {} resize() {} destroy() { this.destroyed = true; } }
  const b = new VChartChartjs({ type: 'pie', data: CHART, lib: MockChart });
  await mounted(b);
  assert.equal(MockChart.last.config.type, 'pie');
  b.setData({ labels: ['x'], series: [{ name: 'S', data: [9] }] });
  assert.deepEqual(MockChart.last.data.labels, ['x']);
  b.destroy();
  assert.equal(MockChart.last.destroyed, true);
});

test('VEditorSun: the value goes in and out as HTML, the user\'s change fires change, setValue does not, readonly reaches the vendor', async () => {
  const lib = {
    create(area, options) {
      const shell = document.createElement('div');
      area.parentNode.insertBefore(shell, area);
      const editor = {
        options, value: options.value, readonly: false, onChange: null,
        getContents() { return editor.value; },
        setContents(html) { editor.value = html; if (editor.onChange) editor.onChange(html); },
        readOnly(on) { editor.readonly = !!on; },
        core: { focus() { editor.focused = true; } },
        destroy() { editor.destroyed = true; shell.remove(); }
      };
      lib.last = editor;
      return editor;
    }
  };
  const changes = [];
  const editor = new VEditorSun({ value: '<p>Hello</p>', height: '200px', label: 'Notes', lib });
  editor.on('change', (e) => changes.push(e.data.value));
  await mounted(editor);
  assert.equal(lib.last.options.height, '200px');
  assert.equal(editor.getValue(), '<p>Hello</p>');
  editor.setValue('<p>Set</p>');
  assert.deepEqual(changes, [], 'setValue from code is not a change');
  lib.last.value = '<p>Typed</p>';
  lib.last.onChange('<p>Typed</p>');
  assert.deepEqual(changes, ['<p>Typed</p>']);
  editor.setReadonly(true);
  assert.equal(lib.last.readonly, true);
  editor.focus();
  assert.equal(lib.last.focused, true);
  editor.destroy();
  assert.equal(lib.last.destroyed, true);
});

// --- VExcelSheetjs -----------------------------------------------------------------------------

function mockXlsx() {
  const X = {
    written: [],
    utils: {
      json_to_sheet: (rows) => ({ rows }),
      book_new: () => ({ sheets: {}, names: [] }),
      book_append_sheet: (book, sheet, name) => { book.sheets[name] = sheet; book.names.push(name); },
      sheet_to_json: (sheet) => sheet.rows
    },
    writeFile: (book, name) => X.written.push({ book, name }),
    read: () => ({ SheetNames: ['First', 'Second'], Sheets: { First: { rows: [{ Name: 'Ada', Age: 36 }, { Name: '', Age: '' }] }, Second: { rows: [{ X: 1 }] } } })
  };
  return X;
}

test('VExcelSheetjs.exportRows: the columns pick the keys and give the headers, a formula is written as text, the file gets .xlsx', async () => {
  const X = mockXlsx();
  const excel = new VExcelSheetjs({ lib: X });
  await excel.exportRows({
    rows: [{ id: 1, name: '=HYPERLINK("http://x")', age: 30, extra: 'drop' }, { id: 2, name: '-1+2', age: null }],
    columns: [{ key: 'name', label: 'Name' }, { key: 'age' }],
    fileName: 'people', sheetName: 'People'
  });
  assert.equal(X.written[0].name, 'people.xlsx');
  assert.deepEqual(X.written[0].book.names, ['People']);
  assert.deepEqual(X.written[0].book.sheets.People.rows, [{ Name: '\'=HYPERLINK("http://x")', age: 30 }, { Name: "'-1+2", age: '' }]);
  await excel.exportRows({ rows: [{ a: '=1' }], safe: false, fileName: 'raw.xlsx' });
  assert.equal(X.written[1].name, 'raw.xlsx');
  assert.deepEqual(X.written[1].book.sheets.Sheet1.rows, [{ a: '=1' }]);
  await assert.rejects(excel.exportRows({}), /needs `rows`/);
});

test('VExcelSheetjs.importRows: a file gives rows, headerMap renames, a sheet can be chosen, a bad file or sheet rejects', async () => {
  const X = mockXlsx();
  const file = { arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) };
  const excel = new VExcelSheetjs({ lib: X });
  assert.deepEqual(await excel.importRows(file), [{ Name: 'Ada', Age: 36 }, { Name: '', Age: '' }]);
  assert.deepEqual(await excel.importRows(file, { headerMap: { Name: 'name' } }), [{ name: 'Ada', Age: 36 }, { name: '', Age: '' }]);
  assert.deepEqual(await excel.importRows(file, { sheet: 'Second' }), [{ X: 1 }]);
  await assert.rejects(excel.importRows(file, { sheet: 'Nope' }), /no sheet "Nope"/);
  await assert.rejects(excel.importRows(null), /needs a file/);
});

test('VExcelSheetjs.importRows: a header named __proto__, constructor or prototype never becomes a key of a row (rule 20)', async () => {
  const X = mockXlsx();
  const hostile = JSON.parse('{"Name":"Ada","__proto__":{"polluted":"yes"},"constructor":"c","prototype":"p","Evil":"x"}');
  X.read = () => ({ SheetNames: ['First'], Sheets: { First: { rows: [hostile] } } });
  const file = { arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) };
  const excel = new VExcelSheetjs({ lib: X });
  const plain = await excel.importRows(file);
  assert.deepEqual(Object.keys(plain[0]).sort(), ['Evil', 'Name']);
  assert.equal(plain[0].polluted, undefined);
  const mapped = await excel.importRows(file, { headerMap: { Evil: '__proto__', Name: 'name' } });
  assert.deepEqual(Object.keys(mapped[0]), ['name'], 'a headerMap cannot name one either');
  assert.equal({}.polluted, undefined);
});

test('VExcelSheetjs: without SheetJS the error says what to load; the statics work like the methods', async () => {
  await assert.rejects(VExcelSheetjs.exportRows({ rows: [] }), /load SheetJS first \(global XLSX\) or pass it as `lib`/);
  const X = mockXlsx();
  await VExcelSheetjs.exportRows({ rows: [{ a: 1 }], lib: X });
  assert.equal(X.written.length, 1);
  assert.equal(typeof VExcelSheetjs.importRows, 'function');
});
