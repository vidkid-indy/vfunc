/*! vfunc-app (vfunc.js layer 3) v1.2.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer3/src/_internal/core.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-app-data] load vfunc.js before this file.");
  if (typeof vf.vfGrid !== "function") throw new Error("[vfunc-app-data] load vfunc-ui-data.js before this file.");
  if (typeof vf.VControl !== "function") throw new Error("[vfunc-app-data] load vfunc-app.js before this file.");
  var core_default = vf;

  // layer3/src/_internal/catalog.js
  var list = [{ "name": "VGrid", "meta": { "name": "VGrid", "extends": "VControl", "category": "data", "layer2": "vfGrid", "value": true, "props": { "columns": { "type": "array", "editor": "json" }, "data": { "type": "array", "editor": "json" }, "pageSize": { "type": "number", "editor": "number" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "height": { "type": "string", "editor": "text" }, "rowKey": { "type": "string", "editor": "text", "default": "id" }, "mode": { "type": "enum", "editor": "select", "options": ["client", "server"], "default": "client" }, "total": { "type": "number", "editor": "number" }, "query": { "type": "string", "editor": "text" }, "sort": { "type": "object", "editor": "json" }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "caption": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" } }, "methods": [{ "name": "setData", "signature": "setData(data: unknown[]): void" }, { "name": "getData", "signature": "getData(): unknown[]" }, { "name": "setColumns", "signature": "setColumns(columns: unknown[]): void" }, { "name": "getSelection", "signature": "getSelection(): unknown[]" }, { "name": "clearSelection", "signature": "clearSelection(): void" }, { "name": "setPage", "signature": "setPage(page: number): void" }, { "name": "setQuery", "signature": "setQuery(query: string): void" }, { "name": "setLoading", "signature": "setLoading(loading: boolean): void" }, { "name": "setTotal", "signature": "setTotal(total: number): void" }], "events": [{ "name": "rowClick", "data": "{ row: unknown; key: string; index: number }" }, { "name": "select", "data": "{ keys: string[]; rows: unknown[] }" }, { "name": "sort", "data": '{ key: string; dir: "asc" | "desc" }' }, { "name": "page", "data": "{ page: number }" }] } }, { "name": "VChart", "meta": { "name": "VChart", "extends": "VControl", "category": "data", "layer2": "vfChart", "value": true, "props": { "type": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "data": { "type": "object", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "height": { "type": "number", "editor": "number" }, "width": { "type": "number", "editor": "number" }, "valueFormat": { "type": "object", "editor": "json" }, "legend": { "type": "boolean", "editor": "boolean" }, "dataTable": { "type": "boolean", "editor": "boolean" } }, "methods": [{ "name": "setData", "signature": "setData(data: object): void" }, { "name": "setType", "signature": "setType(type: string): void" }, { "name": "resize", "signature": "resize(): void" }], "events": [{ "name": "click", "data": "{ series: string | null; index: number; label: string | number; value: number | null }" }] } }];
  function metaOf(name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].meta;
    throw new Error("layer3/catalog.json has no class " + name + ".");
  }
  __name(metaOf, "metaOf");

  // layer3/src/data.js
  var define = core_default.VControl.define;
  var VGrid = define({
    meta: metaOf("VGrid"),
    tier: "P",
    callbacks: { rowClick: "onRowClick", select: "onSelect", sort: "onSort", page: "onPage" }
  });
  var VChart = define({
    meta: metaOf("VChart"),
    tier: "P",
    valueProp: "data",
    callbacks: { click: "onClick" }
  });
  var members = { VGrid, VChart };
  var hasOwn = Object.prototype.hasOwnProperty;
  for (const key in members) {
    if (!hasOwn.call(members, key) || hasOwn.call(core_default, key)) continue;
    Object.defineProperty(core_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  var data_default = members;
})();
//# sourceMappingURL=vfunc-app-data.js.map
