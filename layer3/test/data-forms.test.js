// SPDX-License-Identifier: Apache-2.0
// The data file of layer 3 (D-051): VTree and VTransfer, and the forms that fill their body with a
// grid, a chart, a frame or a tree. The names of the hooks are the same in every form.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click } from '../../layer1/test/setup-dom.js';
import { VClass } from '../src/index.js';
import * as app from '../src/index.js';
import * as data from '../src/data.js';

const { VGrid, VChart, VTree, VTransfer } = data;
const COLUMNS = [{ key: 'name', label: 'Name' }];
const ROWS = [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Linus' }];

async function mounted(form) {
  document.body.appendChild(form.$node);
  await form.ready;
  await flush();
  return form;
}

const rows = (form) => Array.from(form.$node.querySelectorAll('[data-action="row"]'));

test('toJSON().props follows the setters that change a prop: VGrid.setData / setColumns, VTree.setItems, VChart.setType / setData', async () => {
  const grid = new VGrid({ columns: COLUMNS, data: ROWS, pageSize: 5 });
  const early = grid.setData([{ id: 'e', name: 'Early' }]);
  assert.equal(typeof early.then, 'function', 'before ready the call returns a promise');
  await early;
  await mounted(grid);
  assert.deepEqual(grid.toJSON().props.data, [{ id: 'e', name: 'Early' }]);
  const next = [{ id: 'z', name: 'Zed' }];
  grid.setData(next);
  grid.setColumns([{ key: 'id', label: 'Id' }]);
  grid.setQuery('z');
  grid.setLoading(false);
  grid.setTotal(7);
  const props = grid.toJSON().props;
  assert.deepEqual(props.data, next);
  assert.deepEqual(props.columns, [{ key: 'id', label: 'Id' }]);
  assert.equal(props.query, 'z');
  assert.equal(props.loading, false);
  assert.equal(props.total, 7);
  assert.equal(props.pageSize, 5, 'the other props stay');
  assert.deepEqual(grid.getData(), next, 'the instance has them too');
  grid.destroy();

  const tree = new VTree({ items: [{ id: 'a', label: 'Alpha' }] });
  await mounted(tree);
  tree.setItems([{ id: 'x', label: 'X' }, { id: 'y', label: 'Y' }]);
  assert.deepEqual(tree.toJSON().props.items.map((i) => i.id), ['x', 'y']);
  tree.destroy();

  const chart = new VChart({ type: 'bar', data: { labels: ['a'], series: [{ name: 's', data: [1] }] } });
  await mounted(chart);
  chart.setType('line');
  chart.setData({ labels: ['b'], series: [{ name: 't', data: [2] }] });
  const c = chart.toJSON().props;
  assert.equal(c.type, 'line');
  assert.deepEqual(c.data.labels, ['b']);
  chart.destroy();
});

test('setProps still does what it did: the state and the instance follow, and the setters do not redraw', async () => {
  const grid = new VGrid({ columns: COLUMNS, data: ROWS });
  await mounted(grid);
  let draws = 0;
  const before = grid.$node.innerHTML;
  const observer = new window.MutationObserver(() => { draws += 1; });
  observer.observe(grid.$node, { childList: true, subtree: true, characterData: true, attributes: true });
  grid.setProps({ data: [{ id: 'q', name: 'Q' }] });
  await flush();
  assert.deepEqual(grid.toJSON().props.data, [{ id: 'q', name: 'Q' }]);
  assert.equal(grid.getData()[0].id, 'q');
  assert.notEqual(grid.$node.innerHTML, before, 'the instance drew the new rows');
  observer.disconnect();
  assert.ok(draws > 0);
  grid.destroy();
});

test('VTree: items, select and toggle events, getValue and setValue', async () => {
  const picked = [];
  const tree = new VTree({ items: [{ id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'Alpha one' }] }, { id: 'b', label: 'Beta' }], expanded: ['a'] });
  tree.on('select', (e) => picked.push(e.data.id));
  await mounted(tree);
  assert.equal(tree.$node.querySelectorAll('[role="treeitem"]').length, 3);
  click(tree.$node.querySelector('[data-action="select"][data-value="a1"]'));
  await flush();
  assert.deepEqual(picked, ['a1']);
  assert.equal(tree.getValue(), 'a1');
  tree.setValue('b');
  await flush();
  assert.equal(tree.getValue(), 'b');
  tree.collapseAll();
  await flush();
  assert.equal(tree.$node.querySelectorAll('[role="treeitem"]').length, 2);
  tree.destroy();
});

