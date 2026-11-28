/*! vfunc-class (vfunc.js layer 3) v0.8.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer3/src/_internal/core.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-class-data] load vfunc.js before this file.");
  if (typeof vf.vfGrid !== "function") throw new Error("[vfunc-class-data] load vfunc-ui-data.js before this file.");
  if (typeof vf.VControl !== "function") throw new Error("[vfunc-class-data] load vfunc-class.js before this file.");
  var core_default = vf;

  // layer3/src/_internal/catalog.js
  var list = [{ "name": "VGrid", "meta": { "name": "VGrid", "extends": "VControl", "category": "data", "layer2": "vfGrid", "value": true, "props": { "columns": { "type": "array", "editor": "json" }, "data": { "type": "array", "editor": "json" }, "pageSize": { "type": "number", "editor": "number" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "height": { "type": "string", "editor": "text" }, "rowKey": { "type": "string", "editor": "text", "default": "id" }, "mode": { "type": "enum", "editor": "select", "options": ["client", "server"], "default": "client" }, "total": { "type": "number", "editor": "number" }, "query": { "type": "string", "editor": "text" }, "sort": { "type": "object", "editor": "json" }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "caption": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" } }, "methods": [{ "name": "setData", "signature": "setData(data: unknown[]): void" }, { "name": "getData", "signature": "getData(): unknown[]" }, { "name": "setColumns", "signature": "setColumns(columns: unknown[]): void" }, { "name": "getSelection", "signature": "getSelection(): unknown[]" }, { "name": "clearSelection", "signature": "clearSelection(): void" }, { "name": "setPage", "signature": "setPage(page: number): void" }, { "name": "setQuery", "signature": "setQuery(query: string): void" }, { "name": "setLoading", "signature": "setLoading(loading: boolean): void" }, { "name": "setTotal", "signature": "setTotal(total: number): void" }], "events": [{ "name": "rowClick", "data": "{ row: unknown; key: string; index: number }" }, { "name": "select", "data": "{ keys: string[]; rows: unknown[] }" }, { "name": "sort", "data": '{ key: string; dir: "asc" | "desc" }' }, { "name": "page", "data": "{ page: number }" }] } }, { "name": "VChart", "meta": { "name": "VChart", "extends": "VControl", "category": "data", "layer2": "vfChart", "value": true, "props": { "type": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "data": { "type": "object", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "height": { "type": "number", "editor": "number" }, "width": { "type": "number", "editor": "number" }, "valueFormat": { "type": "object", "editor": "json" }, "legend": { "type": "boolean", "editor": "boolean" }, "dataTable": { "type": "boolean", "editor": "boolean" } }, "methods": [{ "name": "setData", "signature": "setData(data: object): void" }, { "name": "setType", "signature": "setType(type: string): void" }, { "name": "resize", "signature": "resize(): void" }], "events": [{ "name": "click", "data": "{ series: string | null; index: number; label: string | number; value: number | null }" }] } }, { "name": "VTree", "meta": { "name": "VTree", "extends": "VControl", "category": "data", "layer2": "vfTree", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "expanded": { "type": "array", "editor": "json" }, "selected": { "type": "string", "editor": "text" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "checkable": { "type": "boolean", "editor": "boolean", "default": false }, "checked": { "type": "array", "editor": "json" }, "cascade": { "type": "boolean", "editor": "boolean", "default": true } }, "methods": [{ "name": "expand", "signature": "expand(id: string): void" }, { "name": "collapse", "signature": "collapse(id: string): void" }, { "name": "toggle", "signature": "toggle(id: string): void" }, { "name": "expandAll", "signature": "expandAll(): void" }, { "name": "collapseAll", "signature": "collapseAll(): void" }, { "name": "setItems", "signature": "setItems(items: unknown[]): void" }, { "name": "getChecked", "signature": "getChecked(): string[]" }, { "name": "setChecked", "signature": "setChecked(ids: string[]): void" }, { "name": "checkAll", "signature": "checkAll(): void" }, { "name": "uncheckAll", "signature": "uncheckAll(): void" }], "events": [{ "name": "select", "data": "{ id: string; item: unknown }" }, { "name": "toggle", "data": "{ id: string; open: boolean; expanded: string[] }" }, { "name": "check", "data": "{ id: string; checked: boolean; value: string[] }" }] } }, { "name": "VTransfer", "meta": { "name": "VTransfer", "extends": "VControl", "category": "input", "layer2": "vfTransfer", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "value": { "type": "array", "editor": "json" }, "checked": { "type": "array", "editor": "json" }, "sourceTitle": { "type": "string", "editor": "text" }, "targetTitle": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "allButtons": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getChecked", "signature": "getChecked(): string[]" }, { "name": "setItems", "signature": "setItems(items: unknown[]): void" }, { "name": "moveAll", "signature": 'moveAll(to?: "target" | "source"): void' }], "events": [{ "name": "change", "data": '{ value: string[]; moved: string[]; to: "target" | "source" }' }] } }, { "name": "VSearchGridForm", "meta": { "name": "VSearchGridForm", "extends": "VSearchBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "pageSize": { "type": "number", "editor": "number", "default": 10 }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "bodyTitle": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "getGridColumns", "kind": "data" }, { "name": "getGridData", "kind": "data" }, { "name": "onGridRowClick", "kind": "event" }, { "name": "onGridSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "refreshGrid", "signature": "refreshGrid(): Promise<void>" }] } }, { "name": "VSearchChartForm", "meta": { "name": "VSearchChartForm", "extends": "VSearchBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "chartType": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "bodyTitle": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "getChartData", "kind": "data" }, { "name": "onChartClick", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "refreshChart", "signature": "refreshChart(): Promise<void>" }] } }, { "name": "VSearchFrameForm", "meta": { "name": "VSearchFrameForm", "extends": "VSearchBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "frameTitle": { "type": "string", "editor": "text" }, "bodyTitle": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "getFrameLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }] } }, { "name": "VSearchGridGridForm", "meta": { "name": "VSearchGridGridForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "pageSize": { "type": "number", "editor": "number", "default": 10 }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "detailSelectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getMasterGridColumns", "kind": "data" }, { "name": "getMasterGridData", "kind": "data" }, { "name": "getDetailGridColumns", "kind": "data" }, { "name": "getDetailGridData", "kind": "data" }, { "name": "onMasterRowClick", "kind": "event" }, { "name": "onMasterGridSelect", "kind": "event" }, { "name": "onDetailRowClick", "kind": "event" }, { "name": "onDetailGridSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshMasterGrid", "signature": "refreshMasterGrid(): Promise<void>" }, { "name": "refreshDetailGrid", "signature": "refreshDetailGrid(): Promise<void>" }] } }, { "name": "VSearchGridChartForm", "meta": { "name": "VSearchGridChartForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "pageSize": { "type": "number", "editor": "number", "default": 10 }, "chartType": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getMasterGridColumns", "kind": "data" }, { "name": "getMasterGridData", "kind": "data" }, { "name": "getDetailChartData", "kind": "data" }, { "name": "onMasterRowClick", "kind": "event" }, { "name": "onMasterGridSelect", "kind": "event" }, { "name": "onDetailChartClick", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshMasterGrid", "signature": "refreshMasterGrid(): Promise<void>" }, { "name": "refreshDetailChart", "signature": "refreshDetailChart(): Promise<void>" }] } }, { "name": "VSearchChartGridForm", "meta": { "name": "VSearchChartGridForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "pageSize": { "type": "number", "editor": "number", "default": 10 }, "chartType": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "detailSelectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getMasterChartData", "kind": "data" }, { "name": "getDetailGridColumns", "kind": "data" }, { "name": "getDetailGridData", "kind": "data" }, { "name": "onMasterChartClick", "kind": "event" }, { "name": "onDetailRowClick", "kind": "event" }, { "name": "onDetailGridSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshMasterChart", "signature": "refreshMasterChart(): Promise<void>" }, { "name": "refreshDetailGrid", "signature": "refreshDetailGrid(): Promise<void>" }] } }, { "name": "VSearchChartChartForm", "meta": { "name": "VSearchChartChartForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "chartType": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "detailChartType": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getMasterChartData", "kind": "data" }, { "name": "getDetailChartData", "kind": "data" }, { "name": "onMasterChartClick", "kind": "event" }, { "name": "onDetailChartClick", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshMasterChart", "signature": "refreshMasterChart(): Promise<void>" }, { "name": "refreshDetailChart", "signature": "refreshDetailChart(): Promise<void>" }] } }, { "name": "VSearchGridFrameForm", "meta": { "name": "VSearchGridFrameForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "pageSize": { "type": "number", "editor": "number", "default": 10 }, "detailTitle": { "type": "string", "editor": "text" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getMasterGridColumns", "kind": "data" }, { "name": "getMasterGridData", "kind": "data" }, { "name": "getDetailFrameLayout", "kind": "render" }, { "name": "onMasterRowClick", "kind": "event" }, { "name": "onMasterGridSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshMasterGrid", "signature": "refreshMasterGrid(): Promise<void>" }, { "name": "refreshDetailFrame", "signature": "refreshDetailFrame(): void" }] } }, { "name": "VSearchChartFrameForm", "meta": { "name": "VSearchChartFrameForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "chartType": { "type": "enum", "editor": "select", "options": ["bar", "line", "area", "pie", "donut", "sparkline"], "default": "bar" }, "detailTitle": { "type": "string", "editor": "text" }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getMasterChartData", "kind": "data" }, { "name": "getDetailFrameLayout", "kind": "render" }, { "name": "onMasterChartClick", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshMasterChart", "signature": "refreshMasterChart(): Promise<void>" }, { "name": "refreshDetailFrame", "signature": "refreshDetailFrame(): void" }] } }, { "name": "VTreeMasterForm", "meta": { "name": "VTreeMasterForm", "extends": "VMultiBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "expanded": { "type": "array", "editor": "json" }, "bodyTitle": { "type": "string", "editor": "text" }, "body2Title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }, { "name": "getTreeData", "kind": "data" }, { "name": "getDetailLayout", "kind": "render" }, { "name": "onTreeNodeClick", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }, { "name": "refreshTree", "signature": "refreshTree(): Promise<void>" }, { "name": "refreshDetail", "signature": "refreshDetail(): void" }] } }];
  function metaOf(name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].meta;
    throw new Error("layer3/catalog.json has no class " + name + ".");
  }
  __name(metaOf, "metaOf");

  // layer3/src/data/controls.js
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
  var VTree = define({
    meta: metaOf("VTree"),
    tier: "P",
    valueProp: "selected",
    callbacks: { select: "onSelect", toggle: "onToggle", check: "onCheck" }
  });
  var applyTreeProps = VTree.prototype.applyProps;
  VTree.prototype.applyProps = function(patch, fns) {
    if (!this._inner || !Object.prototype.hasOwnProperty.call(patch, "checked")) {
      applyTreeProps.call(this, patch, fns);
      return;
    }
    const rest = {};
    for (const key in patch) if (Object.prototype.hasOwnProperty.call(patch, key) && key !== "checked") rest[key] = patch[key];
    applyTreeProps.call(this, rest, fns);
    this._inner.setChecked(patch.checked || []);
  };
  var VTransfer = define({
    meta: metaOf("VTransfer"),
    tier: "P",
    callbacks: { change: "onChange" }
  });

  // layer3/src/data/forms.js
  var VClass = core_default.VClass;
  var EMPTY_CHART = { labels: [], series: [] };
  var ROLES = {
    grid: { kind: "grid", field: "grid", cols: "getGridColumns", data: "getGridData", click: "onGridRowClick", select: "onGridSelect", refresh: "refreshGrid" },
    masterGrid: { kind: "grid", field: "masterGrid", cols: "getMasterGridColumns", data: "getMasterGridData", click: "onMasterRowClick", select: "onMasterGridSelect", refresh: "refreshMasterGrid" },
    detailGrid: { kind: "grid", field: "detailGrid", cols: "getDetailGridColumns", data: "getDetailGridData", click: "onDetailRowClick", select: "onDetailGridSelect", refresh: "refreshDetailGrid" },
    chart: { kind: "chart", field: "chart", data: "getChartData", click: "onChartClick", refresh: "refreshChart" },
    masterChart: { kind: "chart", field: "masterChart", data: "getMasterChartData", click: "onMasterChartClick", refresh: "refreshMasterChart" },
    detailChart: { kind: "chart", field: "detailChart", data: "getDetailChartData", click: "onDetailChartClick", refresh: "refreshDetailChart" },
    frame: { kind: "frame", field: "frame", layout: "getFrameLayout", title: "frameTitle" },
    detailFrame: { kind: "frame", field: "detailFrame", layout: "getDetailFrameLayout", title: "detailTitle", refresh: "refreshDetailFrame" },
    tree: { kind: "tree", field: "tree", data: "getTreeData", click: "onTreeNodeClick", refresh: "refreshTree" },
    treeDetail: { kind: "frame", field: "detailFrame", layout: "getDetailLayout", title: "detailTitle", refresh: "refreshDetail" }
  };
  function bodyLabel(text) {
    return text ? new core_default.VBadge({ label: text, variant: "info" }) : null;
  }
  __name(bodyLabel, "bodyLabel");
  var cap = /* @__PURE__ */ __name((name) => name.charAt(0).toUpperCase() + name.slice(1), "cap");
  var empty = /* @__PURE__ */ __name(() => [], "empty");
  var nothing = /* @__PURE__ */ __name(() => null, "nothing");
  var noop = /* @__PURE__ */ __name(() => {
  }, "noop");
  function chartData(data) {
    if (!data) return EMPTY_CHART;
    if (!Array.isArray(data)) return data;
    return { labels: data.map((row) => row.label), series: [{ name: "", data: data.map((row) => row.value) }] };
  }
  __name(chartData, "chartData");
  function fillFrame(form, role) {
    const spec = ROLES[role];
    const frame = form[spec.field];
    if (!frame) return;
    if (frame.content) {
      frame.remove(frame.content);
      frame.content = null;
    }
    const content = form[spec.layout]();
    if (content) frame.content = frame.add(content, "body");
  }
  __name(fillFrame, "fillFrame");
  function makePane(form, role) {
    const spec = ROLES[role];
    const state = form.state;
    let pane;
    if (spec.kind === "grid") {
      const selectable = role === "detailGrid" ? state.detailSelectable : state.selectable;
      pane = new (form.constructor.Grid || VGrid)({ columns: form[spec.cols]() || [], pageSize: state.pageSize, selectable });
      pane.on("rowClick", function(e) {
        form[spec.click](e.data.row, e.data.index, e.event);
      });
      pane.on("select", function(e) {
        form[spec.select](e.data.rows, e.data.keys, e.event);
      });
    } else if (spec.kind === "chart") {
      const type = role === "detailChart" && state.detailChartType || state.chartType;
      pane = new (form.constructor.Chart || VChart)({ type, data: EMPTY_CHART });
      pane.on("click", function(e) {
        form[spec.click](e.data, e.event);
      });
    } else if (spec.kind === "tree") {
      pane = new (form.constructor.Tree || VTree)({ items: [], expanded: state.expanded });
      pane.on("select", function(e) {
        form.selectedNode = e.data.item;
        form[spec.click](e.data.item, e.event);
      });
    } else {
      pane = new core_default.VFrame({ title: state[spec.title] });
    }
    form[spec.field] = pane;
    return pane;
  }
  __name(makePane, "makePane");
  function refresh(form, role) {
    const spec = ROLES[role];
    const pane = form[spec.field];
    if (!pane) return void 0;
    if (spec.kind === "frame") return fillFrame(form, role);
    return Promise.resolve(form[spec.data]()).then(function(data) {
      if (form[spec.field] !== pane) return;
      if (spec.kind === "chart") pane.setData(chartData(data));
      else if (spec.kind === "tree") pane.setItems(data || []);
      else pane.setData(data || []);
    });
  }
  __name(refresh, "refresh");
  function defineForm(name, Parent, panes, statics, defaults) {
    const members2 = {};
    const roles = [];
    Object.keys(panes).forEach(function(area) {
      const role = panes[area];
      roles.push(role);
      members2["get" + cap(area) + "Layout"] = function() {
        return makePane(this, role);
      };
    });
    roles.forEach(function(role) {
      const spec = ROLES[role];
      if (spec.cols) members2[spec.cols] = empty;
      if (spec.data) members2[spec.data] = empty;
      if (spec.click) members2[spec.click] = noop;
      if (spec.select) members2[spec.select] = noop;
      if (spec.layout) members2[spec.layout] = nothing;
      if (spec.refresh) members2[spec.refresh] = function() {
        return refresh(this, role);
      };
    });
    if (panes.body) members2.getBodyInfoLayout = function() {
      return bodyLabel(this.state.bodyTitle);
    };
    if (panes.body2) members2.getBody2InfoLayout = function() {
      return bodyLabel(this.state.body2Title);
    };
    members2.refreshControls = function() {
      const self = this;
      return Promise.all(roles.map(function(role) {
        return refresh(self, role);
      })).then(function() {
      });
    };
    if (defaults) {
      members2.constructor = function(props) {
        const merged = {};
        Object.keys(defaults).forEach(function(key) {
          merged[key] = defaults[key];
        });
        Object.keys(props || {}).forEach(function(key) {
          merged[key] = props[key];
        });
        Parent.call(this, merged);
      };
    }
    const own = { meta: metaOf(name) };
    Object.keys(statics || {}).forEach(function(key) {
      own[key] = statics[key];
    });
    return VClass.register(Parent.extend(members2, own));
  }
  __name(defineForm, "defineForm");
  var Search = core_default.VSearchBodyForm;
  var Multi = core_default.VMultiBodyForm;
  var GRID = { Grid: VGrid };
  var CHART = { Chart: VChart };
  var BOTH = { Grid: VGrid, Chart: VChart };
  var VSearchGridForm = defineForm("VSearchGridForm", Search, { body: "grid" }, GRID);
  var VSearchChartForm = defineForm("VSearchChartForm", Search, { body: "chart" }, CHART);
  var VSearchFrameForm = defineForm("VSearchFrameForm", Search, { body: "frame" });
  var VSearchGridGridForm = defineForm("VSearchGridGridForm", Multi, { body: "masterGrid", body2: "detailGrid" }, GRID);
  var VSearchGridChartForm = defineForm("VSearchGridChartForm", Multi, { body: "masterGrid", body2: "detailChart" }, BOTH);
  var VSearchChartGridForm = defineForm("VSearchChartGridForm", Multi, { body: "masterChart", body2: "detailGrid" }, BOTH);
  var VSearchChartChartForm = defineForm("VSearchChartChartForm", Multi, { body: "masterChart", body2: "detailChart" }, CHART);
  var VSearchGridFrameForm = defineForm("VSearchGridFrameForm", Multi, { body: "masterGrid", body2: "detailFrame" }, GRID);
  var VSearchChartFrameForm = defineForm("VSearchChartFrameForm", Multi, { body: "masterChart", body2: "detailFrame" }, CHART, { split: "vertical" });
  var VTreeMasterForm = defineForm("VTreeMasterForm", Multi, { body: "tree", body2: "treeDetail" }, { Tree: VTree, searchOptional: true });

  // layer3/src/data.js
  var members = {
    VGrid,
    VChart,
    VTree,
    VTransfer,
    VSearchGridForm,
    VSearchChartForm,
    VSearchFrameForm,
    VSearchGridGridForm,
    VSearchGridChartForm,
    VSearchChartGridForm,
    VSearchChartChartForm,
    VSearchGridFrameForm,
    VSearchChartFrameForm,
    VTreeMasterForm
  };
  var hasOwn = Object.prototype.hasOwnProperty;
  for (const key in members) {
    if (!hasOwn.call(members, key) || hasOwn.call(core_default, key)) continue;
    Object.defineProperty(core_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  var data_default = members;
})();
//# sourceMappingURL=vfunc-class-data.js.map
