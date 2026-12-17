// SPDX-License-Identifier: Apache-2.0
// The official adapters pass the G-1 contracts with mock vendor libraries (D-034 7): this checks the
// adapter wiring (props → vendor options, vendor events → { sender, event, data }, cleanup).
// The browser page layer2/adapters/_contract/contract.html runs the same suites with the real
// vendors from the CDN.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { window } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import '../src/index.js';
import '../src/locale.ko.js';
import { vfGridAg } from '../adapters/grid-ag/index.js';
import { vfGridTabulator } from '../adapters/grid-tabulator/index.js';
import { vfChartChartjs } from '../adapters/chart-chartjs/index.js';
import { vfChartEcharts } from '../adapters/chart-echarts/index.js';
import { vfEditorSun } from '../adapters/editor-sun/index.js';
import { editorContract } from '../adapters/_contract/editor.contract.js';
import { gridContract } from '../adapters/_contract/grid.contract.js';
import { chartContract } from '../adapters/_contract/chart.contract.js';

const document = window.document;

await vf.i18n.setup({ locale: 'en', locales: ['en', 'ko'] });

/** Draws the page of rows as <div data-key> (with one <span data-col> per cell from cells(row, i)) so the tests can read the order and the text. */
function drawRows(host, rows, keyOf, page, size, cells) {
  while (host.firstChild) host.removeChild(host.firstChild);
  const shown = rows.slice(page * size, (page + 1) * size);
  shown.forEach((row, index) => {
    const div = document.createElement('div');
    div.setAttribute('data-key', keyOf(row));
    for (const [field, content] of cells ? cells(row, index) : []) {
      const cell = document.createElement('span');
      cell.setAttribute('data-col', field);
      cell.appendChild(typeof content === 'string' ? document.createTextNode(content) : content);
      div.appendChild(cell);
    }
    host.appendChild(div);
  });
}

const cellText = (inst, key, field) => {
  const row = Array.from(inst.$node.querySelectorAll('[data-key]')).find((d) => d.getAttribute('data-key') === key);
  const cell = row && row.querySelector('[data-col="' + field + '"]');
  return cell ? cell.textContent : '';
};

function sortRows(rows, sort) {
  if (!sort) return rows.slice();
  return rows.slice().sort((a, b) => (a[sort.key] < b[sort.key] ? -1 : a[sort.key] > b[sort.key] ? 1 : 0) * (sort.dir === 'desc' ? -1 : 1));
}

// --- mock AG Grid -----------------------------------------------------------------------------

const paginationChanged = (o, api, newPage) => { if (o.onPaginationChanged) o.onPaginationChanged({ api, newPage }); };

const mockAgGrid = {
  createGrid(host, o) {
    const api = {
      o, rows: o.rowData.slice(), selected: [], page: 0, sort: null,
      draw() {
        drawRows(host, sortRows(this.rows, this.sort), (r) => o.getRowId({ data: r }), this.page, o.paginationPageSize,
          (row, index) => o.columnDefs.map((c) => [c.field, c.cellRenderer ? c.cellRenderer({ data: row, node: { rowIndex: index } }) : String(row[c.field])]));
      },
      refreshCells() { this.draw(); },
      paginationGetCurrentPage() { return this.page; },
      paginationGetTotalPages() { return Math.max(1, Math.ceil(this.rows.length / o.paginationPageSize)); },
      setGridOption(key, value) {
        if (key === 'rowData') this.rows = value.slice();
        if (key === 'columnDefs') o.columnDefs = value;
        this.draw();
      },
      getSelectedRows() { return this.selected.slice(); },
      deselectAll() { this.selected = []; o.onSelectionChanged({ source: 'api', api: this }); },
      // The real one reports the change a moment later (newPage: true).
      paginationGoToPage(n) {
        this.page = Math.max(0, Math.min(n, this.paginationGetTotalPages() - 1));
        this.draw();
        Promise.resolve().then(() => paginationChanged(o, this, true));
      },
      forEachNode(fn) {
        const self = this;
        this.rows.forEach((row) => fn({
          id: o.getRowId({ data: row }),
          setSelected(on, clear, source) {
            const at = self.selected.indexOf(row);
            if (on && at < 0) self.selected = o.rowSelection.mode === 'singleRow' ? [row] : self.selected.concat([row]);
            if (!on && at >= 0) self.selected = self.selected.filter((r) => r !== row);
            o.onSelectionChanged({ source: source || 'api', api: self });
          }
        }));
      },
      getColumnState() { return o.columnDefs.map((c) => ({ colId: c.colId, sort: this.sort && this.sort.key === c.colId ? this.sort.dir : null })); },
      destroy() { while (host.firstChild) host.removeChild(host.firstChild); }
    };
    api.draw();
    return api;
  }
};