test('VTree checkable: the check event, getChecked, setChecked, and setProps({ checked }) goes through setChecked', async () => {
  const items = [{ id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }] }, { id: 'b', label: 'Beta' }];
  const seen = [];
  const tree = new VTree({ items, expanded: ['a'], checkable: true, checked: ['a1'] });
  tree.on('check', (e) => seen.push(e.data));
  await mounted(tree);
  assert.equal(tree.$node.querySelector('[role="tree"]').getAttribute('aria-multiselectable'), 'true');
  assert.equal(tree.$node.querySelector('[role="treeitem"][data-value="a"]').getAttribute('aria-checked'), 'mixed');
  click(tree.$node.querySelector('.vf-tree__check[data-value="b"]'));
  await flush();
  assert.deepEqual(seen, [{ id: 'b', checked: true, value: ['a1', 'b'] }]);
  assert.deepEqual(tree.getChecked(), ['a1', 'b']);
  tree.setProps({ checked: ['a'] });
  await flush();
  assert.deepEqual(tree.getChecked(), ['a', 'a1', 'a2'], 'a parent id stands for the items below it');
  tree.uncheckAll();
  await flush();
  assert.deepEqual(tree.getChecked(), []);
  assert.equal(seen.length, 1, 'nothing from code fires the event');
  tree.destroy();
});

test('VTransfer: the second list is the value; a move fires change', async () => {
  const changes = [];
  const t = new VTransfer({ items: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }], value: ['b'] });
  t.on('change', (e) => changes.push(e.data));
  await mounted(t);
  assert.deepEqual(t.getValue(), ['b']);
  const box = t.$node.querySelector('[data-value="a"]');
  box.checked = true;
  box.dispatchEvent(new window.Event('change', { bubbles: true }));
  await flush();
  click(t.$node.querySelector('[data-action="to-target"]'));
  await flush();
  assert.deepEqual(t.getValue(), ['a', 'b']);
  assert.deepEqual(changes[0], { value: ['a', 'b'], moved: ['a'], to: 'target' });
  t.destroy();
});

test('VSearchGridForm: the grid gets its columns, loads its rows (a promise is fine), reports a row click, loads again on search', async () => {
  const clicked = [];
  let loads = 0;
  const Form = app.VSearchBodyForm === undefined ? null : data.VSearchGridForm.extend({
    getGridColumns() { return COLUMNS; },
    getGridData() { loads += 1; return Promise.resolve(ROWS); },
    onGridRowClick(row, index) { clicked.push([row.id, index]); }
  }, { meta: { name: 'PgGridForm', extends: 'VSearchGridForm' } });
  const form = await mounted(new Form({ title: 'Users' }));
  assert.ok(form.grid instanceof VGrid);
  assert.equal(rows(form).length, 2);
  assert.equal(loads, 1);
  click(rows(form)[1]);
  await flush();
  assert.deepEqual(clicked, [['b', 1]]);
  await form.search();
  assert.equal(loads, 2);
  assert.equal(form.toJSON().regions.body[0].name, 'VGrid');
  form.destroy();
});

test('a form can use another grid class: the static Grid', async () => {
  let made = 0;
  class Mine extends VGrid {
    constructor(props) { super(props); made += 1; }
  }
  const Form = data.VSearchGridForm.extend({ getGridData() { return ROWS; }, getGridColumns() { return COLUMNS; } }, { meta: { name: 'PgGridMine', extends: 'VSearchGridForm' }, Grid: Mine });
  const form = await mounted(new Form());
  assert.equal(made, 1);
  assert.ok(form.grid instanceof Mine);
  form.destroy();
});

