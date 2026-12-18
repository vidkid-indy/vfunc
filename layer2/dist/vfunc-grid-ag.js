/*! vfunc-ui (vfunc.js layer 2) v1.5.2 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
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
  function token(name) {
    if (typeof window === "undefined" || !window.getComputedStyle) return "";
    return window.getComputedStyle(document.documentElement).getPropertyValue(name).replace(/^\s+|\s+$/g, "");
  }
  __name(token, "token");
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

  // layer2/adapters/grid-ag/index.js
  function theme(lib) {
    if (!lib.themeQuartz || typeof lib.themeQuartz.withParams !== "function") return void 0;
    const params = {
      accentColor: token("--vf-color-primary"),
      foregroundColor: token("--vf-color-text"),
      backgroundColor: token("--vf-color-surface"),
      borderColor: token("--vf-color-border"),
      fontFamily: "inherit"
    };
    for (const k in params) if (Object.prototype.hasOwnProperty.call(params, k) && !params[k]) delete params[k];
    return lib.themeQuartz.withParams(params);
  }
  __name(theme, "theme");
  function columnDefs(columns) {
    const out = [];
    for (let i = 0; i < (columns || []).length; i++) {
      const c = formatted(columns[i]);
      out.push({
        field: c.key,
        colId: c.key,
        headerName: textOf(c.label),
        sortable: !!c.sortable,
        type: c.align === "end" ? "rightAligned" : void 0,
        cellRenderer: typeof c.render === "function" ? /* @__PURE__ */ (function(col) {
          return function(params) {
            return cellNode(col, params.data, params.node.rowIndex);
          };
        })(c) : void 0
      });
    }
    return out;
  }
  __name(columnDefs, "columnDefs");
  function vfGridAg(props) {
    const p = props || {};
    let api = null;
    let unsubscribe = null;
    let wanted = null;
    let shown = 0;
    let expected = -1;
    const state = stateOf(p, "grid-ag", {
      columns: (p.columns || []).slice(),
      data: (p.data || []).slice(),
      selectable: p.selectable === true ? "multiple" : p.selectable === "single" || p.selectable === "multiple" ? p.selectable : "none",
      instance: null
    });
    delete state.lib;
    delete state.options;
    function noRows() {
      return "<span>" + vf_default.esc(vf_default.t("emptyState.title")) + "</span>";
    }
    __name(noRows, "noRows");
    function selectKeys(keys) {
      if (state.selectable === "none") return;
      const list = state.selectable === "single" ? keys.slice(0, 1) : keys;
      api.forEachNode(function(node) {
        node.setSelected(list.indexOf(String(node.id)) >= 0, false, "api");
      });
    }
    __name(selectKeys, "selectKeys");
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return hostMarkup(s, "vf-grid-ag");
      }, "render"),
      methods: {
        setData: /* @__PURE__ */ __name(function(data) {
          this.state.data = (data || []).slice();
          if (api) api.setGridOption("rowData", this.state.data);
        }, "setData"),
        getData: /* @__PURE__ */ __name(function() {
          return this.state.data.slice();
        }, "getData"),
        setColumns: /* @__PURE__ */ __name(function(columns) {
          this.state.columns = (columns || []).slice();
          if (api) api.setGridOption("columnDefs", columnDefs(this.state.columns));
        }, "setColumns"),
        getSelection: /* @__PURE__ */ __name(function() {
          return api ? api.getSelectedRows() : [];
        }, "getSelection"),
        clearSelection: /* @__PURE__ */ __name(function() {
          wanted = null;
          if (!api || !api.getSelectedRows().length) return;
          selectKeys([]);
          emit(p.onSelect, this, null, { keys: [], rows: [] });
        }, "clearSelection"),
        setPage: /* @__PURE__ */ __name(function(page) {
          if (!api) return;
          const last = Math.max(0, api.paginationGetTotalPages() - 1);
          const index = Math.min(last, Math.max(1, Math.floor(Number(page) || 1)) - 1);
          expected = index === api.paginationGetCurrentPage() ? -1 : index;
          api.paginationGoToPage(index);
        }, "setPage"),
        setValue: /* @__PURE__ */ __name(function(keys) {
          const list = (keys || []).map(String);
          if (api) selectKeys(list);
          else wanted = list;
        }, "setValue"),
        getValue: /* @__PURE__ */ __name(function() {
          if (!api && wanted) return wanted.slice();
          const rows = api ? api.getSelectedRows() : [];
          const keys = [];
          for (let i = 0; i < rows.length; i++) keys.push(rowKeyOf(rows[i], this.state.rowKey));
          return keys;
        }, "getValue")
      },
      onMount: /* @__PURE__ */ __name(function(self) {
        const lib = vendorLib(p, "agGrid", "vfGridAg");
        const host = hostOf(self);
        const s = self.state;
        if (s.height != null) host.style.height = typeof s.height === "number" ? s.height + "px" : String(s.height);
        const options = extend({
          theme: theme(lib),
          columnDefs: columnDefs(s.columns),
          rowData: s.data,
          getRowId: /* @__PURE__ */ __name(function(params) {
            return rowKeyOf(params.data, s.rowKey);
          }, "getRowId"),
          pagination: true,
          paginationPageSize: Math.max(1, Math.floor(Number(s.pageSize) || 10)),
          paginationPageSizeSelector: false,
          domLayout: s.height != null ? "normal" : "autoHeight",
          overlayNoRowsTemplate: noRows(),
          rowSelection: s.selectable === "none" ? void 0 : { mode: s.selectable === "single" ? "singleRow" : "multiRow" },
          onRowClicked: /* @__PURE__ */ __name(function(e) {
            emit(p.onRowClick, self, e.event || null, { row: e.data, key: rowKeyOf(e.data, s.rowKey), index: e.rowIndex });
          }, "onRowClicked"),
          onSelectionChanged: /* @__PURE__ */ __name(function(e) {
            if (e.source === "api") return;
            const rows = e.api.getSelectedRows();
            const keys = [];
            for (let i = 0; i < rows.length; i++) keys.push(rowKeyOf(rows[i], s.rowKey));
            emit(p.onSelect, self, null, { keys, rows });
          }, "onSelectionChanged"),
          onPaginationChanged: /* @__PURE__ */ __name(function(e) {
            const now = e.api.paginationGetCurrentPage();
            const moved = now !== shown;
            shown = now;
            if (!e.newPage || !moved) return;
            if (expected === now) {
              expected = -1;
              return;
            }
            expected = -1;
            emit(p.onPage, self, null, { page: now + 1 });
          }, "onPaginationChanged"),
          onSortChanged: /* @__PURE__ */ __name(function(e) {
            const cols = e.api.getColumnState();
            for (let i = 0; i < cols.length; i++) {
              if (cols[i].sort) return emit(p.onSort, self, null, { key: cols[i].colId, dir: cols[i].sort });
            }
          }, "onSortChanged")
        }, p.options);
        api = lib.createGrid(host, options);
        self.state.instance = api;
        if (wanted) selectKeys(wanted);
        wanted = null;
        unsubscribe = vf_default.i18n.subscribe(function() {
          if (!api) return;
          api.setGridOption("overlayNoRowsTemplate", noRows());
          api.refreshCells({ force: true });
        });
      }, "onMount"),
      onDestroy: /* @__PURE__ */ __name(function(self) {
        if (unsubscribe) unsubscribe();
        if (api) api.destroy();
        api = null;
        shown = 0;
        expected = -1;
        unsubscribe = null;
        self.state.instance = null;
      }, "onDestroy")
    });
  }
  __name(vfGridAg, "vfGridAg");
  register({ vfGridAg });
  var index_default = vfGridAg;
})();
//# sourceMappingURL=vfunc-grid-ag.js.map