gridContract({
  name: 'vfGridAg (mock AG Grid)',
  cellText,
  factory: (props) => vfGridAg(Object.assign({}, props, { lib: mockAgGrid })),
  vf, test, assert, window,
  visibleKeys: (inst) => Array.from(inst.$node.querySelectorAll('[data-key]')).map((d) => d.getAttribute('data-key')),
  actions: {
    sort: (inst, key) => { const api = inst.instance; api.sort = { key, dir: 'asc' }; api.draw(); api.o.onSortChanged({ api }); paginationChanged(api.o, api, false); },
    page: (inst, n) => { const api = inst.instance; api.page = n - 1; api.draw(); paginationChanged(api.o, api, true); },
    selectRow: (inst, key) => {
      const api = inst.instance;
      api.selected = api.rows.filter((r) => r.id === key);
      api.o.onSelectionChanged({ source: 'checkboxSelected', api });
    },
    clickRow: (inst, key) => { const api = inst.instance; api.o.onRowClicked({ data: api.rows.find((r) => r.id === key), rowIndex: 0, event: null }); }
  }
});

// --- mock Tabulator (builds asynchronously, like the real one) ---------------------------------

class MockTabulator {
  constructor(host, o) {
    this.host = host;
    this.o = o;
    this.rows = o.data.slice();
    this.selected = [];
    this.page = 1;
    this.handlers = {};
    this.sort = null;
    this.timer = setTimeout(() => { this.timer = null; this.draw(); this.fire('tableBuilt'); }, 0);
  }
  on(name, fn) { (this.handlers[name] = this.handlers[name] || []).push(fn); }
  fire(name, ...args) { for (const fn of this.handlers[name] || []) fn(...args); }
  draw() {
    drawRows(this.host, sortRows(this.rows, this.sort), (r) => String(r[this.o.index]), this.page - 1, this.o.paginationSize,
      (row, index) => this.o.columns.map((c) => [c.field, c.formatter ? c.formatter({ getData: () => row, getRow: () => ({ getPosition: () => index + 1 }) }) : String(row[c.field])]));
  }
  redraw() { this.draw(); }
  getPage() { return this.page; }
  setData(rows) { this.rows = rows.slice(); this.page = 1; this.draw(); return Promise.resolve(); } // the page goes back to 1 without a pageLoaded, like the real one
  setColumns(columns) { this.o.columns = columns; this.draw(); }
  getSelectedData() { return this.selected.slice(); }
  getRows() {
    return this.rows.map((row) => ({
      getData: () => row,
      select: () => {
        if (this.selected.indexOf(row) < 0) this.selected = this.o.selectableRows === 1 ? [row] : this.selected.concat([row]);
        this.fire('rowSelectionChanged', this.selected.slice());
      }
    }));
  }
  deselectRow() { this.selected = []; this.fire('rowSelectionChanged', []); }
  setPage(n) { this.page = n; this.draw(); this.fire('pageLoaded', n); return Promise.resolve(); }
  destroy() { if (this.timer) clearTimeout(this.timer); while (this.host.firstChild) this.host.removeChild(this.host.firstChild); }
}

