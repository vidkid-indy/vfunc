// SPDX-License-Identifier: Apache-2.0
//
// vfGridTabulator — the G-1 grid contract on Tabulator (MIT). The vendor is not bundled (rule 23):
// load tabulator-tables 6.x (dist/js/tabulator.min.js → global Tabulator, dist/css/tabulator.min.css)
// or pass the library as `lib`. No IE11 (Tabulator 6 does not support it): use vf.vfGrid there.
// Tabulator builds asynchronously: calls made before "tableBuilt" are applied when it is built.

import vf from '../../src/_internal/vf.js';
import { extend, emit } from '../../src/_internal/common.js';
import { stateOf, instance } from '../../src/_internal/instance.js';
import { formatted } from '../../src/_internal/format.js';
import { vendorLib, hostMarkup, hostOf, textOf, cellNode, rowKeyOf, register } from '../../src/_internal/adapter.js';

const ALIGN = { start: 'left', center: 'center', end: 'right' };

function columnDefs(columns) {
  const out = [];
  for (let i = 0; i < (columns || []).length; i++) {
    const c = formatted(columns[i]);
    out.push({
      title: vf.esc(textOf(c.label)), // Tabulator puts the title in as HTML: escaped here
      field: c.key,
      headerSort: !!c.sortable,
      hozAlign: ALIGN[c.align] || undefined,
      formatter: typeof c.render === 'function'
        ? (function (col) { return function (cell) { return cellNode(col, cell.getData(), cell.getRow().getPosition()); }; }(c))
        : undefined
    });
  }
  return out;
}