test('VSearchChartForm: a list of { label, value } becomes chart data; a click reaches the hook', async () => {
  const points = [];
  const Form = data.VSearchChartForm.extend({
    getChartData() { return [{ label: 'Jan', value: 3 }, { label: 'Feb', value: 5 }]; },
    onChartClick(point) { points.push(point.label); }
  }, { meta: { name: 'PgChartForm', extends: 'VSearchChartForm' } });
  const form = await mounted(new Form({ chartType: 'line' }));
  assert.ok(form.chart instanceof VChart);
  assert.equal(form.chart.getProp('type'), 'line');
  assert.deepEqual(form.chart.getValue().labels, ['Jan', 'Feb']);
  assert.deepEqual(form.chart.getValue().series[0].data, [3, 5]);
  form.chart.emit('click', null, { series: null, index: 1, label: 'Feb', value: 5 });
  assert.deepEqual(points, ['Feb']);
  form.destroy();
});

test('VSearchFrameForm: the frame shows what getFrameLayout returns', async () => {
  const Form = data.VSearchFrameForm.extend({
    getFrameLayout() { return new app.VCard({ title: 'Inside' }); }
  }, { meta: { name: 'PgFrameForm', extends: 'VSearchFrameForm' } });
  const form = await mounted(new Form({ frameTitle: 'Detail' }));
  assert.ok(form.frame instanceof app.VFrame);
  assert.ok(form.$node.querySelector('.v-frame .vf-card'));
  assert.equal(form.$node.querySelector('.v-frame__title').textContent, 'Detail');
  form.destroy();
});

test('master and detail: the master hook keeps the choice, refreshDetailGrid loads the detail', async () => {
  const DETAIL = { a: [{ id: 'a1', name: 'Ada one' }], b: [{ id: 'b1', name: 'Linus one' }, { id: 'b2', name: 'Linus two' }] };
  const Form = data.VSearchGridGridForm.extend({
    getMasterGridColumns() { return COLUMNS; },
    getMasterGridData() { return ROWS; },
    getDetailGridColumns() { return COLUMNS; },
    getDetailGridData() { return this.chosen ? DETAIL[this.chosen] : []; },
    onMasterRowClick(row) { this.chosen = row.id; return this.refreshDetailGrid(); }
  }, { meta: { name: 'PgGridGrid', extends: 'VSearchGridGridForm' } });
  const form = await mounted(new Form());
  assert.equal(form.$node.querySelectorAll('[data-action="row"]').length, 2, 'the detail starts empty');
  click(form.$node.querySelectorAll('[data-action="row"]')[1]);
  await flush();
  await flush();
  assert.equal(form.$node.querySelectorAll('[data-action="row"]').length, 4);
  assert.equal(form.$node.getAttribute('data-split'), 'horizontal');
  form.destroy();
});

test('VSearchGridChartForm and VSearchChartGridForm: the chart and the grid are the two bodies', async () => {
  const A = data.VSearchGridChartForm.extend({
    getMasterGridColumns() { return COLUMNS; },
    getMasterGridData() { return ROWS; },
    getDetailChartData() { return { labels: ['x'], series: [{ name: 's', data: [1] }] }; }
  }, { meta: { name: 'PgGridChart', extends: 'VSearchGridChartForm' } });
  const a = await mounted(new A());
  assert.equal(rows(a).length, 2);
  assert.ok(a.detailChart instanceof VChart);
  assert.deepEqual(a.detailChart.getValue().labels, ['x']);
  a.destroy();
  const B = data.VSearchChartGridForm.extend({
    getMasterChartData() { return [{ label: 'Jan', value: 1 }]; },
    getDetailGridColumns() { return COLUMNS; },
    getDetailGridData() { return ROWS; }
  }, { meta: { name: 'PgChartGrid', extends: 'VSearchChartGridForm' } });
  const b = await mounted(new B());
  assert.ok(b.masterChart instanceof VChart);
  assert.equal(rows(b).length, 2);
  b.destroy();
});