test('vfGridTabulator: Tabulator puts a column title and the placeholder in as HTML, so both are escaped (a label made with vf.html too)', async () => {
  const evil = '<img src=x onerror=alert(1)>';
  const inst = vfGridTabulator({ lib: MockTabulator, columns: [{ key: 'a', label: evil }, { key: 'b', label: vf.html`<b>${evil}</b>` }, { key: 'c', label: 'Plain & simple' }], data: [] });
  await inst.mount(document.body);
  const options = inst.instance.o;
  assert.equal(options.columns[0].title, '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(options.columns[1].title, '&lt;img src=x onerror=alert(1)&gt;', 'the text of a safe label is escaped again for the vendor');
  assert.equal(options.columns[2].title, 'Plain &amp; simple');
  assert.ok(options.placeholder.indexOf('<') < 0);
  inst.setColumns([{ key: 'a', label: evil }]);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(inst.instance.o.columns[0].title, '&lt;img src=x onerror=alert(1)&gt;', 'setColumns too');
  inst.destroy();
});

test('props from JSON: a __proto__ key never becomes the prototype of the state (rule 20)', () => {
  const props = JSON.parse('{"columns":[],"data":[],"__proto__":{"polluted":"yes"}}');
  const inst = vfGridTabulator(Object.assign({ lib: MockTabulator }, props));
  assert.equal(inst.state.polluted, undefined);
  assert.equal({}.polluted, undefined);
  inst.destroy();
});

gridContract({
  name: 'vfGridTabulator (mock Tabulator)',
  cellText,
  factory: (props) => vfGridTabulator(Object.assign({}, props, { lib: MockTabulator })),
  vf, test, assert, window,
  wait: 5,
  visibleKeys: (inst) => Array.from(inst.$node.querySelectorAll('[data-key]')).map((d) => d.getAttribute('data-key')),
  actions: {
    sort: (inst, key) => { const t = inst.instance; t.sort = { key, dir: 'asc' }; t.draw(); t.fire('dataSorted', [{ field: key, dir: 'asc' }]); },
    page: (inst, n) => { const t = inst.instance; t.page = n; t.draw(); t.fire('pageLoaded', n); },
    selectRow: (inst, key) => { const t = inst.instance; t.selected = t.rows.filter((r) => r.id === key); t.fire('rowSelectionChanged', t.selected); },
    clickRow: (inst, key) => {
      const t = inst.instance;
      const row = t.rows.find((r) => r.id === key);
      t.fire('rowClick', null, { getData: () => row, getIndex: () => row.id, getPosition: () => 1 });
    }
  }
});

// --- mock Chart.js -----------------------------------------------------------------------------

class MockChart {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.config = config;
    this.data = config.data;
    this.options = config.options;
  }
  update() {}
  resize() {}
  destroy() { this.destroyed = true; }
}

const chartMarks = (inst) => inst.instance.data.datasets.reduce((n, d) => n + d.data.length, 0);

chartContract({
  name: 'vfChartChartjs (mock Chart.js)',
  factory: (props) => vfChartChartjs(Object.assign({}, props, { lib: MockChart })),
  vf, test, assert, window,
  markCount: (inst) => (inst.instance.config.type === 'pie' || inst.instance.config.type === 'doughnut'
    ? inst.instance.data.datasets[0].data.length : chartMarks(inst)),
  actions: { clickMark: (inst, s, i) => inst.instance.options.onClick({ native: null }, [{ datasetIndex: s, index: i }]) }
});

test('vfChartChartjs: colors come from the tokens, area fills, setType creates a new chart', async () => {
  document.documentElement.style.setProperty('--vf-chart-1', 'rgb(1, 2, 3)');
  const inst = vfChartChartjs({ lib: MockChart, type: 'area', data: { labels: ['a'], series: [{ name: 's', data: [1] }] } });
  await inst.mount(document.body);
  const first = inst.instance;
  assert.equal(first.config.type, 'line');
  assert.equal(first.data.datasets[0].fill, true);
  assert.equal(first.data.datasets[0].backgroundColor, 'rgb(1, 2, 3)');
  assert.equal(inst.$node.querySelector('canvas').getAttribute('role'), 'img');
  inst.setType('donut');
  assert.equal(first.destroyed, true);
  assert.equal(inst.instance.config.type, 'doughnut');
  inst.destroy();
  document.documentElement.style.removeProperty('--vf-chart-1');
});