/** vf.vfGrid's props on Tabulator; `options` goes to the Tabulator options as is. */
export function vfGridTabulator(props) {
  const p = props || {};
  let table = null;
  let built = false;
  let pending = [];
  let unsubscribe = null;
  let lastSort = '';
  let loading = null; // the promise of the last setData while the vendor is still loading it
  let silent = false; // a selection made from code is reported by the method, or not at all
  let quiet = 0; // calls from code that may move the page: their pageLoaded is not the user's
  let shown = 1; // the page the vendor shows now
  const state = stateOf(p, 'grid-tabulator', {
    columns: (p.columns || []).slice(),
    data: (p.data || []).slice(),
    selectable: p.selectable === true ? 'multiple' : (p.selectable === 'single' || p.selectable === 'multiple' ? p.selectable : 'none'),
    instance: null
  });
  delete state.lib;
  delete state.options;

  /** Runs now when the table is built, else once it is (the result is returned when run now). */
  function whenBuilt(fn) {
    if (table && built) return fn(table);
    pending.push(fn);
    return undefined;
  }

  /** Runs a vendor call that may load a page; the vendor reports a loaded page for it, which is not a user's choice. */
  function quietly(fn) {
    quiet += 1;
    let done;
    try {
      done = fn();
    } catch (err) {
      quiet -= 1;
      throw err;
    }
    const end = function () { quiet = Math.max(0, quiet - 1); if (table && built) shown = table.getPage(); };
    if (done && done.then) done.then(end, end);
    else end();
    return done;
  }

  /** Selects these rows and no others. */
  function selectKeys(t, keys) {
    if (state.selectable === 'none') return;
    const list = state.selectable === 'single' ? keys.slice(0, 1) : keys;
    silent = true;
    try {
      t.deselectRow();
      const rows = t.getRows();
      for (let i = 0; i < rows.length; i++) {
        if (list.indexOf(rowKeyOf(rows[i].getData(), state.rowKey)) >= 0) rows[i].select();
      }
    } finally {
      silent = false;
    }
  }

  return instance({
    state: state,
    render: function (s) { return hostMarkup(s, 'vf-grid-tabulator'); },
    methods: {
      setData: function (data) {
        this.state.data = (data || []).slice();
        const rows = this.state.data;
        return whenBuilt(function (t) {
          const done = quietly(function () { return t.setData(rows); });
          if (done && done.then) {
            loading = done;
            const settled = function () { if (loading === done) loading = null; };
            done.then(settled, settled);
          }
          return done;
        });
      },
      getData: function () { return this.state.data.slice(); },
      setColumns: function (columns) {
        this.state.columns = (columns || []).slice();
        const defs = columnDefs(this.state.columns);
        return whenBuilt(function (t) { return quietly(function () { return t.setColumns(defs); }); });
      },
      getSelection: function () { return table && built ? table.getSelectedData() : []; },
      clearSelection: function () {
        const self = this;
        whenBuilt(function (t) {
          if (!t.getSelectedData().length) return;
          selectKeys(t, []);
          emit(p.onSelect, self, null, { keys: [], rows: [] });
        });
      },
      setPage: function (page) {
        const n = Math.max(1, Math.floor(Number(page) || 1));
        return whenBuilt(function (t) { return quietly(function () { return t.setPage(n); }); });
      },
      setValue: function (keys) {
        const list = (keys || []).map(String);
        return whenBuilt(function (t) {
          if (!loading) return selectKeys(t, list);
          return loading.then(function () { if (table === t) selectKeys(t, list); });
        });
      },
      getValue: function () {
        const rows = this.getSelection();
        const keys = [];
        for (let i = 0; i < rows.length; i++) keys.push(rowKeyOf(rows[i], this.state.rowKey));
        return keys;
      }
    },
    onMount: function (self) {
      const Lib = vendorLib(p, 'Tabulator', 'vfGridTabulator');
      const s = self.state;
      const options = extend({
        data: s.data,
        index: s.rowKey || 'id',
        columns: columnDefs(s.columns),
        layout: 'fitColumns',
        height: s.height != null ? s.height : false,
        pagination: true,
        paginationSize: Math.max(1, Math.floor(Number(s.pageSize) || 10)),
        selectableRows: s.selectable === 'multiple' ? true : (s.selectable === 'single' ? 1 : false),
        placeholder: vf.esc(vf.t('emptyState.title'))
      }, p.options);
      table = new Lib(hostOf(self), options);
      self.state.instance = table;
      table.on('tableBuilt', function () {
        built = true;
        const queue = pending;
        pending = [];
        for (let i = 0; i < queue.length; i++) queue[i](table);
      });
      table.on('rowClick', function (e, row) {
        emit(p.onRowClick, self, e, { row: row.getData(), key: String(row.getIndex()), index: row.getPosition() });
      });
      table.on('rowSelectionChanged', function (data) {
        if (!built || silent) return;
        const keys = [];
        for (let i = 0; i < data.length; i++) keys.push(rowKeyOf(data[i], s.rowKey));
        emit(p.onSelect, self, null, { keys: keys, rows: data });
      });
      table.on('pageLoaded', function (page) {
        // Only a page the user chose: not the first draw, nor a page loaded for a call from code.
        const changed = page !== shown;
        shown = page;
        if (!built || quiet || !changed) return;
        emit(p.onPage, self, null, { page: page });
      });
      table.on('dataSorted', function (sorters) {
        const first = sorters && sorters[0];
        const now = first ? first.field + ' ' + first.dir : '';
        if (!first || now === lastSort) return;
        lastSort = now;
        emit(p.onSort, self, null, { key: first.field, dir: first.dir });
      });
      unsubscribe = vf.i18n.subscribe(function () {
        whenBuilt(function (t) {
          if (t.options) t.options.placeholder = vf.t('emptyState.title');
          t.redraw(true); // cells with a format are shown again for the new locale
        });
      });
    },
    onDestroy: function (self) {
      if (unsubscribe) unsubscribe();
      if (table) table.destroy();
      table = null;
      built = false;
      pending = [];
      loading = null;
      quiet = 0;
      shown = 1;
      unsubscribe = null;
      self.state.instance = null;
    }
  });
}

register({ vfGridTabulator: vfGridTabulator });

export default vfGridTabulator;