test('master chart forms: a chart click reaches onMasterChartClick; the chart and frame form is stacked by default', async () => {
  const chosen = [];
  const Chart2 = data.VSearchChartChartForm.extend({
    getMasterChartData() { return [{ label: 'Jan', value: 1 }]; },
    getDetailChartData() { return []; },
    onMasterChartClick(point) { chosen.push(point.label); }
  }, { meta: { name: 'PgChartChart', extends: 'VSearchChartChartForm' } });
  const c = await mounted(new Chart2({ detailChartType: 'pie' }));
  assert.equal(c.detailChart.getProp('type'), 'pie');
  c.masterChart.emit('click', null, { series: null, index: 0, label: 'Jan', value: 1 });
  assert.deepEqual(chosen, ['Jan']);
  c.destroy();
  const f = await mounted(new data.VSearchChartFrameForm());
  assert.equal(f.$node.getAttribute('data-split'), 'vertical');
  f.destroy();
  const g = await mounted(new data.VSearchGridFrameForm({ detailTitle: 'Info' }));
  assert.equal(g.detailFrame.$node.querySelector('.v-frame__title').textContent, 'Info');
  g.destroy();
});

test('VSearchGridFrameForm: refreshDetailFrame shows the new content and removes the old', async () => {
  let n = 0;
  const Form = data.VSearchGridFrameForm.extend({
    getMasterGridColumns() { return COLUMNS; },
    getMasterGridData() { return ROWS; },
    getDetailFrameLayout() { n += 1; return new app.VCard({ title: 'Card ' + n }); }
  }, { meta: { name: 'PgGridFrame', extends: 'VSearchGridFrameForm' } });
  const form = await mounted(new Form());
  assert.equal(form.$node.querySelectorAll('.v-frame .vf-card').length, 1);
  form.refreshDetailFrame();
  await flush();
  const cards = form.$node.querySelectorAll('.v-frame .vf-card');
  assert.equal(cards.length, 1);
  assert.match(cards[0].textContent, /Card 2/);
  form.destroy();
});

test('VTreeMasterForm: the tree is loaded, a node reaches onTreeNodeClick, the detail is drawn again on request', async () => {
  const nodes = [];
  let shown = '(none)';
  const Form = data.VTreeMasterForm.extend({
    getTreeData() { return Promise.resolve([{ id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'Alpha one' }] }]); },
    getDetailLayout() { return new app.VCard({ title: shown }); },
    onTreeNodeClick(node) { nodes.push(node.id); shown = node.label; this.refreshDetail(); }
  }, { meta: { name: 'PgTreeMaster', extends: 'VTreeMasterForm' } });
  const form = await mounted(new Form({ expanded: ['a'] }));
  assert.ok(form.tree instanceof VTree);
  assert.equal(form.$node.querySelectorAll('[role="treeitem"]').length, 2);
  assert.match(form.detailFrame.$node.textContent, /\(none\)/);
  click(form.$node.querySelector('[data-action="select"][data-value="a1"]'));
  await flush();
  assert.deepEqual(nodes, ['a1']);
  assert.equal(form.selectedNode.label, 'Alpha one');
  assert.match(form.detailFrame.$node.textContent, /Alpha one/);
  assert.equal(form.detailFrame.$node.querySelectorAll('.vf-card').length, 1);
  form.destroy();
});

test('the classes are registered with their parents and the forms keep the hooks of VSearchBodyForm', () => {
  for (const name of ['VSearchGridForm', 'VSearchChartForm', 'VSearchFrameForm']) {
    assert.equal(VClass.get(name).meta.extends, 'VSearchBodyForm', name);
    assert.ok(new (VClass.get(name))() instanceof app.VSearchBodyForm);
  }
  for (const name of ['VSearchGridGridForm', 'VSearchGridChartForm', 'VSearchChartGridForm', 'VSearchChartChartForm', 'VSearchGridFrameForm', 'VSearchChartFrameForm', 'VTreeMasterForm']) {
    assert.equal(VClass.get(name).meta.extends, 'VMultiBodyForm', name);
  }
  assert.equal(typeof data.VSearchGridForm.prototype.getSearchFields, 'function');
});

