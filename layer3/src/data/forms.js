// SPDX-License-Identifier: Apache-2.0
//
// The forms that fill their body with a grid, a chart, a frame or a tree (D-051): a search bar over
// one body (VSearchGridForm, VSearchChartForm, VSearchFrameForm) or over a master and a detail
// (VSearch{Grid,Chart}{Grid,Chart,Frame}Form), and VTreeMasterForm (a tree beside its detail).
// They are thin classes on VSearchBodyForm and VMultiBodyForm: each body is a pane made from a role
// (a grid, a chart, a frame or a tree), the hooks of the role have the same names in every form
// (getGridColumns, getMasterGridData, onDetailRowClick …) and `refreshControls()` loads every pane.
// The class of a pane is a static of the form (Grid, Chart, Tree), so a form can use another grid or
// chart class (a third-party one) with `MyForm.extend({ … }, { Grid: VGridAg })`.

import vf from '../_internal/core.js';
import { metaOf } from '../_internal/catalog.js';
import { VGrid, VChart, VTree } from './controls.js';

const VClass = vf.VClass;
const EMPTY_CHART = { labels: [], series: [] };

/**
 * What each pane does. grid: the hooks of the columns and the rows, the click hook and the refresh
 * method; chart, tree: the same without columns; frame: the hook that returns what it shows.
 */
const ROLES = {
  grid: { kind: 'grid', field: 'grid', cols: 'getGridColumns', data: 'getGridData', click: 'onGridRowClick', select: 'onGridSelect', refresh: 'refreshGrid' },
  masterGrid: { kind: 'grid', field: 'masterGrid', cols: 'getMasterGridColumns', data: 'getMasterGridData', click: 'onMasterRowClick', select: 'onMasterGridSelect', refresh: 'refreshMasterGrid' },
  detailGrid: { kind: 'grid', field: 'detailGrid', cols: 'getDetailGridColumns', data: 'getDetailGridData', click: 'onDetailRowClick', select: 'onDetailGridSelect', refresh: 'refreshDetailGrid' },
  chart: { kind: 'chart', field: 'chart', data: 'getChartData', click: 'onChartClick', refresh: 'refreshChart' },
  masterChart: { kind: 'chart', field: 'masterChart', data: 'getMasterChartData', click: 'onMasterChartClick', refresh: 'refreshMasterChart' },
  detailChart: { kind: 'chart', field: 'detailChart', data: 'getDetailChartData', click: 'onDetailChartClick', refresh: 'refreshDetailChart' },
  frame: { kind: 'frame', field: 'frame', layout: 'getFrameLayout', title: 'frameTitle' },
  detailFrame: { kind: 'frame', field: 'detailFrame', layout: 'getDetailFrameLayout', title: 'detailTitle', refresh: 'refreshDetailFrame' },
  tree: { kind: 'tree', field: 'tree', data: 'getTreeData', click: 'onTreeNodeClick', refresh: 'refreshTree' },
  treeDetail: { kind: 'frame', field: 'detailFrame', layout: 'getDetailLayout', title: 'detailTitle', refresh: 'refreshDetail' }
};

/** A small label above a body: the props bodyTitle and body2Title (nothing when they are empty). */
function bodyLabel(text) {
  return text ? new vf.VBadge({ label: text, variant: 'info' }) : null;
}

const cap = (name) => name.charAt(0).toUpperCase() + name.slice(1);
const empty = () => [];
const nothing = () => null;
const noop = () => {};

/** Chart data as the chart takes it: { labels, series }. A list of { label, value } is accepted too. */
function chartData(data) {
  if (!data) return EMPTY_CHART;
  if (!Array.isArray(data)) return data;
  return { labels: data.map((row) => row.label), series: [{ name: '', data: data.map((row) => row.value) }] };
}

/** Puts what the frame hook returns into the frame, in place of what was there. */
function fillFrame(form, role) {
  const spec = ROLES[role];
  const frame = form[spec.field];
  if (!frame) return;
  if (frame.content) {
    frame.remove(frame.content);
    frame.content = null;
  }
  const content = form[spec.layout]();
  if (content) frame.content = frame.add(content, 'body');
}

/** The pane of a role: made when the form builds its layout, kept in the field of the role (form.grid …). */
function makePane(form, role) {
  const spec = ROLES[role];
  const state = form.state;
  let pane;
  if (spec.kind === 'grid') {
    const selectable = role === 'detailGrid' ? state.detailSelectable : state.selectable;
    pane = new (form.constructor.Grid || VGrid)({ columns: form[spec.cols]() || [], pageSize: state.pageSize, selectable: selectable });
    pane.on('rowClick', function (e) { form[spec.click](e.data.row, e.data.index, e.event); });
    pane.on('select', function (e) { form[spec.select](e.data.rows, e.data.keys, e.event); });
  } else if (spec.kind === 'chart') {
    const type = (role === 'detailChart' && state.detailChartType) || state.chartType;
    pane = new (form.constructor.Chart || VChart)({ type: type, data: EMPTY_CHART });
    pane.on('click', function (e) { form[spec.click](e.data, e.event); });
  } else if (spec.kind === 'tree') {
    pane = new (form.constructor.Tree || VTree)({ items: [], expanded: state.expanded });
    pane.on('select', function (e) { form.selectedNode = e.data.item; form[spec.click](e.data.item, e.event); });
  } else {
    pane = new vf.VFrame({ title: state[spec.title] }); // filled by refreshControls() like the others
  }
  form[spec.field] = pane;
  return pane;
}

