/*! vfunc-class (vfunc.js layer 3) v0.8.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer3/src/_internal/core.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-class-thirdparty] load vfunc.js before this file.");
  if (typeof vf.VControl !== "function") throw new Error("[vfunc-class-thirdparty] load vfunc-class.js before this file.");
  var core_default = vf;

  // layer3/src/_internal/catalog.js
  var list = [{ "name": "VGridAg", "meta": { "name": "VGridAg", "extends": "VControl", "category": "data", "layer2": "vfGridAg", "value": true, "props": { "columns": { "type": "array", "editor": "json" }, "data": { "type": "array", "editor": "json" }, "pageSize": { "type": "number", "editor": "number" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "height": { "type": "string", "editor": "text" }, "rowKey": { "type": "string", "editor": "text", "default": "id" }, "mode": { "type": "enum", "editor": "select", "options": ["client", "server"], "default": "client" }, "total": { "type": "number", "editor": "number" }, "query": { "type": "string", "editor": "text" }, "sort": { "type": "object", "editor": "json" }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "caption": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" }, "options": { "type": "object", "editor": "json" } }, "methods": [{ "name": "setData", "signature": "setData(data: unknown[]): void" }, { "name": "getData", "signature": "getData(): unknown[]" }, { "name": "setColumns", "signature": "setColumns(columns: unknown[]): void" }, { "name": "getSelection", "signature": "getSelection(): unknown[]" }, { "name": "clearSelection", "signature": "clearSelection(): void" }, { "name": "setPage", "signature": "setPage(page: number): void" }], "events": [{ "name": "rowClick", "data": "{ row: unknown; key: string; index: number }" }, { "name": "select", "data": "{ keys: string[]; rows: unknown[] }" }, { "name": "sort", "data": '{ key: string; dir: "asc" | "desc" }' }, { "name": "page", "data": "{ page: number }" }] } }, { "name": "VGridTabulator", "meta": { "name": "VGridTabulator", "extends": "VControl", "category": "data", "layer2": "vfGridTabulator", "value": true, "props": { "columns": { "type": "array", "editor": "json" }, "data": { "type": "array", "editor": "json" }, "pageSize": { "type": "number", "editor": "number" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "height": { "type": "string", "editor": "text" }, "rowKey": { "type": "string", "editor": "text", "default": "id" }, "mode": { "type": "enum", "editor": "select", "options": ["client", "server"], "default": "client" }, "total": { "type": "number", "editor": "number" }, "query": { "type": "string", "editor": "text" }, "sort": { "type": "object", "editor": "json" }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "caption": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" }, "options": { "type": "object", "editor": "json" } }, "methods": [{ "name": "setData", "signature": "setData(data: unknown[]): void" }, { "name": "getData", "signature": "getData(): unknown[]" }, { "name": "setColumns", "signature": "setColumns(columns: unknown[]): void" }, { "name": "getSelection", "signature": "getSelection(): unknown[]" }, { "name": "clearSelection", "signature": "clearSelection(): void" }, { "name": "setPage", "signature": "setPage(page: number): void" }], "events": [{ "name": "rowClick", "data": "{ row: unknown; key: string; index: number }" }, { "name": "select", "data": "{ keys: string[]; rows: unknown[] }" }, { "name": "sort", "data": '{ key: string; dir: "asc" | "desc" }' }, { "name": "page", "data": "{ page: number }" }] } }, { "name": "VChartEcharts", "meta": { "name": "VChartEcharts", "extends": "VControl", "category": "data", "layer2": "vfChartEcharts", "value": true, "props": { "type": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "data": { "type": "object", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "height": { "type": "number", "editor": "number" }, "width": { "type": "number", "editor": "number" }, "valueFormat": { "type": "object", "editor": "json" }, "legend": { "type": "boolean", "editor": "boolean" }, "dataTable": { "type": "boolean", "editor": "boolean" }, "options": { "type": "object", "editor": "json" } }, "methods": [{ "name": "setData", "signature": "setData(data: object): void" }, { "name": "setType", "signature": "setType(type: string): void" }, { "name": "resize", "signature": "resize(): void" }], "events": [{ "name": "click", "data": "{ series: string | null; index: number; label: string | number; value: number | null }" }] } }, { "name": "VChartChartjs", "meta": { "name": "VChartChartjs", "extends": "VControl", "category": "data", "layer2": "vfChartChartjs", "value": true, "props": { "type": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "data": { "type": "object", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "height": { "type": "number", "editor": "number" }, "width": { "type": "number", "editor": "number" }, "valueFormat": { "type": "object", "editor": "json" }, "legend": { "type": "boolean", "editor": "boolean" }, "dataTable": { "type": "boolean", "editor": "boolean" }, "options": { "type": "object", "editor": "json" } }, "methods": [{ "name": "setData", "signature": "setData(data: object): void" }, { "name": "setType", "signature": "setType(type: string): void" }, { "name": "resize", "signature": "resize(): void" }], "events": [{ "name": "click", "data": "{ series: string | null; index: number; label: string | number; value: number | null }" }] } }, { "name": "VEditorSun", "meta": { "name": "VEditorSun", "extends": "VControl", "category": "input", "layer2": "vfEditorSun", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "height": { "type": "string", "editor": "text" }, "readonly": { "type": "boolean", "editor": "boolean", "default": false }, "placeholder": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "buttons": { "type": "array", "editor": "json" }, "options": { "type": "object", "editor": "json" } }, "methods": [{ "name": "getText", "signature": "getText(): string" }, { "name": "isEmpty", "signature": "isEmpty(): boolean" }, { "name": "focus", "signature": "focus(): void" }], "events": [{ "name": "change", "data": "{ value: string }" }] } }, { "name": "VExcelSheetjs", "meta": { "name": "VExcelSheetjs", "extends": null, "category": "data", "methods": [{ "name": "exportRows", "signature": "exportRows(options: { rows: object[]; columns?: { key: string; label?: string }[]; fileName?: string; sheetName?: string; safe?: boolean; lib?: unknown }): Promise<void>" }, { "name": "importRows", "signature": "importRows(file: Blob, options?: { headerMap?: Record<string, string>; sheet?: number | string; lib?: unknown }): Promise<object[]>" }] } }];
  function metaOf(name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].meta;
    throw new Error("layer3/catalog.json has no class " + name + ".");
  }
  __name(metaOf, "metaOf");

  // layer3/src/thirdparty/controls.js
  var define = core_default.VControl.define;
  function wrap(name, spec) {
    const options = { meta: metaOf(name), tier: "P", lib: true };
    for (const key in spec) if (Object.prototype.hasOwnProperty.call(spec, key)) options[key] = spec[key];
    const Control = define(options);
    const make = Control.prototype.makeControls;
    const adapter = Control.meta.layer2;
    Control.prototype.makeControls = function() {
      if (typeof core_default[adapter] !== "function") {
        throw new Error("[vfunc-class-thirdparty] " + name + " needs " + adapter + ": load the vendor library, then its adapter file of layer 2 (vfunc-*.js), before this control is made.");
      }
      return make.apply(this, arguments);
    };
    return Control;
  }
  __name(wrap, "wrap");
  var GRID = { callbacks: { rowClick: "onRowClick", select: "onSelect", sort: "onSort", page: "onPage" } };
  var CHART = { valueProp: "data", callbacks: { click: "onClick" } };
  var VGridAg = wrap("VGridAg", GRID);
  var VGridTabulator = wrap("VGridTabulator", GRID);
  var VChartEcharts = wrap("VChartEcharts", CHART);
  var VChartChartjs = wrap("VChartChartjs", CHART);
  var VEditorSun = wrap("VEditorSun", { callbacks: { change: "onChange" } });
  var applyEditorProps = VEditorSun.prototype.applyProps;
  VEditorSun.prototype.applyProps = function(patch, fns) {
    applyEditorProps.call(this, patch, fns);
    if (this._inner && Object.prototype.hasOwnProperty.call(patch, "readonly")) this._inner.setReadonly(!!patch.readonly);
  };

  // layer3/src/thirdparty/VExcelSheetjs.js
  var FORMULA = /^[=+\-@\t\r]/;
  var UNSAFE_KEY = /^(__proto__|constructor|prototype)$/;
  function xlsx(lib) {
    const found = lib || (typeof window !== "undefined" ? window.XLSX : null);
    if (!found) throw new Error("[vfunc-class-thirdparty] VExcelSheetjs: load SheetJS first (global XLSX) or pass it as `lib`.");
    return found;
  }
  __name(xlsx, "xlsx");
  function harmless(value) {
    return typeof value === "string" && FORMULA.test(value) ? "'" + value : value;
  }
  __name(harmless, "harmless");
  function sheetRows(rows, columns, safe) {
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const row = {};
      if (columns && columns.length) {
        for (let c = 0; c < columns.length; c++) {
          const value = rows[i][columns[c].key];
          row[columns[c].label == null ? columns[c].key : columns[c].label] = safe ? harmless(value == null ? "" : value) : value == null ? "" : value;
        }
      } else {
        for (const key in rows[i]) {
          if (Object.prototype.hasOwnProperty.call(rows[i], key)) row[key] = safe ? harmless(rows[i][key]) : rows[i][key];
        }
      }
      out.push(row);
    }
    return out;
  }
  __name(sheetRows, "sheetRows");
  function bufferOf(file) {
    if (file && typeof file.arrayBuffer === "function") return file.arrayBuffer();
    return new Promise(function(resolve, reject) {
      const reader = new FileReader();
      reader.onload = function() {
        resolve(reader.result);
      };
      reader.onerror = function() {
        reject(reader.error || new Error("The file could not be read."));
      };
      reader.readAsArrayBuffer(file);
    });
  }
  __name(bufferOf, "bufferOf");
  function VExcelSheetjs(props) {
    this.props = props || {};
  }
  __name(VExcelSheetjs, "VExcelSheetjs");
  VExcelSheetjs.prototype.exportRows = function(options) {
    const o = options || {};
    const self = this;
    return new Promise(function(resolve) {
      if (!Array.isArray(o.rows)) throw new TypeError("[vfunc-class-thirdparty] VExcelSheetjs.exportRows needs `rows` (an array).");
      const X = xlsx(o.lib || self.props.lib);
      const sheet = X.utils.json_to_sheet(sheetRows(o.rows, o.columns, o.safe !== false));
      const book = X.utils.book_new();
      X.utils.book_append_sheet(book, sheet, o.sheetName || "Sheet1");
      const name = o.fileName || "export.xlsx";
      X.writeFile(book, /\.xls[xmb]?$/i.test(name) ? name : name + ".xlsx");
      resolve();
    });
  };
  VExcelSheetjs.prototype.importRows = function(file, options) {
    const o = options || {};
    const self = this;
    return new Promise(function(resolve) {
      if (!file) throw new TypeError("[vfunc-class-thirdparty] VExcelSheetjs.importRows needs a file.");
      resolve(xlsx(o.lib || self.props.lib));
    }).then(function(X) {
      return bufferOf(file).then(function(buffer) {
        const book = X.read(new Uint8Array(buffer), { type: "array" });
        const name = typeof o.sheet === "string" ? o.sheet : book.SheetNames[o.sheet || 0];
        if (!book.Sheets[name]) throw new Error('[vfunc-class-thirdparty] VExcelSheetjs: the file has no sheet "' + name + '".');
        const rows = X.utils.sheet_to_json(book.Sheets[name], { defval: "" });
        const map = o.headerMap || {};
        return rows.map(function(row) {
          const mapped = {};
          for (const key in row) {
            if (!Object.prototype.hasOwnProperty.call(row, key)) continue;
            const to = Object.prototype.hasOwnProperty.call(map, key) ? String(map[key]) : key;
            if (!UNSAFE_KEY.test(to)) mapped[to] = row[key];
          }
          return mapped;
        });
      });
    });
  };
  VExcelSheetjs.exportRows = function(options) {
    return new VExcelSheetjs().exportRows(options);
  };
  VExcelSheetjs.importRows = function(file, options) {
    return new VExcelSheetjs().importRows(file, options);
  };
  VExcelSheetjs.meta = metaOf("VExcelSheetjs");
  core_default.VClass.register(VExcelSheetjs);

  // layer3/src/thirdparty.js
  var members = { VGridAg, VGridTabulator, VChartEcharts, VChartChartjs, VEditorSun, VExcelSheetjs };
  var hasOwn = Object.prototype.hasOwnProperty;
  for (const key in members) {
    if (!hasOwn.call(members, key) || hasOwn.call(core_default, key)) continue;
    Object.defineProperty(core_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  var thirdparty_default = members;
})();
//# sourceMappingURL=vfunc-class-thirdparty.js.map