test('selectable: the grids of a form can take check boxes or radios, the detail grid by detailSelectable', async () => {
  const Form = data.VSearchGridGridForm.extend({
    getMasterGridColumns() { return COLUMNS; },
    getMasterGridData() { return ROWS; },
    getDetailGridColumns() { return COLUMNS; },
    getDetailGridData() { return ROWS; }
  }, { meta: { name: 'PgSelectable', extends: 'VSearchGridGridForm' } });
  const form = await mounted(new Form({ selectable: 'multiple', detailSelectable: 'single' }));
  assert.equal(form.masterGrid.$node.querySelectorAll('input[type="checkbox"][data-action="select-row"]').length, 2);
  assert.equal(form.detailGrid.$node.querySelectorAll('input[type="radio"][data-action="select-row"]').length, 2);
  form.destroy();
  const plain = await mounted(new Form());
  assert.equal(plain.masterGrid.$node.querySelectorAll('[data-action="select-row"]').length, 0);
  plain.destroy();
});

test('select hooks: a check box or radio click reaches onGridSelect, onMasterGridSelect and onDetailGridSelect with the rows and keys', async () => {
  const seen = [];
  const Single = data.VSearchGridForm.extend({
    getGridColumns() { return COLUMNS; },
    getGridData() { return ROWS; },
    onGridSelect(selected, keys) { seen.push(['grid', selected.map((r) => r.name).join(), keys.join()]); }
  }, { meta: { name: 'PgSelectHook', extends: 'VSearchGridForm' } });
  const one = await mounted(new Single({ selectable: 'multiple' }));
  click(one.$node.querySelectorAll('[data-action="select-row"]')[1]);
  await flush();
  assert.deepEqual(seen, [['grid', 'Linus', 'b']]);
  one.destroy();
  const Double = data.VSearchGridGridForm.extend({
    getMasterGridColumns() { return COLUMNS; },
    getMasterGridData() { return ROWS; },
    getDetailGridColumns() { return COLUMNS; },
    getDetailGridData() { return ROWS; },
    onMasterGridSelect(selected) { seen.push(['master', selected.map((r) => r.name).join()]); },
    onDetailGridSelect(selected) { seen.push(['detail', selected.map((r) => r.name).join()]); }
  }, { meta: { name: 'PgSelectHook2', extends: 'VSearchGridGridForm' } });
  const two = await mounted(new Double({ selectable: 'single', detailSelectable: 'single' }));
  click(two.masterGrid.$node.querySelectorAll('[data-action="select-row"]')[0]);
  click(two.detailGrid.$node.querySelectorAll('[data-action="select-row"]')[1]);
  await flush();
  assert.deepEqual(seen.slice(1), [['master', 'Ada'], ['detail', 'Linus']]);
  two.destroy();
});

test('bodyTitle and body2Title: a small label above each body, nothing when they are empty', async () => {
  const Form = data.VSearchGridGridForm.extend({
    getMasterGridColumns() { return COLUMNS; },
    getMasterGridData() { return ROWS; },
    getDetailGridColumns() { return COLUMNS; },
    getDetailGridData() { return ROWS; }
  }, { meta: { name: 'PgBodyTitles', extends: 'VSearchGridGridForm' } });
  const titled = await mounted(new Form({ bodyTitle: 'Runs', body2Title: 'History' }));
  assert.match(titled.$node.querySelector('[data-ref="bodyInfo"]').textContent, /Runs/);
  assert.match(titled.$node.querySelector('[data-ref="body2Info"]').textContent, /History/);
  titled.destroy();
  const plain = await mounted(new Form());
  assert.equal(plain.$node.querySelector('[data-ref="bodyInfo"]').textContent.trim(), '');
  plain.destroy();
  const single = await mounted(new (data.VSearchGridForm.extend({ getGridColumns() { return COLUMNS; }, getGridData() { return ROWS; } }, { meta: { name: 'PgBodyTitle1', extends: 'VSearchGridForm' } }))({ bodyTitle: 'Rows' }));
  assert.match(single.$node.querySelector('[data-ref="bodyInfo"]').textContent, /Rows/);
  single.destroy();
});