/** Loads a pane: a grid its rows, a chart its data, a tree its nodes, a frame what it shows. */
function refresh(form, role) {
  const spec = ROLES[role];
  const pane = form[spec.field];
  if (!pane) return undefined;
  if (spec.kind === 'frame') return fillFrame(form, role);
  return Promise.resolve(form[spec.data]()).then(function (data) {
    if (form[spec.field] !== pane) return;
    if (spec.kind === 'chart') pane.setData(chartData(data));
    else if (spec.kind === 'tree') pane.setItems(data || []);
    else pane.setData(data || []);
  });
}

/**
 * @param {string} name - a catalog.json entry
 * @param {Function} Parent - VSearchBodyForm or VMultiBodyForm
 * @param {Object<string, string>} panes - the area of each body → the role of its pane
 * @param {Object} [statics] - Grid, Chart or Tree
 * @param {Object} [defaults] - props the form starts with
 */
function defineForm(name, Parent, panes, statics, defaults) {
  const members = {};
  const roles = [];
  Object.keys(panes).forEach(function (area) {
    const role = panes[area];
    roles.push(role);
    members['get' + cap(area) + 'Layout'] = function () { return makePane(this, role); };
  });
  roles.forEach(function (role) {
    const spec = ROLES[role];
    if (spec.cols) members[spec.cols] = empty;
    if (spec.data) members[spec.data] = empty;
    if (spec.click) members[spec.click] = noop;
    if (spec.select) members[spec.select] = noop;
    if (spec.layout) members[spec.layout] = nothing;
    if (spec.refresh) members[spec.refresh] = function () { return refresh(this, role); };
  });
  if (panes.body) members.getBodyInfoLayout = function () { return bodyLabel(this.state.bodyTitle); };
  if (panes.body2) members.getBody2InfoLayout = function () { return bodyLabel(this.state.body2Title); };
  members.refreshControls = function () {
    const self = this;
    return Promise.all(roles.map(function (role) { return refresh(self, role); })).then(function () {});
  };
  if (defaults) {
    members.constructor = function (props) {
      const merged = {};
      Object.keys(defaults).forEach(function (key) { merged[key] = defaults[key]; });
      Object.keys(props || {}).forEach(function (key) { merged[key] = props[key]; });
      Parent.call(this, merged);
    };
  }
  const own = { meta: metaOf(name) };
  Object.keys(statics || {}).forEach(function (key) { own[key] = statics[key]; });
  return VClass.register(Parent.extend(members, own));
}

const Search = vf.VSearchBodyForm;
const Multi = vf.VMultiBodyForm;
const GRID = { Grid: VGrid };
const CHART = { Chart: VChart };
const BOTH = { Grid: VGrid, Chart: VChart };

export const VSearchGridForm = defineForm('VSearchGridForm', Search, { body: 'grid' }, GRID);
export const VSearchChartForm = defineForm('VSearchChartForm', Search, { body: 'chart' }, CHART);
export const VSearchFrameForm = defineForm('VSearchFrameForm', Search, { body: 'frame' });
export const VSearchGridGridForm = defineForm('VSearchGridGridForm', Multi, { body: 'masterGrid', body2: 'detailGrid' }, GRID);
export const VSearchGridChartForm = defineForm('VSearchGridChartForm', Multi, { body: 'masterGrid', body2: 'detailChart' }, BOTH);
export const VSearchChartGridForm = defineForm('VSearchChartGridForm', Multi, { body: 'masterChart', body2: 'detailGrid' }, BOTH);
export const VSearchChartChartForm = defineForm('VSearchChartChartForm', Multi, { body: 'masterChart', body2: 'detailChart' }, CHART);
export const VSearchGridFrameForm = defineForm('VSearchGridFrameForm', Multi, { body: 'masterGrid', body2: 'detailFrame' }, GRID);
export const VSearchChartFrameForm = defineForm('VSearchChartFrameForm', Multi, { body: 'masterChart', body2: 'detailFrame' }, CHART, { split: 'vertical' });
export const VTreeMasterForm = defineForm('VTreeMasterForm', Multi, { body: 'tree', body2: 'treeDetail' }, { Tree: VTree, searchOptional: true });
