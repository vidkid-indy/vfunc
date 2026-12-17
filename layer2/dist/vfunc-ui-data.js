/*! vfunc-ui (vfunc.js layer 2) v1.5.1 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer2/src/_internal/ui.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vsTable !== "function") throw new Error("[vfunc-ui-data] load vfunc-ui.js before this file.");
  var ui_default = vf;

  // layer2/src/_internal/dev.js
  var DEV = false ? true : true;
  function warn(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-ui] " + message);
  }
  __name(warn, "warn");

  // layer2/src/_internal/vf.js
  var vf2 = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf2 || typeof vf2.vfunc !== "function") throw new Error("[vfunc-ui] load vfunc.js before this file.");
  var vf_default = vf2;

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

  // layer2/src/_internal/messages.js
  function msg(key, override, params) {
    if (override != null && override !== "") return override;
    return vf_default.t(key, params);
  }
  __name(msg, "msg");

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
  function hasValue(value, v) {
    if (value == null) return false;
    if (Object.prototype.toString.call(value) === "[object Array]") {
      for (let i = 0; i < value.length; i++) if (String(value[i]) === v) return true;
      return false;
    }
    return String(value) === v;
  }
  __name(hasValue, "hasValue");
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

  // layer2/src/data/grid.js
  var html = ui_default.html;
  function keyOf(row, index, rowKey) {
    const k = rowKey || "id";
    return row != null && typeof row === "object" && row[k] != null ? String(row[k]) : String(index);
  }
  __name(keyOf, "keyOf");
  function compare(a, b) {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    return String(a).localeCompare(String(b));
  }
  __name(compare, "compare");
  function prepared(s) {
    const out = [];
    const data = s.data || [];
    const q = present(s.query) ? String(s.query).toLowerCase() : "";
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (q && s.mode !== "server") {
        let hit = false;
        for (let c = 0; c < s.columns.length && !hit; c++) {
          const v = row == null ? null : row[s.columns[c].key];
          if (v != null && String(v).toLowerCase().indexOf(q) >= 0) hit = true;
        }
        if (!hit) continue;
      }
      out.push({ row, key: keyOf(row, i, s.rowKey), order: i });
    }
    if (s.sort && s.sort.key && s.mode !== "server") {
      const k = s.sort.key;
      const dir = s.sort.dir === "desc" ? -1 : 1;
      out.sort(function(x, y) {
        return dir * compare(x.row && x.row[k], y.row && y.row[k]) || x.order - y.order;
      });
    }
    return out;
  }
  __name(prepared, "prepared");
  function pagesOf(total, pageSize) {
    return Math.max(1, Math.ceil(total / pageSize));
  }
  __name(pagesOf, "pagesOf");
  function view(s) {
    const all = prepared(s);
    const size = Math.max(1, Math.floor(Number(s.pageSize) || 10));
    const total = s.mode === "server" ? Math.max(0, Number(s.total) || 0) : all.length;
    const page = Math.max(1, Math.min(pagesOf(total, size), Math.floor(Number(s.page) || 1)));
    const rows = s.mode === "server" ? all : all.slice((page - 1) * size, page * size);
    return { rows, total, page, size };
  }
  __name(view, "view");
  function render(s) {
    const v = view(s);
    const multiple = s.selectable === "multiple";
    const single = s.selectable === "single";
    const keys = [];
    const data = [];
    for (let i = 0; i < v.rows.length; i++) {
      keys.push(v.rows[i].key);
      data.push(extend({}, v.rows[i].row, { __vfKey: v.rows[i].key }));
    }
    let allOn = keys.length > 0;
    for (let i = 0; i < keys.length; i++) if (!hasValue(s.selected, keys[i])) allOn = false;
    const columns = [];
    if (multiple || single) {
      columns.push({
        key: "",
        label: multiple ? html`<input ${attrs({ type: "checkbox", class: "vf-grid__check", "data-action": "select-all", "aria-label": msg("grid.selectAll"), checked: allOn })}>` : html`<span class="vf-visually-hidden">${msg("grid.select")}</span>`,
        render: /* @__PURE__ */ __name(function(row, index) {
          const key = row.__vfKey;
          return html`<input ${attrs({
            type: multiple ? "checkbox" : "radio",
            class: "vf-grid__check",
            name: single ? s.id + "-select" : null,
            "data-action": "select-row",
            "data-value": key,
            "aria-label": msg("grid.selectRow", null, { index: index + 1 }),
            checked: hasValue(s.selected, key)
          })}>`;
        }, "render")
      });
    }
    for (let c = 0; c < s.columns.length; c++) columns.push(formatted(s.columns[c]));
    const from = v.total ? (v.page - 1) * v.size + 1 : 0;
    const to = v.rows.length ? Math.min(v.total, from + v.rows.length - 1) : from;
    const pager = v.total > v.size ? ui_default.vsPagination({ total: v.total, page: v.page, pageSize: v.size, id: s.id + "-pages" }) : "";
    return html`<div ${attrs({ class: cls("vf-grid", s.className), id: s.id, "data-ref": s.ref, "data-mode": s.mode })}><div ${attrs({ class: "vf-grid__scroll", id: s.id + "-scroll", "data-height": present(s.height) ? true : null })}>${ui_default.vsTable({
      columns,
      data,
      sort: s.sort,
      rowKey: "__vfKey",
      selected: s.selected,
      rowAction: "row",
      __vfRowFocus: s.rowFocus,
      caption: s.caption,
      emptyText: s.emptyText,
      loading: s.loading,
      indexBase: (v.page - 1) * v.size
    })}</div><div class="vf-grid__footer"><p class="vf-grid__range" aria-live="polite">${msg("grid.range", null, {
      from: ui_default.fmt.number(from),
      to: ui_default.fmt.number(Math.max(to, 0)),
      total: ui_default.fmt.number(v.total)
    })}</p>${pager}</div></div>`;
  }
  __name(render, "render");
  function vfGrid(props) {
    const p = props || {};
    function rowsByKey(s, keys) {
      const out = [];
      const data = s.data || [];
      for (let i = 0; i < data.length; i++) if (hasValue(keys, keyOf(data[i], i, s.rowKey))) out.push(data[i]);
      return out;
    }
    __name(rowsByKey, "rowsByKey");
    function select(sender, event, keys) {
      sender.setState({ selected: keys });
      emit(p.onSelect, sender, event, { keys: keys.slice(), rows: rowsByKey(sender.state, keys) });
    }
    __name(select, "select");
    function rowClick(e) {
      const key = e.target.getAttribute("data-value");
      const index = Number(e.target.getAttribute("data-index"));
      const rows = rowsByKey(e.sender.state, [key]);
      emit(p.onRowClick, e.sender, e.event, { row: rows[0] || null, key, index });
    }
    __name(rowClick, "rowClick");
    function applyHeight(self) {
      const box = self.ids[self.state.id + "-scroll"];
      const h = self.state.height;
      if (box && present(h)) box.style.maxHeight = typeof h === "number" ? h + "px" : String(h);
    }
    __name(applyHeight, "applyHeight");
    const selectable = p.selectable === true ? "multiple" : p.selectable === "single" || p.selectable === "multiple" ? p.selectable : "none";
    const state = stateOf(p, "grid", {
      columns: (p.columns || []).slice(),
      data: (p.data || []).slice(),
      mode: p.mode === "server" ? "server" : "client",
      selectable,
      selected: [],
      rowFocus: typeof p.onRowClick === "function",
      page: Math.max(1, Math.floor(Number(p.page) || 1)),
      sort: p.sort || null,
      instance: null
    });
    delete state.options;
    delete state.lib;
    return instance({
      state,
      render,
      delegates: [
        {
          selector: '[data-action="sort"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.target.getAttribute("data-value");
            const now = e.sender.state.sort;
            const dir = now && now.key === key && now.dir === "asc" ? "desc" : "asc";
            e.sender.setState({ sort: { key, dir }, page: 1 });
            emit(p.onSort, e.sender, e.event, { key, dir });
          }, "onEvent")
        },
        {
          selector: '[data-action="page"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const page = Number(e.target.getAttribute("data-page"));
            if (page === e.sender.state.page) return;
            e.sender.setState({ page });
            emit(p.onPage, e.sender, e.event, { page });
          }, "onEvent")
        },
        {
          selector: '[data-action="select-row"]',
          eventType: "change",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.target.getAttribute("data-value");
            const s = e.sender.state;
            let keys;
            if (s.selectable === "single") keys = [key];
            else {
              keys = [];
              for (let i = 0; i < s.selected.length; i++) if (s.selected[i] !== key) keys.push(s.selected[i]);
              if (e.target.checked) keys.push(key);
            }
            select(e.sender, e.event, keys);
          }, "onEvent")
        },
        {
          selector: '[data-action="select-all"]',
          eventType: "change",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const s = e.sender.state;
            const pageKeys = [];
            const v = view(s);
            for (let i = 0; i < v.rows.length; i++) pageKeys.push(v.rows[i].key);
            const keys = [];
            for (let i = 0; i < s.selected.length; i++) if (pageKeys.indexOf(s.selected[i]) < 0) keys.push(s.selected[i]);
            if (e.target.checked) for (let i = 0; i < pageKeys.length; i++) keys.push(pageKeys[i]);
            select(e.sender, e.event, keys);
          }, "onEvent")
        },
        {
          selector: '[data-action="row"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            for (let node2 = e.event.target; node2 && node2 !== e.target; node2 = node2.parentNode) {
              if (/^(A|BUTTON|INPUT|SELECT|TEXTAREA|LABEL)$/.test(node2.tagName)) return;
            }
            rowClick(e);
          }, "onEvent")
        },
        {
          selector: '[data-action="row"]',
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.event.key;
            if (!e.sender.state.rowFocus || e.event.target !== e.target || e.event.repeat) return;
            if (key !== "Enter" && key !== " " && key !== "Spacebar") return;
            e.event.preventDefault();
            rowClick(e);
          }, "onEvent")
        }
      ],
      methods: {
        setData: /* @__PURE__ */ __name(function(data) {
          const s = this.state;
          const next = (data || []).slice();
          const keys = [];
          for (let i = 0; i < next.length; i++) keys.push(keyOf(next[i], i, s.rowKey));
          const kept = [];
          for (let i = 0; i < s.selected.length; i++) if (keys.indexOf(s.selected[i]) >= 0) kept.push(s.selected[i]);
          this.setState({ data: next, selected: kept, page: s.mode === "server" ? s.page : 1, loading: false });
        }, "setData"),
        getData: /* @__PURE__ */ __name(function() {
          return this.state.data.slice();
        }, "getData"),
        setColumns: /* @__PURE__ */ __name(function(columns) {
          this.setState({ columns: (columns || []).slice() });
        }, "setColumns"),
        getSelection: /* @__PURE__ */ __name(function() {
          return rowsByKey(this.state, this.state.selected);
        }, "getSelection"),
        clearSelection: /* @__PURE__ */ __name(function() {
          if (this.state.selected.length) select(this, null, []);
        }, "clearSelection"),
        setPage: /* @__PURE__ */ __name(function(page) {
          this.setState({ page: Math.max(1, Math.floor(Number(page) || 1)) });
        }, "setPage"),
        setQuery: /* @__PURE__ */ __name(function(query) {
          this.setState({ query, page: 1 });
        }, "setQuery"),
        setLoading: /* @__PURE__ */ __name(function(loading) {
          this.setState({ loading: !!loading });
        }, "setLoading"),
        setTotal: /* @__PURE__ */ __name(function(total) {
          this.setState({ total });
        }, "setTotal"),
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.selected.slice();
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(keys) {
          this.setState({ selected: (keys || []).slice() });
        }, "setValue")
      },
      onMount: applyHeight,
      onUpdate: applyHeight
    });
  }
  __name(vfGrid, "vfGrid");

  // layer2/src/_internal/props.js
  function oneOf(prop, value, allowed) {
    if (value == null || value === "") return allowed[0];
    if (allowed.indexOf(value) >= 0) return value;
    if (DEV) warn(prop + ' "' + value + '" is not one of ' + allowed.join(", ") + '; using "' + allowed[0] + '".');
    return allowed[0];
  }
  __name(oneOf, "oneOf");

  // layer2/src/data/geometry.js
  function r2(n) {
    return Math.round(n * 100) / 100;
  }
  __name(r2, "r2");
  function niceStep(span, count) {
    const raw = span / Math.max(1, count);
    const power = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    const f = raw / power;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * power;
  }
  __name(niceStep, "niceStep");
  function niceTicks(lo, hi, count) {
    let min = Math.min(0, lo);
    let max = Math.max(0, hi);
    if (min === max) max = min + 1;
    const step = niceStep(max - min, count || 5);
    min = Math.floor(min / step) * step;
    max = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = min; v <= max + step / 2; v += step) ticks.push(Math.round(v / step) * step);
    return { min, max, ticks };
  }
  __name(niceTicks, "niceTicks");
  function point(cx, cy, radius, angle) {
    return r2(cx + radius * Math.sin(angle)) + " " + r2(cy - radius * Math.cos(angle));
  }
  __name(point, "point");
  function arcPath(cx, cy, radius, inner, a0, a1) {
    if (a1 - a0 >= Math.PI * 2 - 1e-6) {
      const mid = a0 + Math.PI;
      return arcPath(cx, cy, radius, inner, a0, mid) + " " + arcPath(cx, cy, radius, inner, mid, a0 + Math.PI * 2);
    }
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const outer = "M " + point(cx, cy, radius, a0) + " A " + radius + " " + radius + " 0 " + large + " 1 " + point(cx, cy, radius, a1);
    if (!inner) return outer + " L " + r2(cx) + " " + r2(cy) + " Z";
    return outer + " L " + point(cx, cy, inner, a1) + " A " + inner + " " + inner + " 0 " + large + " 0 " + point(cx, cy, inner, a0) + " Z";
  }
  __name(arcPath, "arcPath");

  // layer2/src/data/chart.js
  var html2 = ui_default.html;
  var TYPES = ["bar", "line", "area", "pie", "donut", "sparkline"];
  var COLORS = 8;
  var PAD = { top: 12, right: 12, bottom: 28, left: 48 };
  function normalize(data) {
    const d = data || {};
    const labels = d.labels || [];
    const series = [];
    const list = d.series || [];
    for (let i = 0; i < list.length; i++) {
      const values = [];
      const raw = list[i] && list[i].data || [];
      for (let j = 0; j < raw.length; j++) values.push(Number(raw[j]) || 0);
      series.push({ name: list[i] && list[i].name != null ? String(list[i].name) : String(i + 1), data: values, index: i });
    }
    return { labels, series };
  }
  __name(normalize, "normalize");
  function color(i) {
    return String(i % COLORS);
  }
  __name(color, "color");
  function markAttrs(s, series, index, label, value, className) {
    const text = msg("chart.point", null, { series: series.name, label, value: ui_default.fmt.number(value, s.valueFormat) });
    return {
      class: className,
      "data-series": color(series.index),
      "data-s": series.index,
      "data-index": index,
      "data-action": s.interactive ? "mark" : null,
      tabindex: s.interactive ? 0 : null,
      "aria-label": s.interactive ? text : null
    };
  }
  __name(markAttrs, "markAttrs");
  function cartesian(s, d, visible2, W, H) {
    const plotW = W - PAD.left - PAD.right;
    const plotH = H - PAD.top - PAD.bottom;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < visible2.length; i++) {
      for (let j = 0; j < visible2[i].data.length; j++) {
        lo = Math.min(lo, visible2[i].data[j]);
        hi = Math.max(hi, visible2[i].data[j]);
      }
    }
    const axis = niceTicks(lo === Infinity ? 0 : lo, hi === -Infinity ? 1 : hi, 5);
    const y = /* @__PURE__ */ __name(function(v) {
      return r2(PAD.top + plotH - (v - axis.min) / (axis.max - axis.min) * plotH);
    }, "y");
    const n = Math.max(1, d.labels.length);
    const band = plotW / n;
    const out = [];
    for (let t = 0; t < axis.ticks.length; t++) {
      const ty = y(axis.ticks[t]);
      out.push(html2`<line class="vf-chart__gridline" x1="${PAD.left}" x2="${W - PAD.right}" y1="${ty}" y2="${ty}"></line><text class="vf-chart__tick" x="${PAD.left - 6}" y="${ty}" text-anchor="end" dominant-baseline="middle">${ui_default.fmt.number(axis.ticks[t], s.valueFormat)}</text>`);
    }
    const every = Math.ceil(n / Math.max(1, Math.floor(plotW / 48)));
    for (let i = 0; i < d.labels.length; i += every) {
      out.push(html2`<text class="vf-chart__label" x="${r2(PAD.left + band * (i + 0.5))}" y="${H - 8}" text-anchor="middle">${d.labels[i]}</text>`);
    }
    const zero = y(Math.max(axis.min, Math.min(0, axis.max)));
    if (s.type === "bar") {
      const inner = band * 0.8 / Math.max(1, visible2.length);
      for (let k = 0; k < visible2.length; k++) {
        const series = visible2[k];
        for (let i = 0; i < n && i < series.data.length; i++) {
          const v = series.data[i];
          const top = Math.min(y(v), zero);
          const x = r2(PAD.left + band * i + band * 0.1 + inner * k);
          out.push(html2`<rect ${attrs(markAttrs(s, series, i, d.labels[i], v, "vf-chart__mark vf-chart__bar"))} x="${x}" y="${top}" width="${r2(Math.max(inner - 1, 1))}" height="${r2(Math.max(Math.abs(y(v) - zero), 0.5))}"></rect>`);
        }
      }
    } else {
      for (let k = 0; k < visible2.length; k++) {
        const series = visible2[k];
        const pts = [];
        for (let i = 0; i < n && i < series.data.length; i++) pts.push([r2(PAD.left + band * (i + 0.5)), y(series.data[i])]);
        if (!pts.length) continue;
        let line = "M " + pts[0][0] + " " + pts[0][1];
        for (let i = 1; i < pts.length; i++) line += " L " + pts[i][0] + " " + pts[i][1];
        if (s.type === "area") {
          const area = line + " L " + pts[pts.length - 1][0] + " " + zero + " L " + pts[0][0] + " " + zero + " Z";
          out.push(html2`<path class="vf-chart__area" data-series="${color(series.index)}" d="${area}"></path>`);
        }
        out.push(html2`<path class="vf-chart__line" data-series="${color(series.index)}" d="${line}"></path>`);
        for (let i = 0; i < pts.length; i++) {
          out.push(html2`<circle ${attrs(markAttrs(s, series, i, d.labels[i], series.data[i], "vf-chart__mark vf-chart__point"))} cx="${pts[i][0]}" cy="${pts[i][1]}" r="4"></circle>`);
        }
      }
    }
    return out;
  }
  __name(cartesian, "cartesian");
  function radial(s, d, W, H) {
    const series = d.series[0] || { name: "", data: [], index: 0 };
    const cx = W / 2;
    const cy = H / 2;
    const radius = Math.max(1, Math.min(W, H) / 2 - 8);
    const inner = s.type === "donut" ? r2(radius * 0.6) : 0;
    let total = 0;
    for (let i = 0; i < series.data.length; i++) if (s.hidden.indexOf(i) < 0) total += Math.max(0, series.data[i]);
    const out = [];
    let a = 0;
    for (let i = 0; i < series.data.length; i++) {
      const v = Math.max(0, series.data[i]);
      if (s.hidden.indexOf(i) >= 0 || !v || !total) continue;
      const a1 = a + v / total * Math.PI * 2;
      const slice = { name: d.labels[i] != null ? String(d.labels[i]) : series.name, index: i };
      out.push(html2`<path ${attrs(markAttrs(s, slice, i, d.labels[i], v, "vf-chart__mark vf-chart__slice"))} d="${arcPath(cx, cy, r2(radius), inner, a, a1)}"></path>`);
      a = a1;
    }
    return out;
  }
  __name(radial, "radial");
  function legend(s, d) {
    const radialType = s.type === "pie" || s.type === "donut";
    const names = [];
    if (radialType) for (let i = 0; i < d.labels.length; i++) names.push({ name: d.labels[i], index: i });
    else for (let i = 0; i < d.series.length; i++) names.push({ name: d.series[i].name, index: i });
    if (names.length < 2 && !radialType) return "";
    const items = [];
    for (let i = 0; i < names.length; i++) {
      const shown = s.hidden.indexOf(names[i].index) < 0;
      const swatch = html2`<span class="vf-chart__swatch" data-series="${color(names[i].index)}" aria-hidden="true"></span>`;
      items.push(s.interactive ? html2`<li><button ${attrs({ type: "button", class: "vf-chart__toggle", "data-action": "toggle-series", "data-index": names[i].index, "aria-pressed": shown })}>${swatch}${names[i].name}</button></li>` : html2`<li class="vf-chart__entry">${swatch}${names[i].name}</li>`);
    }
    return html2`<ul class="vf-chart__legend" aria-label="${msg("chart.legend")}">${items}</ul>`;
  }
  __name(legend, "legend");
  function dataTable(s, d) {
    const columns = [{ key: "label", label: "" }];
    for (let i = 0; i < d.series.length; i++) columns.push({ key: "s" + i, label: d.series[i].name, align: "end" });
    const rows = [];
    for (let j = 0; j < d.labels.length; j++) {
      const row = { id: String(j), label: d.labels[j] };
      for (let i = 0; i < d.series.length; i++) row["s" + i] = ui_default.fmt.number(d.series[i].data[j] || 0, s.valueFormat);
      rows.push(row);
    }
    return html2`<div class="vf-visually-hidden">${ui_default.vsTable({ columns, data: rows, caption: s.label || msg("chart.label") })}</div>`;
  }
  __name(dataTable, "dataTable");
  function draw(s) {
    const type = oneOf("vsChart type", s.type, TYPES);
    const d = normalize(s.data);
    if (type === "sparkline") {
      return ui_default.vsSparkline({ data: d.series[0] ? d.series[0].data : [], label: s.label, format: s.valueFormat, id: s.id, className: s.className });
    }
    const st = extend({}, s, { type, hidden: s.hidden || [] });
    const W = Math.max(120, Math.round(Number(s.width) || 600));
    const H = Math.max(80, Math.round(Number(s.height) || 240));
    const visible2 = [];
    for (let i = 0; i < d.series.length; i++) if (st.hidden.indexOf(i) < 0) visible2.push(d.series[i]);
    const marks = type === "pie" || type === "donut" ? radial(st, d, W, H) : cartesian(st, d, visible2, W, H);
    const tooltip = s.interactive ? html2`<div ${attrs({ class: "vf-chart__tooltip", id: s.id + "-tooltip", "aria-hidden": true, hidden: true })}></div>` : "";
    return html2`<figure ${attrs({
      class: cls("vf-chart", s.className),
      id: s.id,
      "data-ref": s.ref,
      "data-type": type,
      "data-animate": s.animate ? true : null
    })}><svg ${attrs({ class: "vf-chart__svg", role: "img", "aria-label": present(s.label) ? s.label : msg("chart.label") })} viewBox="0 0 ${W} ${H}" focusable="false">${marks}</svg>${s.legend === false ? "" : legend(st, d)}${s.dataTable ? dataTable(st, d) : ""}${tooltip}</figure>`;
  }
  __name(draw, "draw");
  function vsChart(props) {
    return draw(extend({}, props || {}, { interactive: false, animate: false }));
  }
  __name(vsChart, "vsChart");
  function vfChart(props) {
    const p = props || {};
    let observer = null;
    let onResize = null;
    let frame = 0;
    let frameKind = "";
    let gone = false;
    function measure(self) {
      const width = self.$node.clientWidth;
      if (width > 0 && Math.abs(width - (self.state.width || 0)) > 1) self.setState({ width });
    }
    __name(measure, "measure");
    function measureLater(self) {
      if (frame) return;
      const run = /* @__PURE__ */ __name(function() {
        frame = 0;
        frameKind = "";
        if (!gone) measure(self);
      }, "run");
      if (typeof window.requestAnimationFrame === "function") {
        frameKind = "raf";
        frame = window.requestAnimationFrame(run);
      } else {
        frameKind = "timer";
        frame = window.setTimeout(run, 16);
      }
    }
    __name(measureLater, "measureLater");
    function cancelMeasure() {
      if (!frame) return;
      if (frameKind === "raf" && typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(frame);
      else if (frameKind === "timer") window.clearTimeout(frame);
      frame = 0;
      frameKind = "";
    }
    __name(cancelMeasure, "cancelMeasure");
    function tip(self, mark, show) {
      const tooltip = self.ids[self.state.id + "-tooltip"];
      if (!tooltip) return;
      if (!show) {
        tooltip.hidden = true;
        return;
      }
      tooltip.textContent = mark.getAttribute("aria-label");
      tooltip.hidden = false;
      const root = self.$node.getBoundingClientRect();
      const r = mark.getBoundingClientRect();
      tooltip.style.left = Math.round(r.left - root.left + r.width / 2) + "px";
      tooltip.style.top = Math.round(r.top - root.top) + "px";
    }
    __name(tip, "tip");
    const state = stateOf(p, "chart", {
      type: oneOf("vfChart type", p.type, TYPES),
      data: p.data || { labels: [], series: [] },
      hidden: [],
      interactive: true,
      animate: true,
      width: 0,
      instance: null
    });
    return instance({
      state,
      render: draw,
      delegates: [
        { selector: '[data-action="mark"]', eventType: "mouseover", onEvent: /* @__PURE__ */ __name(function(e) {
          tip(e.sender, e.target, true);
        }, "onEvent") },
        { selector: '[data-action="mark"]', eventType: "focusin", onEvent: /* @__PURE__ */ __name(function(e) {
          tip(e.sender, e.target, true);
        }, "onEvent") },
        { selector: '[data-action="mark"]', eventType: "mouseout", onEvent: /* @__PURE__ */ __name(function(e) {
          tip(e.sender, e.target, false);
        }, "onEvent") },
        { selector: '[data-action="mark"]', eventType: "focusout", onEvent: /* @__PURE__ */ __name(function(e) {
          tip(e.sender, e.target, false);
        }, "onEvent") },
        {
          selector: '[data-action="mark"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const s = e.sender.state;
            const d = normalize(s.data);
            const si = Number(e.target.getAttribute("data-s"));
            const i = Number(e.target.getAttribute("data-index"));
            const radialType = s.type === "pie" || s.type === "donut";
            const series = radialType ? d.series[0] : d.series[si];
            emit(p.onClick, e.sender, e.event, {
              series: series ? series.name : null,
              index: i,
              label: d.labels[i],
              value: series ? series.data[i] : null
            });
          }, "onEvent")
        },
        {
          selector: '[data-action="toggle-series"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const i = Number(e.target.getAttribute("data-index"));
            const hidden = e.sender.state.hidden.slice();
            const at = hidden.indexOf(i);
            if (at >= 0) hidden.splice(at, 1);
            else hidden.push(i);
            e.sender.setState({ hidden, animate: false });
          }, "onEvent")
        }
      ],
      methods: {
        setData: /* @__PURE__ */ __name(function(data) {
          this.setState({ data: data || { labels: [], series: [] }, hidden: [], animate: true });
        }, "setData"),
        setType: /* @__PURE__ */ __name(function(type) {
          this.setState({ type: oneOf("vfChart type", type, TYPES), hidden: [], animate: true });
        }, "setType"),
        resize: /* @__PURE__ */ __name(function() {
          measure(this);
        }, "resize"),
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.data;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(data) {
          this.setData(data);
        }, "setValue")
      },
      onMount: /* @__PURE__ */ __name(function(self) {
        gone = false;
        measure(self);
        if (typeof window === "undefined") return;
        if (typeof window.ResizeObserver === "function") {
          observer = new window.ResizeObserver(function() {
            measureLater(self);
          });
          observer.observe(self.$node);
        } else {
          onResize = /* @__PURE__ */ __name(function() {
            measure(self);
          }, "onResize");
          window.addEventListener("resize", onResize);
        }
      }, "onMount"),
      onUpdate: /* @__PURE__ */ __name(function(self) {
        self.state.animate = false;
        if (observer) {
          observer.disconnect();
          observer.observe(self.$node);
        }
      }, "onUpdate"),
      onDestroy: /* @__PURE__ */ __name(function() {
        gone = true;
        cancelMeasure();
        if (observer) observer.disconnect();
        if (onResize) window.removeEventListener("resize", onResize);
        observer = null;
        onResize = null;
      }, "onDestroy")
    });
  }
  __name(vfChart, "vfChart");

  // layer2/src/data/tree.js
  var html3 = ui_default.html;
  function kidsOf(item) {
    return item && item.children && item.children.length ? item.children : null;
  }
  __name(kidsOf, "kidsOf");
  function visible(items, expanded, parent, level, out) {
    const list = items || [];
    for (let i = 0; i < list.length; i++) {
      const id = String(list[i].id);
      out.push({ item: list[i], id, parent, level });
      if (kidsOf(list[i]) && hasValue(expanded, id)) visible(list[i].children, expanded, id, level + 1, out);
    }
    return out;
  }
  __name(visible, "visible");
  function find(items, id) {
    const list = items || [];
    for (let i = 0; i < list.length; i++) {
      if (String(list[i].id) === id) return list[i];
      const found = find(list[i].children, id);
      if (found) return found;
    }
    return null;
  }
  __name(find, "find");
  function ids(items, out) {
    const list = items || [];
    for (let i = 0; i < list.length; i++) {
      if (kidsOf(list[i])) out.push(String(list[i].id));
      ids(list[i].children, out);
    }
    return out;
  }
  __name(ids, "ids");
  function leaves(item, out) {
    const kids = kidsOf(item);
    if (!kids) {
      if (!item.disabled) out.push(String(item.id));
      return out;
    }
    for (let i = 0; i < kids.length; i++) leaves(kids[i], out);
    return out;
  }
  __name(leaves, "leaves");
  function checkState(item, p) {
    if (p.cascade !== false && kidsOf(item)) {
      const below = leaves(item, []);
      if (below.length) {
        let n = 0;
        for (let i = 0; i < below.length; i++) if (hasValue(p.checked, below[i])) n++;
        return n === below.length ? "true" : n ? "mixed" : "false";
      }
    }
    return hasValue(p.checked, String(item.id)) ? "true" : "false";
  }
  __name(checkState, "checkState");
  function checkedIds(items, p, out) {
    const list = items || [];
    for (let i = 0; i < list.length; i++) {
      if (checkState(list[i], p) === "true") out.push(String(list[i].id));
      checkedIds(list[i].children, p, out);
    }
    return out;
  }
  __name(checkedIds, "checkedIds");
  function normalize2(items, keys, cascade) {
    const out = [];
    const add = /* @__PURE__ */ __name(function(id) {
      if (!hasValue(out, id)) out.push(id);
    }, "add");
    for (let i = 0; i < (keys || []).length; i++) {
      const id = String(keys[i]);
      const item = find(items, id);
      if (!item) continue;
      if (cascade && kidsOf(item)) {
        const below = leaves(item, []);
        for (let j = 0; j < below.length; j++) add(below[j]);
      } else {
        add(id);
      }
    }
    return out;
  }
  __name(normalize2, "normalize");
  function holder(p, rows) {
    const want = [p.active, p.selected];
    for (let w = 0; w < want.length; w++) {
      if (!present(want[w])) continue;
      for (let i = 0; i < rows.length; i++) if (rows[i].id === String(want[w])) return rows[i].id;
    }
    return rows.length ? rows[0].id : null;
  }
  __name(holder, "holder");
  function node(item, level, p, tab) {
    const id = String(item.id);
    const kids = kidsOf(item);
    const open = !!kids && hasValue(p.expanded, id);
    const check = p.checkable ? checkState(item, p) : null;
    const inner = [];
    if (open) for (let i = 0; i < kids.length; i++) inner.push(node(kids[i], level + 1, p, tab));
    return html3`<li ${attrs({
      class: "vf-tree__item",
      role: "treeitem",
      "aria-level": level,
      "aria-expanded": kids ? open : null,
      "aria-selected": p.checkable ? null : present(p.selected) && String(p.selected) === id,
      "aria-checked": p.checkable ? check : null,
      "aria-disabled": item.disabled ? true : null,
      tabindex: id === tab ? 0 : -1,
      "data-value": id
    })}><div class="vf-tree__row"><span ${attrs({ class: "vf-tree__toggle", "data-action": kids ? "toggle" : null, "data-value": id, "data-state": kids ? open ? "open" : "closed" : null })}></span>${p.checkable ? html3`<span ${attrs({ class: "vf-tree__check", "data-action": item.disabled ? null : "check", "data-value": id, "data-state": check, "aria-hidden": true })}></span>` : ""}<span ${attrs({ class: "vf-tree__label", "data-action": p.checkable ? item.disabled ? null : "check" : "select", "data-value": id })}>${item.label}</span></div>${open ? html3`<ul class="vf-tree__group" role="group">${inner}</ul>` : ""}</li>`;
  }
  __name(node, "node");
  function vsTree(props) {
    const p = extend({}, props);
    if (p.expanded === "all") p.expanded = ids(p.items, []);
    if (p.checkable) p.checked = normalize2(p.items, p.checked, p.cascade !== false);
    const rows = visible(p.items, p.expanded, null, 1, []);
    const tab = holder(p, rows);
    const items = [];
    const list = p.items || [];
    for (let i = 0; i < list.length; i++) items.push(node(list[i], 1, p, tab));
    return html3`<ul ${attrs({ class: cls("vf-tree", p.className), role: "tree", "aria-label": msg("tree.label", p.label), "aria-multiselectable": p.checkable ? true : null, id: p.id, "data-ref": p.ref })}>${items}</ul>`;
  }
  __name(vsTree, "vsTree");
  function vfTree(props) {
    const p = props || {};
    const state = stateOf(p, "tree");
    state.expanded = p.expanded === "all" ? ids(p.items, []) : (p.expanded || []).map(String);
    state.selected = present(p.selected) ? String(p.selected) : null;
    state.active = present(p.active) ? String(p.active) : null;
    state.checkable = !!p.checkable;
    state.checked = normalize2(p.items, p.checked, p.cascade !== false);
    function focusOn(sender, id) {
      const list = sender.$node.querySelectorAll('[role="treeitem"]');
      for (let i = 0; i < list.length; i++) {
        if (list[i].getAttribute("data-value") === id) {
          list[i].focus();
          return;
        }
      }
    }
    __name(focusOn, "focusOn");
    function activate(sender, id) {
      sender.state.active = id;
      sender.refresh();
      focusOn(sender, id);
    }
    __name(activate, "activate");
    function setOpen(sender, event, id, open) {
      const s = sender.state;
      const item = find(s.items, id);
      if (!kidsOf(item) || hasValue(s.expanded, id) === open) return;
      const active = document.activeElement;
      let held = active && sender.$node.contains(active) ? active.getAttribute("data-value") : null;
      const next = [];
      for (let i = 0; i < s.expanded.length; i++) if (s.expanded[i] !== id) next.push(s.expanded[i]);
      if (open) next.push(id);
      s.expanded = next;
      if (held !== null) {
        const rows = visible(s.items, next, null, 1, []);
        let shown = false;
        for (let i = 0; i < rows.length; i++) if (rows[i].id === held) shown = true;
        if (!shown) held = id;
        s.active = held;
      }
      sender.refresh();
      if (held !== null) focusOn(sender, held);
      emit(p.onToggle, sender, event, { id, open, expanded: next.slice() });
    }
    __name(setOpen, "setOpen");
    function choose(sender, event, id) {
      const item = find(sender.state.items, id);
      if (!item || item.disabled) return;
      const changed = sender.state.selected !== id;
      sender.state.selected = id;
      sender.state.active = id;
      sender.refresh();
      focusOn(sender, id);
      if (changed && event) emit(p.onSelect, sender, event, { id, item });
    }
    __name(choose, "choose");
    function toggleCheck(sender, event, id) {
      const s = sender.state;
      const item = find(s.items, id);
      if (!item || item.disabled) return;
      const below = s.cascade !== false && kidsOf(item) ? leaves(item, []) : [];
      const targets = below.length ? below : [id];
      const on = checkState(item, s) !== "true";
      const next = [];
      for (let i = 0; i < s.checked.length; i++) if (!hasValue(targets, s.checked[i])) next.push(s.checked[i]);
      if (on) for (let i = 0; i < targets.length; i++) next.push(targets[i]);
      s.checked = next;
      s.active = id;
      sender.refresh();
      focusOn(sender, id);
      if (event) emit(p.onCheck, sender, event, { id, checked: on, value: checkedIds(s.items, s, []) });
    }
    __name(toggleCheck, "toggleCheck");
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsTree(s);
      }, "render"),
      delegates: [
        { selector: '[data-action="check"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          toggleCheck(e.sender, e.event, e.target.getAttribute("data-value"));
        }, "onEvent") },
        { selector: '[data-action="select"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          choose(e.sender, e.event, e.target.getAttribute("data-value"));
        }, "onEvent") },
        {
          selector: '[data-action="toggle"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const id = e.target.getAttribute("data-value");
            setOpen(e.sender, e.event, id, !hasValue(e.sender.state.expanded, id));
          }, "onEvent")
        },
        {
          selector: '[role="treeitem"]',
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const s = e.sender.state;
            const id = e.target.getAttribute("data-value");
            const rows = visible(s.items, s.expanded, null, 1, []);
            let at = -1;
            for (let i = 0; i < rows.length; i++) if (rows[i].id === id) at = i;
            if (at < 0) return;
            const key = e.event.key;
            const open = hasValue(s.expanded, id);
            const kids = kidsOf(rows[at].item);
            let to = null;
            if (key === "ArrowDown" || key === "Down") to = rows[Math.min(rows.length - 1, at + 1)].id;
            else if (key === "ArrowUp" || key === "Up") to = rows[Math.max(0, at - 1)].id;
            else if (key === "Home") to = rows[0].id;
            else if (key === "End") to = rows[rows.length - 1].id;
            else if (key === "ArrowRight" || key === "Right") {
              if (kids && !open) {
                e.event.preventDefault();
                setOpen(e.sender, e.event, id, true);
                return;
              }
              if (kids) to = rows[at + 1].id;
            } else if (key === "ArrowLeft" || key === "Left") {
              if (kids && open) {
                e.event.preventDefault();
                setOpen(e.sender, e.event, id, false);
                return;
              }
              if (rows[at].parent) to = rows[at].parent;
            } else if (key === "Enter" || key === " " || key === "Spacebar") {
              e.event.preventDefault();
              if (s.checkable) toggleCheck(e.sender, e.event, id);
              else choose(e.sender, e.event, id);
              return;
            }
            if (to == null) return;
            e.event.preventDefault();
            activate(e.sender, to);
          }, "onEvent")
        }
      ],
      methods: {
        getChecked: /* @__PURE__ */ __name(function() {
          return checkedIds(this.state.items, this.state, []);
        }, "getChecked"),
        setChecked: /* @__PURE__ */ __name(function(keys) {
          this.setState({ checked: normalize2(this.state.items, keys, this.state.cascade !== false) });
        }, "setChecked"),
        checkAll: /* @__PURE__ */ __name(function() {
          const all = [];
          const walk = /* @__PURE__ */ __name(function(list) {
            for (let i = 0; i < (list || []).length; i++) {
              if (!list[i].disabled) all.push(String(list[i].id));
              walk(list[i].children);
            }
          }, "walk");
          walk(this.state.items);
          this.setState({ checked: normalize2(this.state.items, all, this.state.cascade !== false) });
        }, "checkAll"),
        uncheckAll: /* @__PURE__ */ __name(function() {
          this.setState({ checked: [] });
        }, "uncheckAll"),
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.checkable ? checkedIds(this.state.items, this.state, []) : this.state.selected;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(id) {
          if (this.state.checkable) {
            this.setChecked(id || []);
            return;
          }
          const item = present(id) ? find(this.state.items, String(id)) : null;
          this.setState({ selected: item && !item.disabled ? String(id) : null });
        }, "setValue"),
        expand: /* @__PURE__ */ __name(function(id) {
          setOpen(this, null, String(id), true);
        }, "expand"),
        collapse: /* @__PURE__ */ __name(function(id) {
          setOpen(this, null, String(id), false);
        }, "collapse"),
        toggle: /* @__PURE__ */ __name(function(id) {
          setOpen(this, null, String(id), !hasValue(this.state.expanded, String(id)));
        }, "toggle"),
        expandAll: /* @__PURE__ */ __name(function() {
          this.setState({ expanded: ids(this.state.items, []) });
        }, "expandAll"),
        collapseAll: /* @__PURE__ */ __name(function() {
          this.setState({ expanded: [] });
        }, "collapseAll"),
        setItems: /* @__PURE__ */ __name(function(items) {
          this.setState({ items: items || [] });
        }, "setItems")
      }
    });
  }
  __name(vfTree, "vfTree");

  // layer2/src/data/transfer.js
  var html4 = ui_default.html;
  function keyOf2(item) {
    return String(item.key);
  }
  __name(keyOf2, "keyOf");
  function split(items, value) {
    const source = [];
    const target = [];
    const list = items || [];
    for (let i = 0; i < list.length; i++) (hasValue(value, keyOf2(list[i])) ? target : source).push({ item: list[i], index: i });
    return { source, target };
  }
  __name(split, "split");
  function panel(base, side, rows, p) {
    const title = side === "source" ? msg("transfer.source", p.sourceTitle) : msg("transfer.target", p.targetTitle);
    const boxes = [];
    for (let i = 0; i < rows.length; i++) {
      const item = rows[i].item;
      boxes.push(html4`<li class="vf-transfer__item"><label class="vf-transfer__option"><input ${attrs({
        type: "checkbox",
        class: "vf-transfer__check",
        id: base + "-opt-" + rows[i].index,
        "data-action": "check",
        "data-value": keyOf2(item),
        checked: hasValue(p.checked, keyOf2(item)),
        disabled: !!item.disabled
      })}><span>${item.label}</span></label></li>`);
    }
    return html4`<div ${attrs({ class: "vf-transfer__panel", "data-side": side })}><p ${attrs({ class: "vf-transfer__title", id: base + "-" + side + "-title" })}>${title} <span class="vf-transfer__count">${ui_default.fmt.number(rows.length)}</span></p><ul ${attrs({ class: "vf-transfer__list", "aria-labelledby": base + "-" + side + "-title" })}>${boxes.length ? boxes : html4`<li class="vf-transfer__empty">${msg("transfer.empty")}</li>`}</ul></div>`;
  }
  __name(panel, "panel");
  function vsTransfer(props) {
    const p = props || {};
    const base = present(p.id) ? String(p.id) : uid("transfer");
    const sides = split(p.items, p.value);
    let toTarget = false;
    let toSource = false;
    let anyToTarget = false;
    let anyToSource = false;
    for (let i = 0; i < sides.source.length; i++) if (!sides.source[i].item.disabled) anyToTarget = true;
    for (let i = 0; i < sides.target.length; i++) if (!sides.target[i].item.disabled) anyToSource = true;
    for (let i = 0; i < sides.source.length; i++) if (hasValue(p.checked, keyOf2(sides.source[i].item))) toTarget = true;
    for (let i = 0; i < sides.target.length; i++) if (hasValue(p.checked, keyOf2(sides.target[i].item))) toSource = true;
    return html4`<div ${attrs({ class: cls("vf-transfer", p.className), id: base, role: "group", "aria-label": p.label, "data-ref": p.ref })}>${panel(base, "source", sides.source, p)}<div class="vf-transfer__controls">${p.allButtons ? html4`<button ${attrs({ type: "button", class: "vf-transfer__move", "data-action": "all-to-target", "aria-label": msg("transfer.allToTarget"), id: base + "-all-to-target", disabled: !anyToTarget })}>&raquo;</button>` : ""}<button ${attrs({ type: "button", class: "vf-transfer__move", "data-action": "to-target", "aria-label": msg("transfer.toTarget"), id: base + "-to-target", disabled: !toTarget })}>&rsaquo;</button><button ${attrs({ type: "button", class: "vf-transfer__move", "data-action": "to-source", "aria-label": msg("transfer.toSource"), id: base + "-to-source", disabled: !toSource })}>&lsaquo;</button>${p.allButtons ? html4`<button ${attrs({ type: "button", class: "vf-transfer__move", "data-action": "all-to-source", "aria-label": msg("transfer.allToSource"), id: base + "-all-to-source", disabled: !anyToSource })}>&laquo;</button>` : ""}</div>${panel(base, "target", sides.target, p)}</div>`;
  }
  __name(vsTransfer, "vsTransfer");
  function vfTransfer(props) {
    const p = props || {};
    function ordered(items, keys) {
      const out = [];
      const list = items || [];
      for (let i = 0; i < list.length; i++) if (hasValue(keys, keyOf2(list[i]))) out.push(keyOf2(list[i]));
      return out;
    }
    __name(ordered, "ordered");
    function move(sender, event, to, all) {
      const s = sender.state;
      const sides = split(s.items, s.value);
      const from = to === "target" ? sides.source : sides.target;
      const moved = [];
      for (let i = 0; i < from.length; i++) {
        const key = keyOf2(from[i].item);
        if ((all || hasValue(s.checked, key)) && !from[i].item.disabled) moved.push(key);
      }
      if (!moved.length) return;
      const next = [];
      const current = s.value || [];
      if (to === "target") {
        for (let i = 0; i < current.length; i++) next.push(current[i]);
        for (let i = 0; i < moved.length; i++) next.push(moved[i]);
      } else {
        for (let i = 0; i < current.length; i++) if (!hasValue(moved, current[i])) next.push(current[i]);
      }
      const checked = [];
      for (let i = 0; i < s.checked.length; i++) if (!hasValue(moved, s.checked[i])) checked.push(s.checked[i]);
      sender.setState({ value: ordered(s.items, next), checked });
      emit(p.onChange, sender, event, { value: sender.state.value.slice(), moved, to });
    }
    __name(move, "move");
    const state = stateOf(p, "transfer");
    state.value = ordered(p.items, p.value || []);
    state.checked = (p.checked || []).map(String);
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsTransfer(s);
      }, "render"),
      delegates: [
        {
          selector: '[data-action="check"]',
          eventType: "change",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.target.getAttribute("data-value");
            const was = hasValue(e.sender.state.checked, key);
            const next = [];
            const list = e.sender.state.checked;
            for (let i = 0; i < list.length; i++) if (list[i] !== key) next.push(list[i]);
            if (!was) next.push(key);
            e.sender.setState({ checked: next });
          }, "onEvent")
        },
        { selector: '[data-action="to-target"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          move(e.sender, e.event, "target");
        }, "onEvent") },
        { selector: '[data-action="to-source"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          move(e.sender, e.event, "source");
        }, "onEvent") },
        { selector: '[data-action="all-to-target"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          move(e.sender, e.event, "target", true);
        }, "onEvent") },
        { selector: '[data-action="all-to-source"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          move(e.sender, e.event, "source", true);
        }, "onEvent") }
      ],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.value.slice();
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(keys) {
          this.setState({ value: ordered(this.state.items, keys || []) });
        }, "setValue"),
        getChecked: /* @__PURE__ */ __name(function() {
          return this.state.checked.slice();
        }, "getChecked"),
        moveAll: /* @__PURE__ */ __name(function(to) {
          move(this, null, to === "source" ? "source" : "target", true);
        }, "moveAll"),
        setItems: /* @__PURE__ */ __name(function(items) {
          this.setState({ items: items || [], value: ordered(items, this.state.value), checked: ordered(items, this.state.checked) });
        }, "setItems")
      }
    });
  }
  __name(vfTransfer, "vfTransfer");

  // layer2/src/data.js
  var members = {
    vfGrid,
    vsChart,
    vfChart,
    vsTree,
    vfTree,
    vsTransfer,
    vfTransfer
  };
  var hasOwn2 = Object.prototype.hasOwnProperty;
  var conflicts = [];
  for (const key in members) {
    if (!hasOwn2.call(members, key)) continue;
    if (hasOwn2.call(ui_default, key)) {
      if (ui_default[key] !== members[key]) conflicts.push(key);
      continue;
    }
    Object.defineProperty(ui_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  if (DEV && conflicts.length) warn("vf already has " + conflicts.join(", ") + "; the existing members were kept.");
  var data_default = members;
})();
//# sourceMappingURL=vfunc-ui-data.js.map
