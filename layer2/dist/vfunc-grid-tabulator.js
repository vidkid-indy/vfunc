/*! vfunc-ui (vfunc.js layer 2) v1.5.1 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer2/src/_internal/vf.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-ui] load vfunc.js before this file.");
  var vf_default = vf;

  // layer2/src/_internal/common.js
  var counter = 0;
  function uid(prefix) {
    counter += 1;
    return "vf-" + prefix + "-" + counter;
  }
  __name(uid, "uid");
  function present(value) {
    return value != null && value !== "" && value !== false;
  }
  __name(present, "present");
  function extend(target) {
    for (let i = 1; i < arguments.length; i++) {
      const source = arguments[i];
      if (!source) continue;
      for (const key in source) {
        if (key !== "__proto__" && Object.prototype.hasOwnProperty.call(source, key)) target[key] = source[key];
      }
    }
    return target;
  }
  __name(extend, "extend");
  function cls(block, className) {
    return present(className) ? block + " " + className : block;
  }
  __name(cls, "cls");
  function emit(callback, sender, event, data) {
    if (typeof callback === "function") callback({ sender, event: event || null, data: data || {} });
  }
  __name(emit, "emit");

  // layer2/src/_internal/instance.js
  function stateOf(p, prefix, extra) {
    const state = {};
    for (const key in p) {
      if (key !== "__proto__" && Object.prototype.hasOwnProperty.call(p, key) && typeof p[key] !== "function") state[key] = p[key];
    }
    state.id = present(p.id) ? String(p.id) : uid(prefix);
    return extend(state, extra);
  }
  __name(stateOf, "stateOf");
  function instance(spec) {
    const methods = extend({
      getValue: /* @__PURE__ */ __name(function() {
        return this.state.value;
      }, "getValue"),
      setValue: /* @__PURE__ */ __name(function(value) {
        this.setState({ value });
      }, "setValue")
    }, spec.methods);
    for (const name in methods) {
      if (Object.prototype.hasOwnProperty.call(methods, name) && Object.prototype.hasOwnProperty.call(spec.state, name)) {
        delete spec.state[name];
      }
    }
    return vf_default.vfunc({
      replaceRoot: true,
      state: spec.state,
      render: spec.render,
      delegates: spec.delegates || [],
      events: spec.events,
      childs: spec.childs,
      methods,
      onMount: spec.onMount,
      onUpdate: spec.onUpdate,
      onDestroy: spec.onDestroy
    });
  }
  __name(instance, "instance");

  // layer2/src/_internal/format.js
  var DATETIME = { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" };
  var DATE_ONLY = { year: "numeric", month: "2-digit", day: "2-digit" };
  function formatted(col) {
    if (!col.format || col.render) return col;
    const kind = col.format;
    return extend({}, col, {
      align: col.align || (kind === "number" ? "end" : void 0),
      render: /* @__PURE__ */ __name(function(row) {
        const value = row[col.key];
        if (value == null || value === "") return "";
        if (kind === "number") return typeof value === "number" ? vf_default.fmt.number(value) : String(value);
        const when = new Date(typeof value === "string" ? value.replace(" ", "T") : value);
        if (isNaN(when.getTime())) return String(value);
        return vf_default.fmt.date(when, kind === "datetime" ? DATETIME : DATE_ONLY);
      }, "render")
    });
  }
  __name(formatted, "formatted");

  // layer2/src/_internal/dev.js
  var DEV = false ? true : true;
  function warn(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-ui] " + message);
  }
  __name(warn, "warn");

  // layer2/src/_internal/attrs.js
  var ATTR_NAME = /^(?:id|name|class|title|role|type|value|for|form|href|src|alt|label|datetime|scope|placeholder|autocomplete|inputmode|pattern|min|max|step|minlength|maxlength|rows|cols|tabindex|disabled|readonly|required|checked|selected|multiple|hidden|lang|dir|aria-[a-z]+|data-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
  var URL_ATTR = /^(?:href|src)$/;
  var hasOwn = Object.prototype.hasOwnProperty;
  function attrs(map) {
    const out = [];
    for (const name in map) {
      if (!hasOwn.call(map, name)) continue;
      if (!ATTR_NAME.test(name)) {
        if (DEV) warn('attribute "' + name + '" is not allowed in component markup.');
        continue;
      }
      const value = map[name];
      if (value == null || value === false || value === "") {
        if (value === false && /^(aria|data)-/.test(name)) out.push(name + '="false"');
        continue;
      }
      if (value === true) out.push(/^(aria|data)-/.test(name) ? name + '="true"' : name);
      else out.push(name + '="' + vf_default.esc(URL_ATTR.test(name) ? vf_default.safeUrl(value) : value) + '"');
    }
    return vf_default.unsafeHtml(out.join(" "));
  }
  __name(attrs, "attrs");

  // layer2/src/_internal/adapter.js
  var html = vf_default.html;
  function vendorLib(p, globalName, name) {
    const lib = p.lib || (typeof window !== "undefined" ? window[globalName] : null);
    if (!lib) throw new Error("[vfunc-ui] " + name + ": load the vendor library first (global " + globalName + ") or pass it as `lib`.");
    return lib;
  }
  __name(vendorLib, "vendorLib");
  function hostMarkup(s, block) {
    return html`<div ${attrs({ class: cls("vf-adapter " + block, s.className), id: s.id, "data-ref": s.ref })}><div class="vf-adapter__host" data-vf-keep="host"></div></div>`;
  }
  __name(hostMarkup, "hostMarkup");
  function hostOf(self) {
    return self.$node.querySelector('[data-vf-keep="host"]');
  }
  __name(hostOf, "hostOf");
  function textOf(value) {
    if (value == null) return "";
    if (value instanceof vf_default.SafeHtml) {
      const el = vf_default.node(vf_default.html`<span>${value}</span>`);
      return el ? el.textContent : "";
    }
    return String(value);
  }
  __name(textOf, "textOf");
  function cellNode(column, row, index) {
    const value = column.render(row, index);
    const span = document.createElement("span");
    span.appendChild(value instanceof vf_default.SafeHtml ? vf_default.frag(value) : document.createTextNode(value == null ? "" : String(value)));
    return span;
  }
  __name(cellNode, "cellNode");
  function register(members) {
    for (const key in members) {
      if (!Object.prototype.hasOwnProperty.call(members, key) || Object.prototype.hasOwnProperty.call(vf_default, key)) continue;
      Object.defineProperty(vf_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
    }
  }
  __name(register, "register");
  function rowKeyOf(row, rowKey) {
    const k = rowKey || "id";
    return row != null && row[k] != null ? String(row[k]) : "";
  }
  __name(rowKeyOf, "rowKeyOf");

  // layer2/adapters/grid-tabulator/index.js
  var ALIGN = { start: "left", center: "center", end: "right" };
  function columnDefs(columns) {
    const out = [];
    for (let i = 0; i < (columns || []).length; i++) {
      const c = formatted(columns[i]);
      out.push({
        title: vf_default.esc(textOf(c.label)),
        // Tabulator puts the title in as HTML: escaped here
        field: c.key,
        headerSort: !!c.sortable,
        hozAlign: ALIGN[c.align] || void 0,
        formatter: typeof c.render === "function" ? /* @__PURE__ */ (function(col) {
          return function(cell) {
            return cellNode(col, cell.getData(), cell.getRow().getPosition());
          };
        })(c) : void 0
      });
    }
    return out;
  }
  __name(columnDefs, "columnDefs");
  function vfGridTabulator(props) {
    const p = props || {};
    let table = null;
    let built = false;
    let pending = [];
    let unsubscribe = null;
    let lastSort = "";
    let loading = null;
    let silent = false;
    let quiet = 0;
    let shown = 1;
    const state = stateOf(p, "grid-tabulator", {
      columns: (p.columns || []).slice(),
      data: (p.data || []).slice(),
      selectable: p.selectable === true ? "multiple" : p.selectable === "single" || p.selectable === "multiple" ? p.selectable : "none",
      instance: null
    });
    delete state.lib;
    delete state.options;
    function whenBuilt(fn) {
      if (table && built) return fn(table);
      pending.push(fn);
      return void 0;
    }
    __name(whenBuilt, "whenBuilt");
    function quietly(fn) {
      quiet += 1;
      let done;
      try {
        done = fn();
      } catch (err) {
        quiet -= 1;
        throw err;
      }
      const end = /* @__PURE__ */ __name(function() {
        quiet = Math.max(0, quiet - 1);
        if (table && built) shown = table.getPage();
      }, "end");
      if (done && done.then) done.then(end, end);
      else end();
      return done;
    }
    __name(quietly, "quietly");
    function selectKeys(t, keys) {
      if (state.selectable === "none") return;
      const list = state.selectable === "single" ? keys.slice(0, 1) : keys;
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
    __name(selectKeys, "selectKeys");
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return hostMarkup(s, "vf-grid-tabulator");
      }, "render"),
      methods: {
        setData: /* @__PURE__ */ __name(function(data) {
          this.state.data = (data || []).slice();
          const rows = this.state.data;
          return whenBuilt(function(t) {
            const done = quietly(function() {
              return t.setData(rows);
            });
            if (done && done.then) {
              loading = done;
              const settled = /* @__PURE__ */ __name(function() {
                if (loading === done) loading = null;
              }, "settled");
              done.then(settled, settled);
            }
            return done;
          });
        }, "setData"),
        getData: /* @__PURE__ */ __name(function() {
          return this.state.data.slice();
        }, "getData"),
        setColumns: /* @__PURE__ */ __name(function(columns) {
          this.state.columns = (columns || []).slice();
          const defs = columnDefs(this.state.columns);
          return whenBuilt(function(t) {
            return quietly(function() {
              return t.setColumns(defs);
            });
          });
        }, "setColumns"),
        getSelection: /* @__PURE__ */ __name(function() {
          return table && built ? table.getSelectedData() : [];
        }, "getSelection"),
        clearSelection: /* @__PURE__ */ __name(function() {
          const self = this;
          whenBuilt(function(t) {
            if (!t.getSelectedData().length) return;
            selectKeys(t, []);
            emit(p.onSelect, self, null, { keys: [], rows: [] });
          });
        }, "clearSelection"),
        setPage: /* @__PURE__ */ __name(function(page) {
          const n = Math.max(1, Math.floor(Number(page) || 1));
          return whenBuilt(function(t) {
            return quietly(function() {
              return t.setPage(n);
            });
          });
        }, "setPage"),
        setValue: /* @__PURE__ */ __name(function(keys) {
          const list = (keys || []).map(String);
          return whenBuilt(function(t) {
            if (!loading) return selectKeys(t, list);
            return loading.then(function() {
              if (table === t) selectKeys(t, list);
            });
          });
        }, "setValue"),
        getValue: /* @__PURE__ */ __name(function() {
          const rows = this.getSelection();
          const keys = [];
          for (let i = 0; i < rows.length; i++) keys.push(rowKeyOf(rows[i], this.state.rowKey));
          return keys;
        }, "getValue")
      },
      onMount: /* @__PURE__ */ __name(function(self) {
        const Lib = vendorLib(p, "Tabulator", "vfGridTabulator");
        const s = self.state;
        const options = extend({
          data: s.data,
          index: s.rowKey || "id",
          columns: columnDefs(s.columns),
          layout: "fitColumns",
          height: s.height != null ? s.height : false,
          pagination: true,
          paginationSize: Math.max(1, Math.floor(Number(s.pageSize) || 10)),
          selectableRows: s.selectable === "multiple" ? true : s.selectable === "single" ? 1 : false,
          placeholder: vf_default.esc(vf_default.t("emptyState.title"))
        }, p.options);
        table = new Lib(hostOf(self), options);
        self.state.instance = table;
        table.on("tableBuilt", function() {
          built = true;
          const queue = pending;
          pending = [];
          for (let i = 0; i < queue.length; i++) queue[i](table);
        });
        table.on("rowClick", function(e, row) {
          emit(p.onRowClick, self, e, { row: row.getData(), key: String(row.getIndex()), index: row.getPosition() });
        });
        table.on("rowSelectionChanged", function(data) {
          if (!built || silent) return;
          const keys = [];
          for (let i = 0; i < data.length; i++) keys.push(rowKeyOf(data[i], s.rowKey));
          emit(p.onSelect, self, null, { keys, rows: data });
        });
        table.on("pageLoaded", function(page) {
          const changed = page !== shown;
          shown = page;
          if (!built || quiet || !changed) return;
          emit(p.onPage, self, null, { page });
        });
        table.on("dataSorted", function(sorters) {
          const first = sorters && sorters[0];
          const now = first ? first.field + " " + first.dir : "";
          if (!first || now === lastSort) return;
          lastSort = now;
          emit(p.onSort, self, null, { key: first.field, dir: first.dir });
        });
        unsubscribe = vf_default.i18n.subscribe(function() {
          whenBuilt(function(t) {
            if (t.options) t.options.placeholder = vf_default.t("emptyState.title");
            t.redraw(true);
          });
        });
      }, "onMount"),
      onDestroy: /* @__PURE__ */ __name(function(self) {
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
      }, "onDestroy")
    });
  }
  __name(vfGridTabulator, "vfGridTabulator");
  register({ vfGridTabulator });
  var index_default = vfGridTabulator;
})();
//# sourceMappingURL=vfunc-grid-tabulator.js.map