// --- mock ECharts ------------------------------------------------------------------------------

const mockEcharts = {
  init(host) {
    return {
      host, handlers: {},
      setOption(option, notMerge) { this.option = option; this.notMerge = notMerge; },
      on(name, fn) { this.handlers[name] = fn; },
      resize() {},
      dispose() { this.disposed = true; }
    };
  }
};

chartContract({
  name: 'vfChartEcharts (mock ECharts)',
  factory: (props) => vfChartEcharts(Object.assign({}, props, { lib: mockEcharts })),
  vf, test, assert, window,
  markCount: (inst) => inst.instance.option.series.reduce((n, s) => n + s.data.length, 0),
  actions: { clickMark: (inst, s, i) => inst.instance.handlers.click({ seriesIndex: s, dataIndex: i, event: { event: null } }) }
});

test('vfChartEcharts: one chart for every type, aria on, the label as description', async () => {
  const inst = vfChartEcharts({ lib: mockEcharts, type: 'bar', label: 'Sales', data: { labels: ['a', 'b'], series: [{ name: 's', data: [1, 2] }] } });
  await inst.mount(document.body);
  const chart = inst.instance;
  assert.equal(chart.option.aria.enabled, true);
  assert.equal(chart.option.aria.label.description, 'Sales');
  inst.setType('donut');
  assert.equal(inst.instance, chart, 'the same chart');
  assert.deepEqual(chart.option.series[0].radius, ['45%', '70%']);
  assert.equal(chart.notMerge, true);
  inst.destroy();
  assert.equal(chart.disposed, true);
});

// --- mock SunEditor ----------------------------------------------------------------------------

const mockSun = {
  created: [],
  create(area, o) {
    const shell = document.createElement('div');
    shell.setAttribute('data-sun', '');
    area.parentNode.insertBefore(shell, area);
    const editor = {
      o, shell, area, value: o.value || '', readonly: false, onChange: null, destroyed: false,
      getContents() { return this.value; },
      getText() { return this.value.replace(/<[^>]*>/g, ''); },
      setContents(html) { this.value = html; if (this.onChange) this.onChange(html); }, // the real one reports it too
      readOnly(on) { this.readonly = !!on; },
      core: { focus: () => { editor.focused = true; } },
      destroy() { this.destroyed = true; shell.remove(); }
    };
    mockSun.created.push(editor);
    return editor;
  }
};

editorContract({
  name: 'vfEditorSun (mock SunEditor)',
  factory: (props) => vfEditorSun(Object.assign({}, props, { lib: mockSun })),
  vf, test, assert, window,
  isReadonly: (inst) => inst.instance.readonly,
  actions: { type: (inst, html) => { inst.instance.value = html; inst.instance.onChange(html); } }
});

test('vfEditorSun: getText gives the text without tags, isEmpty is true for nothing written (a picture counts as written)', async () => {
  const inst = vfEditorSun({ lib: mockSun, value: '<p><br></p>' });
  await inst.mount(document.body);
  assert.equal(inst.getText(), '<br>'.replace(/<[^>]*>/g, ''));
  assert.equal(inst.isEmpty(), true, 'an empty paragraph is empty');
  inst.setValue('<p>Hello <b>there</b></p>');
  assert.equal(inst.getText(), 'Hello there');
  assert.equal(inst.isEmpty(), false);
  inst.setValue('<p><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></p>');
  assert.equal(inst.isEmpty(), false, 'a picture is something');
  inst.destroy();
});

test('vfEditorSun: height, placeholder, buttons and options reach SunEditor; focus asks the vendor; the vendor DOM stays in the keep host', async () => {
  const inst = vfEditorSun({ lib: mockSun, value: '<p>x</p>', height: 240, placeholder: 'Write', buttons: [['bold']], options: { width: '50%' } });
  await inst.mount(document.body);
  const ed = inst.instance;
  assert.equal(ed.o.height, '240px');
  assert.equal(ed.o.placeholder, 'Write');
  assert.deepEqual(ed.o.buttonList, [['bold']]);
  assert.equal(ed.o.width, '50%', 'options win over the adapter');
  assert.ok(inst.$node.querySelector('[data-vf-keep="host"] [data-sun]'));
  inst.focus();
  assert.equal(ed.focused, true);
  inst.refresh();
  assert.ok(inst.$node.querySelector('[data-sun]'), 'a refresh keeps the vendor DOM');
  inst.destroy();
  assert.equal(ed.destroyed, true);
});

test('adapters join vf and say clearly when their library is missing', async () => {
  assert.equal(vf.vfEditorSun, vfEditorSun);
  assert.equal(vf.vfGridAg, vfGridAg);
  assert.equal(vf.vfGridTabulator, vfGridTabulator);
  assert.equal(vf.vfChartChartjs, vfChartChartjs);
  assert.equal(vf.vfChartEcharts, vfChartEcharts);
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args.map(String).join(' '));
  let inst;
  try {
    inst = vfGridAg({ columns: [], data: [] });
    await inst.mount(document.body); // the engine reports a throwing onMount through console.error / onError
  } finally {
    console.error = original;
  }
  assert.ok(errors.some((m) => /vfGridAg: load the vendor library first \(global agGrid\)/.test(m)), errors.join('\n'));
  assert.equal(inst.instance, null);
  assert.doesNotThrow(() => inst.destroy(), 'destroy without a vendor object');
});

test('grid adapters render cells as nodes: vf.html markup, plain text escaped', async () => {
  let options;
  const lib = { createGrid(host, o) { options = o; return mockAgGrid.createGrid(host, o); } };
  const inst = vfGridAg({ lib, columns: [{ key: 'x', label: 'X', render: (row) => (row.safe ? vf.html`<b>${row.x}</b>` : row.x) }], data: [{ id: '1', x: '<img src=x onerror=alert(1)>' }, { id: '2', x: 'ok', safe: true }] });
  await inst.mount(document.body);
  const plain = options.columnDefs[0].cellRenderer({ data: { x: '<img src=x>' }, node: { rowIndex: 0 } });
  assert.equal(plain.querySelector('img'), null);
  assert.equal(plain.textContent, '<img src=x>');
  const markup = options.columnDefs[0].cellRenderer({ data: { x: 'ok', safe: true }, node: { rowIndex: 1 } });
  assert.equal(markup.querySelector('b').textContent, 'ok');
  inst.destroy();
});

test('adapter declaration files parse and declare their function; dist files join vf after vfunc.js only', async () => {
  const { readFileSync } = await import('node:fs');
  const { transformSync } = await import('esbuild');
  const { runInNewContext } = await import('node:vm');
  const { Window } = await import('happy-dom');
  for (const [file, name] of [['grid-ag', 'vfGridAg'], ['grid-tabulator', 'vfGridTabulator'], ['chart-chartjs', 'vfChartChartjs'], ['chart-echarts', 'vfChartEcharts'], ['editor-sun', 'vfEditorSun']]) {
    const dts = readFileSync(new URL('../types/adapters/' + file + '.d.ts', import.meta.url), 'utf8');
    assert.doesNotThrow(() => transformSync(dts, { loader: 'ts', sourcefile: file + '.d.ts' }), file);
    assert.match(dts, new RegExp('export declare function ' + name + '\\b'));
    assert.match(dts, new RegExp('readonly ' + name + ': typeof ' + name + ';'));
    for (const suffix of ['.js', '.min.js']) {
      const page = new Window({ url: 'https://example.test/' });
      const sandbox = { window: page, self: page, document: page.document, navigator: page.navigator, setTimeout, console };
      runInNewContext(readFileSync(new URL('../../layer1/dist/vfunc.js', import.meta.url), 'utf8'), sandbox);
      runInNewContext(readFileSync(new URL('../dist/vfunc-' + file + suffix, import.meta.url), 'utf8'), sandbox);
      assert.equal(typeof page.vf[name], 'function', file + suffix);
    }
  }
});
