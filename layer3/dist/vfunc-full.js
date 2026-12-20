/*! vfunc-class (vfunc.js layer 3) v0.9.3, with vfunc v1.5.2 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target2, value) => __defProp(target2, "name", { value, configurable: true });

  // layer1/src/vfunc.js
  var VERSION = false ? "0.0.0-dev" : "1.5.2";
  var DEV = false ? true : true;
  var hasOwn = Object.prototype.hasOwnProperty;
  function ownValue(obj, key) {
    return obj != null && hasOwn.call(obj, key) ? obj[key] : void 0;
  }
  __name(ownValue, "ownValue");
  function isDangerousKey(key) {
    return key === "__proto__" || key === "constructor" || key === "prototype";
  }
  __name(isDangerousKey, "isDangerousKey");
  var reported = {};
  function report(kind, message) {
    const id = kind + message;
    if (hasOwn.call(reported, id)) return;
    reported[id] = true;
    if (typeof console !== "undefined" && console[kind]) console[kind]("[vfunc] " + message);
  }
  __name(report, "report");
  function warn(message) {
    report("warn", message);
  }
  __name(warn, "warn");
  function safeCall(fn, self2, arg) {
    try {
      return fn.call(self2, arg);
    } catch (err) {
      if (typeof console !== "undefined" && console.error) console.error("[vfunc] error:", err);
      return void 0;
    }
  }
  __name(safeCall, "safeCall");
  function safeMerge(target2, source, deep) {
    for (const key in source) {
      if (!hasOwn.call(source, key) || isDangerousKey(key)) continue;
      const value = source[key];
      if (deep && isPlainObject(value)) {
        const current = hasOwn.call(target2, key) && isPlainObject(target2[key]) ? target2[key] : {};
        target2[key] = safeMerge(current, value, true);
      } else {
        target2[key] = value;
      }
    }
    return target2;
  }
  __name(safeMerge, "safeMerge");
  function isPlainObject(value) {
    if (value === null || typeof value !== "object") return false;
    const proto18 = Object.getPrototypeOf(value);
    return proto18 === Object.prototype || proto18 === null;
  }
  __name(isPlainObject, "isPlainObject");
  var nextTick = /* @__PURE__ */ __name(function(fn) {
    Promise.resolve().then(fn);
  }, "nextTick");
  function protect(target2, members3) {
    for (const key in members3) {
      if (hasOwn.call(members3, key)) {
        Object.defineProperty(target2, key, { value: members3[key], enumerable: true, writable: false, configurable: false });
      }
    }
    return target2;
  }
  __name(protect, "protect");
  var settings = {
    strict: false,
    // unsafe interpolation in vf.html throws instead of being dropped
    strictRender: false
    // warn when render returns a plain string instead of vf.html output
  };
  function config(options) {
    if (options) {
      if ("strict" in options) settings.strict = !!options.strict;
      if ("strictRender" in options) settings.strictRender = !!options.strictRender;
    }
    return { strict: settings.strict, strictRender: settings.strictRender };
  }
  __name(config, "config");
  function unsafe(message) {
    const text = message || "vf.html blocked an unsafe value; use vfunc.js (development build) for details.";
    if (settings.strict) throw new Error("[vfunc] " + text);
    report("error", text);
  }
  __name(unsafe, "unsafe");
  function esc(value) {
    if (value == null) return "";
    const text = String(value);
    if (!/[&<>"']/.test(text)) return text;
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  __name(esc, "esc");
  function nl2br(value) {
    return new SafeHtml(esc(value).replace(/\r\n|\r|\n/g, "<br>"));
  }
  __name(nl2br, "nl2br");
  var SAFE_SCHEMES = { http: 1, https: 1, mailto: 1, tel: 1 };
  function safeUrl(url) {
    if (url == null) return "";
    const text = String(url);
    const compact = text.replace(/[\u0000- \u007f]+/g, "");
    const match = /^([a-z][a-z0-9+.\-]*):/i.exec(compact);
    if (match && !hasOwn.call(SAFE_SCHEMES, match[1].toLowerCase())) return "#";
    return text.trim();
  }
  __name(safeUrl, "safeUrl");
  function SafeHtml(value, text) {
    this.value = value;
    if (text) this._text = true;
  }
  __name(SafeHtml, "SafeHtml");
  SafeHtml.prototype.toString = function() {
    return this.value;
  };
  function unsafeHtml(markup) {
    return new SafeHtml(markup == null ? "" : String(markup));
  }
  __name(unsafeHtml, "unsafeHtml");
  var URL_ATTRS = {
    href: 1,
    src: 1,
    action: 1,
    formaction: 1,
    "xlink:href": 1,
    poster: 1,
    cite: 1,
    background: 1,
    data: 1,
    codebase: 1,
    manifest: 1
  };
  function MarkupScanner() {
    this.state = "text";
    this.tagName = "";
    this.word = "";
    this.lastWord = "";
    this.attrName = "";
    this.quote = "";
    this.value = "";
    this.buffer = "";
  }
  __name(MarkupScanner, "MarkupScanner");
  var SPACE = /\s/;
  var RAW_TAGS = { script: 1, style: 1 };
  MarkupScanner.prototype.closeTag = function() {
    this.state = hasOwn.call(RAW_TAGS, this.tagName) ? "raw" : "text";
    this.buffer = "";
  };
  MarkupScanner.prototype.feed = function(text) {
    for (let i = 0; i < text.length; i++) {
      const c = text.charAt(i);
      switch (this.state) {
        case "text":
          if (c === "<") this.state = "lt";
          break;
        case "lt":
          if (c === "!") {
            this.state = "bang";
            this.buffer = "";
          } else if (c === "/") this.state = "endtag";
          else if (/[A-Za-z]/.test(c)) {
            this.state = "tagname";
            this.tagName = c.toLowerCase();
          } else this.state = c === "<" ? "lt" : "text";
          break;
        case "tagname":
          if (c === ">") this.closeTag();
          else if (SPACE.test(c) || c === "/") {
            this.state = "tag";
            this.lastWord = "";
          } else this.tagName += c.toLowerCase();
          break;
        case "tag":
          if (c === ">") this.closeTag();
          else if (c === "=") {
            this.attrName = this.lastWord;
            this.state = "expect";
          } else if (!SPACE.test(c) && c !== "/") {
            this.state = "attrname";
            this.word = c;
          }
          break;
        case "attrname":
          if (c === ">") this.closeTag();
          else if (c === "=") {
            this.attrName = this.word;
            this.state = "expect";
          } else if (SPACE.test(c) || c === "/") {
            this.lastWord = this.word;
            this.state = "tag";
          } else this.word += c;
          break;
        case "expect":
          if (c === '"' || c === "'") {
            this.quote = c;
            this.value = "";
            this.state = "value";
          } else if (c === ">") this.closeTag();
          else if (!SPACE.test(c)) this.state = "unquoted";
          break;
        case "value":
          if (c === this.quote) {
            this.state = "tag";
            this.lastWord = "";
          } else this.value += c;
          break;
        case "unquoted":
          if (c === ">") this.closeTag();
          else if (SPACE.test(c)) {
            this.state = "tag";
            this.lastWord = "";
          }
          break;
        case "endtag":
          if (c === ">") this.state = "text";
          break;
        case "bang":
          this.buffer += c;
          if (this.buffer === "--") {
            this.state = "comment";
            this.buffer = "";
          } else if (c === ">") this.state = "text";
          else if (this.buffer.length >= 2) this.state = "endtag";
          break;
        case "comment":
          this.buffer = (this.buffer + c).slice(-3);
          if (this.buffer === "-->") this.state = "text";
          break;
        case "raw": {
          this.buffer = (this.buffer + c).slice(-(this.tagName.length + 2));
          if (this.buffer.toLowerCase() === "</" + this.tagName) this.state = "endtag";
          break;
        }
      }
    }
  };
  MarkupScanner.prototype.context = function() {
    switch (this.state) {
      case "text":
      case "comment":
        return { kind: "text" };
      case "value":
        return { kind: "attr", name: this.attrName.toLowerCase(), valueSoFar: this.value };
      case "expect":
      case "unquoted":
        return { kind: "unquoted", name: this.attrName.toLowerCase() };
      case "raw":
        return { kind: this.tagName };
      case "lt":
      case "tagname":
        return { kind: "tagname" };
      default:
        return { kind: "tag" };
    }
  };
  function textValue(value) {
    if (value == null || value === false) return "";
    if (value instanceof SafeHtml) return value.value;
    if (value && value.isvfunc && typeof value.toString === "function") return value.toString();
    if (Array.isArray(value)) {
      let joined = "";
      for (let i = 0; i < value.length; i++) joined += textValue(value[i]);
      return joined;
    }
    if (typeof value === "function") {
      unsafe(DEV && "vf.html: a function was interpolated; call it or pass its result.");
      return "";
    }
    return esc(value);
  }
  __name(textValue, "textValue");
  function plainString(value) {
    if (value == null || value === false) return "";
    if (Array.isArray(value)) return value.join(" ");
    return String(value);
  }
  __name(plainString, "plainString");
  function attrValue(ctx, value) {
    if (/^on/.test(ctx.name)) {
      unsafe(DEV && 'vf.html: interpolation into the event handler attribute "' + ctx.name + '" is not allowed.');
      return "";
    }
    if (ctx.name === "srcdoc") {
      unsafe(DEV && 'vf.html: interpolation into "srcdoc" is not allowed.');
      return "";
    }
    let text = typeof value === "boolean" && /^(aria|data)-/.test(ctx.name) ? String(value) : plainString(value);
    if (hasOwn.call(URL_ATTRS, ctx.name) && !/[:\/?#]/.test(ctx.valueSoFar)) {
      const decoded = ctx.valueSoFar.replace(/&amp;/g, "&");
      if (safeUrl(decoded + text) === "#") text = decoded === "" ? "#" : "";
    }
    return esc(text);
  }
  __name(attrValue, "attrValue");
  function tagValue(value) {
    if (value == null || value === false || value === "") return "";
    if (value instanceof SafeHtml) return value.value;
    const text = plainString(value);
    if (/^[A-Za-z0-9_\-: ]*$/.test(text) && !/(^|\s)on/i.test(text)) return text;
    unsafe(DEV && 'vf.html: only bare attribute names may be interpolated inside a tag; got "' + text + '".');
    return "";
  }
  __name(tagValue, "tagValue");
  var BLOCKED_TAGS = {
    script: 1,
    style: 1,
    iframe: 1,
    frame: 1,
    frameset: 1,
    object: 1,
    embed: 1,
    base: 1,
    meta: 1,
    link: 1,
    noscript: 1,
    template: 1,
    svg: 1,
    math: 1,
    xmp: 1,
    plaintext: 1
  };
  function tagNameValue(value) {
    const text = plainString(value);
    if (/^[A-Za-z][A-Za-z0-9-]*$/.test(text) && !hasOwn.call(BLOCKED_TAGS, text.toLowerCase())) return text;
    unsafe(DEV && 'vf.html: "' + text + '" is not allowed as an interpolated tag name.');
    return "";
  }
  __name(tagNameValue, "tagNameValue");
  var contextCache = typeof WeakMap === "function" ? /* @__PURE__ */ new WeakMap() : null;
  function templateContexts(strings) {
    let entry = contextCache.get(strings);
    if (entry !== void 0) return entry;
    const scanner = new MarkupScanner();
    const contexts = [];
    entry = contexts;
    scanner.feed(strings[0]);
    for (let i = 1; i < strings.length; i++) {
      const state = scanner.state;
      const ctx = scanner.context();
      if (state !== "text" && state !== "value" || state === "value" && hasOwn.call(URL_ATTRS, ctx.name) && i > 1 && contexts[i - 2].kind === "attr" && strings[i - 1].indexOf(scanner.quote) < 0) {
        entry = false;
        break;
      }
      contexts.push(ctx);
      scanner.feed(strings[i]);
    }
    if (entry) entry.text = scanner.state === "text";
    contextCache.set(strings, entry);
    return entry;
  }
  __name(templateContexts, "templateContexts");
  function endsInText(value) {
    if (value == null || typeof value !== "object") return typeof value !== "function";
    if (value instanceof SafeHtml) return value._text === true;
    if (!Array.isArray(value)) return false;
    for (let i = 0; i < value.length; i++) if (!endsInText(value[i])) return false;
    return true;
  }
  __name(endsInText, "endsInText");
  function html(strings) {
    const n = strings.length;
    if (contextCache && strings.raw) {
      let primitive = true;
      for (let i = 1; i < n && primitive; i++) {
        const type = typeof arguments[i];
        primitive = arguments[i] == null || type === "string" || type === "number" || type === "boolean";
      }
      const contexts = primitive && templateContexts(strings);
      if (contexts) {
        let fast = strings[0];
        for (let i = 1; i < n; i++) {
          const ctx = contexts[i - 1];
          fast += (ctx.kind === "text" ? textValue(arguments[i]) : attrValue(ctx, arguments[i])) + strings[i];
        }
        return new SafeHtml(fast, contexts.text);
      }
    }
    const scanner = new MarkupScanner();
    let out = strings[0];
    scanner.feed(strings[0]);
    for (let i = 1; i < strings.length; i++) {
      const value = arguments[i];
      const ctx = scanner.context();
      let piece;
      if (ctx.kind === "text") piece = textValue(value);
      else if (ctx.kind === "attr") piece = attrValue(ctx, value);
      else if (ctx.kind === "tag") piece = tagValue(value);
      else if (ctx.kind === "tagname") piece = tagNameValue(value);
      else {
        unsafe(DEV && (ctx.kind === "unquoted" ? 'vf.html: quote the value of attribute "' + ctx.name + '" (unquoted interpolation is not allowed).' : "vf.html: interpolation inside <" + ctx.kind + "> is not allowed."));
        piece = "";
      }
      if (!(scanner.state === "text" && endsInText(value))) scanner.feed(piece);
      scanner.feed(strings[i]);
      out += piece + strings[i];
    }
    return new SafeHtml(out, scanner.state === "text");
  }
  __name(html, "html");
  function tpl(template, data) {
    const source = String(template == null ? "" : template);
    const strings = [];
    const args = [strings];
    const pattern = /\{([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\}/g;
    let last = 0;
    let m;
    while ((m = pattern.exec(source)) !== null) {
      strings.push(source.slice(last, m.index));
      args.push(lookupPath(data, m[1]));
      last = m.index + m[0].length;
    }
    strings.push(source.slice(last));
    return html.apply(null, args);
  }
  __name(tpl, "tpl");
  function lookupPath(obj, path) {
    const parts = path.split(".");
    let current = obj;
    for (let i = 0; i < parts.length; i++) {
      if (current == null || isDangerousKey(parts[i])) return void 0;
      current = ownValue(current, parts[i]);
    }
    return current;
  }
  __name(lookupPath, "lookupPath");
  var HTML_SINK_PROPS = { innerHTML: 1, outerHTML: 1, srcdoc: 1 };
  var URL_PROPS = { href: 1, src: 1, action: 1, formAction: 1, poster: 1, cite: 1 };
  function assignProps(element, props, where) {
    if (!props) return;
    for (const key in props) {
      if (!hasOwn.call(props, key) || isDangerousKey(key)) continue;
      const value = props[key];
      if (hasOwn.call(HTML_SINK_PROPS, key)) {
        if (DEV) warn(where + ': "' + key + '" is not allowed. Put markup in render or innerHTML and build it with vf.html.');
        continue;
      }
      if (/^on/i.test(key) && typeof value !== "function") {
        if (DEV) warn(where + ': "' + key + '" must be a function; string handlers are not allowed.');
        continue;
      }
      element[key] = hasOwn.call(URL_PROPS, key) && typeof value === "string" ? safeUrl(value) : value;
    }
  }
  __name(assignProps, "assignProps");
  function closest(element, selector) {
    if (element.closest) return element.closest(selector);
    const match = element.matches || element.msMatchesSelector || element.webkitMatchesSelector;
    for (let current = element; current && current.nodeType === 1; current = current.parentNode) {
      if (match.call(current, selector)) return current;
    }
    return null;
  }
  __name(closest, "closest");
  function resolveElement(target2) {
    return typeof target2 === "string" ? document.querySelector(target2) : target2;
  }
  __name(resolveElement, "resolveElement");
  function $(selector, root2) {
    return (root2 || document).querySelector(selector);
  }
  __name($, "$");
  function $$(selector, root2) {
    return Array.prototype.slice.call((root2 || document).querySelectorAll(selector));
  }
  __name($$, "$$");
  function el(tag, props) {
    const element = document.createElement(tag);
    assignProps(element, props, "vf.el");
    return element;
  }
  __name(el, "el");
  function node(markup) {
    const holder = document.createElement("div");
    holder.innerHTML = markup == null ? "" : String(markup);
    return holder.firstElementChild || null;
  }
  __name(node, "node");
  function frag(markup) {
    const fragment = document.createDocumentFragment();
    if (markup != null && markup !== "") {
      const holder = document.createElement("div");
      holder.innerHTML = String(markup);
      while (holder.firstChild) fragment.appendChild(holder.firstChild);
    }
    return fragment;
  }
  __name(frag, "frag");
  function mapByAttribute(root2, attribute) {
    const map = {};
    if (!root2 || !root2.querySelectorAll) return map;
    const list4 = root2.querySelectorAll("[" + attribute + "]");
    for (let i = 0; i < list4.length; i++) {
      const key = attribute === "id" ? list4[i].id : list4[i].getAttribute(attribute);
      if (key && !isDangerousKey(key)) map[key] = list4[i];
    }
    return map;
  }
  __name(mapByAttribute, "mapByAttribute");
  function idMap(root2) {
    return mapByAttribute(root2, "id");
  }
  __name(idMap, "idMap");
  var FORM_TAGS = { INPUT: 1, SELECT: 1, TEXTAREA: 1 };
  var NON_VALUE_INPUTS = { button: 1, submit: 1, reset: 1, image: 1 };
  function toControlMap(target2) {
    if (!target2) return {};
    if (target2.nodeType === 1 || target2.nodeType === 9 || target2.nodeType === 11) {
      const all = idMap(target2);
      const controls = {};
      for (const id in all) {
        if (hasOwn.call(all, id) && hasOwn.call(FORM_TAGS, all[id].tagName)) controls[id] = all[id];
      }
      return controls;
    }
    return target2;
  }
  __name(toControlMap, "toControlMap");
  function readControl(control2) {
    const tag = control2.tagName;
    const type = (control2.type || "").toLowerCase();
    if (tag === "INPUT" && (type === "checkbox" || type === "radio")) return control2.checked;
    if (tag === "SELECT") {
      if (control2.multiple) {
        const selected = [];
        for (let i = 0; i < control2.options.length; i++) {
          if (control2.options[i].selected) selected.push(control2.options[i].value);
        }
        return selected;
      }
      return control2.selectedIndex >= 0 ? control2.options[control2.selectedIndex].value : "";
    }
    return control2.value;
  }
  __name(readControl, "readControl");
  function formValues(target2, options) {
    const controls = toControlMap(target2);
    const skipPassword = !!(options && options.skipPassword);
    const data = {};
    for (const id in controls) {
      if (!hasOwn.call(controls, id) || isDangerousKey(id)) continue;
      const control2 = controls[id];
      if (!control2 || !control2.tagName) continue;
      if (skipPassword && (control2.type || "").toLowerCase() === "password") continue;
      data[id] = readControl(control2);
    }
    return data;
  }
  __name(formValues, "formValues");
  function formReset(target2) {
    const controls = toControlMap(target2);
    for (const id in controls) {
      if (!hasOwn.call(controls, id)) continue;
      const control2 = controls[id];
      if (!control2 || !control2.tagName) continue;
      const tag = control2.tagName;
      const type = (control2.type || "").toLowerCase();
      if (tag === "SELECT") {
        control2.selectedIndex = -1;
        const fallback = control2.getAttribute("user-default");
        if (fallback !== null && fallback !== "") control2.selectedIndex = Number(fallback);
      } else if (tag === "INPUT" && (type === "checkbox" || type === "radio")) {
        control2.checked = false;
      } else if (tag === "TEXTAREA" || tag === "INPUT" && type !== "hidden" && !hasOwn.call(NON_VALUE_INPUTS, type)) {
        control2.value = "";
      }
    }
    return formValues(controls);
  }
  __name(formReset, "formReset");
  var form = protect({}, { values: formValues, reset: formReset });
  var RESERVED = [
    "$node",
    "state",
    "methods",
    "ids",
    "refs",
    "isvfunc",
    "setState",
    "refresh",
    "scheduleRefresh",
    "mount",
    "destroy",
    "toString",
    "valueOf"
  ];
  function isReserved(key) {
    return key.charAt(0) === "_" || isDangerousKey(key) || RESERVED.indexOf(key) >= 0 || key in Object.prototype;
  }
  __name(isReserved, "isReserved");
  function vfunc(options) {
    if (!(this instanceof vfunc)) return new vfunc(options);
    const o = options || {};
    this._cfg = {
      tag: o.tag || "div",
      opts: o.opts || {},
      innerHTML: o.innerHTML || "",
      childs: o.childs || [],
      events: o.events || [],
      delegates: o.delegates || [],
      render: typeof o.render === "function" ? o.render : null,
      replaceRoot: !!o.replaceRoot,
      onEvent: typeof o.onEvent === "function" ? o.onEvent : null,
      onError: typeof o.onError === "function" ? o.onError : null,
      onMount: typeof o.onMount === "function" ? o.onMount : null,
      onUpdate: typeof o.onUpdate === "function" ? o.onUpdate : null,
      onDestroy: typeof o.onDestroy === "function" ? o.onDestroy : null
    };
    this._listeners = [];
    this._accessors = /* @__PURE__ */ Object.create(null);
    this._scheduled = false;
    this._destroyed = false;
    this._mounted = false;
    this._adopted = !!o._adopt;
    this.isvfunc = true;
    this.state = o.state || {};
    this.methods = o.methods || {};
    this.ids = {};
    this.refs = {};
    hide(this, "setState", this.setState.bind(this));
    hide(this, "refresh", this.refresh.bind(this));
    hide(this, "scheduleRefresh", this.scheduleRefresh.bind(this));
    hide(this, "mount", this.mount.bind(this));
    hide(this, "destroy", this.destroy.bind(this));
    for (const name in this.methods) {
      if (hasOwn.call(this.methods, name) && typeof this.methods[name] === "function") {
        this.methods[name] = this.methods[name].bind(this);
      }
    }
    const cfg = this._cfg;
    if (o._adopt) {
      this.$node = o._adopt;
      if (cfg.render || cfg.innerHTML) {
        const kept = collectKept(this.$node);
        const holder = document.createElement(cfg.tag);
        holder.innerHTML = cfg.render ? this._renderMarkup() : String(cfg.innerHTML);
        restoreKept(holder, kept);
        const first = holder.firstElementChild;
        if (DEV && first && this.$node.id && first.id === this.$node.id) {
          warn('attach: render returned the target element itself (id "' + this.$node.id + '"). Render only its inside, or pass replaceRoot: true.');
        }
        while (this.$node.firstChild) this.$node.removeChild(this.$node.firstChild);
        while (holder.firstChild) this.$node.appendChild(holder.firstChild);
      }
    } else {
      const holder = document.createElement(cfg.tag);
      if (cfg.render) holder.innerHTML = this._renderMarkup();
      else if (cfg.innerHTML) holder.innerHTML = String(cfg.innerHTML);
      this.$node = cfg.replaceRoot && holder.firstElementChild ? holder.firstElementChild : holder;
    }
    assignProps(this.$node, cfg.opts, "opts");
    this._mapNodes();
    this._defineStateAccessors(this.state);
    this._defineMethodAccessors();
    this._defineIdAccessors();
    this._bindEvents(false, false);
    this._bindDelegates(false, false);
    this._appendChilds();
  }
  __name(vfunc, "vfunc");
  function hide(target2, key, value) {
    Object.defineProperty(target2, key, { value, configurable: true, writable: true, enumerable: false });
  }
  __name(hide, "hide");
  var proto = vfunc.prototype;
  proto._renderMarkup = function() {
    try {
      const out = this._cfg.render.call(this, this.state);
      if (DEV && settings.strictRender && typeof out === "string" && out !== "") {
        warn("render returned a plain string; build markup with vf.html so values are escaped.");
      }
      return out == null ? "" : String(out);
    } catch (err) {
      this._handleError(err);
      return "";
    }
  };
  proto._handleError = function(err) {
    if (typeof console !== "undefined" && console.error) console.error("[vfunc] error:", err);
    if (this._cfg.onError) {
      try {
        this._cfg.onError.call(this, err);
      } catch (inner) {
      }
    }
  };
  proto._hook = function(name) {
    const fn = this._cfg[name];
    if (!fn) return;
    try {
      fn.call(this, this);
    } catch (err) {
      this._handleError(err);
    }
  };
  proto._mapNodes = function() {
    this.ids = idMap(this.$node);
    this.refs = mapByAttribute(this.$node, "data-ref");
  };
  function collectKept(root2) {
    const kept = {};
    const list4 = root2.querySelectorAll("[data-vf-keep]");
    for (let i = 0; i < list4.length; i++) {
      const element = list4[i];
      const key = element.getAttribute("data-vf-keep");
      if (!key || isDangerousKey(key)) continue;
      const outer = element.parentNode && element.parentNode.nodeType === 1 ? closest(element.parentNode, "[data-vf-keep]") : null;
      if (outer && root2.contains(outer) && outer !== root2) continue;
      if (hasOwn.call(kept, key)) {
        if (DEV) warn('data-vf-keep="' + key + '" is used more than once; only the first element is kept.');
        continue;
      }
      kept[key] = element;
    }
    return kept;
  }
  __name(collectKept, "collectKept");
  function restoreKept(holder, kept) {
    for (const key in kept) {
      if (!hasOwn.call(kept, key)) continue;
      const list4 = holder.querySelectorAll("[data-vf-keep]");
      for (let i = 0; i < list4.length; i++) {
        if (list4[i].getAttribute("data-vf-keep") === key) {
          list4[i].parentNode.replaceChild(kept[key], list4[i]);
          break;
        }
      }
    }
  }
  __name(restoreKept, "restoreKept");
  function sameAction(root2, action) {
    const out = [];
    const list4 = root2.querySelectorAll("[data-action]");
    for (let i = 0; i < list4.length; i++) {
      if (list4[i].getAttribute("data-action") === action) out.push(list4[i]);
    }
    return out;
  }
  __name(sameAction, "sameAction");
  proto._captureFocus = function() {
    if (typeof document === "undefined") return null;
    const active = document.activeElement;
    if (!active || active === this.$node || !this.$node.contains(active)) return null;
    const snapshot = {
      element: active,
      id: active.id || "",
      ref: active.getAttribute("data-ref") || "",
      name: active.getAttribute("name") || "",
      action: active.getAttribute("data-action") || "",
      index: 0,
      start: null,
      end: null
    };
    if (snapshot.action) snapshot.index = sameAction(this.$node, snapshot.action).indexOf(active);
    try {
      snapshot.start = active.selectionStart;
      snapshot.end = active.selectionEnd;
    } catch (e) {
    }
    return snapshot;
  };
  proto._restoreFocus = function(snapshot) {
    if (!snapshot) return;
    let target2 = null;
    if (this.$node.contains(snapshot.element)) target2 = snapshot.element;
    else if (snapshot.id) target2 = ownValue(this.ids, snapshot.id);
    else if (snapshot.ref) target2 = ownValue(this.refs, snapshot.ref);
    else if (snapshot.name) {
      const named = this.$node.querySelectorAll("[name]");
      for (let i = 0; i < named.length && !target2; i++) {
        if (named[i].getAttribute("name") === snapshot.name) target2 = named[i];
      }
    } else if (snapshot.action) {
      target2 = sameAction(this.$node, snapshot.action)[snapshot.index] || null;
    }
    if (!target2 || typeof target2.focus !== "function") return;
    target2.focus();
    if (snapshot.start != null && typeof target2.setSelectionRange === "function") {
      try {
        target2.setSelectionRange(snapshot.start, snapshot.end);
      } catch (e) {
      }
    }
  };
  proto.refresh = function() {
    const cfg = this._cfg;
    if (this._destroyed) return;
    if (!cfg.render) {
      this._hook("onUpdate");
      return;
    }
    const focus = this._captureFocus();
    const kept = collectKept(this.$node);
    const holder = document.createElement(cfg.tag);
    holder.innerHTML = this._renderMarkup();
    restoreKept(holder, kept);
    let rootReplaced = false;
    if (cfg.replaceRoot && holder.firstElementChild) {
      const newRoot = holder.firstElementChild;
      assignProps(newRoot, cfg.opts, "opts");
      if (this.$node.parentNode) this.$node.parentNode.replaceChild(newRoot, this.$node);
      this.$node = newRoot;
      rootReplaced = true;
    } else {
      const root2 = this.$node;
      root2.textContent = "";
      while (holder.firstChild) root2.appendChild(holder.firstChild);
    }
    const keepRoot = rootReplaced ? null : this.$node;
    this._releaseListeners(function(entry) {
      return entry.el !== keepRoot;
    });
    this._mapNodes();
    this._defineIdAccessors();
    this._bindEvents(true, rootReplaced);
    this._bindDelegates(true, rootReplaced);
    this._appendChilds();
    this._restoreFocus(focus);
    this._hook("onUpdate");
  };
  proto.scheduleRefresh = function() {
    if (this._scheduled || this._destroyed) return;
    this._scheduled = true;
    const self2 = this;
    nextTick(function() {
      self2._scheduled = false;
      self2.refresh();
    });
  };
  proto.setState = function(patch) {
    if (typeof patch === "function") {
      try {
        patch = patch.call(this, this.state);
      } catch (err) {
        this._handleError(err);
        return;
      }
    }
    if (!patch || typeof patch !== "object") {
      if (DEV && patch != null) warn("setState: expected an object or a function that returns one.");
      return;
    }
    const next = {};
    let key;
    for (key in this.state) {
      if (hasOwn.call(this.state, key)) next[key] = this.state[key];
    }
    for (key in patch) {
      if (!hasOwn.call(patch, key)) continue;
      if (isDangerousKey(key)) {
        if (DEV) warn('setState: ignored the key "' + key + '".');
        continue;
      }
      next[key] = patch[key];
    }
    this.state = next;
    this._defineStateAccessors(patch);
    this.scheduleRefresh();
  };
  proto._defineStateAccessors = function(source) {
    const self2 = this;
    for (const key in source) {
      if (!hasOwn.call(source, key) || isDangerousKey(key)) continue;
      if (this._accessors[key] === "state") continue;
      if (isReserved(key)) {
        if (DEV) warn('state key "' + key + '" is a reserved name; use instance.state.' + key + " instead.");
        continue;
      }
      this._accessors[key] = "state";
      Object.defineProperty(this, key, {
        configurable: true,
        enumerable: true,
        get: /* @__PURE__ */ __name(function() {
          return self2.state[key];
        }, "get"),
        set: /* @__PURE__ */ __name(function(value) {
          self2.state[key] = value;
          self2.scheduleRefresh();
        }, "set")
      });
    }
  };
  proto._defineMethodAccessors = function() {
    for (const name in this.methods) {
      if (!hasOwn.call(this.methods, name) || this._accessors[name]) continue;
      if (isReserved(name)) {
        if (DEV) warn('method "' + name + '" is a reserved name; call instance.methods.' + name + "() instead.");
        continue;
      }
      this._accessors[name] = "method";
      hide(this, name, this.methods[name]);
    }
  };
  proto._defineIdAccessors = function() {
    let key;
    for (key in this._accessors) {
      if (this._accessors[key] === "id") {
        delete this[key];
        delete this._accessors[key];
      }
    }
    const self2 = this;
    for (key in this.ids) {
      if (!hasOwn.call(this.ids, key) || this._accessors[key]) continue;
      if (isReserved(key)) {
        if (DEV) warn('element id "' + key + '" is a reserved name; use instance.ids["' + key + '"] instead.');
        continue;
      }
      if (hasOwn.call(this, key)) continue;
      this._accessors[key] = "id";
      (function(id) {
        Object.defineProperty(self2, id, {
          configurable: true,
          enumerable: false,
          get: /* @__PURE__ */ __name(function() {
            return self2.ids[id];
          }, "get")
        });
      })(key);
    }
  };
  proto._listen = function(element, type, fn, capture) {
    element.addEventListener(type, fn, !!capture);
    this._listeners.push({ el: element, type, fn, capture: !!capture });
  };
  proto._releaseListeners = function(predicate) {
    const kept = [];
    for (let i = 0; i < this._listeners.length; i++) {
      const entry = this._listeners[i];
      if (!predicate || predicate(entry)) entry.el.removeEventListener(entry.type, entry.fn, entry.capture);
      else kept.push(entry);
    }
    this._listeners = kept;
  };
  proto._dispatch = function(localHandler, payload) {
    const handler = localHandler || this._cfg.onEvent;
    if (!handler) return;
    try {
      handler(payload);
    } catch (err) {
      this._handleError(err);
    }
  };
  proto._bindEvents = function(isRefresh, rootReplaced) {
    const self2 = this;
    const events = this._cfg.events;
    for (let i = 0; i < events.length; i++) {
      const spec = events[i];
      const target2 = spec.id ? ownValue(this.ids, spec.id) : this.$node;
      if (!target2) continue;
      if (isRefresh && !rootReplaced && target2 === this.$node) continue;
      (function(spec2, target3) {
        self2._listen(target3, spec2.eventType, function(event) {
          self2._dispatch(spec2.onEvent, {
            sender: self2,
            event,
            eventType: event.type,
            id: spec2.id || target3.id || "",
            target: target3,
            data: {}
          });
        });
      })(spec, target2);
    }
  };
  proto._bindDelegates = function(isRefresh, rootReplaced) {
    if (isRefresh && !rootReplaced) return;
    const self2 = this;
    const delegates = this._cfg.delegates;
    for (let i = 0; i < delegates.length; i++) {
      (function(spec) {
        self2._listen(self2.$node, spec.eventType, function(event) {
          let origin = event.target;
          if (origin && origin.nodeType !== 1) origin = origin.parentNode;
          if (!origin || origin.nodeType !== 1) return;
          const matched = closest(origin, spec.selector);
          if (!matched || !self2.$node.contains(matched)) return;
          self2._dispatch(spec.onEvent, {
            sender: self2,
            event,
            eventType: event.type,
            id: matched.id || "",
            target: matched,
            data: {}
          });
        }, spec.eventType === "blur" || spec.eventType === "focus");
      })(delegates[i]);
    }
  };
  proto._appendChilds = function() {
    const childs = this._cfg.childs;
    for (let i = 0; i < childs.length; i++) {
      const child = childs[i];
      if (!child) continue;
      let target2 = this.$node;
      let component = child;
      if (child.targetId && child.component) {
        target2 = ownValue(this.ids, child.targetId) || this.$node;
        component = child.component;
      }
      if (component.$node) target2.appendChild(component.$node);
      else if (component.nodeType) target2.appendChild(component);
    }
  };
  proto._childInstances = function() {
    const out = [];
    const childs = this._cfg.childs;
    for (let i = 0; i < childs.length; i++) {
      const child = childs[i];
      const component = child && child.targetId && child.component ? child.component : child;
      if (component && component.isvfunc) out.push(component);
    }
    return out;
  };
  proto._mountHook = function(own) {
    if (this._destroyed || this._mounted && !own) return;
    const children = this._childInstances();
    for (let i = 0; i < children.length; i++) children[i]._mountHook(false);
    this._mounted = true;
    this._hook("onMount");
  };
  proto.mount = function(parent) {
    if (this._adopted && this.$node.parentNode) {
      if (DEV) warn("mount: a vf.attach instance is already in the page; mount() is for vf.vfunc.");
      return Promise.resolve(this);
    }
    const target2 = resolveElement(parent);
    if (!target2) {
      if (DEV) warn("mount: parent element not found.");
    } else if (this.$node && this.$node.parentNode !== target2) {
      target2.appendChild(this.$node);
      this._mountHook(true);
    }
    return Promise.resolve(this);
  };
  proto.destroy = function() {
    if (this._destroyed) return;
    const children = this._childInstances();
    for (let i = 0; i < children.length; i++) children[i].destroy();
    this._hook("onDestroy");
    this._destroyed = true;
    this._releaseListeners(null);
    if (this._adopted) {
      if (this._cfg.render || this._cfg.innerHTML) {
        while (this.$node.firstChild) this.$node.removeChild(this.$node.firstChild);
      }
    } else if (this.$node && this.$node.parentNode) {
      this.$node.parentNode.removeChild(this.$node);
    }
    this.ids = {};
    this.refs = {};
    this._defineIdAccessors();
  };
  proto.toString = function() {
    return this.$node ? this.$node.outerHTML : "";
  };
  function attach(target2, options) {
    const element = resolveElement(target2);
    if (!element) {
      if (DEV) warn("attach: target element not found.");
      return null;
    }
    const o = safeMerge({}, options || {}, false);
    delete o._adopt;
    let instance2;
    if (o.replaceRoot && (o.render || o.innerHTML)) {
      instance2 = new vfunc(o);
      if (element.parentNode) element.parentNode.replaceChild(instance2.$node, element);
    } else {
      if (!o.tag) o.tag = element.tagName.toLowerCase();
      o._adopt = element;
      instance2 = new vfunc(o);
    }
    instance2._mountHook(true);
    return instance2;
  }
  __name(attach, "attach");
  function store(initial) {
    let state = safeMerge({}, initial || {}, false);
    const listeners = [];
    let pending = false;
    function notify() {
      pending = false;
      const snapshot = listeners.slice();
      for (let i = 0; i < snapshot.length; i++) safeCall(snapshot[i], null, state);
    }
    __name(notify, "notify");
    return {
      get: /* @__PURE__ */ __name(function(key) {
        return key === void 0 ? state : ownValue(state, key);
      }, "get"),
      set: /* @__PURE__ */ __name(function(patch) {
        const value = typeof patch === "function" ? patch(state) : patch;
        if (!value || typeof value !== "object") return;
        state = safeMerge(safeMerge({}, state, false), value, false);
        if (!pending) {
          pending = true;
          nextTick(notify);
        }
      }, "set"),
      subscribe: /* @__PURE__ */ __name(function(fn) {
        listeners.push(fn);
        return function() {
          const index = listeners.indexOf(fn);
          if (index >= 0) listeners.splice(index, 1);
        };
      }, "subscribe")
    };
  }
  __name(store, "store");
  function parseQuery(search) {
    const query = {};
    const text = search.charAt(0) === "?" ? search.slice(1) : search;
    if (!text) return query;
    const pairs = text.split("&");
    for (let i = 0; i < pairs.length; i++) {
      if (!pairs[i]) continue;
      const index = pairs[i].indexOf("=");
      const key = decodePart(index < 0 ? pairs[i] : pairs[i].slice(0, index));
      const value = index < 0 ? "" : decodePart(pairs[i].slice(index + 1));
      if (key && !isDangerousKey(key)) query[key] = value;
    }
    return query;
  }
  __name(parseQuery, "parseQuery");
  function decodePart(text) {
    try {
      return decodeURIComponent(text.replace(/\+/g, " "));
    } catch (e) {
      return text;
    }
  }
  __name(decodePart, "decodePart");
  function compileRoute(pattern) {
    const segments = pattern.replace(/^\/+|\/+$/g, "").split("/");
    return { pattern, segments: segments[0] === "" ? [] : segments };
  }
  __name(compileRoute, "compileRoute");
  function matchRoute(route, segments) {
    const params = {};
    const expected = route.segments;
    for (let i = 0; i < expected.length; i++) {
      const part = expected[i];
      if (part === "*") {
        params.wildcard = segments.slice(i).map(decodePart).join("/");
        return params;
      }
      if (i >= segments.length) return null;
      if (part.charAt(0) === ":") {
        const name = part.slice(1);
        if (!isDangerousKey(name)) params[name] = decodePart(segments[i]);
      } else if (part !== segments[i]) {
        return null;
      }
    }
    return expected.length === segments.length ? params : null;
  }
  __name(matchRoute, "matchRoute");
  function isAppPath(path) {
    return typeof path === "string" && path.charAt(0) === "/" && path.charAt(1) !== "/" && path.charAt(1) !== "\\" && safeUrl(path) === path.trim();
  }
  __name(isAppPath, "isAppPath");
  function router(options) {
    const o = options || {};
    const mode = o.mode === "history" ? "history" : "hash";
    const base = (o.base || "").replace(/\/+$/, "");
    const linkSelector = o.linkSelector || "a[data-link]";
    const routes = [];
    for (const pattern in o.routes || {}) {
      if (hasOwn.call(o.routes, pattern)) routes.push({ compiled: compileRoute(pattern), handler: o.routes[pattern] });
    }
    let current = { path: "/", params: {}, query: {}, route: null };
    let started = false;
    function readLocation() {
      if (mode === "hash") {
        const hash = window.location.hash.replace(/^#/, "");
        return hash || "/";
      }
      let path = window.location.pathname;
      if (base && path.indexOf(base) === 0) path = path.slice(base.length);
      return (path || "/") + window.location.search;
    }
    __name(readLocation, "readLocation");
    function resolve(focusAfter) {
      const full = readLocation();
      const qIndex = full.indexOf("?");
      const path = qIndex < 0 ? full : full.slice(0, qIndex);
      const query = parseQuery(qIndex < 0 ? "" : full.slice(qIndex));
      const segments = path.replace(/^\/+|\/+$/g, "").split("/").filter(function(s) {
        return s !== "";
      });
      let handler = o.notFound || null;
      let ctx = { path, params: {}, query, route: null };
      for (let i = 0; i < routes.length; i++) {
        const params = matchRoute(routes[i].compiled, segments);
        if (params) {
          ctx = { path, params, query, route: routes[i].compiled.pattern };
          handler = routes[i].handler;
          break;
        }
      }
      current = ctx;
      if (handler) safeCall(handler, null, ctx);
      if (o.onChange) safeCall(o.onChange, null, ctx);
      if (focusAfter && o.focus) {
        const target2 = document.querySelector(o.focus);
        if (target2) {
          if (!target2.hasAttribute("tabindex")) target2.setAttribute("tabindex", "-1");
          target2.focus();
        }
      }
    }
    __name(resolve, "resolve");
    function onLocationChange() {
      resolve(true);
    }
    __name(onLocationChange, "onLocationChange");
    function onClick(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      let origin = event.target;
      if (origin && origin.nodeType !== 1) origin = origin.parentNode;
      const link = origin && origin.nodeType === 1 ? closest(origin, linkSelector) : null;
      if (!link) return;
      const targetAttr = link.getAttribute("target");
      if (targetAttr && targetAttr !== "_self" || link.hasAttribute("download")) return;
      const href2 = link.getAttribute("href") || "";
      let path = mode === "hash" && href2.charAt(0) === "#" ? href2.slice(1) : href2;
      if (mode === "history" && base && (path === base || path.indexOf(base + "/") === 0)) {
        path = path.slice(base.length) || "/";
      }
      if (!isAppPath(path)) return;
      event.preventDefault();
      go(path);
    }
    __name(onClick, "onClick");
    function href(path) {
      return mode === "hash" ? "#" + path : base + path;
    }
    __name(href, "href");
    function go(path, goOptions) {
      if (!isAppPath(path)) {
        if (DEV) warn('router.go: refused "' + path + '"; only app paths starting with "/" are allowed.');
        return;
      }
      const replaceEntry = !!(goOptions && goOptions.replace);
      if (mode === "hash") {
        if (replaceEntry) window.location.replace(window.location.href.split("#")[0] + "#" + path);
        else window.location.hash = path;
      } else {
        window.history[replaceEntry ? "replaceState" : "pushState"]({}, "", base + path);
        resolve(true);
      }
    }
    __name(go, "go");
    return {
      start: /* @__PURE__ */ __name(function() {
        if (started) return;
        started = true;
        window.addEventListener(mode === "hash" ? "hashchange" : "popstate", onLocationChange);
        document.addEventListener("click", onClick);
        resolve(false);
      }, "start"),
      stop: /* @__PURE__ */ __name(function() {
        if (!started) return;
        started = false;
        window.removeEventListener(mode === "hash" ? "hashchange" : "popstate", onLocationChange);
        document.removeEventListener("click", onClick);
      }, "stop"),
      go,
      replace: /* @__PURE__ */ __name(function(path) {
        go(path, { replace: true });
      }, "replace"),
      current: /* @__PURE__ */ __name(function() {
        return current;
      }, "current"),
      href
    };
  }
  __name(router, "router");
  var LOCALE_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
  var I18N_ATTRS = { title: 1, alt: 1, placeholder: 1, "aria-label": 1, "aria-description": 1, value: 1 };
  var i18nState = {
    locale: "en",
    fallback: "en",
    allowed: null,
    // array of allowed locales, or null = any locale with messages
    messages: {},
    // { locale: { ... } } — the app's messages
    defaults: {},
    // { locale: { ... } } — built-in messages of components (below the app's)
    load: null,
    // async (locale) => messages
    persistKey: "",
    // localStorage key, or '' for no persistence
    listeners: []
  };
  function isAllowedLocale(locale) {
    if (typeof locale !== "string" || !LOCALE_PATTERN.test(locale)) return false;
    if (i18nState.allowed) return i18nState.allowed.indexOf(locale) >= 0;
    return hasOwn.call(i18nState.messages, locale) || hasOwn.call(i18nState.defaults, locale) || !!i18nState.load || locale === i18nState.fallback;
  }
  __name(isAllowedLocale, "isAllowedLocale");
  function pickLocale(requested) {
    if (!requested) return "";
    if (isAllowedLocale(requested)) return requested;
    const baseLanguage = String(requested).split("-")[0].toLowerCase();
    return isAllowedLocale(baseLanguage) ? baseLanguage : "";
  }
  __name(pickLocale, "pickLocale");
  function readPersisted() {
    if (!i18nState.persistKey) return "";
    try {
      return window.localStorage.getItem(i18nState.persistKey) || "";
    } catch (e) {
      return "";
    }
  }
  __name(readPersisted, "readPersisted");
  function writePersisted(locale) {
    if (!i18nState.persistKey) return;
    try {
      window.localStorage.setItem(i18nState.persistKey, locale);
    } catch (e) {
    }
  }
  __name(writePersisted, "writePersisted");
  function addMessages(locale, messages, options) {
    if (!LOCALE_PATTERN.test(locale) || !messages || typeof messages !== "object") return;
    const store2 = options && options.defaults ? i18nState.defaults : i18nState.messages;
    const current = hasOwn.call(store2, locale) ? store2[locale] : {};
    store2[locale] = safeMerge(current, messages, true);
  }
  __name(addMessages, "addMessages");
  function setLocale(locale) {
    const chosen = pickLocale(locale);
    if (!chosen) {
      if (DEV) warn('i18n: locale "' + locale + '" is not allowed; staying on "' + i18nState.locale + '".');
      return Promise.resolve(i18nState.locale);
    }
    const ready = !hasOwn.call(i18nState.messages, chosen) && i18nState.load ? Promise.resolve(i18nState.load(chosen)).then(
      function(loaded) {
        addMessages(chosen, loaded);
      },
      function(err) {
        report("error", 'i18n: failed to load "' + chosen + '": ' + err);
      }
    ) : Promise.resolve();
    return ready.then(function() {
      i18nState.locale = chosen;
      if (typeof document !== "undefined" && document.documentElement) document.documentElement.lang = chosen;
      writePersisted(chosen);
      const snapshot = i18nState.listeners.slice();
      for (let i = 0; i < snapshot.length; i++) safeCall(snapshot[i], null, chosen);
      return chosen;
    });
  }
  __name(setLocale, "setLocale");
  function lookupMessage(locale, key) {
    const found = lookupIn(i18nState.messages, locale, key);
    return found !== void 0 ? found : lookupIn(i18nState.defaults, locale, key);
  }
  __name(lookupMessage, "lookupMessage");
  function lookupIn(store2, locale, key) {
    const table = ownValue(store2, locale);
    if (!table) return void 0;
    const whole = isDangerousKey(key) ? void 0 : ownValue(table, key);
    return whole !== void 0 ? whole : lookupPath(table, key);
  }
  __name(lookupIn, "lookupIn");
  function pluralCategory(count) {
    try {
      if (typeof Intl !== "undefined" && Intl.PluralRules) return new Intl.PluralRules(i18nState.locale).select(count);
    } catch (e) {
    }
    return count === 1 ? "one" : "other";
  }
  __name(pluralCategory, "pluralCategory");
  function t(key, params) {
    let message = lookupMessage(i18nState.locale, key);
    if (message === void 0) message = lookupMessage(i18nState.fallback, key);
    if (message === void 0) {
      if (DEV) warn('i18n: missing message "' + key + '" for "' + i18nState.locale + '".');
      return key;
    }
    if (message && typeof message === "object") {
      const count = params ? Number(params.count) : NaN;
      let chosen = count === 0 ? ownValue(message, "zero") : void 0;
      if (chosen === void 0) chosen = ownValue(message, pluralCategory(count));
      if (chosen === void 0) chosen = ownValue(message, "other");
      if (chosen === void 0) return key;
      message = chosen;
    }
    return String(message).replace(/\{([A-Za-z_$][\w$]*)\}/g, function(all, name) {
      const value = params ? ownValue(params, name) : void 0;
      return value == null ? "" : String(value);
    });
  }
  __name(t, "t");
  function applyI18n(root2) {
    const scope = root2 || document;
    const list4 = Array.prototype.slice.call(scope.querySelectorAll("[data-i18n],[data-i18n-attr]"));
    if (scope.nodeType === 1 && (scope.hasAttribute("data-i18n") || scope.hasAttribute("data-i18n-attr"))) list4.unshift(scope);
    for (let i = 0; i < list4.length; i++) {
      const element = list4[i];
      const textKey = element.getAttribute("data-i18n");
      if (textKey) element.textContent = t(textKey);
      const attrSpec = element.getAttribute("data-i18n-attr");
      if (!attrSpec) continue;
      const pairs = attrSpec.split(";");
      for (let j = 0; j < pairs.length; j++) {
        const index = pairs[j].indexOf(":");
        if (index < 0) continue;
        const attr = pairs[j].slice(0, index).trim().toLowerCase();
        const key = pairs[j].slice(index + 1).trim();
        if (!key) continue;
        if (!hasOwn.call(I18N_ATTRS, attr)) {
          if (DEV) warn('i18n: attribute "' + attr + '" cannot be translated (allowed: title, alt, placeholder, aria-label, aria-description, value).');
          continue;
        }
        element.setAttribute(attr, t(key));
      }
    }
  }
  __name(applyI18n, "applyI18n");
  var i18n = protect({}, {
    setup: /* @__PURE__ */ __name(function(options) {
      const o = options || {};
      i18nState.fallback = o.fallback && LOCALE_PATTERN.test(o.fallback) ? o.fallback : "en";
      i18nState.allowed = Array.isArray(o.locales) ? o.locales.filter(function(l) {
        return LOCALE_PATTERN.test(l);
      }) : null;
      i18nState.load = typeof o.load === "function" ? o.load : null;
      i18nState.persistKey = o.persist ? typeof o.persist === "string" ? o.persist : "vf.locale" : "";
      if (o.messages) {
        for (const locale in o.messages) {
          if (hasOwn.call(o.messages, locale)) addMessages(locale, o.messages[locale]);
        }
      }
      const nav = typeof navigator !== "undefined" ? navigator.language || navigator.userLanguage || "" : "";
      const initial = pickLocale(o.locale) || pickLocale(readPersisted()) || pickLocale(nav) || i18nState.fallback;
      return setLocale(initial);
    }, "setup"),
    set: setLocale,
    locale: /* @__PURE__ */ __name(function() {
      return i18nState.locale;
    }, "locale"),
    add: addMessages,
    subscribe: /* @__PURE__ */ __name(function(fn) {
      i18nState.listeners.push(fn);
      return function() {
        const index = i18nState.listeners.indexOf(fn);
        if (index >= 0) i18nState.listeners.splice(index, 1);
      };
    }, "subscribe"),
    apply: applyI18n
  });
  function intlCall(kind, args, fallback) {
    try {
      if (typeof Intl !== "undefined" && Intl[kind]) {
        const Ctor = Intl[kind];
        return args(Ctor);
      }
    } catch (e) {
    }
    return fallback();
  }
  __name(intlCall, "intlCall");
  var fmt = protect({}, {
    /** @param {number} value @param {Intl.NumberFormatOptions} [options] */
    number: /* @__PURE__ */ __name(function(value, options) {
      return intlCall(
        "NumberFormat",
        function(C) {
          return new C(i18nState.locale, options).format(value);
        },
        function() {
          return String(value);
        }
      );
    }, "number"),
    /** @param {number} value @param {string} currency - ISO code such as "KRW" @param {Intl.NumberFormatOptions} [options] */
    currency: /* @__PURE__ */ __name(function(value, currency, options) {
      const o = safeMerge({ style: "currency", currency }, options || {}, false);
      return intlCall(
        "NumberFormat",
        function(C) {
          return new C(i18nState.locale, o).format(value);
        },
        function() {
          return String(value) + " " + currency;
        }
      );
    }, "currency"),
    /** @param {Date|number|string} value @param {Intl.DateTimeFormatOptions} [options] */
    date: /* @__PURE__ */ __name(function(value, options) {
      const date = value instanceof Date ? value : new Date(value);
      return intlCall(
        "DateTimeFormat",
        function(C) {
          return new C(i18nState.locale, options).format(date);
        },
        function() {
          return date.toISOString ? date.toISOString().slice(0, 10) : String(date);
        }
      );
    }, "date"),
    /** @param {number} value - e.g. -3 @param {string} unit - "second" … "year" */
    relative: /* @__PURE__ */ __name(function(value, unit) {
      return intlCall(
        "RelativeTimeFormat",
        function(C) {
          return new C(i18nState.locale, { numeric: "auto" }).format(value, unit);
        },
        function() {
          return String(value) + " " + unit;
        }
      );
    }, "relative")
  });
  var ext = {};
  function parseVersion(text) {
    const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(text));
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  }
  __name(parseVersion, "parseVersion");
  function compareVersions(a, b) {
    for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    return 0;
  }
  __name(compareVersions, "compareVersions");
  function satisfies(version2, range) {
    if (!range || range === "*" || /-dev$/.test(version2)) return true;
    const current = parseVersion(version2);
    const wanted = parseVersion(range.replace(/^[\^>=\s]+/, ""));
    if (!current || !wanted) return false;
    if (range.indexOf(">=") === 0) return compareVersions(current, wanted) >= 0;
    if (range.charAt(0) === "^") {
      if (compareVersions(current, wanted) < 0) return false;
      return wanted[0] > 0 ? current[0] === wanted[0] : current[0] === 0 && current[1] === wanted[1];
    }
    return compareVersions(current, wanted) === 0;
  }
  __name(satisfies, "satisfies");
  function use(plugin, options) {
    if (!plugin || typeof plugin.install !== "function" || typeof plugin.name !== "string" || !/^[A-Za-z_$][\w$-]*$/.test(plugin.name) || isDangerousKey(plugin.name)) {
      if (DEV) warn('use: plugin "' + (plugin && plugin.name) + '" needs a valid "name" and an "install" function.');
      return void 0;
    }
    if (hasOwn.call(ext, plugin.name)) {
      if (DEV) warn('use: "' + plugin.name + '" is already installed.');
      return ext[plugin.name];
    }
    if (DEV && plugin.requires && !satisfies(VERSION, plugin.requires)) {
      warn('use: "' + plugin.name + '" requires vfunc ' + plugin.requires + " but this is " + VERSION + ".");
    }
    const result = plugin.install(vf, options || {});
    ext[plugin.name] = result === void 0 ? true : result;
    return ext[plugin.name];
  }
  __name(use, "use");
  var version = VERSION;
  var vf = {};
  protect(vf, {
    vfunc,
    attach,
    html,
    unsafeHtml,
    tpl,
    esc,
    nl2br,
    safeUrl,
    $,
    $$,
    el,
    node,
    frag,
    idMap,
    form,
    router,
    store,
    i18n,
    t,
    fmt,
    use,
    ext,
    config,
    SafeHtml,
    version
  });
  var vfunc_default = vf;

  // build/iife-entry.js
  var root = typeof window !== "undefined" ? window : typeof self !== "undefined" ? self : void 0;
  function devWarn(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc] " + message);
  }
  __name(devWarn, "devWarn");
  if (root) {
    const existing = root.vf;
    if (existing == null) {
      root.vf = vfunc_default;
    } else if (typeof existing !== "object" && typeof existing !== "function") {
      if (true) devWarn("window.vf is not an object; vfunc was not installed.");
    } else if (typeof existing.vfunc === "function" && existing.vfunc !== vfunc_default.vfunc) {
      if (true) devWarn("vfunc " + existing.version + " is already loaded; this copy (" + vfunc_default.version + ") was ignored.");
    } else {
      const hasOwn12 = Object.prototype.hasOwnProperty;
      const conflicts2 = [];
      const keys = Object.keys(vfunc_default);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (hasOwn12.call(existing, key)) {
          if (existing[key] !== vfunc_default[key]) conflicts2.push(key);
        } else {
          Object.defineProperty(existing, key, Object.getOwnPropertyDescriptor(vfunc_default, key));
        }
      }
      if (conflicts2.length) devWarn("window.vf already has " + conflicts2.join(", ") + "; the existing members were kept.");
    }
  }

  // layer2/src/_internal/dev.js
  var DEV2 = false ? true : true;
  function warn2(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-ui] " + message);
  }
  __name(warn2, "warn");

  // layer2/src/locales/en.js
  var en_default = {
    common: {
      loading: "Loading"
    },
    alert: {
      dismiss: "Dismiss"
    },
    breadcrumb: {
      label: "Breadcrumb"
    },
    carousel: {
      carousel: "carousel",
      slide: "slide",
      position: "{index} of {total}",
      goTo: "Go to slide {index}",
      prev: "Previous slide",
      next: "Next slide",
      pause: "Pause",
      play: "Play"
    },
    chart: {
      label: "Chart",
      legend: "Legend",
      point: "{series}, {label}: {value}"
    },
    confirm: {
      ok: "OK",
      cancel: "Cancel"
    },
    datePicker: {
      placeholder: "YYYY-MM-DD"
    },
    dateRangePicker: {
      start: "Start date",
      end: "End date"
    },
    editor: {
      label: "Editor"
    },
    emptyState: {
      title: "No data"
    },
    grid: {
      select: "Select",
      selectAll: "Select all rows on this page",
      selectRow: "Select row {index}",
      range: "{from}–{to} of {total}"
    },
    mark: {
      builtWith: "Built with vfunc {name} (layer {n})"
    },
    modal: {
      close: "Close"
    },
    numberInput: {
      decrement: "Decrease",
      increment: "Increase"
    },
    pagination: {
      label: "Pagination",
      previous: "Previous page",
      next: "Next page",
      page: "Page {page}"
    },
    passwordInput: {
      show: "Show",
      hide: "Hide"
    },
    rating: {
      label: "Rating",
      value: "{value} of {max}"
    },
    searchInput: {
      label: "Search",
      placeholder: "Search",
      clear: "Clear search"
    },
    sparkline: {
      summary: "From {first} to {last}, low {min}, high {max}",
      empty: "No data"
    },
    splitButton: {
      more: "More options"
    },
    statCard: {
      up: "Up",
      down: "Down"
    },
    stepper: {
      complete: "Completed"
    },
    tag: {
      remove: "Remove {label}"
    },
    timePicker: {
      placeholder: "HH:MM"
    },
    toast: {
      dismiss: "Dismiss",
      region: "Notifications"
    },
    transfer: {
      source: "Available",
      target: "Selected",
      toTarget: "Move the checked items to the selected list",
      toSource: "Move the checked items back to the available list",
      allToTarget: "Move all the items to the selected list",
      allToSource: "Move all the items back to the available list",
      empty: "No items"
    },
    tree: {
      label: "Tree"
    }
  };

  // layer2/src/_internal/attrs.js
  var ATTR_NAME = /^(?:id|name|class|title|role|type|value|for|form|href|src|alt|label|datetime|scope|placeholder|autocomplete|inputmode|pattern|min|max|step|minlength|maxlength|rows|cols|tabindex|disabled|readonly|required|checked|selected|multiple|hidden|lang|dir|aria-[a-z]+|data-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
  var URL_ATTR = /^(?:href|src)$/;
  var hasOwn2 = Object.prototype.hasOwnProperty;
  function attrs(map) {
    const out = [];
    for (const name in map) {
      if (!hasOwn2.call(map, name)) continue;
      if (!ATTR_NAME.test(name)) {
        if (DEV2) warn2('attribute "' + name + '" is not allowed in component markup.');
        continue;
      }
      const value = map[name];
      if (value == null || value === false || value === "") {
        if (value === false && /^(aria|data)-/.test(name)) out.push(name + '="false"');
        continue;
      }
      if (value === true) out.push(/^(aria|data)-/.test(name) ? name + '="true"' : name);
      else out.push(name + '="' + vfunc_default.esc(URL_ATTR.test(name) ? vfunc_default.safeUrl(value) : value) + '"');
    }
    return vfunc_default.unsafeHtml(out.join(" "));
  }
  __name(attrs, "attrs");

  // layer2/src/_internal/messages.js
  function msg(key, override, params) {
    if (override != null && override !== "") return override;
    return vfunc_default.t(key, params);
  }
  __name(msg, "msg");

  // layer2/src/_internal/props.js
  function oneOf(prop, value, allowed) {
    if (value == null || value === "") return allowed[0];
    if (allowed.indexOf(value) >= 0) return value;
    if (DEV2) warn2(prop + ' "' + value + '" is not one of ' + allowed.join(", ") + '; using "' + allowed[0] + '".');
    return allowed[0];
  }
  __name(oneOf, "oneOf");

  // layer2/src/components/button.js
  var html2 = vfunc_default.html;
  var VARIANTS = ["secondary", "primary", "danger", "ghost"];
  var SIZES = ["md", "sm", "lg"];
  var TYPES = ["button", "submit", "reset"];
  function vsButton(props) {
    const p = props || {};
    const loading = !!p.loading;
    const spinner = loading ? html2`<span class="vf-button__spinner" aria-hidden="true"></span>` : "";
    const status = loading ? html2`<span class="vf-visually-hidden">${msg("common.loading", p.loadingText)}</span>` : "";
    const map = {
      type: oneOf("vsButton type", p.type, TYPES),
      class: "vf-button" + (p.className ? " " + p.className : ""),
      id: p.id,
      "data-action": p.action,
      "data-ref": p.ref,
      "data-variant": oneOf("vsButton variant", p.variant, VARIANTS),
      "data-size": oneOf("vsButton size", p.size, SIZES),
      "aria-label": p.ariaLabel,
      "aria-describedby": p.describedBy,
      "aria-busy": loading || null,
      disabled: !!p.disabled || loading
    };
    if (p.aria) {
      for (const key in p.aria) if (Object.prototype.hasOwnProperty.call(p.aria, key)) map["aria-" + key] = p.aria[key];
    }
    return html2`<button ${attrs(map)}>${spinner}<span class="vf-button__label">${p.label}</span>${status}</button>`;
  }
  __name(vsButton, "vsButton");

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
  function extend(target2) {
    for (let i = 1; i < arguments.length; i++) {
      const source = arguments[i];
      if (!source) continue;
      for (const key in source) {
        if (key !== "__proto__" && Object.prototype.hasOwnProperty.call(source, key)) target2[key] = source[key];
      }
    }
    return target2;
  }
  __name(extend, "extend");
  function cls(block, className) {
    return present(className) ? block + " " + className : block;
  }
  __name(cls, "cls");
  function normalizeOptions(options) {
    const out = [];
    const list4 = options || [];
    for (let i = 0; i < list4.length; i++) {
      const o = list4[i];
      if (o != null && typeof o === "object") {
        if (o.options) out.push({ label: o.label, options: normalizeOptions(o.options), disabled: !!o.disabled });
        else out.push({ value: o.value == null ? "" : String(o.value), label: o.label == null ? o.value : o.label, disabled: !!o.disabled });
      } else {
        out.push({ value: String(o), label: String(o), disabled: false });
      }
    }
    return out;
  }
  __name(normalizeOptions, "normalizeOptions");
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

  // layer2/src/_internal/field.js
  var html3 = vfunc_default.html;
  function fieldIds(p, prefix, always) {
    const wrapped = !!always || present(p.label) || present(p.hint) || present(p.error);
    const id = present(p.id) ? String(p.id) : wrapped ? uid(prefix) : null;
    const hintId = present(p.hint) ? id + "-hint" : null;
    const errorId = present(p.error) ? id + "-error" : null;
    const described = [];
    if (present(p.describedBy)) described.push(p.describedBy);
    if (hintId) described.push(hintId);
    if (errorId) described.push(errorId);
    return {
      wrapped,
      id,
      hintId,
      errorId,
      describedBy: described.length ? described.join(" ") : null,
      invalid: present(p.error),
      required: !!p.required
    };
  }
  __name(fieldIds, "fieldIds");
  function inputAttrs(className, p, a, extra) {
    return extend({
      class: className,
      id: a.id,
      name: p.name,
      "data-ref": p.ref,
      "data-action": p.action,
      "aria-describedby": a.describedBy,
      "aria-invalid": a.invalid || null,
      disabled: !!p.disabled,
      readonly: !!p.readonly,
      required: !!p.required
    }, extra);
  }
  __name(inputAttrs, "inputAttrs");
  function requiredMark(a) {
    return a.required ? html3`<span class="vf-field__required" aria-hidden="true">*</span>` : "";
  }
  __name(requiredMark, "requiredMark");
  function fieldTexts(p, a) {
    return html3`${a.hintId ? html3`<p ${attrs({ class: "vf-field__hint", id: a.hintId })}>${p.hint}</p>` : ""}${a.errorId ? html3`<p ${attrs({ class: "vf-field__error", id: a.errorId })}>${p.error}</p>` : ""}`;
  }
  __name(fieldTexts, "fieldTexts");
  function wrapperAttrs(block, p, a, extra) {
    return extend({ class: cls(block, p.className), "data-state": a.invalid ? "invalid" : null }, extra);
  }
  __name(wrapperAttrs, "wrapperAttrs");
  function field(p, a, control2, ownLabel) {
    if (!a.wrapped) return control2;
    const label = !ownLabel && present(p.label) ? html3`<label ${attrs({ class: "vf-field__label", for: a.id })}>${p.label}${requiredMark(a)}</label>` : "";
    return html3`<div ${attrs(wrapperAttrs("vf-field", p, a))}>${label}${control2}${fieldTexts(p, a)}</div>`;
  }
  __name(field, "field");
  function fieldset(block, p, a, legend, inner, extra) {
    const head = present(legend) ? html3`<legend class="vf-field__label">${legend}${requiredMark(a)}</legend>` : "";
    return html3`<fieldset ${attrs(wrapperAttrs(block, p, a, extend({ id: a.id, "data-ref": p.ref, "aria-describedby": a.describedBy }, extra)))}>${head}${inner}${fieldTexts(p, a)}</fieldset>`;
  }
  __name(fieldset, "fieldset");
  function controlClass(block, p, a) {
    return a.wrapped ? block : cls(block, p.className);
  }
  __name(controlClass, "controlClass");

  // layer2/src/components/field.js
  function vsField(props) {
    const p = props || {};
    const a = fieldIds(p, "field", true);
    const control2 = typeof p.control === "function" ? p.control({ id: a.id, describedBy: a.describedBy, invalid: a.invalid, required: a.required }) : "";
    return field(p, a, control2);
  }
  __name(vsField, "vsField");

  // layer2/src/components/input.js
  var html4 = vfunc_default.html;
  var TYPES2 = ["text", "email", "tel", "url", "number", "search", "password", "date", "time", "datetime-local", "month", "week"];
  var SIZES2 = ["md", "sm", "lg"];
  function controlAttrs(block, p, a, name) {
    return inputAttrs(controlClass(block, p, a), p, a, { "data-size": oneOf(name + " size", p.size, SIZES2) });
  }
  __name(controlAttrs, "controlAttrs");
  function boxAttrs(block, p, a, name) {
    return { class: controlClass(block, p, a), "data-size": oneOf(name + " size", p.size, SIZES2) };
  }
  __name(boxAttrs, "boxAttrs");
  function vsInput(props) {
    const p = props || {};
    const a = fieldIds(p, "input");
    const control2 = html4`<input ${attrs(extend(controlAttrs("vf-input", p, a, "vsInput"), {
      type: oneOf("vsInput type", p.type, TYPES2),
      value: p.value,
      placeholder: p.placeholder,
      autocomplete: p.autocomplete,
      inputmode: p.inputmode,
      pattern: p.pattern,
      min: p.min,
      max: p.max,
      step: p.step,
      minlength: p.minlength,
      maxlength: p.maxlength
    }))}>`;
    return field(p, a, control2);
  }
  __name(vsInput, "vsInput");

  // layer2/src/components/textarea.js
  var html5 = vfunc_default.html;
  function vsTextarea(props) {
    const p = props || {};
    const a = fieldIds(p, "textarea");
    const control2 = html5`<textarea ${attrs(extend(controlAttrs("vf-textarea", p, a, "vsTextarea"), {
      rows: p.rows == null ? 3 : p.rows,
      placeholder: p.placeholder,
      minlength: p.minlength,
      maxlength: p.maxlength
    }))}>${p.value == null ? "" : String(p.value)}</textarea>`;
    return field(p, a, control2);
  }
  __name(vsTextarea, "vsTextarea");

  // layer2/src/components/select.js
  var html6 = vfunc_default.html;
  function optionList(options, value) {
    const out = [];
    for (let i = 0; i < options.length; i++) {
      const o = options[i];
      if (o.options) {
        out.push(html6`<optgroup ${attrs({ label: o.label, disabled: o.disabled })}>${optionList(o.options, value)}</optgroup>`);
      } else {
        out.push(html6`<option value="${o.value}" ${attrs({ selected: hasValue(value, o.value), disabled: o.disabled })}>${o.label}</option>`);
      }
    }
    return out;
  }
  __name(optionList, "optionList");
  function vsSelect(props) {
    const p = props || {};
    const a = fieldIds(p, "select");
    const base = controlAttrs("vf-select", p, a, "vsSelect");
    base.readonly = null;
    const placeholder = present(p.placeholder) ? html6`<option value="" ${attrs({ selected: !present(p.value) })}>${p.placeholder}</option>` : "";
    const control2 = html6`<select ${attrs(extend(base, { multiple: !!p.multiple }))}>${placeholder}${optionList(normalizeOptions(p.options), p.value)}</select>`;
    return field(p, a, control2);
  }
  __name(vsSelect, "vsSelect");

  // layer2/src/components/checkbox.js
  var html7 = vfunc_default.html;
  function checkControl(block, p, prefix, extra, decoration) {
    const a = fieldIds({ id: p.id, hint: p.hint, error: p.error, describedBy: p.describedBy, required: p.required }, prefix);
    const input = inputAttrs(block + "__input", p, a, extend({ type: "checkbox", value: p.value, checked: !!p.checked, readonly: null }, extra));
    const control2 = html7`<label ${attrs({ class: a.wrapped ? block : cls(block, p.className) })}><input ${attrs(input)}>${decoration || ""}<span class="${block}__label">${p.label}${requiredMark(a)}</span></label>`;
    return field(p, a, control2, true);
  }
  __name(checkControl, "checkControl");
  function vsCheckbox(props) {
    return checkControl("vf-check", props || {}, "check");
  }
  __name(vsCheckbox, "vsCheckbox");

  // layer2/src/components/radio-group.js
  var html8 = vfunc_default.html;
  var DIRECTIONS = ["vertical", "horizontal"];
  function vsRadioGroup(props) {
    const p = props || {};
    const a = fieldIds(p, "radio", true);
    const name = present(p.name) ? p.name : uid("radio-name");
    const options = normalizeOptions(p.options);
    const items = [];
    for (let i = 0; i < options.length; i++) {
      const o = options[i];
      items.push(html8`<label class="vf-check"><input ${attrs({
        type: "radio",
        class: "vf-check__input",
        name,
        value: o.value,
        "data-action": p.action,
        "aria-invalid": a.invalid || null,
        checked: hasValue(p.value, o.value),
        disabled: !!p.disabled || o.disabled,
        required: !!p.required
      })}><span class="vf-check__label">${o.label}</span></label>`);
    }
    return fieldset(
      "vf-field vf-radio-group",
      p,
      a,
      p.label,
      html8`<div class="vf-radio-group__options">${items}</div>`,
      { "data-direction": oneOf("vsRadioGroup direction", p.direction, DIRECTIONS) }
    );
  }
  __name(vsRadioGroup, "vsRadioGroup");

  // layer2/src/components/switch.js
  function vsSwitch(props) {
    return checkControl(
      "vf-switch",
      props || {},
      "switch",
      { role: "switch" },
      vfunc_default.html`<span class="vf-switch__track" aria-hidden="true"></span>`
    );
  }
  __name(vsSwitch, "vsSwitch");

  // layer2/src/components/slider.js
  var html9 = vfunc_default.html;
  function vsSlider(props) {
    const p = props || {};
    const a = fieldIds(p, "slider");
    return field(p, a, html9`<input ${attrs(inputAttrs(controlClass("vf-slider", p, a), p, a, {
      type: "range",
      value: p.value,
      min: p.min == null ? 0 : p.min,
      max: p.max == null ? 100 : p.max,
      step: p.step == null ? 1 : p.step,
      readonly: null,
      required: null
    }))}>`);
  }
  __name(vsSlider, "vsSlider");

  // layer2/src/components/progress.js
  var html10 = vfunc_default.html;
  function vsProgress(props) {
    const p = props || {};
    const a = fieldIds(p, "progress");
    const max = p.max == null ? 100 : Number(p.max);
    const known = present(p.value) || p.value === 0;
    const value = known ? Math.max(0, Math.min(max, Number(p.value))) : null;
    const bar = html10`<progress ${attrs({
      class: controlClass("vf-progress", p, a),
      id: a.id,
      value,
      max,
      "data-ref": p.ref,
      "aria-describedby": a.describedBy
    })}></progress>`;
    const text = p.showValue && known ? html10`<span class="vf-progress__value" aria-hidden="true">${vfunc_default.fmt.number(max ? value / max : 0, { style: "percent" })}</span>` : "";
    return field(p, a, text ? html10`<div class="vf-progress__row">${bar}${text}</div>` : bar);
  }
  __name(vsProgress, "vsProgress");

  // layer2/src/components/button-group.js
  var html11 = vfunc_default.html;
  var SIZES3 = ["md", "sm", "lg"];
  function vsButtonGroup(props) {
    const p = props || {};
    const size = oneOf("vsButtonGroup size", p.size, SIZES3);
    const list4 = p.buttons || [];
    const buttons = [];
    for (let i = 0; i < list4.length; i++) buttons.push(vsButton(extend({ size }, list4[i])));
    return html11`<div ${attrs({
      class: cls("vf-button-group", p.className),
      role: "group",
      id: p.id,
      "data-ref": p.ref,
      "data-attached": p.attached ? "true" : null,
      "aria-label": p.label
    })}>${buttons}</div>`;
  }
  __name(vsButtonGroup, "vsButtonGroup");

  // layer2/src/components/badge.js
  var html12 = vfunc_default.html;
  var TONES = ["neutral", "primary", "success", "warning", "danger", "info"];
  function vsBadge(props) {
    const p = props || {};
    const dot = p.dot ? html12`<span class="vf-badge__dot" aria-hidden="true"></span>` : "";
    return html12`<span ${attrs({
      class: cls("vf-badge", p.className),
      id: p.id,
      "data-ref": p.ref,
      "data-variant": oneOf("vsBadge variant", p.variant, TONES),
      "aria-describedby": p.describedBy
    })}>${dot}${p.label}</span>`;
  }
  __name(vsBadge, "vsBadge");

  // layer2/src/components/mark.js
  var html13 = vfunc_default.html;
  var LAYERS = ["core", "ui", "class"];
  function vsMark(layer, options) {
    const o = options || {};
    const name = oneOf("vsMark layer", layer, LAYERS);
    return html13`<a ${attrs({
      class: cls("vf-mark", o.className),
      id: o.id,
      "data-ref": o.ref,
      "data-layer": name,
      href: o.href || "https://github.com/vidkid-indy/vfunc",
      title: msg("mark.builtWith", o.title, { name, n: LAYERS.indexOf(name) + 1 })
    })} rel="noopener">vfunc ${name}</a>`;
  }
  __name(vsMark, "vsMark");

  // layer2/src/components/tag.js
  var html14 = vfunc_default.html;
  function vsTag(props) {
    const p = props || {};
    const text = typeof p.label === "string" || typeof p.label === "number" ? String(p.label) : p.value || "";
    const remove = p.removable ? html14`<button ${attrs({
      type: "button",
      class: "vf-tag__remove",
      "data-action": p.removeAction || "remove",
      "data-value": p.value,
      "aria-label": msg("tag.remove", p.removeLabel, { label: text }),
      disabled: !!p.disabled
    })}><span aria-hidden="true">&times;</span></button>` : "";
    return html14`<span ${attrs({
      class: cls("vf-tag", p.className),
      id: p.id,
      "data-ref": p.ref,
      "data-value": p.value,
      "data-variant": oneOf("vsTag variant", p.variant, TONES)
    })}><span class="vf-tag__label">${p.label}</span>${remove}</span>`;
  }
  __name(vsTag, "vsTag");

  // layer2/src/components/avatar.js
  var html15 = vfunc_default.html;
  var SIZES4 = ["md", "sm", "lg"];
  function initials(name) {
    const words = String(name == null ? "" : name).replace(/^\s+|\s+$/g, "").split(/\s+/);
    if (!words[0]) return "";
    const first = words[0].charAt(0);
    return (words.length > 1 ? first + words[words.length - 1].charAt(0) : first).toUpperCase();
  }
  __name(initials, "initials");
  function vsAvatar(props) {
    const p = props || {};
    const label = present(p.alt) ? p.alt : p.name;
    const inside = present(p.src) ? html15`<img alt="" ${attrs({ class: "vf-avatar__image", src: p.src })}>` : html15`<span class="vf-avatar__initials" aria-hidden="true">${initials(p.name)}</span>`;
    return html15`<span ${attrs({
      class: cls("vf-avatar", p.className),
      id: p.id,
      "data-ref": p.ref,
      "data-size": oneOf("vsAvatar size", p.size, SIZES4),
      role: present(label) ? "img" : null,
      "aria-label": label
    })}>${inside}</span>`;
  }
  __name(vsAvatar, "vsAvatar");

  // layer2/src/components/alert.js
  var html16 = vfunc_default.html;
  var VARIANTS2 = ["info", "success", "warning", "danger"];
  function vsAlert(props) {
    const p = props || {};
    const variant = oneOf("vsAlert variant", p.variant, VARIANTS2);
    const title = present(p.title) ? html16`<p class="vf-alert__title">${p.title}</p>` : "";
    const message = present(p.message) ? html16`<div class="vf-alert__message">${p.message}</div>` : "";
    const dismiss = p.dismissible ? html16`<button ${attrs({
      type: "button",
      class: "vf-alert__dismiss",
      "data-action": p.dismissAction || "dismiss",
      "aria-label": msg("alert.dismiss", p.dismissLabel)
    })}><span aria-hidden="true">&times;</span></button>` : "";
    return html16`<div ${attrs({
      class: cls("vf-alert", p.className),
      id: p.id,
      "data-ref": p.ref,
      hidden: !present(p.title) && !present(p.message),
      // nothing to say: no empty coloured bar
      "data-variant": variant,
      role: variant === "danger" || variant === "warning" ? "alert" : "status"
    })}><div class="vf-alert__body">${title}${message}</div>${dismiss}</div>`;
  }
  __name(vsAlert, "vsAlert");

  // layer2/src/components/card.js
  var html17 = vfunc_default.html;
  function heading(level) {
    const n = Number(level);
    return "h" + (n >= 2 && n <= 6 ? Math.floor(n) : 3);
  }
  __name(heading, "heading");
  function vsCard(props) {
    const p = props || {};
    const h = heading(p.headingLevel);
    const head = present(p.title) || present(p.subtitle) || present(p.actions) ? html17`<div class="vf-card__header"><div class="vf-card__heading">${present(p.title) ? html17`<${h} class="vf-card__title">${p.title}</${h}>` : ""}${present(p.subtitle) ? html17`<p class="vf-card__subtitle">${p.subtitle}</p>` : ""}</div>${present(p.actions) ? html17`<div class="vf-card__actions">${p.actions}</div>` : ""}</div>` : "";
    const body = present(p.body) ? html17`<div class="vf-card__body">${p.body}</div>` : "";
    const footer = present(p.footer) ? html17`<div class="vf-card__footer">${p.footer}</div>` : "";
    return html17`<div ${attrs({ class: cls("vf-card", p.className), id: p.id, "data-ref": p.ref })}>${head}${body}${footer}</div>`;
  }
  __name(vsCard, "vsCard");

  // layer2/src/components/descriptions.js
  var html18 = vfunc_default.html;
  function vsDescriptions(props) {
    const p = props || {};
    const columns = Math.max(1, Math.min(4, Math.floor(Number(p.columns) || 1)));
    const list4 = p.items || [];
    const items = [];
    for (let i = 0; i < list4.length; i++) {
      items.push(html18`<div class="vf-descriptions__item"><dt class="vf-descriptions__label">${list4[i].label}</dt><dd class="vf-descriptions__value">${list4[i].value}</dd></div>`);
    }
    const title = present(p.title) ? html18`<p class="vf-descriptions__title">${p.title}</p>` : "";
    return html18`<div ${attrs({ class: cls("vf-descriptions", p.className), id: p.id, "data-ref": p.ref, "data-columns": columns })}>${title}<dl class="vf-descriptions__list">${items}</dl></div>`;
  }
  __name(vsDescriptions, "vsDescriptions");

  // layer2/src/components/stat-card.js
  var html19 = vfunc_default.html;
  function vsStatCard(props) {
    const p = props || {};
    const value = typeof p.value === "number" ? vfunc_default.fmt.number(p.value, p.format) : p.value;
    let delta = "";
    if (typeof p.delta === "number" && !isNaN(p.delta)) {
      const trend = p.delta > 0 ? "up" : p.delta < 0 ? "down" : "flat";
      const text = (p.delta > 0 ? "+" : "") + vfunc_default.fmt.number(p.delta, { style: "percent", maximumFractionDigits: 1 });
      const word = trend === "up" ? msg("statCard.up") : trend === "down" ? msg("statCard.down") : "";
      const said = word ? html19`<span class="vf-visually-hidden">${word} </span>` : "";
      delta = html19`<p ${attrs({ class: "vf-stat-card__delta", "data-trend": trend })}>${said}<span class="vf-stat-card__change">${text}</span>${present(p.deltaLabel) ? html19` <span class="vf-stat-card__delta-label">${p.deltaLabel}</span>` : ""}</p>`;
    }
    const icon = present(p.icon) ? html19`<span class="vf-stat-card__icon" aria-hidden="true">${p.icon}</span>` : "";
    const description = present(p.description) ? html19`<p class="vf-stat-card__description">${p.description}</p>` : "";
    return html19`<div ${attrs({ class: cls("vf-stat-card", p.className), id: p.id, "data-ref": p.ref })}><p class="vf-stat-card__label">${icon}${p.label}</p><p class="vf-stat-card__value">${value}</p>${delta}${description}</div>`;
  }
  __name(vsStatCard, "vsStatCard");

  // layer2/src/components/timeline.js
  var html20 = vfunc_default.html;
  function timeOf(value, format) {
    if (!present(value) && value !== 0) return "";
    const date = value instanceof Date ? value : new Date(value);
    const valid = !isNaN(date.getTime());
    const iso = valid ? date.toISOString() : null;
    const text = valid ? vfunc_default.fmt.date(date, format) : String(value);
    return html20`<time ${attrs({ class: "vf-timeline__time", datetime: typeof value === "string" ? value : iso })}>${text}</time>`;
  }
  __name(timeOf, "timeOf");
  function vsTimeline(props) {
    const p = props || {};
    const list4 = p.items || [];
    const items = [];
    for (let i = 0; i < list4.length; i++) {
      const item = list4[i] || {};
      items.push(html20`<li ${attrs({ class: "vf-timeline__item", "data-variant": oneOf("vsTimeline variant", item.variant, TONES) })}><span class="vf-timeline__marker" aria-hidden="true"></span><div class="vf-timeline__content"><p class="vf-timeline__title">${item.title}</p>${timeOf(item.time, p.timeFormat)}${present(item.description) ? html20`<p class="vf-timeline__description">${item.description}</p>` : ""}</div></li>`);
    }
    return html20`<ol ${attrs({ class: cls("vf-timeline", p.className), id: p.id, "data-ref": p.ref })}>${items}</ol>`;
  }
  __name(vsTimeline, "vsTimeline");

  // layer2/src/components/empty-state.js
  var html21 = vfunc_default.html;
  function vsEmptyState(props) {
    const p = props || {};
    const icon = present(p.icon) ? html21`<div class="vf-empty-state__icon" aria-hidden="true">${p.icon}</div>` : "";
    const description = present(p.description) ? html21`<p class="vf-empty-state__description">${p.description}</p>` : "";
    const action = present(p.action) ? html21`<div class="vf-empty-state__action">${p.action}</div>` : "";
    return html21`<div ${attrs({ class: cls("vf-empty-state", p.className), id: p.id, "data-ref": p.ref })}>${icon}<p class="vf-empty-state__title">${msg("emptyState.title", p.title)}</p>${description}${action}</div>`;
  }
  __name(vsEmptyState, "vsEmptyState");

  // layer2/src/components/skeleton.js
  var html22 = vfunc_default.html;
  var VARIANTS3 = ["text", "rect", "circle"];
  function vsSkeleton(props) {
    const p = props || {};
    const variant = oneOf("vsSkeleton variant", p.variant, VARIANTS3);
    const count = variant === "text" ? Math.max(1, Math.min(20, Math.floor(Number(p.lines) || 1))) : 1;
    const lines = [];
    for (let i = 0; i < count; i++) lines.push(html22`<span class="vf-skeleton__line"></span>`);
    return html22`<div ${attrs({ class: cls("vf-skeleton", p.className), id: p.id, "data-ref": p.ref, "data-variant": variant, "aria-hidden": true })}>${lines}</div>`;
  }
  __name(vsSkeleton, "vsSkeleton");

  // layer2/src/components/spinner.js
  var html23 = vfunc_default.html;
  var SIZES5 = ["md", "sm", "lg"];
  function vsSpinner(props) {
    const p = props || {};
    return html23`<span ${attrs({
      class: cls("vf-spinner", p.className),
      id: p.id,
      "data-ref": p.ref,
      "data-size": oneOf("vsSpinner size", p.size, SIZES5),
      role: "status"
    })}><span class="vf-spinner__circle" aria-hidden="true"></span><span class="vf-visually-hidden">${msg("common.loading", p.label)}</span></span>`;
  }
  __name(vsSpinner, "vsSpinner");

  // layer2/src/components/tooltip.js
  var html24 = vfunc_default.html;
  var PLACEMENTS = ["top", "bottom", "start", "end"];
  function vsTooltip(props) {
    const p = props || {};
    const id = present(p.id) ? p.id : uid("tooltip");
    const trigger = typeof p.trigger === "function" ? p.trigger({ describedBy: id }) : p.trigger;
    return html24`<span ${attrs({
      class: cls("vf-tooltip", p.className),
      "data-ref": p.ref,
      "data-placement": oneOf("vsTooltip placement", p.placement, PLACEMENTS)
    })}>${trigger}<span ${attrs({ class: "vf-tooltip__bubble", role: "tooltip", id })}>${p.text}</span></span>`;
  }
  __name(vsTooltip, "vsTooltip");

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
    return vfunc_default.vfunc({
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
  function composing(event) {
    return !!(event && (event.isComposing || event.keyCode === 229));
  }
  __name(composing, "composing");
  function idSelector(id) {
    return '[id="' + String(id).replace(/["\\]/g, "\\$&") + '"]';
  }
  __name(idSelector, "idSelector");
  function control(sender) {
    const root2 = sender.$node;
    return root2.id === sender.state.id ? root2 : sender.ids[sender.state.id] || null;
  }
  __name(control, "control");
  function actionPart(sender, action) {
    return sender.$node.querySelector('[data-action="' + action + '"]');
  }
  __name(actionPart, "actionPart");

  // layer2/src/components/number-input.js
  var html25 = vfunc_default.html;
  function num(value) {
    if (value === "" || value == null) return null;
    const n = Number(value);
    return isNaN(n) ? null : n;
  }
  __name(num, "num");
  function clampStep(value, p) {
    if (value == null) return null;
    let n = value;
    const min = num(p.min);
    const max = num(p.max);
    if (min != null && n < min) n = min;
    if (max != null && n > max) n = max;
    const decimals = (String(p.step == null ? 1 : p.step).split(".")[1] || "").length;
    return Number(n.toFixed(decimals));
  }
  __name(clampStep, "clampStep");
  function vsNumberInput(props) {
    const p = props || {};
    const a = fieldIds(p, "number");
    const value = num(p.value);
    const min = num(p.min);
    const max = num(p.max);
    const locked = !!p.disabled || !!p.readonly;
    const box = html25`<div ${attrs(boxAttrs("vf-number-input", p, a, "vsNumberInput"))}><button ${attrs({
      type: "button",
      class: "vf-number-input__step",
      "data-action": "decrement",
      "aria-label": msg("numberInput.decrement", p.decrementLabel),
      "aria-controls": a.id,
      tabindex: -1,
      disabled: locked || value != null && min != null && value <= min
    })}><span aria-hidden="true">&minus;</span></button><input ${attrs(inputAttrs("vf-number-input__input", p, a, {
      type: "number",
      value,
      min,
      max,
      step: p.step == null ? 1 : p.step,
      placeholder: p.placeholder,
      inputmode: "decimal"
    }))}><button ${attrs({
      type: "button",
      class: "vf-number-input__step",
      "data-action": "increment",
      "aria-label": msg("numberInput.increment", p.incrementLabel),
      "aria-controls": a.id,
      tabindex: -1,
      disabled: locked || value != null && max != null && value >= max
    })}><span aria-hidden="true">+</span></button></div>`;
    return field(p, a, box);
  }
  __name(vsNumberInput, "vsNumberInput");
  function vfNumberInput(props) {
    const p = props || {};
    function commit(e, value) {
      const next = clampStep(value, e.sender.state);
      const input = control(e.sender);
      if (input && input.value !== (next == null ? "" : String(next))) input.value = next == null ? "" : String(next);
      if (next === e.sender.state.value) return;
      e.sender.setState({ value: next });
      emit(p.onChange, e.sender, e.event, { value: next });
    }
    __name(commit, "commit");
    function stepBy(direction) {
      return function(e) {
        const s = e.sender.state;
        if (s.disabled || s.readonly) return;
        const step = num(s.step) || 1;
        const edge = num(direction > 0 ? s.min : s.max);
        commit(e, s.value == null ? edge == null ? 0 : edge : s.value + direction * step);
      };
    }
    __name(stepBy, "stepBy");
    const state = stateOf(p, "number", { value: clampStep(num(p.value), p) });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsNumberInput(s);
      }, "render"),
      delegates: [
        { selector: '[data-action="decrement"]', eventType: "click", onEvent: stepBy(-1) },
        { selector: '[data-action="increment"]', eventType: "click", onEvent: stepBy(1) },
        { selector: idSelector(state.id), eventType: "change", onEvent: /* @__PURE__ */ __name(function(e) {
          commit(e, num(e.target.value));
        }, "onEvent") }
      ],
      methods: {
        setValue: /* @__PURE__ */ __name(function(value) {
          this.setState({ value: clampStep(num(value), this.state) });
        }, "setValue")
      }
    });
  }
  __name(vfNumberInput, "vfNumberInput");

  // layer2/src/components/search-input.js
  var html26 = vfunc_default.html;
  function vsSearchInput(props) {
    const p = props || {};
    const a = fieldIds(p, "search");
    const filled = present(p.value);
    const box = html26`<div ${attrs(boxAttrs("vf-search-input", p, a, "vsSearchInput"))}><input ${attrs(inputAttrs("vf-search-input__input", p, a, {
      type: "search",
      value: p.value,
      placeholder: msg("searchInput.placeholder", p.placeholder),
      autocomplete: "off",
      "aria-label": present(p.label) ? null : msg("searchInput.label", p.ariaLabel)
    }))}><button ${attrs({
      type: "button",
      class: "vf-search-input__clear",
      "data-action": "clear",
      "aria-label": msg("searchInput.clear", p.clearLabel),
      "aria-controls": a.id,
      hidden: !filled || !!p.disabled
    })}><span aria-hidden="true">&times;</span></button></div>`;
    return field(p, a, box);
  }
  __name(vsSearchInput, "vsSearchInput");
  function vfSearchInput(props) {
    const p = props || {};
    const wait = p.debounce == null ? 300 : Math.max(0, Number(p.debounce) || 0);
    let timer = null;
    let last = null;
    function cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
    }
    __name(cancel, "cancel");
    function search(sender, event) {
      cancel();
      const value = sender.state.value || "";
      if (value === last) return;
      last = value;
      emit(p.onSearch, sender, event, { value });
    }
    __name(search, "search");
    function typed(e) {
      const value = e.target.value;
      e.sender.state.value = value;
      const clear2 = actionPart(e.sender, "clear");
      if (clear2) clear2.hidden = value === "";
      cancel();
      if (wait === 0) search(e.sender, e.event);
      else timer = setTimeout(function() {
        search(e.sender, e.event);
      }, wait);
    }
    __name(typed, "typed");
    function clear(sender, event) {
      cancel();
      const input = control(sender);
      if (input) {
        input.value = "";
        input.focus();
      }
      sender.state.value = "";
      const button = actionPart(sender, "clear");
      if (button) button.hidden = true;
      emit(p.onClear, sender, event, {});
      search(sender, event);
    }
    __name(clear, "clear");
    const state = stateOf(p, "search", { value: p.value == null ? "" : String(p.value) });
    last = state.value;
    const self2 = state.id;
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsSearchInput(s);
      }, "render"),
      delegates: [
        { selector: idSelector(self2), eventType: "input", onEvent: /* @__PURE__ */ __name(function(e) {
          if (!composing(e.event)) typed(e);
        }, "onEvent") },
        { selector: idSelector(self2), eventType: "compositionend", onEvent: typed },
        {
          selector: idSelector(self2),
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            if (composing(e.event)) return;
            const key = e.event.key;
            if (key === "Enter") {
              e.event.preventDefault();
              search(e.sender, e.event);
            } else if ((key === "Escape" || key === "Esc") && e.target.value !== "") {
              e.event.preventDefault();
              clear(e.sender, e.event);
            }
          }, "onEvent")
        },
        { selector: '[data-action="clear"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          clear(e.sender, e.event);
        }, "onEvent") }
      ],
      methods: {
        setValue: /* @__PURE__ */ __name(function(value) {
          cancel();
          last = value == null ? "" : String(value);
          this.setState({ value: last });
        }, "setValue"),
        clear: /* @__PURE__ */ __name(function() {
          clear(this, null);
        }, "clear"),
        focus: /* @__PURE__ */ __name(function() {
          const input = control(this);
          if (input) input.focus();
        }, "focus")
      },
      onDestroy: cancel
    });
  }
  __name(vfSearchInput, "vfSearchInput");

  // layer2/src/components/password-input.js
  var html27 = vfunc_default.html;
  function vsPasswordInput(props) {
    const p = props || {};
    const a = fieldIds(p, "password");
    const visible = !!p.visible;
    const box = html27`<div ${attrs(boxAttrs("vf-password-input", p, a, "vsPasswordInput"))}><input ${attrs(inputAttrs("vf-password-input__input", p, a, {
      type: visible ? "text" : "password",
      value: p.value,
      placeholder: p.placeholder,
      autocomplete: p.autocomplete || "current-password",
      minlength: p.minlength,
      maxlength: p.maxlength
    }))}><button ${attrs({
      type: "button",
      class: "vf-password-input__toggle",
      "data-action": "toggle-visibility",
      "aria-controls": a.id,
      "aria-pressed": visible,
      disabled: !!p.disabled
    })}>${visible ? msg("passwordInput.hide", p.hideLabel) : msg("passwordInput.show", p.showLabel)}</button></div>`;
    return field(p, a, box);
  }
  __name(vsPasswordInput, "vsPasswordInput");
  function vfPasswordInput(props) {
    const p = props || {};
    function toggle(sender, event, visible) {
      const next = visible == null ? !sender.state.visible : !!visible;
      sender.state.visible = next;
      const input = control(sender);
      const button = actionPart(sender, "toggle-visibility");
      if (input) input.type = next ? "text" : "password";
      if (button) {
        button.setAttribute("aria-pressed", next ? "true" : "false");
        button.textContent = next ? msg("passwordInput.hide", sender.state.hideLabel) : msg("passwordInput.show", sender.state.showLabel);
      }
      emit(p.onToggle, sender, event, { visible: next });
    }
    __name(toggle, "toggle");
    const state = stateOf(p, "password", { value: p.value == null ? "" : String(p.value), visible: !!p.visible });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsPasswordInput(s);
      }, "render"),
      delegates: [
        { selector: idSelector(state.id), eventType: "input", onEvent: /* @__PURE__ */ __name(function(e) {
          e.sender.state.value = e.target.value;
          emit(p.onInput, e.sender, e.event, { value: e.target.value });
        }, "onEvent") },
        {
          selector: idSelector(state.id),
          eventType: "change",
          onEvent: /* @__PURE__ */ __name(function(e) {
            e.sender.state.value = e.target.value;
            emit(p.onChange, e.sender, e.event, { value: e.target.value });
          }, "onEvent")
        },
        { selector: '[data-action="toggle-visibility"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          toggle(e.sender, e.event);
        }, "onEvent") }
      ],
      methods: {
        toggle: /* @__PURE__ */ __name(function(visible) {
          toggle(this, null, visible);
        }, "toggle")
      }
    });
  }
  __name(vfPasswordInput, "vfPasswordInput");

  // layer2/src/components/chips-input.js
  var html28 = vfunc_default.html;
  function list(value) {
    if (Object.prototype.toString.call(value) !== "[object Array]") return [];
    const out = [];
    for (let i = 0; i < value.length; i++) if (value[i] != null && value[i] !== "") out.push(String(value[i]));
    return out;
  }
  __name(list, "list");
  function vsChipsInput(props) {
    const p = props || {};
    const a = fieldIds(p, "chips");
    const values = list(p.value);
    const full = p.max != null && values.length >= Number(p.max);
    const chips = [];
    const hidden = [];
    for (let i = 0; i < values.length; i++) {
      chips.push(html28`<li class="vf-chips-input__chip">${vsTag({ label: values[i], value: values[i], removable: true, disabled: !!p.disabled })}</li>`);
      if (p.name) hidden.push(html28`<input ${attrs({ type: "hidden", name: p.name, value: values[i] })}>`);
    }
    const box = html28`<div ${attrs({ class: controlClass("vf-chips-input", p, a), "data-state": p.disabled ? "disabled" : null })}>${chips.length ? html28`<ul class="vf-chips-input__list">${chips}</ul>` : ""}<input ${attrs(inputAttrs("vf-chips-input__input", p, a, {
      type: "text",
      name: null,
      "data-action": null,
      placeholder: p.placeholder,
      autocomplete: "off",
      readonly: null,
      required: !!p.required && values.length === 0,
      disabled: !!p.disabled || full
    }))}>${hidden}</div>`;
    return field(p, a, box);
  }
  __name(vsChipsInput, "vsChipsInput");
  function vfChipsInput(props) {
    const p = props || {};
    function change(sender, event, next) {
      sender.setState({ value: next });
      emit(p.onChange, sender, event, { value: next.slice() });
    }
    __name(change, "change");
    function add(sender, event, text) {
      const s = sender.state;
      const value = String(text == null ? "" : text).replace(/^\s+|\s+$/g, "");
      if (!value || s.disabled || s.value.indexOf(value) >= 0) return false;
      if (s.max != null && s.value.length >= Number(s.max)) return false;
      change(sender, event, s.value.concat([value]));
      return true;
    }
    __name(add, "add");
    function remove(sender, event, value) {
      const s = sender.state;
      const index = s.value.indexOf(String(value));
      if (index < 0 || s.disabled) return;
      const next = s.value.slice();
      next.splice(index, 1);
      change(sender, event, next);
    }
    __name(remove, "remove");
    const state = stateOf(p, "chips", { value: list(p.value) });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsChipsInput(s);
      }, "render"),
      delegates: [
        {
          selector: idSelector(state.id),
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            if (composing(e.event)) return;
            const key = e.event.key;
            const input = e.target;
            if (key === "Enter" || key === ",") {
              e.event.preventDefault();
              if (add(e.sender, e.event, input.value)) input.value = "";
            } else if (key === "Backspace" && input.value === "" && e.sender.state.value.length) {
              remove(e.sender, e.event, e.sender.state.value[e.sender.state.value.length - 1]);
            }
          }, "onEvent")
        },
        {
          selector: '[data-action="remove"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            remove(e.sender, e.event, e.target.getAttribute("data-value"));
            const input = control(e.sender);
            if (input) input.focus();
          }, "onEvent")
        }
      ],
      methods: {
        setValue: /* @__PURE__ */ __name(function(value) {
          this.setState({ value: list(value) });
        }, "setValue"),
        add: /* @__PURE__ */ __name(function(text) {
          return add(this, null, text);
        }, "add"),
        remove: /* @__PURE__ */ __name(function(text) {
          remove(this, null, text);
        }, "remove")
      }
    });
  }
  __name(vfChipsInput, "vfChipsInput");

  // layer2/src/components/rating.js
  var html29 = vfunc_default.html;
  function clampMax(max) {
    return Math.max(1, Math.min(10, Math.floor(Number(max) || 5)));
  }
  __name(clampMax, "clampMax");
  function vsRating(props) {
    const p = props || {};
    const max = clampMax(p.max);
    const value = Math.max(0, Math.min(max, Math.round(Number(p.value) || 0)));
    const stars = [];
    if (p.readonly) {
      for (let i = 1; i <= max; i++) stars.push(html29`<span ${attrs({ class: "vf-rating__star", "data-state": i <= value ? "on" : "off" })}>&#9733;</span>`);
      return html29`<span ${attrs({
        class: cls("vf-rating", p.className),
        id: p.id,
        "data-ref": p.ref,
        "data-readonly": "true",
        role: "img",
        "aria-label": msg("rating.value", null, { value, max })
      })}>${stars}</span>`;
    }
    const a = fieldIds(p, "rating", true);
    const name = present(p.name) ? p.name : uid("rating-name");
    for (let i = 1; i <= max; i++) {
      stars.push(html29`<label class="vf-rating__item"><input ${attrs({
        type: "radio",
        class: "vf-rating__input vf-visually-hidden",
        name,
        value: i,
        "data-action": "rate",
        checked: i === value,
        disabled: !!p.disabled,
        required: !!p.required
      })}><span ${attrs({ class: "vf-rating__star", "data-state": i <= value ? "on" : "off", "aria-hidden": true })}>&#9733;</span><span class="vf-visually-hidden">${msg("rating.value", null, { value: i, max })}</span></label>`);
    }
    return fieldset("vf-field vf-rating", p, a, msg("rating.label", p.label), html29`<div class="vf-rating__stars">${stars}</div>`);
  }
  __name(vsRating, "vsRating");
  function vfRating(props) {
    const p = props || {};
    const state = stateOf(p, "rating", { value: Number(p.value) || 0, name: present(p.name) ? p.name : uid("rating-name") });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsRating(s);
      }, "render"),
      delegates: [{
        selector: '[data-action="rate"]',
        eventType: "change",
        onEvent: /* @__PURE__ */ __name(function(e) {
          const value = Number(e.target.value);
          if (value === e.sender.state.value) return;
          e.sender.setState({ value });
          emit(p.onChange, e.sender, e.event, { value });
        }, "onEvent")
      }]
    });
  }
  __name(vfRating, "vfRating");

  // layer2/src/components/select-button.js
  var html30 = vfunc_default.html;
  function vsSelectButton(props) {
    const p = props || {};
    const a = fieldIds(p, "select-button");
    const options = normalizeOptions(p.options);
    const buttons = [];
    const hidden = [];
    for (let i = 0; i < options.length; i++) {
      const o = options[i];
      const on = hasValue(p.value, o.value);
      buttons.push(html30`<button ${attrs({
        type: "button",
        class: "vf-select-button__option",
        "data-action": "select",
        "data-value": o.value,
        "aria-pressed": on,
        disabled: !!p.disabled || o.disabled
      })}>${o.label}</button>`);
      if (on && present(p.name)) hidden.push(html30`<input ${attrs({ type: "hidden", name: p.name, value: o.value })}>`);
    }
    const labelId = a.wrapped && present(p.label) ? a.id + "-label" : null;
    const group = html30`<div ${attrs({
      class: controlClass("vf-select-button", p, a),
      role: "group",
      id: a.id,
      "data-ref": p.ref,
      "data-size": oneOf("vsSelectButton size", p.size, SIZES2),
      "aria-labelledby": labelId,
      "aria-label": labelId ? null : p.ariaLabel,
      "aria-describedby": a.describedBy
    })}>${buttons}${hidden}</div>`;
    if (!a.wrapped) return group;
    const label = labelId ? html30`<span ${attrs({ class: "vf-field__label", id: labelId })}>${p.label}</span>` : "";
    return html30`<div ${attrs({ class: cls("vf-field", p.className), "data-state": a.invalid ? "invalid" : null })}>${label}${group}${fieldTexts(p, a)}</div>`;
  }
  __name(vsSelectButton, "vsSelectButton");
  function vfSelectButton(props) {
    const p = props || {};
    const initial = p.multiple ? Object.prototype.toString.call(p.value) === "[object Array]" ? p.value.slice() : p.value == null ? [] : [p.value] : p.value;
    return instance({
      state: stateOf(p, "select-button", { value: initial }),
      render: /* @__PURE__ */ __name(function(s) {
        return vsSelectButton(s);
      }, "render"),
      delegates: [{
        selector: '[data-action="select"]',
        eventType: "click",
        onEvent: /* @__PURE__ */ __name(function(e) {
          const s = e.sender.state;
          if (s.disabled) return;
          const picked = e.target.getAttribute("data-value");
          let next;
          if (s.multiple) {
            next = [];
            let found = false;
            for (let i = 0; i < s.value.length; i++) {
              if (String(s.value[i]) === picked) found = true;
              else next.push(s.value[i]);
            }
            if (!found) next.push(picked);
          } else {
            if (hasValue(s.value, picked)) return;
            next = picked;
          }
          e.sender.setState({ value: next });
          emit(p.onChange, e.sender, e.event, { value: next });
        }, "onEvent")
      }]
    });
  }
  __name(vfSelectButton, "vfSelectButton");

  // layer2/src/components/masked-input.js
  var html31 = vfunc_default.html;
  var TOKENS = { "0": /[0-9]/, a: /[A-Za-z]/, "*": /[A-Za-z0-9]/ };
  function applyMask(value, mask) {
    const chars = String(value == null ? "" : value);
    let out = "";
    let j = 0;
    for (let i = 0; i < mask.length && j < chars.length; i++) {
      const m = mask.charAt(i);
      const token = Object.prototype.hasOwnProperty.call(TOKENS, m) ? TOKENS[m] : null;
      if (token) {
        while (j < chars.length && !token.test(chars.charAt(j))) j++;
        if (j >= chars.length) break;
        out += chars.charAt(j++);
      } else {
        out += m;
        if (chars.charAt(j) === m) j++;
      }
    }
    return out;
  }
  __name(applyMask, "applyMask");
  function unmask(value, mask) {
    const text = applyMask(value, mask);
    let out = "";
    for (let i = 0; i < text.length; i++) {
      if (Object.prototype.hasOwnProperty.call(TOKENS, mask.charAt(i))) out += text.charAt(i);
    }
    return out;
  }
  __name(unmask, "unmask");
  function vsMaskedInput(props) {
    const p = props || {};
    const a = fieldIds(p, "masked");
    const mask = String(p.mask || "");
    const base = controlAttrs("vf-input", p, a, "vsMaskedInput");
    base.type = "text";
    base.value = applyMask(p.value, mask);
    base.placeholder = p.placeholder;
    base.autocomplete = p.autocomplete;
    base.maxlength = mask.length || null;
    base.inputmode = /^[^a*]*$/.test(mask) ? "numeric" : null;
    base["data-mask"] = mask;
    return field(p, a, html31`<input ${attrs(base)}>`);
  }
  __name(vsMaskedInput, "vsMaskedInput");
  function vfMaskedInput(props) {
    const p = props || {};
    const mask = String(p.mask || "");
    function tokensBefore(text, end) {
      let n = 0;
      for (let i = 0; i < end && i < text.length; i++) if (Object.prototype.hasOwnProperty.call(TOKENS, mask.charAt(i))) n++;
      return n;
    }
    __name(tokensBefore, "tokensBefore");
    function caretAfter(text, count) {
      if (count === 0) return 0;
      let n = 0;
      for (let i = 0; i < text.length; i++) {
        if (Object.prototype.hasOwnProperty.call(TOKENS, mask.charAt(i))) n++;
        if (n === count) return i + 1;
      }
      return text.length;
    }
    __name(caretAfter, "caretAfter");
    const state = stateOf(p, "masked", { value: applyMask(p.value, mask), mask });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsMaskedInput(s);
      }, "render"),
      delegates: [
        {
          selector: idSelector(state.id),
          eventType: "input",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const input = e.target;
            const typed = input.value;
            let caret = null;
            try {
              caret = input.selectionStart;
            } catch (err) {
            }
            let count = 0;
            if (caret != null) {
              const head = applyMask(typed.slice(0, caret), mask);
              count = tokensBefore(head, head.length);
            }
            const formatted = applyMask(typed, mask);
            if (formatted !== typed) {
              input.value = formatted;
              if (caret != null) {
                const at = caretAfter(formatted, count);
                try {
                  input.setSelectionRange(at, at);
                } catch (err) {
                }
              }
            }
            if (formatted === e.sender.state.value) return;
            e.sender.state.value = formatted;
            emit(p.onInput, e.sender, e.event, { value: formatted, raw: unmask(formatted, mask) });
          }, "onEvent")
        },
        {
          selector: idSelector(state.id),
          eventType: "change",
          onEvent: /* @__PURE__ */ __name(function(e) {
            emit(p.onChange, e.sender, e.event, { value: e.sender.state.value, raw: unmask(e.sender.state.value, mask) });
          }, "onEvent")
        }
      ],
      methods: {
        getRawValue: /* @__PURE__ */ __name(function() {
          return unmask(this.state.value, mask);
        }, "getRawValue"),
        setValue: /* @__PURE__ */ __name(function(value) {
          this.setState({ value: applyMask(value, mask) });
        }, "setValue")
      }
    });
  }
  __name(vfMaskedInput, "vfMaskedInput");

  // layer2/src/_internal/dates.js
  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }
  __name(pad, "pad");
  function isoDate(value) {
    if (value == null || value === "") return "";
    if (value instanceof Date) {
      return isNaN(value.getTime()) ? "" : value.getFullYear() + "-" + pad(value.getMonth() + 1) + "-" + pad(value.getDate());
    }
    const m = /^\s*(\d{4})[-./ ](\d{1,2})[-./ ](\d{1,2})\.?\s*$/.exec(String(value));
    if (!m) return "";
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const date = new Date(y, mo - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return "";
    return m[1] + "-" + pad(mo) + "-" + pad(d);
  }
  __name(isoDate, "isoDate");
  function dateOf(value) {
    const iso = isoDate(value);
    if (!iso) return null;
    return new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  }
  __name(dateOf, "dateOf");
  function isoTime(value) {
    if (value == null || value === "") return "";
    if (value instanceof Date) return isNaN(value.getTime()) ? "" : pad(value.getHours()) + ":" + pad(value.getMinutes());
    const m = /^\s*(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?\s*$/.exec(String(value));
    if (!m) return "";
    const h = Number(m[1]);
    const mi = Number(m[2]);
    const s = m[3] == null ? null : Number(m[3]);
    if (h > 23 || mi > 59 || s != null && s > 59) return "";
    return pad(h) + ":" + pad(mi) + (s == null ? "" : ":" + pad(s));
  }
  __name(isoTime, "isoTime");

  // layer2/src/components/date-picker.js
  function vsDatePicker(props) {
    const p = props || {};
    return vsInput(extend({}, p, {
      type: "date",
      value: isoDate(p.value),
      min: isoDate(p.min),
      max: isoDate(p.max),
      placeholder: msg("datePicker.placeholder", p.placeholder)
    }));
  }
  __name(vsDatePicker, "vsDatePicker");
  function vfDatePicker(props) {
    const p = props || {};
    const state = stateOf(p, "date", { value: isoDate(p.value) });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsDatePicker(s);
      }, "render"),
      delegates: [{
        selector: idSelector(state.id),
        eventType: "change",
        onEvent: /* @__PURE__ */ __name(function(e) {
          const input = e.target;
          const value = isoDate(input.value);
          if (!value && input.value !== "") {
            input.setAttribute("aria-invalid", "true");
            return;
          }
          if (!e.sender.state.error) input.removeAttribute("aria-invalid");
          if (input.value !== value) input.value = value;
          if (value === e.sender.state.value) return;
          e.sender.state.value = value;
          emit(p.onChange, e.sender, e.event, { value, date: dateOf(value) });
        }, "onEvent")
      }],
      methods: {
        getDate: /* @__PURE__ */ __name(function() {
          return dateOf(this.state.value);
        }, "getDate"),
        setValue: /* @__PURE__ */ __name(function(value) {
          this.setState({ value: isoDate(value) });
        }, "setValue")
      }
    });
  }
  __name(vfDatePicker, "vfDatePicker");

  // layer2/src/components/time-picker.js
  function vsTimePicker(props) {
    const p = props || {};
    return vsInput(extend({}, p, {
      type: "time",
      value: isoTime(p.value),
      min: isoTime(p.min),
      max: isoTime(p.max),
      placeholder: msg("timePicker.placeholder", p.placeholder)
    }));
  }
  __name(vsTimePicker, "vsTimePicker");
  function vfTimePicker(props) {
    const p = props || {};
    const state = stateOf(p, "time", { value: isoTime(p.value) });
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsTimePicker(s);
      }, "render"),
      delegates: [{
        selector: idSelector(state.id),
        eventType: "change",
        onEvent: /* @__PURE__ */ __name(function(e) {
          const input = e.target;
          const value = isoTime(input.value);
          if (!value && input.value !== "") {
            input.setAttribute("aria-invalid", "true");
            return;
          }
          if (!e.sender.state.error) input.removeAttribute("aria-invalid");
          if (input.value !== value) input.value = value;
          if (value === e.sender.state.value) return;
          e.sender.state.value = value;
          emit(p.onChange, e.sender, e.event, { value });
        }, "onEvent")
      }],
      methods: {
        setValue: /* @__PURE__ */ __name(function(value) {
          this.setState({ value: isoTime(value) });
        }, "setValue")
      }
    });
  }
  __name(vfTimePicker, "vfTimePicker");

  // layer2/src/components/date-range-picker.js
  var html32 = vfunc_default.html;
  function render(s) {
    const a = fieldIds(s, "date-range", true);
    const names = s.names || [];
    const shared = {
      type: "date",
      class: "vf-input",
      placeholder: msg("datePicker.placeholder"),
      "aria-describedby": a.describedBy,
      "aria-invalid": a.invalid || null,
      disabled: !!s.disabled,
      readonly: !!s.readonly,
      required: !!s.required
    };
    function input(which, extra) {
      const map = {};
      for (const key in shared) if (Object.prototype.hasOwnProperty.call(shared, key)) map[key] = shared[key];
      for (const key in extra) if (Object.prototype.hasOwnProperty.call(extra, key)) map[key] = extra[key];
      map.id = a.id + "-" + which;
      map["data-action"] = which;
      return html32`<div class="vf-date-range__part"><label ${attrs({ class: "vf-date-range__label", for: map.id })}>${which === "start" ? msg("dateRangePicker.start", s.startLabel) : msg("dateRangePicker.end", s.endLabel)}</label><input ${attrs(map)}></div>`;
    }
    __name(input, "input");
    const start = input("start", { name: names[0], value: s.start, min: s.min, max: s.max });
    const end = input("end", { name: names[1], value: s.end, min: s.start || s.min, max: s.max });
    return fieldset(
      "vf-field vf-date-range",
      s,
      a,
      s.label,
      html32`<div class="vf-date-range__inputs">${start}<span class="vf-date-range__separator" aria-hidden="true">&ndash;</span>${end}</div>`,
      { "aria-describedby": null }
    );
  }
  __name(render, "render");
  function vfDateRangePicker(props) {
    const p = props || {};
    function commit(sender, event, start, end) {
      if (end && start && end < start) end = start;
      if (start === sender.state.start && end === sender.state.end) return;
      sender.setState({ start, end });
      emit(p.onChange, sender, event, { start, end, startDate: dateOf(start), endDate: dateOf(end) });
    }
    __name(commit, "commit");
    function changed(which) {
      return function(e) {
        const input = e.target;
        const value = isoDate(input.value);
        if (!value && input.value !== "") {
          input.setAttribute("aria-invalid", "true");
          return;
        }
        const s = e.sender.state;
        commit(e.sender, e.event, which === "start" ? value : s.start, which === "end" ? value : s.end);
      };
    }
    __name(changed, "changed");
    return instance({
      state: stateOf(p, "date-range", {
        start: isoDate(p.start),
        end: isoDate(p.end),
        min: isoDate(p.min),
        max: isoDate(p.max)
      }),
      render,
      delegates: [
        { selector: '[data-action="start"]', eventType: "change", onEvent: changed("start") },
        { selector: '[data-action="end"]', eventType: "change", onEvent: changed("end") }
      ],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return { start: this.state.start, end: this.state.end };
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(value) {
          const v = value || {};
          let start = isoDate(v.start);
          let end = isoDate(v.end);
          if (end && start && end < start) end = start;
          this.setState({ start, end });
        }, "setValue")
      }
    });
  }
  __name(vfDateRangePicker, "vfDateRangePicker");

  // layer1/plugins/list.js
  var MARK = "vf-list";
  function warn3(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc] list: " + message);
  }
  __name(warn3, "warn");
  function increasing(seq) {
    var tails = [];
    var prev = [];
    for (var i = 0; i < seq.length; i++) {
      var v = seq[i];
      if (v < 0) continue;
      var lo = 0;
      var hi = tails.length;
      while (lo < hi) {
        var mid = lo + hi >> 1;
        if (seq[tails[mid]] < v) lo = mid + 1;
        else hi = mid;
      }
      prev[i] = lo > 0 ? tails[lo - 1] : -1;
      tails[lo] = i;
    }
    var out = {};
    for (var k = tails.length ? tails[tails.length - 1] : -1; k >= 0; k = prev[k]) out[k] = true;
    return out;
  }
  __name(increasing, "increasing");
  function install(vf2) {
    function create(target2, options) {
      var container = typeof target2 === "string" ? vf2.$(target2) : target2;
      if (!container || container.nodeType !== 1) {
        warn3("container not found: " + target2);
        return null;
      }
      if (!options || typeof options.key !== "function" || typeof options.render !== "function") {
        throw new TypeError("[vfunc] list: key and render must be functions");
      }
      var keyOf2 = options.key;
      var render6 = options.render;
      var entries = [];
      var byKey = /* @__PURE__ */ Object.create(null);
      var destroyed = false;
      function draw(list4) {
        if (!list4.length) return list4;
        var parts = [];
        for (var i = 0; i < list4.length; i++) {
          var markup = render6(list4[i].item);
          parts.push(markup instanceof vf2.SafeHtml ? String(markup) : vf2.esc(markup));
        }
        var holder = document.createElement(container.tagName);
        holder.innerHTML = parts.join("<!--" + MARK + "-->");
        var drawn = [];
        var n = 0;
        var found = null;
        var count = 0;
        for (var node2 = holder.firstChild; ; node2 = holder.firstChild) {
          if (node2) holder.removeChild(node2);
          if (!node2 || node2.nodeType === 8 && node2.nodeValue === MARK) {
            var entry = list4[n++];
            if (count === 1) {
              found.setAttribute("data-vf-key", entry.key);
              entry.el = found;
              drawn.push(entry);
            } else if (entry) {
              warn3("render must give one element, key " + entry.key);
            }
            found = null;
            count = 0;
            if (!node2) break;
          } else if (node2.nodeType === 1) {
            found = node2;
            count++;
          }
        }
        return drawn;
      }
      __name(draw, "draw");
      function replace(oldEl, newEl) {
        var active = typeof document !== "undefined" ? document.activeElement : null;
        var action = active && oldEl.contains(active) ? active.getAttribute("data-action") : null;
        oldEl.parentNode.replaceChild(newEl, oldEl);
        if (action) {
          var list4 = newEl.querySelectorAll("[data-action]");
          for (var i = 0; i < list4.length; i++) {
            if (list4[i].getAttribute("data-action") === action) {
              list4[i].focus();
              break;
            }
          }
        }
      }
      __name(replace, "replace");
      function update(items2, force) {
        if (destroyed) return;
        items2 = items2 || [];
        var next = [];
        var nextByKey = /* @__PURE__ */ Object.create(null);
        var redraw = [];
        var fresh = [];
        var i;
        for (i = 0; i < items2.length; i++) {
          var k = keyOf2(items2[i]);
          if (k == null || k === "") {
            warn3("no key at index " + i);
            continue;
          }
          k = String(k);
          if (nextByKey[k]) {
            warn3("duplicate key " + k);
            continue;
          }
          var old = byKey[k];
          var entry = { key: k, item: items2[i], el: old ? old.el : null, old: old ? old.index : -1 };
          nextByKey[k] = entry;
          next.push(entry);
          if (!old) fresh.push(entry);
          else if (force || old.item !== items2[i]) redraw.push(entry);
        }
        var shown = [];
        if (next.length === fresh.length) {
          container.textContent = "";
          shown = draw(next);
          var frag2 = document.createDocumentFragment();
          for (i = 0; i < shown.length; i++) frag2.appendChild(shown[i].el);
          container.appendChild(frag2);
        } else {
          for (i = 0; i < entries.length; i++) {
            if (!nextByKey[entries[i].key]) container.removeChild(entries[i].el);
          }
          var changed = draw(redraw);
          for (i = 0; i < changed.length; i++) replace(byKey[changed[i].key].el, changed[i].el);
          draw(fresh);
          var kept = [];
          for (i = 0; i < next.length; i++) kept.push(next[i].el ? next[i].old : -1);
          var stay = increasing(kept);
          var ref = null;
          for (i = next.length - 1; i >= 0; i--) {
            var e = next[i];
            if (!e.el) continue;
            if (!stay[i] || e.el.parentNode !== container) container.insertBefore(e.el, ref);
            ref = e.el;
          }
          for (i = 0; i < next.length; i++) if (next[i].el && next[i].el.parentNode === container) shown.push(next[i]);
        }
        entries = shown;
        byKey = /* @__PURE__ */ Object.create(null);
        for (i = 0; i < shown.length; i++) {
          shown[i].index = i;
          byKey[shown[i].key] = shown[i];
        }
      }
      __name(update, "update");
      function refresh(key) {
        if (destroyed) return;
        if (!arguments.length) {
          update(items(), true);
          return;
        }
        var entry = byKey[String(key)];
        if (!entry) return;
        var next = { key: entry.key, item: entry.item, el: null };
        if (draw([next]).length) {
          replace(entry.el, next.el);
          entry.el = next.el;
        }
      }
      __name(refresh, "refresh");
      function items() {
        var out = [];
        for (var i = 0; i < entries.length; i++) out.push(entries[i].item);
        return out;
      }
      __name(items, "items");
      function element(key) {
        var e = byKey[String(key)];
        return e ? e.el : null;
      }
      __name(element, "element");
      function destroy() {
        if (destroyed) return;
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].el.parentNode === container) container.removeChild(entries[i].el);
        }
        entries = [];
        byKey = /* @__PURE__ */ Object.create(null);
        destroyed = true;
      }
      __name(destroy, "destroy");
      if (options.items) update(options.items, null);
      return {
        set: /* @__PURE__ */ __name(function(list4) {
          update(list4, null);
        }, "set"),
        refresh,
        items,
        element,
        destroy
      };
    }
    __name(create, "create");
    return { create };
  }
  __name(install, "install");
  var vfList = { name: "list", version: "1.0.0", requires: "^1.0.0", install };
  var list_default = vfList;

  // layer2/src/_internal/list.js
  var list2 = list_default.install(vfunc_default);

  // layer2/src/components/list-view.js
  var html33 = vfunc_default.html;
  var SELECTABLE = ["none", "single", "multiple"];
  function keyOf(item, index, itemKey) {
    if (item != null && typeof item === "object" && item[itemKey] != null) return String(item[itemKey]);
    return String(index);
  }
  __name(keyOf, "keyOf");
  function defaultItem(item) {
    if (item == null || typeof item !== "object" || item instanceof vfunc_default.SafeHtml) return item;
    return html33`<span class="vf-list-view__title">${item.title != null ? item.title : item.label}</span>${present(item.description) ? html33`<span class="vf-list-view__description">${item.description}</span>` : ""}${present(item.meta) ? html33`<span class="vf-list-view__meta">${item.meta}</span>` : ""}`;
  }
  __name(defaultItem, "defaultItem");
  function itemMarkup(content, option) {
    return option ? html33`<li ${attrs(extend({ class: "vf-list-view__item", role: "option", "data-action": "select" }, option))}>${content}</li>` : html33`<li class="vf-list-view__item">${content}</li>`;
  }
  __name(itemMarkup, "itemMarkup");
  function emptyMarkup(p) {
    return html33`<div ${attrs({ class: cls("vf-list-view", p.className), id: p.id, "data-ref": p.ref, "data-state": "empty" })}>${vsEmptyState({ title: p.emptyText })}</div>`;
  }
  __name(emptyMarkup, "emptyMarkup");
  function listMarkup(p, mode, id, rows) {
    return html33`<ul ${attrs({
      class: cls("vf-list-view", p.className),
      id,
      "data-ref": p.ref,
      role: mode === "none" ? null : "listbox",
      "aria-multiselectable": mode === "multiple" ? true : null,
      "aria-label": p.label
    })}>${rows}</ul>`;
  }
  __name(listMarkup, "listMarkup");
  function vsListView(props) {
    const p = props || {};
    const items = p.items || [];
    if (!items.length) return emptyMarkup(p);
    const mode = oneOf("vsListView selectable", p.selectable, SELECTABLE);
    const itemKey = p.itemKey || "id";
    const render6 = typeof p.render === "function" ? p.render : defaultItem;
    const base = present(p.id) ? String(p.id) : uid("list");
    let focusIndex = 0;
    if (mode !== "none") {
      for (let i = 0; i < items.length; i++) {
        if (hasValue(p.selected, keyOf(items[i], i, itemKey))) {
          focusIndex = i;
          break;
        }
      }
    }
    const rows = [];
    for (let i = 0; i < items.length; i++) {
      const key = keyOf(items[i], i, itemKey);
      rows.push(itemMarkup(render6(items[i], i), mode === "none" ? null : {
        id: base + "-option-" + i,
        "aria-selected": hasValue(p.selected, key),
        tabindex: i === focusIndex ? 0 : -1,
        "data-value": key,
        "data-index": i
      }));
    }
    return listMarkup(p, mode, base, rows);
  }
  __name(vsListView, "vsListView");
  function vfListView(props) {
    const p = props || {};
    const itemKey = p.itemKey || "id";
    const render6 = typeof p.render === "function" ? p.render : defaultItem;
    const usesIndex = typeof p.render === "function" && p.render.length > 1;
    let rows = null;
    let rowsRoot = null;
    let wrapped = /* @__PURE__ */ Object.create(null);
    function entries(items) {
      const next = /* @__PURE__ */ Object.create(null);
      const out = [];
      for (let i = 0; i < items.length; i++) {
        const key = keyOf(items[i], i, itemKey);
        const old = wrapped[key];
        const entry = old && old.item === items[i] && (!usesIndex || old.index === i) ? old : { key, item: items[i], index: i };
        next[key] = entry;
        out.push(entry);
      }
      wrapped = next;
      return out;
    }
    __name(entries, "entries");
    function sync(sender, focusKey) {
      const s = sender.state;
      const list4 = sender.$node.querySelectorAll('[data-action="select"]');
      let target2 = null;
      for (let i = 0; i < list4.length; i++) {
        const key = list4[i].getAttribute("data-value");
        const on = hasValue(s.selected, key);
        if (list4[i].getAttribute("aria-selected") !== String(on)) list4[i].setAttribute("aria-selected", String(on));
        if (!target2 && (focusKey != null ? key === focusKey : on)) target2 = list4[i];
      }
      if (!target2) target2 = list4[0] || null;
      const current = sender.$node.querySelector('[data-action="select"][tabindex="0"]');
      if (current !== target2) {
        if (current) current.setAttribute("tabindex", "-1");
        if (target2) target2.setAttribute("tabindex", "0");
      }
      return target2;
    }
    __name(sync, "sync");
    function build(sender) {
      if (rowsRoot === sender.$node) return;
      if (rows) rows.destroy();
      rows = null;
      rowsRoot = sender.$node;
      wrapped = /* @__PURE__ */ Object.create(null);
      const s = sender.state;
      if (!s.items.length) return;
      const plain = s.selectable !== "single" && s.selectable !== "multiple";
      rows = list2.create(sender.$node, {
        key: /* @__PURE__ */ __name(function(e) {
          return e.key;
        }, "key"),
        render: /* @__PURE__ */ __name(function(e) {
          return itemMarkup(render6(e.item, e.index), plain ? null : {
            "aria-selected": hasValue(sender.state.selected, e.key),
            tabindex: -1,
            "data-value": e.key
          });
        }, "render"),
        items: entries(s.items)
      });
      sync(sender);
    }
    __name(build, "build");
    function choose(sender, event, key) {
      const s = sender.state;
      let next;
      if (s.selectable === "multiple") {
        next = [];
        let found = false;
        const chosen = s.selected || [];
        for (let i = 0; i < chosen.length; i++) {
          if (String(chosen[i]) === key) found = true;
          else next.push(chosen[i]);
        }
        if (!found) next.push(key);
      } else {
        if (hasValue(s.selected, key)) return;
        next = key;
      }
      s.selected = next;
      const option = sync(sender, key);
      if (option) option.focus();
      const items = [];
      for (let i = 0; i < s.items.length; i++) if (hasValue(next, keyOf(s.items[i], i, itemKey))) items.push(s.items[i]);
      emit(p.onSelect, sender, event, { value: s.selectable === "multiple" ? next.slice() : next, items });
    }
    __name(choose, "choose");
    const state = stateOf(p, "list", {
      items: (p.items || []).slice(),
      selected: p.selectable === "multiple" ? Object.prototype.toString.call(p.selected) === "[object Array]" ? p.selected.slice() : [] : p.selected == null ? null : String(p.selected)
    });
    const self2 = instance({
      state,
      // The root only; the rows belong to the list plugin (drawn in onMount / onUpdate).
      render: /* @__PURE__ */ __name(function(s) {
        return s.items.length ? listMarkup(s, oneOf("vsListView selectable", s.selectable, SELECTABLE), s.id, "") : emptyMarkup(s);
      }, "render"),
      delegates: [
        { selector: '[data-action="select"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          choose(e.sender, e.event, e.target.getAttribute("data-value"));
        }, "onEvent") },
        {
          selector: '[data-action="select"]',
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.event.key;
            if (key === " " || key === "Spacebar" || key === "Enter") {
              e.event.preventDefault();
              choose(e.sender, e.event, e.target.getAttribute("data-value"));
              return;
            }
            const list4 = e.sender.$node.querySelectorAll('[data-action="select"]');
            const from = Array.prototype.indexOf.call(list4, e.target);
            let to = null;
            if (key === "ArrowDown" || key === "Down") to = Math.min(list4.length - 1, from + 1);
            else if (key === "ArrowUp" || key === "Up") to = Math.max(0, from - 1);
            else if (key === "Home") to = 0;
            else if (key === "End") to = list4.length - 1;
            if (to == null || to < 0) return;
            e.event.preventDefault();
            e.target.setAttribute("tabindex", "-1");
            list4[to].setAttribute("tabindex", "0");
            list4[to].focus();
          }, "onEvent")
        }
      ],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.selected;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(selected) {
          this.state.selected = selected;
          sync(this);
        }, "setValue"),
        setItems: /* @__PURE__ */ __name(function(items) {
          const s = this.state;
          const next = (items || []).slice();
          if (!rows || !next.length) {
            this.setState({ items: next });
            return;
          }
          s.items = next;
          rows.set(entries(next));
          sync(this);
        }, "setItems")
      },
      onMount: build,
      onUpdate: build,
      onDestroy: /* @__PURE__ */ __name(function() {
        if (rows) rows.destroy();
      }, "onDestroy")
    });
    build(self2);
    return self2;
  }
  __name(vfListView, "vfListView");

  // layer2/src/_internal/slots.js
  function isInstance(value) {
    return !!(value && value.isvfunc);
  }
  __name(isInstance, "isInstance");
  function markupOnly(items, key) {
    return slotChilds(items, key, function() {
      return "";
    }).items;
  }
  __name(markupOnly, "markupOnly");
  function slotChilds(items, key, idOf) {
    const out = [];
    const childs = [];
    for (let i = 0; i < (items || []).length; i++) {
      const item = items[i];
      if (!item || !isInstance(item[key])) {
        out.push(item);
        continue;
      }
      const copy2 = {};
      for (const k in item) if (k !== "__proto__" && Object.prototype.hasOwnProperty.call(item, k)) copy2[k] = item[k];
      copy2[key] = "";
      out.push(copy2);
      childs.push({ targetId: idOf(i), component: item[key] });
    }
    return { items: out, childs };
  }
  __name(slotChilds, "slotChilds");

  // layer2/src/components/carousel.js
  var html34 = vfunc_default.html;
  function render2(s) {
    const items = markupOnly(s.items || [], "content");
    const total = items.length;
    const slides = [];
    const dots = [];
    for (let i = 0; i < total; i++) {
      const item = items[i] || {};
      const content = present(item.src) ? html34`<img alt="${item.alt == null ? "" : item.alt}" ${attrs({ class: "vf-carousel__image", src: item.src })}>` : item.content;
      slides.push(html34`<div ${attrs({
        class: "vf-carousel__slide",
        id: s.id + "-slide-" + i,
        role: "group",
        "aria-roledescription": msg("carousel.slide"),
        "aria-label": msg("carousel.position", null, { index: i + 1, total }),
        hidden: i !== s.index
      })}>${content}</div>`);
      if (s.showDots !== false) {
        dots.push(html34`<button ${attrs({
          type: "button",
          class: "vf-carousel__dot",
          "data-action": "go",
          "data-index": i,
          "aria-label": msg("carousel.goTo", null, { index: i + 1 }),
          "aria-current": i === s.index ? true : null
        })}></button>`);
      }
    }
    const autoplay = s.autoplay > 0 ? html34`<button ${attrs({ type: "button", class: "vf-carousel__rotation", "data-action": "rotation" })}>${s.playing ? msg("carousel.pause") : msg("carousel.play")}</button>` : "";
    const loop = s.loop !== false;
    return html34`<section ${attrs({
      class: cls("vf-carousel", s.className),
      id: s.id,
      "data-ref": s.ref,
      "aria-roledescription": msg("carousel.carousel"),
      "aria-label": s.label
    })}><div class="vf-carousel__controls">${autoplay}<button ${attrs({
      type: "button",
      class: "vf-carousel__prev",
      "data-action": "prev",
      "aria-controls": s.id + "-slides",
      "aria-label": msg("carousel.prev"),
      disabled: total < 2 || !loop && s.index === 0
    })}><span aria-hidden="true">&lsaquo;</span></button><button ${attrs({
      type: "button",
      class: "vf-carousel__next",
      "data-action": "next",
      "aria-controls": s.id + "-slides",
      "aria-label": msg("carousel.next"),
      disabled: total < 2 || !loop && s.index === total - 1
    })}><span aria-hidden="true">&rsaquo;</span></button></div><div ${attrs({
      class: "vf-carousel__slides",
      id: s.id + "-slides",
      "aria-live": s.playing ? "off" : "polite"
    })}>${slides}</div>${dots.length > 1 ? html34`<div class="vf-carousel__dots">${dots}</div>` : ""}</section>`;
  }
  __name(render2, "render");
  function reducedMotion() {
    try {
      return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (err) {
      return false;
    }
  }
  __name(reducedMotion, "reducedMotion");
  function vfCarousel(props) {
    const p = props || {};
    let timer = null;
    let held = false;
    function stop() {
      if (timer) clearTimeout(timer);
      timer = null;
    }
    __name(stop, "stop");
    function schedule(sender) {
      stop();
      if (!sender.state.playing || held || sender.state.autoplay <= 0) return;
      timer = setTimeout(function() {
        timer = null;
        go(sender, null, sender.state.index + 1, true, true);
        schedule(sender);
      }, sender.state.autoplay);
    }
    __name(schedule, "schedule");
    function go(sender, event, index, wrap, quiet) {
      const s = sender.state;
      const total = (s.items || []).length;
      if (!total) return;
      let next = Math.floor(Number(index) || 0);
      if (s.loop !== false || wrap) next = (next % total + total) % total;
      else next = Math.max(0, Math.min(total - 1, next));
      if (next === s.index) return;
      sender.setState({ index: next });
      if (!quiet) emit(p.onChange, sender, event, { index: next });
    }
    __name(go, "go");
    function setPlaying(sender, playing) {
      sender.setState({ playing });
      if (playing) schedule(sender);
      else stop();
    }
    __name(setPlaying, "setPlaying");
    const count = (p.items || []).length;
    const state = stateOf(p, "carousel", {
      index: count ? Math.max(0, Math.min(count - 1, Math.floor(Number(p.index) || 0))) : 0,
      autoplay: Math.max(0, Number(p.autoplay) || 0),
      playing: false
    });
    const slots = slotChilds(state.items, "content", function(i) {
      return state.id + "-slide-" + i;
    });
    state.items = slots.items;
    return instance({
      state,
      childs: slots.childs,
      render: render2,
      delegates: [
        { selector: '[data-action="prev"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          go(e.sender, e.event, e.sender.state.index - 1);
        }, "onEvent") },
        { selector: '[data-action="next"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          go(e.sender, e.event, e.sender.state.index + 1);
        }, "onEvent") },
        { selector: '[data-action="go"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          go(e.sender, e.event, e.target.getAttribute("data-index"));
        }, "onEvent") },
        { selector: '[data-action="rotation"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          setPlaying(e.sender, !e.sender.state.playing);
        }, "onEvent") },
        // Hold the rotation while the pointer or the focus is inside (focusin / focusout bubble).
        { selector: idSelector(state.id), eventType: "focusin", onEvent: /* @__PURE__ */ __name(function(e) {
          held = true;
          stop();
        }, "onEvent") },
        {
          selector: idSelector(state.id),
          eventType: "focusout",
          onEvent: /* @__PURE__ */ __name(function(e) {
            if (e.event.relatedTarget && e.sender.$node.contains(e.event.relatedTarget)) return;
            held = false;
            schedule(e.sender);
          }, "onEvent")
        }
      ],
      events: [
        { eventType: "mouseenter", onEvent: /* @__PURE__ */ __name(function() {
          held = true;
          stop();
        }, "onEvent") },
        { eventType: "mouseleave", onEvent: /* @__PURE__ */ __name(function(e) {
          held = false;
          schedule(e.sender);
        }, "onEvent") }
      ],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.index;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(index) {
          go(this, null, index, false, true);
        }, "setValue"),
        goTo: /* @__PURE__ */ __name(function(index) {
          go(this, null, index);
        }, "goTo"),
        next: /* @__PURE__ */ __name(function() {
          go(this, null, this.state.index + 1);
        }, "next"),
        prev: /* @__PURE__ */ __name(function() {
          go(this, null, this.state.index - 1);
        }, "prev"),
        play: /* @__PURE__ */ __name(function() {
          setPlaying(this, true);
        }, "play"),
        pause: /* @__PURE__ */ __name(function() {
          setPlaying(this, false);
        }, "pause")
      },
      onMount: /* @__PURE__ */ __name(function(self2) {
        if (self2.state.autoplay > 0 && !reducedMotion()) setPlaying(self2, true);
      }, "onMount"),
      onDestroy: stop
    });
  }
  __name(vfCarousel, "vfCarousel");

  // layer2/src/components/breadcrumb.js
  var html35 = vfunc_default.html;
  function vsBreadcrumb(props) {
    const p = props || {};
    const list4 = p.items || [];
    const items = [];
    for (let i = 0; i < list4.length; i++) {
      const item = list4[i] || {};
      const last = i === list4.length - 1;
      const inner = last || !present(item.href) ? html35`<span ${attrs({ class: "vf-breadcrumb__current", "aria-current": last ? "page" : null })}>${item.label}</span>` : html35`<a ${attrs({ class: "vf-breadcrumb__link", href: item.href })}>${item.label}</a>`;
      items.push(html35`<li class="vf-breadcrumb__item">${inner}</li>`);
    }
    return html35`<nav ${attrs({ class: cls("vf-breadcrumb", p.className), id: p.id, "data-ref": p.ref, "aria-label": msg("breadcrumb.label", p.label) })}><ol class="vf-breadcrumb__list">${items}</ol></nav>`;
  }
  __name(vsBreadcrumb, "vsBreadcrumb");

  // layer2/src/components/pagination.js
  var html36 = vfunc_default.html;
  function pageCount(total, pageSize) {
    const size = Math.max(1, Math.floor(Number(pageSize) || 10));
    return Math.max(1, Math.ceil((Number(total) || 0) / size));
  }
  __name(pageCount, "pageCount");
  function pageList(page, pages, siblings) {
    const out = [];
    const from = Math.max(2, page - siblings);
    const to = Math.min(pages - 1, page + siblings);
    out.push(1);
    if (from > 2) out.push(from === 3 ? 2 : 0);
    for (let n = from; n <= to; n++) out.push(n);
    if (to < pages - 1) out.push(to === pages - 2 ? pages - 1 : 0);
    if (pages > 1) out.push(pages);
    return out;
  }
  __name(pageList, "pageList");
  function clampPage(page, pages) {
    return Math.max(1, Math.min(pages, Math.floor(Number(page) || 1)));
  }
  __name(clampPage, "clampPage");
  function vsPagination(props) {
    const p = props || {};
    const pages = pageCount(p.total, p.pageSize);
    const page = clampPage(p.page, pages);
    const siblings = p.siblings == null ? 1 : Math.max(0, Math.floor(Number(p.siblings) || 0));
    function button(target2, text, label, current) {
      return html36`<li><button ${attrs({
        type: "button",
        class: "vf-pagination__button",
        "data-action": "page",
        "data-page": target2,
        "aria-label": label,
        "aria-current": current ? "page" : null,
        disabled: target2 < 1 || target2 > pages
      })}>${text}</button></li>`;
    }
    __name(button, "button");
    const items = [button(page - 1, html36`<span aria-hidden="true">&lsaquo;</span>`, msg("pagination.previous"))];
    const list4 = pageList(page, pages, siblings);
    for (let i = 0; i < list4.length; i++) {
      const n = list4[i];
      items.push(n === 0 ? html36`<li><span class="vf-pagination__gap" aria-hidden="true">&hellip;</span></li>` : button(n, n, msg("pagination.page", null, { page: n }), n === page));
    }
    items.push(button(page + 1, html36`<span aria-hidden="true">&rsaquo;</span>`, msg("pagination.next")));
    return html36`<nav ${attrs({ class: cls("vf-pagination", p.className), id: p.id, "data-ref": p.ref, "aria-label": msg("pagination.label", p.label) })}><ul class="vf-pagination__list">${items}</ul></nav>`;
  }
  __name(vsPagination, "vsPagination");
  function vfPagination(props) {
    const p = props || {};
    return instance({
      state: stateOf(p, "pagination", { page: clampPage(p.page, pageCount(p.total, p.pageSize)) }),
      render: /* @__PURE__ */ __name(function(s) {
        return vsPagination(s);
      }, "render"),
      delegates: [{
        selector: '[data-action="page"]',
        eventType: "click",
        onEvent: /* @__PURE__ */ __name(function(e) {
          const s = e.sender.state;
          const page = clampPage(e.target.getAttribute("data-page"), pageCount(s.total, s.pageSize));
          if (page === s.page) return;
          e.sender.setState({ page });
          emit(p.onChange, e.sender, e.event, { page });
        }, "onEvent")
      }],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.page;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(page) {
          this.setState({ page: clampPage(page, pageCount(this.state.total, this.state.pageSize)) });
        }, "setValue"),
        setTotal: /* @__PURE__ */ __name(function(total) {
          const s = this.state;
          this.setState({ total, page: clampPage(s.page, pageCount(total, s.pageSize)) });
        }, "setTotal")
      }
    });
  }
  __name(vfPagination, "vfPagination");

  // layer2/src/components/tabs.js
  var html37 = vfunc_default.html;
  function activeIndex(tabs, active) {
    let first = -1;
    for (let i = 0; i < tabs.length; i++) {
      if (tabs[i].disabled) continue;
      if (first < 0) first = i;
      if (present(active) && String(tabs[i].id) === String(active)) return i;
    }
    return first;
  }
  __name(activeIndex, "activeIndex");
  function vsTabs(props) {
    const p = props || {};
    const base = present(p.id) ? String(p.id) : uid("tabs");
    const tabs = p.tabs || [];
    const current = activeIndex(tabs, p.active);
    const vertical = p.orientation === "vertical";
    const withPanels = p.panels !== false;
    const buttons = [];
    const panels = [];
    for (let i = 0; i < tabs.length; i++) {
      const t2 = tabs[i];
      const on = i === current;
      buttons.push(html37`<button ${attrs({
        type: "button",
        role: "tab",
        class: "vf-tabs__tab",
        id: base + "-tab-" + i,
        "aria-controls": withPanels ? base + "-panel-" + i : null,
        "aria-selected": on,
        tabindex: on ? 0 : -1,
        "data-action": "tab",
        "data-value": t2.id,
        "data-index": i,
        disabled: !!t2.disabled
      })}>${t2.label}</button>`);
      if (withPanels) panels.push(html37`<div ${attrs({
        role: "tabpanel",
        class: "vf-tabs__panel",
        id: base + "-panel-" + i,
        "aria-labelledby": base + "-tab-" + i,
        tabindex: 0,
        hidden: !on
      })}>${t2.content}</div>`);
    }
    return html37`<div ${attrs({ class: cls("vf-tabs", p.className), id: base, "data-ref": p.ref, "data-orientation": vertical ? "vertical" : null })}><div ${attrs({ class: "vf-tabs__list", role: "tablist", "aria-label": p.label, "aria-orientation": vertical ? "vertical" : null })}>${buttons}</div>${panels}</div>`;
  }
  __name(vsTabs, "vsTabs");
  function vfTabs(props) {
    const p = props || {};
    function select(sender, event, index, focus, quiet) {
      const tabs = sender.state.tabs || [];
      const tab = tabs[index];
      if (!tab || tab.disabled) return;
      const changed = String(tab.id) !== String(sender.state.active);
      sender.state.active = tab.id;
      sender.refresh();
      if (focus) {
        const button = sender.ids[sender.state.id + "-tab-" + index];
        if (button) button.focus();
      }
      if (changed && !quiet) emit(p.onChange, sender, event, { id: tab.id, index });
    }
    __name(select, "select");
    function move(sender, from, step) {
      const tabs = sender.state.tabs || [];
      for (let n = 1; n <= tabs.length; n++) {
        const i = (from + step * n + tabs.length * n) % tabs.length;
        if (!tabs[i].disabled) return i;
      }
      return from;
    }
    __name(move, "move");
    function choose(sender, id, quiet) {
      const tabs = sender.state.tabs || [];
      for (let i = 0; i < tabs.length; i++) {
        if (String(tabs[i].id) === String(id)) return select(sender, null, i, false, quiet);
      }
    }
    __name(choose, "choose");
    const state = stateOf(p, "tabs");
    const slots = slotChilds(state.tabs, "content", function(i) {
      return state.id + "-panel-" + i;
    });
    state.tabs = slots.items;
    const first = (state.tabs || [])[activeIndex(state.tabs || [], p.active)];
    state.active = first ? first.id : null;
    return instance({
      state,
      childs: slots.childs,
      render: /* @__PURE__ */ __name(function(s) {
        return vsTabs(extend({}, s, { tabs: markupOnly(s.tabs, "content") }));
      }, "render"),
      delegates: [
        {
          selector: '[data-action="tab"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            select(e.sender, e.event, Number(e.target.getAttribute("data-index")), true);
          }, "onEvent")
        },
        {
          selector: '[data-action="tab"]',
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const s = e.sender.state;
            const tabs = s.tabs || [];
            const from = Number(e.target.getAttribute("data-index"));
            const rtl = typeof window !== "undefined" && window.getComputedStyle && window.getComputedStyle(e.sender.$node).direction === "rtl";
            const key = e.event.key;
            let to = null;
            if (s.orientation === "vertical") {
              if (key === "ArrowDown" || key === "Down") to = move(e.sender, from, 1);
              else if (key === "ArrowUp" || key === "Up") to = move(e.sender, from, -1);
            } else if (key === "ArrowRight" || key === "Right") to = move(e.sender, from, rtl ? -1 : 1);
            else if (key === "ArrowLeft" || key === "Left") to = move(e.sender, from, rtl ? 1 : -1);
            if (to == null && key === "Home") to = move(e.sender, -1, 1);
            else if (to == null && key === "End") to = move(e.sender, tabs.length, -1);
            if (to == null) return;
            e.event.preventDefault();
            select(e.sender, e.event, to, true);
          }, "onEvent")
        }
      ],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.active;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(id) {
          choose(this, id, true);
        }, "setValue"),
        select: /* @__PURE__ */ __name(function(id) {
          choose(this, id, false);
        }, "select")
      }
    });
  }
  __name(vfTabs, "vfTabs");

  // layer2/src/components/accordion.js
  var html38 = vfunc_default.html;
  function vsAccordion(props) {
    const p = props || {};
    const base = present(p.id) ? String(p.id) : uid("accordion");
    const h = heading(p.headingLevel);
    const list4 = p.items || [];
    const items = [];
    for (let i = 0; i < list4.length; i++) {
      const item = list4[i];
      const open = !!item.open || hasValue(p.open, String(item.id));
      items.push(html38`<div ${attrs({ class: "vf-accordion__item", "data-state": open ? "open" : "closed" })}><${h} class="vf-accordion__heading"><button ${attrs({
        type: "button",
        class: "vf-accordion__trigger",
        id: base + "-trigger-" + i,
        "aria-expanded": open,
        "aria-controls": base + "-panel-" + i,
        "data-action": "toggle",
        "data-value": item.id,
        disabled: !!item.disabled
      })}>${item.title}</button></${h}><div ${attrs({
        class: "vf-accordion__panel",
        id: base + "-panel-" + i,
        role: "region",
        "aria-labelledby": base + "-trigger-" + i,
        hidden: !open
      })}>${item.content}</div></div>`);
    }
    return html38`<div ${attrs({ class: cls("vf-accordion", p.className), id: base, "data-ref": p.ref })}>${items}</div>`;
  }
  __name(vsAccordion, "vsAccordion");
  function vfAccordion(props) {
    const p = props || {};
    function openIds(items2, open, seed) {
      const out = [];
      for (let i = 0; i < items2.length; i++) {
        const id = String(items2[i].id);
        if (seed && items2[i].open || hasValue(open, id)) out.push(id);
      }
      return p.multiple ? out : out.slice(0, 1);
    }
    __name(openIds, "openIds");
    function set(sender, event, id, open) {
      const s = sender.state;
      const key = String(id);
      const was = hasValue(s.openIds, key);
      if (was === open) return;
      let next;
      if (open) next = p.multiple ? s.openIds.concat([key]) : [key];
      else {
        next = [];
        for (let i = 0; i < s.openIds.length; i++) if (s.openIds[i] !== key) next.push(s.openIds[i]);
      }
      sender.setState({ openIds: next });
      emit(p.onToggle, sender, event, { id: key, open, openIds: next.slice() });
    }
    __name(set, "set");
    const items = [];
    const given = p.items || [];
    for (let i = 0; i < given.length; i++) {
      const copy2 = {};
      for (const k in given[i]) if (Object.prototype.hasOwnProperty.call(given[i], k) && k !== "open") copy2[k] = given[i][k];
      items.push(copy2);
    }
    const state = stateOf(p, "accordion", { items, openIds: openIds(given, p.open, true) });
    delete state.open;
    const slots = slotChilds(state.items, "content", function(i) {
      return state.id + "-panel-" + i;
    });
    state.items = slots.items;
    return instance({
      state,
      childs: slots.childs,
      render: /* @__PURE__ */ __name(function(s) {
        return vsAccordion(extend({}, s, { open: s.openIds, items: markupOnly(s.items, "content") }));
      }, "render"),
      delegates: [{
        selector: '[data-action="toggle"]',
        eventType: "click",
        onEvent: /* @__PURE__ */ __name(function(e) {
          const id = e.target.getAttribute("data-value");
          set(e.sender, e.event, id, !hasValue(e.sender.state.openIds, id));
        }, "onEvent")
      }],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.openIds.slice();
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(ids) {
          this.setState({ openIds: openIds(this.state.items, ids) });
        }, "setValue"),
        open: /* @__PURE__ */ __name(function(id) {
          set(this, null, id, true);
        }, "open"),
        close: /* @__PURE__ */ __name(function(id) {
          set(this, null, id, false);
        }, "close"),
        toggle: /* @__PURE__ */ __name(function(id) {
          set(this, null, id, !hasValue(this.state.openIds, String(id)));
        }, "toggle")
      }
    });
  }
  __name(vfAccordion, "vfAccordion");

  // layer2/src/components/stepper.js
  var html39 = vfunc_default.html;
  function clampIndex(index, count) {
    return Math.max(0, Math.min(count - 1, Math.floor(Number(index) || 0)));
  }
  __name(clampIndex, "clampIndex");
  function vsStepper(props) {
    const p = props || {};
    const steps = p.steps || [];
    const active = clampIndex(p.active, steps.length);
    const items = [];
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i] != null && typeof steps[i] === "object" && !(steps[i] instanceof vfunc_default.SafeHtml) ? steps[i] : { label: steps[i] };
      const state = i < active ? "complete" : i === active ? "current" : "upcoming";
      const inner = html39`<span class="vf-stepper__marker" aria-hidden="true">${state === "complete" ? html39`&#10003;` : i + 1}</span><span class="vf-stepper__text"><span class="vf-stepper__label">${step.label}</span>${state === "complete" ? html39`<span class="vf-visually-hidden"> ${msg("stepper.complete")}</span>` : ""}${present(step.description) ? html39`<span class="vf-stepper__description">${step.description}</span>` : ""}</span>`;
      items.push(html39`<li ${attrs({ class: "vf-stepper__step", "data-state": state, "aria-current": state === "current" ? "step" : null })}>${p.clickable ? html39`<button ${attrs({ type: "button", class: "vf-stepper__button", "data-action": "step", "data-index": i })}>${inner}</button>` : html39`<span class="vf-stepper__button">${inner}</span>`}</li>`);
    }
    return html39`<ol ${attrs({ class: cls("vf-stepper", p.className), id: p.id, "data-ref": p.ref, "aria-label": p.label })}>${items}</ol>`;
  }
  __name(vsStepper, "vsStepper");
  function vfStepper(props) {
    const p = props || {};
    function go(sender, event, index, quiet) {
      const next = clampIndex(index, (sender.state.steps || []).length);
      if (next === sender.state.active) return;
      sender.setState({ active: next });
      if (!quiet) emit(p.onChange, sender, event, { index: next });
    }
    __name(go, "go");
    return instance({
      state: stateOf(p, "stepper", { active: clampIndex(p.active, (p.steps || []).length) }),
      render: /* @__PURE__ */ __name(function(s) {
        return vsStepper(s);
      }, "render"),
      delegates: [{
        selector: '[data-action="step"]',
        eventType: "click",
        onEvent: /* @__PURE__ */ __name(function(e) {
          go(e.sender, e.event, e.target.getAttribute("data-index"));
        }, "onEvent")
      }],
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return this.state.active;
        }, "getValue"),
        setValue: /* @__PURE__ */ __name(function(index) {
          go(this, null, index, true);
        }, "setValue"),
        goTo: /* @__PURE__ */ __name(function(index) {
          go(this, null, index);
        }, "goTo"),
        next: /* @__PURE__ */ __name(function() {
          go(this, null, this.state.active + 1);
        }, "next"),
        prev: /* @__PURE__ */ __name(function() {
          go(this, null, this.state.active - 1);
        }, "prev")
      }
    });
  }
  __name(vfStepper, "vfStepper");

  // layer2/src/_internal/overlay.js
  var layers = [];
  var locks = 0;
  var listening = false;
  var FOCUSABLE = 'a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable="true"]';
  function onKeyDown(event) {
    const key = event.key;
    if (key !== "Escape" && key !== "Esc" || !layers.length) return;
    const top = layers[layers.length - 1];
    event.preventDefault();
    top.close("escape", event);
  }
  __name(onKeyDown, "onKeyDown");
  function pushLayer(layer) {
    layers.push(layer);
    if (!listening && typeof document !== "undefined") {
      document.addEventListener("keydown", onKeyDown);
      listening = true;
    }
  }
  __name(pushLayer, "pushLayer");
  function removeLayer(layer) {
    const i = layers.indexOf(layer);
    if (i >= 0) layers.splice(i, 1);
    if (!layers.length && listening) {
      document.removeEventListener("keydown", onKeyDown);
      listening = false;
    }
  }
  __name(removeLayer, "removeLayer");
  function lockScroll() {
    locks += 1;
    if (locks === 1) document.documentElement.setAttribute("data-vf-scroll-lock", "true");
  }
  __name(lockScroll, "lockScroll");
  function unlockScroll() {
    if (locks === 0) return;
    locks -= 1;
    if (locks === 0) document.documentElement.removeAttribute("data-vf-scroll-lock");
  }
  __name(unlockScroll, "unlockScroll");
  function focusables(root2) {
    const out = [];
    const list4 = root2.querySelectorAll(FOCUSABLE);
    for (let i = 0; i < list4.length; i++) {
      const el2 = list4[i];
      if (el2.disabled || el2.getAttribute("tabindex") === "-1") continue;
      if (el2.tagName === "INPUT" && el2.type === "hidden") continue;
      if (el2.tagName === "A" && !el2.getAttribute("href")) continue;
      let hidden = false;
      for (let node2 = el2; node2 && node2 !== root2.parentNode; node2 = node2.parentNode) {
        if (node2.nodeType === 1 && node2.hasAttribute("hidden")) {
          hidden = true;
          break;
        }
      }
      if (!hidden) out.push(el2);
    }
    return out;
  }
  __name(focusables, "focusables");
  function trapTab(event, root2) {
    if (event.key !== "Tab") return;
    const list4 = focusables(root2);
    if (!list4.length) {
      event.preventDefault();
      root2.focus();
      return;
    }
    const first = list4[0];
    const last = list4[list4.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === root2)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
  __name(trapTab, "trapTab");
  function restoreFocus(el2) {
    if (el2 && typeof el2.focus === "function" && document.documentElement.contains(el2)) el2.focus();
  }
  __name(restoreFocus, "restoreFocus");

  // layer2/src/components/modal.js
  var html40 = vfunc_default.html;
  var SIZES6 = ["md", "sm", "lg"];
  var SIDES = ["end", "start", "bottom"];
  var OWN_ACTIONS = { close: 1, backdrop: 1 };
  function render3(s) {
    const base = s.id;
    const titleId = base + "-title";
    const dismissible = s.dismissible !== false;
    const close = dismissible ? html40`<button ${attrs({ type: "button", class: "vf-modal__close", "data-action": "close", "aria-label": msg("modal.close", s.closeLabel) })}><span aria-hidden="true">&times;</span></button>` : "";
    const title = present(s.title) ? html40`<h2 ${attrs({ class: "vf-modal__title", id: titleId })}>${s.title}</h2>` : "";
    const footer = present(s.footer) ? html40`<div class="vf-modal__footer">${s.footer}</div>` : "";
    return html40`<div ${attrs({
      class: cls(s.kind === "drawer" ? "vf-modal vf-drawer" : "vf-modal", s.className),
      id: base,
      "data-ref": s.ref,
      "data-size": s.size,
      "data-side": s.kind === "drawer" ? s.side : null
    })}><div class="vf-modal__backdrop" data-action="backdrop"></div><div ${attrs({
      class: "vf-modal__dialog",
      id: base + "-dialog",
      role: s.role || "dialog",
      "aria-modal": true,
      "aria-labelledby": present(s.title) ? titleId : null,
      "aria-label": present(s.title) ? null : s.label,
      "aria-describedby": s.describedBy,
      tabindex: -1
    })}>${title || close ? html40`<div class="vf-modal__header">${title}${close}</div>` : ""}<div ${attrs({ class: "vf-modal__body", id: base + "-body" })}>${isInstance(s.content) ? "" : s.content}</div>${footer}</div></div>`;
  }
  __name(render3, "render");
  function createModal(p, kind, extra) {
    const x = extra || {};
    let layer = null;
    let returnTo = null;
    let mounted = false;
    function dialog(sender) {
      return sender.ids[sender.state.id + "-dialog"] || null;
    }
    __name(dialog, "dialog");
    function firstFocus(sender) {
      const d = dialog(sender);
      if (!d) return;
      const wanted = present(sender.state.initialFocus) ? sender.refs[sender.state.initialFocus] : null;
      if (wanted) return wanted.focus();
      const list4 = focusables(d);
      for (let i = 0; i < list4.length; i++) {
        if (list4[i].getAttribute("data-action") !== "close") return list4[i].focus();
      }
      d.focus();
    }
    __name(firstFocus, "firstFocus");
    function open(sender, event) {
      if (layer) return;
      returnTo = document.activeElement;
      if (!mounted) {
        mounted = true;
        sender.mount(document.body);
      } else {
        document.body.appendChild(sender.$node);
      }
      lockScroll();
      layer = {
        close: /* @__PURE__ */ __name(function(reason, ev) {
          if (sender.state.dismissible !== false) close(sender, reason, ev);
        }, "close")
      };
      pushLayer(layer);
      firstFocus(sender);
      emit(p.onOpen, sender, event, {});
    }
    __name(open, "open");
    function release2() {
      if (!layer) return false;
      removeLayer(layer);
      unlockScroll();
      layer = null;
      return true;
    }
    __name(release2, "release");
    function close(sender, reason, event) {
      if (!release2()) return;
      const node2 = sender.$node;
      if (node2.parentNode) node2.parentNode.removeChild(node2);
      restoreFocus(returnTo);
      returnTo = null;
      emit(p.onClose, sender, event, { reason });
      if (x.onClose) x.onClose(reason);
    }
    __name(close, "close");
    const state = stateOf(p, kind, {
      kind,
      size: oneOf((kind === "drawer" ? "vfDrawer" : "vfModal") + " size", p.size, SIZES6),
      side: kind === "drawer" ? oneOf("vfDrawer side", p.side, SIDES) : null,
      role: x.role,
      describedBy: x.describedBy
    });
    return instance({
      state,
      render: render3,
      childs: isInstance(p.content) ? [{ targetId: state.id + "-body", component: p.content }] : void 0,
      delegates: [
        { selector: '[data-action="close"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          close(e.sender, "close", e.event);
        }, "onEvent") },
        {
          selector: '[data-action="backdrop"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            if (e.sender.state.dismissible !== false) close(e.sender, "backdrop", e.event);
          }, "onEvent")
        },
        {
          selector: "[data-action]",
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const action = e.target.getAttribute("data-action");
            if (OWN_ACTIONS[action]) return;
            if (x.onAction) x.onAction(e.sender, action, e.event);
            emit(p.onAction, e.sender, e.event, { action });
          }, "onEvent")
        },
        { selector: idSelector(state.id + "-dialog"), eventType: "keydown", onEvent: /* @__PURE__ */ __name(function(e) {
          trapTab(e.event, dialog(e.sender));
        }, "onEvent") }
      ],
      methods: {
        open: /* @__PURE__ */ __name(function() {
          const self2 = this;
          if (x.open) return x.open(function() {
            open(self2, null);
          });
          open(self2, null);
        }, "open"),
        close: /* @__PURE__ */ __name(function(reason) {
          close(this, reason || "code", null);
        }, "close"),
        isOpen: /* @__PURE__ */ __name(function() {
          return !!layer;
        }, "isOpen")
      },
      onDestroy: /* @__PURE__ */ __name(function() {
        if (release2()) restoreFocus(returnTo);
      }, "onDestroy")
    });
  }
  __name(createModal, "createModal");
  function vfModal(props) {
    return createModal(props || {}, "modal");
  }
  __name(vfModal, "vfModal");
  function vfDrawer(props) {
    return createModal(props || {}, "drawer");
  }
  __name(vfDrawer, "vfDrawer");

  // layer2/src/components/confirm.js
  var html41 = vfunc_default.html;
  function vfConfirm(props) {
    const p = props || {};
    const danger = p.variant === "danger";
    const base = present(p.id) ? String(p.id) : uid("confirm");
    const messageId = base + "-message";
    let settle = null;
    let pending = null;
    let answer = false;
    return createModal({
      id: base,
      title: p.title,
      className: p.className,
      size: "sm",
      content: present(p.message) ? html41`<p class="vf-confirm__message" id="${messageId}">${p.message}</p>` : "",
      footer: html41`${vsButton({ label: msg("confirm.cancel", p.cancelLabel), action: "cancel", ref: "cancel" })}${vsButton({
        label: msg("confirm.ok", p.confirmLabel),
        action: "confirm",
        ref: "confirm",
        variant: danger ? "danger" : "primary"
      })}`,
      initialFocus: danger ? "cancel" : "confirm"
    }, "modal", {
      role: "alertdialog",
      describedBy: present(p.message) ? messageId : null,
      open: /* @__PURE__ */ __name(function(doOpen) {
        if (pending) return pending;
        pending = new Promise(function(resolve) {
          settle = resolve;
        });
        doOpen();
        return pending;
      }, "open"),
      onAction: /* @__PURE__ */ __name(function(sender, action) {
        if (action !== "confirm" && action !== "cancel") return;
        answer = action === "confirm";
        sender.close(action);
      }, "onAction"),
      onClose: /* @__PURE__ */ __name(function() {
        const done = settle;
        const result = answer;
        settle = null;
        pending = null;
        answer = false;
        if (done) done(result);
      }, "onClose")
    });
  }
  __name(vfConfirm, "vfConfirm");

  // layer2/src/components/toast.js
  var html42 = vfunc_default.html;
  var POSITIONS = ["bottom-end", "bottom-start", "bottom-center", "top-end", "top-start", "top-center"];
  var VARIANTS4 = ["info", "success", "warning", "danger"];
  function renderItems(s) {
    const out = [];
    for (let i = 0; i < s.items.length; i++) {
      const t2 = s.items[i];
      const action = t2.action && present(t2.action.label) ? html42`<button ${attrs({ type: "button", class: "vf-toast__action", "data-action": "toast-action", "data-value": t2.id })}>${t2.action.label}</button>` : "";
      out.push(html42`<div ${attrs({
        class: "vf-toast",
        id: t2.id,
        "data-variant": t2.variant,
        role: t2.variant === "danger" || t2.variant === "warning" ? "alert" : null
      })}><div class="vf-toast__body">${present(t2.title) ? html42`<p class="vf-toast__title">${t2.title}</p>` : ""}<p class="vf-toast__message">${t2.message}</p></div>${action}<button ${attrs({
        type: "button",
        class: "vf-toast__dismiss",
        "data-action": "dismiss",
        "data-value": t2.id,
        "aria-label": msg("toast.dismiss")
      })}><span aria-hidden="true">&times;</span></button></div>`);
    }
    return html42`${out}`;
  }
  __name(renderItems, "renderItems");
  function vfToast(props) {
    const p = props || {};
    const base = uid("toast");
    const timers = {};
    let held = false;
    let count = 0;
    function stopTimer(id) {
      if (timers[id]) clearTimeout(timers[id]);
      delete timers[id];
    }
    __name(stopTimer, "stopTimer");
    function startTimer(self2, t2) {
      stopTimer(t2.id);
      if (held || !(t2.duration > 0)) return;
      timers[t2.id] = setTimeout(function() {
        self2.dismiss(t2.id);
      }, t2.duration);
    }
    __name(startTimer, "startTimer");
    function hold(self2, on) {
      held = on;
      for (let i = 0; i < self2.state.items.length; i++) {
        if (on) stopTimer(self2.state.items[i].id);
        else startTimer(self2, self2.state.items[i]);
      }
    }
    __name(hold, "hold");
    function find(self2, id) {
      for (let i = 0; i < self2.state.items.length; i++) if (self2.state.items[i].id === id) return self2.state.items[i];
      return null;
    }
    __name(find, "find");
    const toaster = vfunc_default.vfunc({
      tag: "div",
      state: {
        items: [],
        duration: p.duration == null ? 4e3 : Math.max(0, Number(p.duration) || 0),
        max: Math.max(1, Math.floor(Number(p.max) || 3))
      },
      render: renderItems,
      events: [
        { eventType: "mouseenter", onEvent: /* @__PURE__ */ __name(function(e) {
          hold(e.sender, true);
        }, "onEvent") },
        { eventType: "mouseleave", onEvent: /* @__PURE__ */ __name(function(e) {
          hold(e.sender, false);
        }, "onEvent") },
        { eventType: "focusin", onEvent: /* @__PURE__ */ __name(function(e) {
          hold(e.sender, true);
        }, "onEvent") },
        {
          eventType: "focusout",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const next = e.event.relatedTarget;
            if (!next || !e.sender.$node.contains(next)) hold(e.sender, false);
          }, "onEvent")
        }
      ],
      delegates: [
        { selector: '[data-action="dismiss"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          e.sender.dismiss(e.target.getAttribute("data-value"));
        }, "onEvent") },
        {
          selector: '[data-action="toast-action"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const id = e.target.getAttribute("data-value");
            const t2 = find(e.sender, id);
            if (t2 && t2.action) emit(t2.action.onClick, e.sender, e.event, { id });
            e.sender.dismiss(id);
          }, "onEvent")
        }
      ],
      methods: {
        show: /* @__PURE__ */ __name(function(options) {
          const o = options || {};
          count += 1;
          const t2 = {
            id: base + "-" + count,
            title: o.title,
            message: o.message,
            variant: oneOf("vfToast variant", o.variant, VARIANTS4),
            duration: o.duration == null ? this.state.duration : Math.max(0, Number(o.duration) || 0),
            action: o.action ? extend({}, o.action) : null
          };
          const items = this.state.items.concat([t2]);
          while (items.length > this.state.max) stopTimer(items.shift().id);
          this.setState({ items });
          startTimer(this, t2);
          return t2.id;
        }, "show"),
        dismiss: /* @__PURE__ */ __name(function(id) {
          stopTimer(id);
          const items = [];
          for (let i = 0; i < this.state.items.length; i++) if (this.state.items[i].id !== id) items.push(this.state.items[i]);
          if (items.length !== this.state.items.length) this.setState({ items });
        }, "dismiss"),
        clear: /* @__PURE__ */ __name(function() {
          for (const id in timers) if (Object.prototype.hasOwnProperty.call(timers, id)) stopTimer(id);
          this.setState({ items: [] });
        }, "clear")
      },
      onUpdate: /* @__PURE__ */ __name(function(self2) {
        self2.$node.setAttribute("aria-label", msg("toast.region", p.label));
      }, "onUpdate"),
      onDestroy: /* @__PURE__ */ __name(function() {
        for (const id in timers) if (Object.prototype.hasOwnProperty.call(timers, id)) stopTimer(id);
      }, "onDestroy")
    });
    const root2 = toaster.$node;
    root2.className = "vf-toast-region";
    root2.id = base;
    root2.setAttribute("role", "region");
    root2.setAttribute("aria-live", "polite");
    root2.setAttribute("aria-label", msg("toast.region", p.label));
    root2.setAttribute("data-position", oneOf("vfToast position", p.position, POSITIONS));
    toaster.mount(document.body);
    return toaster;
  }
  __name(vfToast, "vfToast");

  // layer2/src/_internal/position.js
  var PLACEMENTS2 = ["bottom-start", "bottom-end", "top-start", "top-end"];
  function placementOf(value) {
    return PLACEMENTS2.indexOf(value) >= 0 ? value : PLACEMENTS2[0];
  }
  __name(placementOf, "placementOf");
  function place(panel, anchor, placement) {
    const parts = placementOf(placement).split("-");
    let side = parts[0];
    const a = anchor.getBoundingClientRect();
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (side === "bottom" && a.bottom + height > vh && a.top - height >= 0) side = "top";
    else if (side === "top" && a.top - height < 0 && a.bottom + height <= vh) side = "bottom";
    const rtl = window.getComputedStyle && window.getComputedStyle(anchor).direction === "rtl";
    const alignLeft = parts[1] === "start" !== !!rtl;
    let left = alignLeft ? a.left : a.right - width;
    if (left + width > vw) left = vw - width;
    if (left < 0) left = 0;
    const top = side === "top" ? a.top - height : a.bottom;
    panel.style.top = Math.round(top) + "px";
    panel.style.left = Math.round(left) + "px";
    panel.setAttribute("data-placement", side);
  }
  __name(place, "place");

  // layer2/src/_internal/floating.js
  function floatControl(o) {
    let sender = null;
    let layer = null;
    function reposition() {
      if (!sender) return;
      const panel = o.panel(sender);
      const trigger = o.trigger(sender);
      if (panel && trigger) place(panel, trigger, sender.state.placement);
    }
    __name(reposition, "reposition");
    function outside(event) {
      if (sender && !sender.$node.contains(event.target)) close("outside", event, false);
    }
    __name(outside, "outside");
    function listen(on) {
      const method = on ? "addEventListener" : "removeEventListener";
      window[method]("resize", reposition);
      window[method]("scroll", reposition, true);
      document[method]("mousedown", outside, true);
    }
    __name(listen, "listen");
    function open(s) {
      if (sender) return;
      sender = s;
      s.state.expanded = true;
      s.refresh();
      reposition();
      listen(true);
      layer = { close: /* @__PURE__ */ __name(function(reason, event) {
        close(reason, event, true);
      }, "close") };
      pushLayer(layer);
    }
    __name(open, "open");
    function stop() {
      if (!sender) return false;
      listen(false);
      removeLayer(layer);
      layer = null;
      sender = null;
      return true;
    }
    __name(stop, "stop");
    function close(reason, event, focusTrigger) {
      const s = sender;
      if (!stop()) return;
      s.state.expanded = false;
      s.refresh();
      if (focusTrigger) {
        const trigger = o.trigger(s);
        if (trigger) trigger.focus();
      }
      if (o.onClose) o.onClose(s, reason, event || null);
    }
    __name(close, "close");
    return {
      open,
      close,
      isOpen: /* @__PURE__ */ __name(function() {
        return !!sender;
      }, "isOpen"),
      /** For onUpdate: a refresh draws a new panel without its coordinates. */
      reposition,
      /** For onDestroy: release listeners without drawing. */
      stop
    };
  }
  __name(floatControl, "floatControl");

  // layer2/src/_internal/menu.js
  var html43 = vfunc_default.html;
  function menuMarkup(base, items, open, label) {
    const out = [];
    const list4 = items || [];
    let index = 0;
    for (let i = 0; i < list4.length; i++) {
      const item = list4[i] || {};
      if (item.separator) {
        out.push(html43`<div class="vf-menu__separator" role="separator"></div>`);
        continue;
      }
      out.push(html43`<button ${attrs({
        type: "button",
        role: "menuitem",
        class: "vf-menu__item",
        tabindex: -1,
        "data-action": "menu-item",
        "data-value": item.action,
        "data-index": index,
        "data-variant": item.danger ? "danger" : null,
        "aria-disabled": item.disabled ? true : null
      })}>${item.label}</button>`);
      index += 1;
    }
    return html43`<div ${attrs({ class: "vf-menu", role: "menu", id: base + "-menu", "aria-labelledby": label ? null : base + "-trigger", "aria-label": label, hidden: !open })}>${out}</div>`;
  }
  __name(menuMarkup, "menuMarkup");
  function triggerAria(base, open) {
    return { haspopup: "menu", expanded: !!open, controls: base + "-menu" };
  }
  __name(triggerAria, "triggerAria");
  function modelItems(items) {
    const out = [];
    for (let i = 0; i < (items || []).length; i++) if (items[i] && !items[i].separator) out.push(items[i]);
    return out;
  }
  __name(modelItems, "modelItems");
  function menuBehavior(onSelect) {
    const ctrl = floatControl({
      panel: /* @__PURE__ */ __name(function(s) {
        return s.ids[s.state.id + "-menu"] || null;
      }, "panel"),
      trigger: /* @__PURE__ */ __name(function(s) {
        return s.ids[s.state.id + "-trigger"] || null;
      }, "trigger")
    });
    function items(sender) {
      return sender.$node.querySelectorAll('[data-action="menu-item"]');
    }
    __name(items, "items");
    function focusAt(sender, index) {
      const list4 = items(sender);
      if (!list4.length) return;
      const i = (index % list4.length + list4.length) % list4.length;
      list4[i].focus();
    }
    __name(focusAt, "focusAt");
    function openAt(sender, index) {
      ctrl.open(sender);
      focusAt(sender, index);
    }
    __name(openAt, "openAt");
    function choose(sender, event, element) {
      if (element.getAttribute("aria-disabled") === "true") return;
      const item = modelItems(sender.state.items)[Number(element.getAttribute("data-index"))];
      ctrl.close("select", event, true);
      onSelect(sender, event, item || {});
    }
    __name(choose, "choose");
    function typeahead(sender, from, letter) {
      const list4 = items(sender);
      for (let n = 1; n <= list4.length; n++) {
        const i = (from + n) % list4.length;
        if ((list4[i].textContent || "").replace(/^\s+/, "").charAt(0).toLowerCase() === letter) return focusAt(sender, i);
      }
    }
    __name(typeahead, "typeahead");
    return {
      ctrl,
      delegates: [
        {
          selector: '[data-action="menu"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            if (ctrl.isOpen()) ctrl.close("toggle", e.event, true);
            else openAt(e.sender, 0);
          }, "onEvent")
        },
        {
          selector: '[data-action="menu"]',
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.event.key;
            if (key === "ArrowDown" || key === "Down") {
              e.event.preventDefault();
              openAt(e.sender, 0);
            } else if (key === "ArrowUp" || key === "Up") {
              e.event.preventDefault();
              openAt(e.sender, -1);
            }
          }, "onEvent")
        },
        { selector: '[data-action="menu-item"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          choose(e.sender, e.event, e.target);
        }, "onEvent") },
        {
          selector: '[data-action="menu-item"]',
          eventType: "keydown",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const key = e.event.key;
            const from = Number(e.target.getAttribute("data-index"));
            let to = null;
            if (key === "ArrowDown" || key === "Down") to = from + 1;
            else if (key === "ArrowUp" || key === "Up") to = from - 1;
            else if (key === "Home") to = 0;
            else if (key === "End") to = -1;
            else if (key === "Tab") return ctrl.close("tab", e.event, false);
            else if (key === " " || key === "Spacebar" || key === "Enter") {
              e.event.preventDefault();
              return choose(e.sender, e.event, e.target);
            } else if (key && key.length === 1 && /\S/.test(key)) {
              return typeahead(e.sender, from, key.toLowerCase());
            }
            if (to == null) return;
            e.event.preventDefault();
            focusAt(e.sender, to);
          }, "onEvent")
        }
      ],
      methods: {
        open: /* @__PURE__ */ __name(function() {
          openAt(this, 0);
        }, "open"),
        close: /* @__PURE__ */ __name(function() {
          ctrl.close("code", null, false);
        }, "close")
      },
      onUpdate: /* @__PURE__ */ __name(function() {
        ctrl.reposition();
      }, "onUpdate"),
      onDestroy: /* @__PURE__ */ __name(function() {
        ctrl.stop();
      }, "onDestroy")
    };
  }
  __name(menuBehavior, "menuBehavior");
  function withMenu(spec, behavior) {
    return extend({}, spec, {
      delegates: (spec.delegates || []).concat(behavior.delegates),
      methods: extend({}, behavior.methods, spec.methods),
      onUpdate: behavior.onUpdate,
      onDestroy: behavior.onDestroy
    });
  }
  __name(withMenu, "withMenu");

  // layer2/src/components/dropdown.js
  var html44 = vfunc_default.html;
  function render4(s) {
    const trigger = vsButton(extend({}, s.trigger, { id: s.id + "-trigger", action: "menu", aria: triggerAria(s.id, s.expanded) }));
    return html44`<div ${attrs({ class: cls("vf-dropdown", s.className), id: s.id, "data-ref": s.ref })}>${trigger}${menuMarkup(s.id, s.items, s.expanded, s.label)}</div>`;
  }
  __name(render4, "render");
  function vfDropdown(props) {
    const p = props || {};
    const behavior = menuBehavior(function(sender, event, item) {
      emit(p.onSelect, sender, event, { action: item.action, item });
    });
    return instance(withMenu({
      state: stateOf(p, "dropdown", { trigger: p.trigger || {}, expanded: false, placement: placementOf(p.placement) }),
      render: render4,
      methods: { isOpen: /* @__PURE__ */ __name(function() {
        return behavior.ctrl.isOpen();
      }, "isOpen") }
    }, behavior));
  }
  __name(vfDropdown, "vfDropdown");

  // layer2/src/components/popover.js
  var html45 = vfunc_default.html;
  function render5(s) {
    const panelId = s.id + "-panel";
    const titleId = s.id + "-title";
    const trigger = vsButton(extend({}, s.trigger, {
      id: s.id + "-trigger",
      action: "popover",
      aria: { haspopup: "dialog", expanded: !!s.expanded, controls: panelId }
    }));
    const title = present(s.title) ? html45`<p ${attrs({ class: "vf-popover__title", id: titleId })}>${s.title}</p>` : "";
    return html45`<div ${attrs({ class: cls("vf-popover", s.className), id: s.id, "data-ref": s.ref })}>${trigger}<div ${attrs({
      class: "vf-popover__panel",
      id: panelId,
      role: "dialog",
      tabindex: -1,
      "aria-labelledby": present(s.title) ? titleId : null,
      "aria-label": present(s.title) ? null : s.label,
      hidden: !s.expanded
    })}><div class="vf-popover__header">${title}<button ${attrs({
      type: "button",
      class: "vf-popover__close",
      "data-action": "close",
      "aria-label": msg("modal.close")
    })}><span aria-hidden="true">&times;</span></button></div><div ${attrs({ class: "vf-popover__body", id: s.id + "-body" })}>${isInstance(s.content) ? "" : s.content}</div></div></div>`;
  }
  __name(render5, "render");
  function vfPopover(props) {
    const p = props || {};
    const ctrl = floatControl({
      panel: /* @__PURE__ */ __name(function(s) {
        return s.ids[s.state.id + "-panel"] || null;
      }, "panel"),
      trigger: /* @__PURE__ */ __name(function(s) {
        return s.ids[s.state.id + "-trigger"] || null;
      }, "trigger"),
      onClose: /* @__PURE__ */ __name(function(s, reason, event) {
        emit(p.onClose, s, event, { reason });
      }, "onClose")
    });
    function open(sender, event) {
      if (ctrl.isOpen()) return;
      ctrl.open(sender);
      const panel = sender.ids[sender.state.id + "-panel"];
      if (panel) {
        const list4 = focusables(panel);
        (list4.length > 1 ? list4[1] : panel).focus();
      }
      emit(p.onOpen, sender, event, {});
    }
    __name(open, "open");
    const state = stateOf(p, "popover", { trigger: p.trigger || {}, expanded: false, placement: placementOf(p.placement) });
    const slots = slotChilds([state], "content", function() {
      return state.id + "-body";
    });
    state.content = slots.items[0].content;
    return instance({
      state,
      childs: slots.childs,
      render: render5,
      delegates: [
        {
          selector: '[data-action="popover"]',
          eventType: "click",
          onEvent: /* @__PURE__ */ __name(function(e) {
            if (ctrl.isOpen()) ctrl.close("toggle", e.event, true);
            else open(e.sender, e.event);
          }, "onEvent")
        },
        { selector: '[data-action="close"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function(e) {
          ctrl.close("close", e.event, true);
        }, "onEvent") },
        {
          selector: idSelector(state.id),
          eventType: "focusout",
          onEvent: /* @__PURE__ */ __name(function(e) {
            const next = e.event.relatedTarget;
            if (ctrl.isOpen() && next && !e.sender.$node.contains(next)) ctrl.close("blur", e.event, false);
          }, "onEvent")
        }
      ],
      methods: {
        open: /* @__PURE__ */ __name(function() {
          open(this, null);
        }, "open"),
        close: /* @__PURE__ */ __name(function() {
          ctrl.close("code", null, false);
        }, "close"),
        isOpen: /* @__PURE__ */ __name(function() {
          return ctrl.isOpen();
        }, "isOpen")
      },
      onUpdate: /* @__PURE__ */ __name(function() {
        ctrl.reposition();
      }, "onUpdate"),
      onDestroy: /* @__PURE__ */ __name(function() {
        ctrl.stop();
      }, "onDestroy")
    });
  }
  __name(vfPopover, "vfPopover");

  // layer2/src/components/split-button.js
  var html46 = vfunc_default.html;
  function vsSplitButton(props) {
    const p = props || {};
    const base = present(p.id) ? String(p.id) : uid("split");
    const shared = { variant: p.variant, size: p.size, disabled: !!p.disabled };
    const main = vsButton({ label: p.label, action: p.action, id: base + "-main", variant: shared.variant, size: shared.size, disabled: shared.disabled, className: "vf-split-button__main" });
    const more = vsButton({
      label: html46`<span class="vf-split-button__caret" aria-hidden="true"></span>`,
      ariaLabel: msg("splitButton.more", p.menuLabel),
      id: base + "-trigger",
      action: "menu",
      aria: triggerAria(base, p.expanded),
      variant: shared.variant,
      size: shared.size,
      disabled: shared.disabled,
      className: "vf-split-button__toggle"
    });
    return html46`<div ${attrs({ class: cls("vf-split-button", p.className), id: base, "data-ref": p.ref, role: "group" })}>${main}${more}${menuMarkup(base, p.items, p.expanded)}</div>`;
  }
  __name(vsSplitButton, "vsSplitButton");
  function vfSplitButton(props) {
    const p = props || {};
    const behavior = menuBehavior(function(sender, event, item) {
      emit(p.onSelect, sender, event, { action: item.action, item });
    });
    const state = stateOf(p, "split", { expanded: false, placement: placementOf(p.placement || "bottom-end") });
    return instance(withMenu({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return vsSplitButton(s);
      }, "render"),
      delegates: [{
        selector: idSelector(state.id + "-main"),
        eventType: "click",
        onEvent: /* @__PURE__ */ __name(function(e) {
          emit(p.onClick, e.sender, e.event, { action: e.sender.state.action });
        }, "onEvent")
      }],
      methods: { isOpen: /* @__PURE__ */ __name(function() {
        return behavior.ctrl.isOpen();
      }, "isOpen") }
    }, behavior));
  }
  __name(vfSplitButton, "vfSplitButton");

  // layer2/src/components/table.js
  var html47 = vfunc_default.html;
  var ALIGNS = { start: 1, center: 1, end: 1 };
  function cellOf(column, row, index) {
    if (typeof column.render === "function") return column.render(row, index);
    return row == null ? "" : row[column.key];
  }
  __name(cellOf, "cellOf");
  function rowKeyOf(row, index, rowKey) {
    const k = rowKey || "id";
    return row != null && typeof row === "object" && row[k] != null ? String(row[k]) : String(index);
  }
  __name(rowKeyOf, "rowKeyOf");
  function vsTable(props) {
    const p = props || {};
    const columns = p.columns || [];
    const rows = p.data || [];
    const sort = p.sort || {};
    const base = Number(p.indexBase) || 0;
    const head = [];
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      const align = ALIGNS[col.align] ? col.align : null;
      const sorted = col.sortable && sort.key === col.key ? sort.dir === "desc" ? "descending" : "ascending" : col.sortable ? "none" : null;
      const label = col.sortable ? html47`<button ${attrs({ type: "button", class: "vf-table__sort", "data-action": "sort", "data-value": col.key })}>${col.label}<span class="vf-table__sort-icon" aria-hidden="true"></span></button>` : col.label;
      head.push(html47`<th ${attrs({ class: "vf-table__head", scope: "col", "data-align": align, "aria-sort": sorted })}>${label}</th>`);
    }
    const body = [];
    for (let r = 0; r < rows.length; r++) {
      const key = rowKeyOf(rows[r], base + r, p.rowKey);
      const cells = [];
      for (let c = 0; c < columns.length; c++) {
        cells.push(html47`<td ${attrs({ class: "vf-table__cell", "data-align": ALIGNS[columns[c].align] ? columns[c].align : null })}>${cellOf(columns[c], rows[r], base + r)}</td>`);
      }
      body.push(html47`<tr ${attrs({
        class: "vf-table__row",
        "data-value": key,
        "data-index": base + r,
        "data-action": p.rowAction,
        // Internal (vfGrid): rows that answer a click are tab stops too.
        tabindex: p.__vfRowFocus ? 0 : null,
        "data-state": hasValue(p.selected, key) ? "selected" : null
      })}>${cells}</tr>`);
    }
    if (!rows.length) {
      body.push(html47`<tr><td class="vf-table__empty" colspan="${columns.length || 1}">${p.loading ? html47`<span class="vf-table__loading">${msg("common.loading")}</span>` : vsEmptyState({ title: p.emptyText })}</td></tr>`);
    }
    return html47`<div ${attrs({ class: cls("vf-table", p.className), "data-ref": p.ref, "data-state": p.loading ? "loading" : null })}><table ${attrs({
      class: "vf-table__table",
      id: p.id,
      "aria-busy": p.loading ? true : null
    })}>${present(p.caption) ? html47`<caption class="vf-table__caption">${p.caption}</caption>` : ""}<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }
  __name(vsTable, "vsTable");

  // layer2/src/components/sparkline.js
  var html48 = vfunc_default.html;
  var TYPES3 = ["line", "bar"];
  var W = 100;
  var H = 24;
  function numbers(data) {
    const out = [];
    const list4 = data || [];
    for (let i = 0; i < list4.length; i++) {
      const n = Number(list4[i]);
      if (!isNaN(n)) out.push(n);
    }
    return out;
  }
  __name(numbers, "numbers");
  function round(n) {
    return Math.round(n * 100) / 100;
  }
  __name(round, "round");
  function vsSparkline(props) {
    const p = props || {};
    const values = numbers(p.data);
    const type = oneOf("vsSparkline type", p.type, TYPES3);
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < values.length; i++) {
      if (values[i] < low) low = values[i];
      if (values[i] > high) high = values[i];
    }
    const min = type === "bar" ? Math.min(low, 0) : low;
    const max = type === "bar" ? Math.max(high, 0) : high;
    const span = max - min || 1;
    const y = /* @__PURE__ */ __name(function(v) {
      return round(H - (v - min) / span * H);
    }, "y");
    let marks = "";
    if (values.length && type === "line") {
      const step = values.length > 1 ? W / (values.length - 1) : 0;
      const points = [];
      for (let i = 0; i < values.length; i++) points.push(round(i * step) + "," + y(values[i]));
      marks = html48`<polyline class="vf-sparkline__line" points="${points.join(" ")}"></polyline>`;
    } else if (values.length) {
      const band = W / values.length;
      const bars = [];
      for (let i = 0; i < values.length; i++) {
        const top = Math.min(y(values[i]), y(0));
        const height = Math.max(round(Math.abs(y(values[i]) - y(0))), 0.5);
        bars.push(html48`<rect class="vf-sparkline__bar" x="${round(i * band + band * 0.15)}" y="${top}" width="${round(band * 0.7)}" height="${height}"></rect>`);
      }
      marks = html48`${bars}`;
    }
    const f = /* @__PURE__ */ __name(function(n) {
      return vfunc_default.fmt.number(n, p.format);
    }, "f");
    const label = present(p.label) ? p.label : values.length ? msg("sparkline.summary", null, { first: f(values[0]), last: f(values[values.length - 1]), min: f(low), max: f(high) }) : msg("sparkline.empty");
    return html48`<svg ${attrs({ class: cls("vf-sparkline", p.className), id: p.id, "data-ref": p.ref, "data-type": type, role: "img", "aria-label": label })} viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false">${marks}</svg>`;
  }
  __name(vsSparkline, "vsSparkline");

  // layer2/src/index.js
  vfunc_default.i18n.add("en", en_default, { defaults: true });
  var members = {
    vsButton,
    vsField,
    vsInput,
    vsTextarea,
    vsSelect,
    vsCheckbox,
    vsRadioGroup,
    vsSwitch,
    vsSlider,
    vsProgress,
    vsButtonGroup,
    vsBadge,
    vsMark,
    vsTag,
    vsAvatar,
    vsAlert,
    vsCard,
    vsDescriptions,
    vsStatCard,
    vsTimeline,
    vsEmptyState,
    vsSkeleton,
    vsSpinner,
    vsTooltip,
    vsNumberInput,
    vfNumberInput,
    vsSearchInput,
    vfSearchInput,
    vsPasswordInput,
    vfPasswordInput,
    vsChipsInput,
    vfChipsInput,
    vsRating,
    vfRating,
    vsSelectButton,
    vfSelectButton,
    vsMaskedInput,
    vfMaskedInput,
    vsDatePicker,
    vfDatePicker,
    vsTimePicker,
    vfTimePicker,
    vfDateRangePicker,
    vsListView,
    vfListView,
    vfCarousel,
    vsBreadcrumb,
    vsPagination,
    vfPagination,
    vsTabs,
    vfTabs,
    vsAccordion,
    vfAccordion,
    vsStepper,
    vfStepper,
    vfModal,
    vfDrawer,
    vfConfirm,
    vfToast,
    vfDropdown,
    vfPopover,
    vsSplitButton,
    vfSplitButton,
    vsTable,
    vsSparkline
  };
  var hasOwn3 = Object.prototype.hasOwnProperty;
  var conflicts = [];
  for (const key in members) {
    if (!hasOwn3.call(members, key)) continue;
    if (hasOwn3.call(vfunc_default, key)) {
      if (vfunc_default[key] !== members[key]) conflicts.push(key);
      continue;
    }
    Object.defineProperty(vfunc_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  if (DEV2 && conflicts.length) warn2("vf already has " + conflicts.join(", ") + "; the existing members were kept.");

  // layer3/src/_internal/ui.js
  var ui_default = vfunc_default;

  // layer3/src/_internal/dev.js
  function warn4(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-class] " + message);
  }
  __name(warn4, "warn");
  function oldEngine(have, needs) {
    if (!needs || !have || have === "0.0.0-dev") return;
    const a = String(have).split(/[.-]/).map(Number);
    const b = String(needs).split(/[.-]/).map(Number);
    const older = a[0] !== b[0] || a[1] < b[1] || a[1] === b[1] && a[2] < b[2];
    if (older) warn4("vfunc " + have + " is loaded; this vfunc-class needs vfunc " + needs + " or newer (same major version).");
  }
  __name(oldEngine, "oldEngine");
  function nameOf(owner) {
    const meta = owner && owner.constructor && owner.constructor.meta;
    return meta && meta.name || owner && owner.constructor && owner.constructor.name || "VClass";
  }
  __name(nameOf, "nameOf");
  function missingMethod(owner, method, action) {
    warn4(nameOf(owner) + ': delegates() maps "' + action + '" to "' + method + '", which is not a method.');
  }
  __name(missingMethod, "missingMethod");
  function badAction(owner, key) {
    warn4(nameOf(owner) + ': delegates() key "' + key + '" must be "<event>" or "<event> <data-action>" with a plain action name.');
  }
  __name(badAction, "badAction");
  function noSlot(owner, ref) {
    warn4(nameOf(owner) + ': no element with data-ref="' + ref + '" (put this.slot("' + ref + '") in template()); the child went into the root.');
  }
  __name(noSlot, "noSlot");
  function addAfterDestroy(owner) {
    warn4(nameOf(owner) + ": add() after destroy() does nothing.");
  }
  __name(addAfterDestroy, "addAfterDestroy");
  function unknownProp(owner, name) {
    warn4(nameOf(owner) + ': "' + name + '" is not in meta.props.');
  }
  __name(unknownProp, "unknownProp");
  function unknownEvent(owner, name) {
    warn4(nameOf(owner) + ': "' + name + '" is not in meta.events.');
  }
  __name(unknownEvent, "unknownEvent");
  var ROUTE_PROPS = ["params", "query", "path", "route"];
  function constructorProps(owner, props) {
    const own = Object.prototype.hasOwnProperty;
    const meta = own.call(owner.constructor, "meta") && owner.constructor.meta;
    if (!meta || !props) return;
    const known = meta.props || {};
    const events = meta.events || [];
    const routed = ROUTE_PROPS.every(function(name) {
      return own.call(props, name);
    });
    for (const key in props) {
      if (!own.call(props, key) || own.call(known, key)) continue;
      if (routed && ROUTE_PROPS.indexOf(key) >= 0) continue;
      if (key === "lib" && owner.constructor._takesLib) continue;
      let event = null;
      for (let i = 0; i < events.length; i++) {
        const name = events[i].name;
        if ("on" + name.charAt(0).toUpperCase() + name.slice(1) === key) event = name;
      }
      if (event && typeof props[key] === "function") warn4(nameOf(owner) + ': "' + key + `" is not a prop and is ignored; use on('` + event + "', fn).");
      else if (meta.props) unknownProp(owner, key);
    }
  }
  __name(constructorProps, "constructorProps");
  function badValue(owner, name, value, allowed) {
    warn4(nameOf(owner) + ": " + name + ' "' + value + '" is not one of ' + allowed.join(", ") + ".");
  }
  __name(badValue, "badValue");
  function layoutOverridden(owner) {
    warn4(nameOf(owner) + ": makeLayout() is sealed (D-049) in this class; fill the place hooks or use makeControls() instead.");
  }
  __name(layoutOverridden, "layoutOverridden");

  // layer3/src/locales/en.js
  var en_default2 = {
    app: {
      toggleMenu: "Toggle menu",
      loadError: "This screen could not be opened.",
      loadErrorHint: "You may not be allowed to see it, or the server did not answer. Try again.",
      retry: "Try again"
    },
    fileInput: {
      choose: "Choose a file",
      chooseMany: "Choose files",
      empty: "No file chosen. You can drop one here.",
      remove: "Remove {name}",
      type: "{name} is not a kind of file that is allowed here.",
      size: "{name} is too big (at most {max}).",
      count: "You can choose {max} at most."
    },
    nav: {
      label: "Main menu"
    },
    layoutForm: {
      search: "Search",
      reset: "Reset"
    },
    sectionForm: {
      loading: "Loading",
      error: "This section could not be loaded.",
      retry: "Try again"
    },
    toolbar: {
      add: "Add",
      remove: "Delete",
      save: "Save",
      refresh: "Refresh",
      excelDownload: "Download Excel",
      excelUpload: "Upload Excel",
      confirm: "Do you want to go on?"
    },
    record: {
      save: "Save",
      cancel: "Cancel",
      required: "{label} is required.",
      failed: "It could not be saved. Try again."
    },
    errorForm: {
      title403: "You may not open this screen.",
      message403: "Ask an administrator if you need it.",
      title404: "The screen was not found.",
      message404: "Check the address, or go to the first screen.",
      title500: "Something went wrong on the server.",
      message500: "Try again in a moment.",
      title503: "The service is not available now.",
      message503: "It may be under maintenance. Try again later.",
      titleNetwork: "The server could not be reached.",
      messageNetwork: "Check your network and try again.",
      reference: "Reference: {id}",
      home: "First screen",
      back: "Back",
      signIn: "Sign in again"
    },
    splitter: {
      label: "Resize"
    }
  };

  // layer3/src/_internal/meta.js
  var PROP_TYPES = ["string", "number", "boolean", "enum", "array", "object", "function"];
  var EDITORS = ["text", "number", "boolean", "select", "date", "color", "json", "code"];
  var HOOK_KINDS = ["lifecycle", "render", "data", "event"];
  function freezeMeta(meta) {
    Object.keys(meta).forEach((key) => {
      const value = meta[key];
      if (value !== null && typeof value === "object" && !Object.isFrozen(value)) freezeMeta(value);
    });
    return Object.freeze(meta);
  }
  __name(freezeMeta, "freezeMeta");

  // layer3/src/_internal/meta-check.js
  var NAME = /^(?:ext\.)?[A-Z][A-Za-z0-9]*$/;
  var MEMBER = /^[a-z][A-Za-z0-9]*$/;
  var REGION = /^[a-z][A-Za-z0-9]*$/;
  var isObject = /* @__PURE__ */ __name((value) => value !== null && typeof value === "object" && !Array.isArray(value), "isObject");
  function duplicates(names) {
    const seen = {};
    const dup = [];
    for (let i = 0; i < names.length; i++) {
      if (seen[names[i]] && dup.indexOf(names[i]) < 0) dup.push(names[i]);
      seen[names[i]] = true;
    }
    return dup;
  }
  __name(duplicates, "duplicates");
  function checkProps(props, problems) {
    if (props === void 0) return;
    if (!isObject(props)) {
      problems.push("props must be an object");
      return;
    }
    Object.keys(props).forEach((key) => {
      const spec = props[key];
      const at = "props." + key;
      if (!MEMBER.test(key)) problems.push(at + " is not a lowerCamelCase name");
      if (!isObject(spec)) {
        problems.push(at + " must be an object");
        return;
      }
      if (PROP_TYPES.indexOf(spec.type) < 0) problems.push(at + '.type "' + spec.type + '" is not one of ' + PROP_TYPES.join(", "));
      if (spec.editor !== void 0 && EDITORS.indexOf(spec.editor) < 0) problems.push(at + '.editor "' + spec.editor + '" is not one of ' + EDITORS.join(", "));
      if (spec.type === "enum") {
        if (!Array.isArray(spec.options) || spec.options.length === 0) problems.push(at + " is an enum and needs a non-empty options list");
      } else if (spec.options !== void 0) {
        problems.push(at + ".options is only for enum properties");
      }
      if (spec.editor === "select" && spec.type !== "enum") problems.push(at + " uses the select editor and must be an enum");
    });
  }
  __name(checkProps, "checkProps");
  function checkList(list4, label, problems, check) {
    if (list4 === void 0) return;
    if (!Array.isArray(list4)) {
      problems.push(label + " must be a list");
      return;
    }
    const names = [];
    list4.forEach((item, i) => {
      const at = label + "[" + i + "]";
      if (!isObject(item) || typeof item.name !== "string") {
        problems.push(at + " needs a name");
        return;
      }
      names.push(item.name);
      check(item, at);
    });
    duplicates(names).forEach((name) => problems.push(label + ' has "' + name + '" twice'));
  }
  __name(checkList, "checkList");
  function checkMeta(meta) {
    const problems = [];
    if (!isObject(meta)) return ["meta must be an object"];
    if (typeof meta.name !== "string" || !NAME.test(meta.name)) problems.push('name "' + meta.name + '" must be PascalCase, optionally with the ext. prefix');
    if (meta.extends !== void 0 && meta.extends !== null && (typeof meta.extends !== "string" || !NAME.test(meta.extends))) problems.push("extends must be a class name");
    if (meta.category !== void 0 && typeof meta.category !== "string") problems.push("category must be a string");
    if (meta.layer2 !== void 0 && !/^v[sf][A-Z]/.test(meta.layer2)) problems.push('layer2 "' + meta.layer2 + '" is not a vs*/vf* name');
    if (meta.value !== void 0 && typeof meta.value !== "boolean") problems.push("value must be true or false");
    if (meta.regionsFrom !== void 0 && !(meta.props && meta.props[meta.regionsFrom])) problems.push('regionsFrom "' + meta.regionsFrom + '" is not in props');
    checkProps(meta.props, problems);
    checkList(meta.methods, "methods", problems, (item, at) => {
      if (!MEMBER.test(item.name)) problems.push(at + " name is not lowerCamelCase");
      if (item.signature !== void 0 && typeof item.signature !== "string") problems.push(at + ".signature must be a string");
    });
    checkList(meta.events, "events", problems, (item, at) => {
      if (!MEMBER.test(item.name)) problems.push(at + " name is not lowerCamelCase");
      if (item.data !== void 0 && typeof item.data !== "string") problems.push(at + ".data must be a string");
    });
    checkList(meta.hooks, "hooks", problems, (item, at) => {
      if (HOOK_KINDS.indexOf(item.kind) < 0) problems.push(at + '.kind "' + item.kind + '" is not one of ' + HOOK_KINDS.join(", "));
    });
    checkList(meta.regions, "regions", problems, (item, at) => {
      if (!REGION.test(item.name)) problems.push(at + " name is not lowerCamelCase");
    });
    return problems;
  }
  __name(checkMeta, "checkMeta");
  function warnMeta(meta) {
    const problems = checkMeta(meta);
    if (problems.length) warn4(meta.name + " metadata: " + problems.join("; "));
  }
  __name(warnMeta, "warnMeta");

  // layer3/src/_internal/registry.js
  function createRegistry() {
    const classes = {};
    const order = [];
    function metaOf2(name) {
      return classes[name].meta;
    }
    __name(metaOf2, "metaOf");
    function register(Class) {
      const meta = typeof Class === "function" && Object.prototype.hasOwnProperty.call(Class, "meta") ? Class.meta : null;
      if (!meta || typeof meta.name !== "string") {
        throw new TypeError("register(Class) needs a class with a static meta of its own that has a name.");
      }
      if (Object.prototype.hasOwnProperty.call(classes, meta.name)) {
        throw new Error('"' + meta.name + '" is already registered; a registered name is never replaced.');
      }
      warnMeta(meta);
      freezeMeta(meta);
      classes[meta.name] = Class;
      order.push(meta.name);
      return Class;
    }
    __name(register, "register");
    function get(name) {
      return Object.prototype.hasOwnProperty.call(classes, name) ? classes[name] : void 0;
    }
    __name(get, "get");
    function list4(filter) {
      const category = filter && filter.category;
      return order.map(metaOf2).filter((meta) => category === void 0 || meta.category === category);
    }
    __name(list4, "list");
    function create(name, props) {
      const Class = get(name);
      if (!Class) throw new Error('No class is registered as "' + name + '".');
      return new Class(props);
    }
    __name(create, "create");
    return { register, get, list: list4, create };
  }
  __name(createRegistry, "createRegistry");
  var registry = createRegistry();

  // layer3/src/_internal/subclass.js
  var hasOwn4 = Object.prototype.hasOwnProperty;
  function copy(target2, source, skip) {
    for (const key in source) {
      if (hasOwn4.call(source, key) && (!skip || skip.indexOf(key) < 0)) target2[key] = source[key];
    }
    return target2;
  }
  __name(copy, "copy");
  function inherit(Child, Parent) {
    copy(Child, Parent, ["meta", "prototype"]);
    Child.prototype = Object.create(Parent.prototype, {
      constructor: { value: Child, writable: true, configurable: true }
    });
    return Child;
  }
  __name(inherit, "inherit");
  function extendClass(Parent, members3, statics) {
    const m = members3 || {};
    const Child = hasOwn4.call(m, "constructor") && typeof m.constructor === "function" ? m.constructor : function() {
      return Parent.apply(this, arguments);
    };
    inherit(Child, Parent);
    copy(Child.prototype, m, ["constructor"]);
    copy(Child, statics);
    return Child;
  }
  __name(extendClass, "extendClass");

  // layer3/src/_internal/reserved.js
  var RESERVED2 = ["add", "remove", "slot", "area", "children", "place", "listen", "mount", "destroy", "setState", "refresh", "search", "rootTag", "rootAttrs"];
  var checked = [];
  function reservedNames(owner, base) {
    const own = Object.prototype.hasOwnProperty;
    for (let p = Object.getPrototypeOf(owner); p && p !== base && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
      const ctor = p.constructor;
      if (!ctor || checked.indexOf(ctor) >= 0) continue;
      if (own.call(ctor, "meta") && ctor.meta && String(ctor.meta.name || "").indexOf("ext.") !== 0) continue;
      for (let i = 0; i < RESERVED2.length; i += 1) {
        if (own.call(p, RESERVED2[i]) && typeof p[RESERVED2[i]] === "function") {
          throw new TypeError("[vfunc-class] " + (ctor.name || "VClass") + ': "' + RESERVED2[i] + '()" is a method of the engine; use another name (addPost, removeRows …).');
        }
      }
      checked.push(ctor);
    }
  }
  __name(reservedNames, "reservedNames");

  // layer3/src/_internal/catalog.js
  var list3 = [{ "name": "VClass", "meta": { "name": "VClass", "extends": null, "category": "base", "methods": [{ "name": "add", "signature": "add(child, ref?, options?: { keep?: boolean }): child" }, { "name": "remove", "signature": "remove(child): boolean" }, { "name": "children", "signature": "children(): child[]" }, { "name": "setState", "signature": "setState(patch): void" }, { "name": "refresh", "signature": "refresh(): void" }, { "name": "listen", "signature": "listen(target, type, fn, options?): () => void" }, { "name": "mount", "signature": "mount(parent): Promise<this>" }, { "name": "destroy", "signature": "destroy(): void" }, { "name": "toJSON", "signature": "toJSON(): { name, props, regions }" }], "hooks": [{ "name": "onInit", "kind": "lifecycle" }, { "name": "template", "kind": "render" }, { "name": "delegates", "kind": "data" }, { "name": "rootTag", "kind": "render" }, { "name": "rootAttrs", "kind": "render" }, { "name": "place", "kind": "render" }, { "name": "makeControls", "kind": "lifecycle" }, { "name": "makeLayout", "kind": "lifecycle" }, { "name": "refreshControls", "kind": "data" }, { "name": "onMount", "kind": "lifecycle" }, { "name": "onUpdate", "kind": "lifecycle" }, { "name": "onDestroy", "kind": "lifecycle" }, { "name": "onError", "kind": "lifecycle" }] } }, { "name": "VControl", "meta": { "name": "VControl", "extends": "VClass", "category": "base", "props": { "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getProp", "signature": "getProp(name): any" }, { "name": "setProp", "signature": "setProp(name, value): void" }, { "name": "setProps", "signature": "setProps(patch): void" }, { "name": "on", "signature": "on(event, fn): this" }, { "name": "off", "signature": "off(event, fn?): this" }, { "name": "isDisabled", "signature": "isDisabled(): boolean" }, { "name": "setDisabled", "signature": "setDisabled(disabled): void" }, { "name": "isReadonly", "signature": "isReadonly(): boolean" }, { "name": "setReadonly", "signature": "setReadonly(readonly): void" }], "hooks": [{ "name": "applyProps", "kind": "lifecycle" }] } }, { "name": "VBox", "meta": { "name": "VBox", "extends": "VClass", "category": "layout", "props": { "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "regions": [{ "name": "items" }] } }, { "name": "VVBox", "meta": { "name": "VVBox", "extends": "VBox", "category": "layout", "props": { "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "regions": [{ "name": "items" }] } }, { "name": "VHBox", "meta": { "name": "VHBox", "extends": "VBox", "category": "layout", "props": { "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "regions": [{ "name": "items" }] } }, { "name": "VFrame", "meta": { "name": "VFrame", "extends": "VClass", "category": "layout", "props": { "title": { "type": "string", "editor": "text", "default": "" }, "scroll": { "type": "boolean", "editor": "boolean", "default": true } }, "regions": [{ "name": "body" }] } }, { "name": "VSplitter", "meta": { "name": "VSplitter", "extends": "VClass", "category": "layout", "props": { "orientation": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "ratio": { "type": "number", "editor": "number", "default": 0.5 }, "min": { "type": "number", "editor": "number", "default": 0.1 }, "label": { "type": "string", "editor": "text", "default": "" } }, "methods": [{ "name": "setRatio", "signature": "setRatio(ratio: number): void" }], "regions": [{ "name": "first" }, { "name": "second" }] } }, { "name": "VContainer", "meta": { "name": "VContainer", "extends": "VClass", "category": "layout", "methods": [{ "name": "load", "signature": "load(FormClass | name, props?): Promise<instance>" }, { "name": "current", "signature": "current(): instance | null" }, { "name": "clear", "signature": "clear(): void" }], "regions": [{ "name": "main" }] } }, { "name": "VToolbar", "meta": { "name": "VToolbar", "extends": "VClass", "category": "layout", "props": { "label": { "type": "string", "editor": "text" }, "items": { "type": "array", "editor": "json" } }, "hooks": [{ "name": "onAction", "kind": "event" }], "regions": [{ "name": "start" }, { "name": "center" }, { "name": "end" }], "methods": [{ "name": "button", "signature": "button(key: string): VButton | null" }, { "name": "setDisabled", "signature": "setDisabled(key: string, disabled?: boolean): void" }, { "name": "setHidden", "signature": "setHidden(key: string, hidden?: boolean): void" }] } }, { "name": "VTabBar", "meta": { "name": "VTabBar", "extends": "VControl", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "id": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VHTabBar", "meta": { "name": "VHTabBar", "extends": "VTabBar", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "id": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VVTabBar", "meta": { "name": "VVTabBar", "extends": "VTabBar", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "id": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VTab", "meta": { "name": "VTab", "extends": "VVBox", "category": "navigation", "props": { "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }, { "name": "getValue", "signature": "getValue(): string | null" }], "hooks": [{ "name": "onSelect", "kind": "event" }, { "name": "place", "kind": "render" }], "regionsFrom": "tabs" } }, { "name": "VSideTab", "meta": { "name": "VSideTab", "extends": "VTab", "category": "navigation", "props": { "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }, { "name": "getValue", "signature": "getValue(): string | null" }], "hooks": [{ "name": "onSelect", "kind": "event" }, { "name": "place", "kind": "render" }], "regionsFrom": "tabs" } }, { "name": "VLayoutForm", "meta": { "name": "VLayoutForm", "extends": "VClass", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }] } }, { "name": "VSingleBodyForm", "meta": { "name": "VSingleBodyForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }] } }, { "name": "VSearchBodyForm", "meta": { "name": "VSearchBodyForm", "extends": "VSingleBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }] } }, { "name": "VMultiBodyForm", "meta": { "name": "VMultiBodyForm", "extends": "VSearchBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }] } }, { "name": "VDashboardForm", "meta": { "name": "VDashboardForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "columns": { "type": "enum", "editor": "select", "options": [1, 2, 3, 4], "default": 3 } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getKpiCards", "kind": "data" }, { "name": "getWidgets", "kind": "data" }, { "name": "getCardsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "kpi" }, { "name": "cards" }, { "name": "footer" }], "methods": [{ "name": "refreshDashboard", "signature": "refreshDashboard(): Promise<void>" }] } }, { "name": "VTabFrameForm", "meta": { "name": "VTabFrameForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getTabPanels", "kind": "data" }, { "name": "getTabContent", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "onTabSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "tabs" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "select", "signature": "select(id: string): void" }, { "name": "refreshTab", "signature": "refreshTab(id?: string): void" }], "regionsFrom": "tabs" } }, { "name": "VSectionForm", "meta": { "name": "VSectionForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSections", "kind": "data" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "onSectionError", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "sections" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "reload", "signature": "reload(id?: string): Promise<void>" }, { "name": "section", "signature": "section(id: string): any" }, { "name": "addSection", "signature": "addSection(spec: VSectionSpec): void" }, { "name": "removeSection", "signature": "removeSection(id: string): boolean" }, { "name": "showSection", "signature": "showSection(id: string, visible?: boolean): void" }, { "name": "scrollToSection", "signature": "scrollToSection(id: string): void" }] } }, { "name": "VRecordForm", "meta": { "name": "VRecordForm", "extends": "VClass", "category": "template", "props": { "fields": { "type": "array", "editor": "json" }, "values": { "type": "object", "editor": "json" }, "columns": { "type": "enum", "editor": "select", "options": [1, 2], "default": 1 }, "saveLabel": { "type": "string", "editor": "text" }, "cancelLabel": { "type": "string", "editor": "text" }, "cancelable": { "type": "boolean", "editor": "boolean", "default": true } }, "hooks": [{ "name": "getFields", "kind": "data" }, { "name": "save", "kind": "data" }, { "name": "onSaved", "kind": "event" }, { "name": "onSaveError", "kind": "event" }, { "name": "errorMessage", "kind": "data" }, { "name": "onCancel", "kind": "event" }], "regions": [{ "name": "fields" }, { "name": "actions" }], "methods": [{ "name": "submit", "signature": "submit(): Promise<boolean>" }, { "name": "getValues", "signature": "getValues(): Record<string, unknown>" }, { "name": "setValues", "signature": "setValues(values: Record<string, unknown>): void" }, { "name": "field", "signature": "field(key: string): any" }, { "name": "showErrors", "signature": "showErrors(fields?: Record<string, string>, message?: string): void" }] } }, { "name": "VErrorForm", "meta": { "name": "VErrorForm", "extends": "VClass", "category": "template", "props": { "status": { "type": "number", "editor": "number" }, "title": { "type": "string", "editor": "text" }, "message": { "type": "string", "editor": "text" }, "reference": { "type": "string", "editor": "text" }, "className": { "type": "string", "editor": "text" }, "retry": { "type": "function", "editor": "code" }, "home": { "type": "function", "editor": "code" }, "back": { "type": "function", "editor": "code" }, "signIn": { "type": "function", "editor": "code" } }, "hooks": [{ "name": "textFor", "kind": "data" }] } }, { "name": "VNavTree", "meta": { "name": "VNavTree", "extends": "VControl", "category": "navigation", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "current": { "type": "string", "editor": "text" }, "expanded": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "expand", "signature": "expand(id: string): void" }, { "name": "collapse", "signature": "collapse(id: string): void" }, { "name": "toggle", "signature": "toggle(id: string, open?: boolean): void" }], "events": [{ "name": "select", "data": "{ id: string; href: string | null }" }] } }, { "name": "VApplication", "meta": { "name": "VApplication", "extends": "VClass", "category": "shell", "props": { "title": { "type": "string", "editor": "text" }, "menu": { "type": "array", "editor": "json" }, "routes": { "type": "object", "editor": "json" }, "notFound": { "type": "string", "editor": "text" }, "mode": { "type": "enum", "editor": "select", "options": ["hash", "history"], "default": "hash" }, "base": { "type": "string", "editor": "text" }, "deniedRoute": { "type": "string", "editor": "text" }, "collapsed": { "type": "boolean", "editor": "boolean", "default": false }, "mark": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "go", "signature": "go(path: string): void" }, { "name": "toggleMenu", "signature": "toggleMenu(collapsed?: boolean): void" }, { "name": "current", "signature": "current(): object" }, { "name": "showError", "signature": "showError(err?: unknown, options?: VErrorFormProps): VErrorForm" }], "hooks": [{ "name": "canEnter", "kind": "data" }, { "name": "onDenied", "kind": "event" }, { "name": "onLoadError", "kind": "event" }, { "name": "onRoute", "kind": "event" }, { "name": "onUnauthorized", "kind": "event" }], "regions": [{ "name": "header" }, { "name": "sidebar" }, { "name": "main" }, { "name": "footer" }] } }, { "name": "VButton", "meta": { "name": "VButton", "extends": "VControl", "category": "display", "layer2": "vsButton", "props": { "label": { "type": "string", "editor": "text", "default": "" }, "variant": { "type": "enum", "editor": "select", "options": ["secondary", "primary", "danger", "ghost"], "default": "secondary" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "type": { "type": "enum", "editor": "select", "options": ["button", "submit", "reset"], "default": "button" }, "action": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "loadingText": { "type": "string", "editor": "text" }, "ariaLabel": { "type": "string", "editor": "text" } }, "events": [{ "name": "click", "data": "{}" }] } }, { "name": "VField", "meta": { "name": "VField", "extends": "VControl", "category": "input", "layer2": "vsField", "props": { "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "control": { "type": "function", "editor": "code" } } } }, { "name": "VInput", "meta": { "name": "VInput", "extends": "VControl", "category": "input", "layer2": "vsInput", "value": true, "props": { "type": { "type": "enum", "editor": "select", "options": ["text", "email", "tel", "url", "number", "search", "password", "date", "time", "datetime-local", "month", "week"], "default": "text" }, "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "autocomplete": { "type": "string", "editor": "text" }, "inputmode": { "type": "string", "editor": "text" }, "pattern": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "step": { "type": "string", "editor": "text" }, "minlength": { "type": "number", "editor": "number" }, "maxlength": { "type": "number", "editor": "number" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "input", "data": "{ value: string }" }, { "name": "change", "data": "{ value: string }" }] } }, { "name": "VTextarea", "meta": { "name": "VTextarea", "extends": "VControl", "category": "input", "layer2": "vsTextarea", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "rows": { "type": "number", "editor": "number", "default": 3 }, "placeholder": { "type": "string", "editor": "text" }, "minlength": { "type": "number", "editor": "number" }, "maxlength": { "type": "number", "editor": "number" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "input", "data": "{ value: string }" }, { "name": "change", "data": "{ value: string }" }] } }, { "name": "VSelect", "meta": { "name": "VSelect", "extends": "VControl", "category": "input", "layer2": "vsSelect", "value": true, "props": { "options": { "type": "array", "editor": "json" }, "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "multiple": { "type": "boolean", "editor": "boolean", "default": false }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: string | string[] }" }] } }, { "name": "VCheckbox", "meta": { "name": "VCheckbox", "extends": "VControl", "category": "input", "layer2": "vsCheckbox", "value": true, "props": { "checked": { "type": "boolean", "editor": "boolean", "default": false }, "value": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ checked: boolean; value: string }" }] } }, { "name": "VRadioGroup", "meta": { "name": "VRadioGroup", "extends": "VControl", "category": "input", "layer2": "vsRadioGroup", "value": true, "props": { "options": { "type": "array", "editor": "json" }, "value": { "type": "string", "editor": "text" }, "direction": { "type": "enum", "editor": "select", "options": ["vertical", "horizontal"], "default": "vertical" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: string }" }] } }, { "name": "VSwitch", "meta": { "name": "VSwitch", "extends": "VControl", "category": "input", "layer2": "vsSwitch", "value": true, "props": { "checked": { "type": "boolean", "editor": "boolean", "default": false }, "value": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ checked: boolean; value: string }" }] } }, { "name": "VSlider", "meta": { "name": "VSlider", "extends": "VControl", "category": "input", "layer2": "vsSlider", "value": true, "props": { "value": { "type": "number", "editor": "number" }, "min": { "type": "number", "editor": "number", "default": 0 }, "max": { "type": "number", "editor": "number", "default": 100 }, "step": { "type": "number", "editor": "number", "default": 1 }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "input", "data": "{ value: number }" }, { "name": "change", "data": "{ value: number }" }] } }, { "name": "VProgress", "meta": { "name": "VProgress", "extends": "VControl", "category": "input", "layer2": "vsProgress", "props": { "value": { "type": "number", "editor": "number" }, "max": { "type": "number", "editor": "number", "default": 100 }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "showValue": { "type": "boolean", "editor": "boolean", "default": false } } } }, { "name": "VButtonGroup", "meta": { "name": "VButtonGroup", "extends": "VControl", "category": "display", "layer2": "vsButtonGroup", "props": { "buttons": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "attached": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "click", "data": "{ action: string }" }] } }, { "name": "VBadge", "meta": { "name": "VBadge", "extends": "VControl", "category": "display", "layer2": "vsBadge", "props": { "label": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["neutral", "primary", "success", "warning", "danger", "info"] }, "dot": { "type": "boolean", "editor": "boolean", "default": false } } } }, { "name": "VTag", "meta": { "name": "VTag", "extends": "VControl", "category": "display", "layer2": "vsTag", "props": { "label": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["neutral", "primary", "success", "warning", "danger", "info"] }, "value": { "type": "string", "editor": "text" }, "removable": { "type": "boolean", "editor": "boolean", "default": false }, "removeLabel": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "remove", "data": "{ value: string }" }] } }, { "name": "VAvatar", "meta": { "name": "VAvatar", "extends": "VControl", "category": "display", "layer2": "vsAvatar", "props": { "name": { "type": "string", "editor": "text" }, "src": { "type": "string", "editor": "text" }, "alt": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" } } } }, { "name": "VAlert", "meta": { "name": "VAlert", "extends": "VControl", "category": "display", "layer2": "vsAlert", "props": { "message": { "type": "string", "editor": "text" }, "title": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["info", "success", "warning", "danger"] }, "dismissible": { "type": "boolean", "editor": "boolean", "default": false }, "dismissLabel": { "type": "string", "editor": "text" } }, "events": [{ "name": "dismiss", "data": "{}" }] } }, { "name": "VCard", "meta": { "name": "VCard", "extends": "VControl", "category": "display", "layer2": "vsCard", "props": { "title": { "type": "string", "editor": "text" }, "subtitle": { "type": "string", "editor": "text" }, "actions": { "type": "string", "editor": "text" }, "body": { "type": "string", "editor": "text" }, "footer": { "type": "string", "editor": "text" }, "headingLevel": { "type": "enum", "editor": "select", "options": [2, 3, 4, 5, 6] } } } }, { "name": "VDescriptions", "meta": { "name": "VDescriptions", "extends": "VControl", "category": "display", "layer2": "vsDescriptions", "props": { "items": { "type": "array", "editor": "json" }, "columns": { "type": "enum", "editor": "select", "options": [1, 2, 3, 4] }, "title": { "type": "string", "editor": "text" } } } }, { "name": "VStatCard", "meta": { "name": "VStatCard", "extends": "VControl", "category": "display", "layer2": "vsStatCard", "props": { "label": { "type": "string", "editor": "text" }, "value": { "type": "string", "editor": "text" }, "format": { "type": "object", "editor": "json" }, "delta": { "type": "number", "editor": "number" }, "deltaLabel": { "type": "string", "editor": "text" }, "description": { "type": "string", "editor": "text" }, "icon": { "type": "string", "editor": "text" } } } }, { "name": "VTimeline", "meta": { "name": "VTimeline", "extends": "VControl", "category": "display", "layer2": "vsTimeline", "props": { "items": { "type": "array", "editor": "json" }, "timeFormat": { "type": "object", "editor": "json" } } } }, { "name": "VEmptyState", "meta": { "name": "VEmptyState", "extends": "VControl", "category": "display", "layer2": "vsEmptyState", "props": { "title": { "type": "string", "editor": "text" }, "description": { "type": "string", "editor": "text" }, "icon": { "type": "string", "editor": "text" }, "action": { "type": "string", "editor": "text" } } } }, { "name": "VSkeleton", "meta": { "name": "VSkeleton", "extends": "VControl", "category": "display", "layer2": "vsSkeleton", "props": { "variant": { "type": "enum", "editor": "select", "options": ["text", "rect", "circle"] }, "lines": { "type": "number", "editor": "number" } } } }, { "name": "VSpinner", "meta": { "name": "VSpinner", "extends": "VControl", "category": "display", "layer2": "vsSpinner", "props": { "label": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" } } } }, { "name": "VTooltip", "meta": { "name": "VTooltip", "extends": "VControl", "category": "display", "layer2": "vsTooltip", "props": { "text": { "type": "string", "editor": "text" }, "trigger": { "type": "function", "editor": "code" }, "placement": { "type": "enum", "editor": "select", "options": ["top", "bottom", "start", "end"] } } } }, { "name": "VNumberInput", "meta": { "name": "VNumberInput", "extends": "VControl", "category": "input", "layer2": "vfNumberInput", "value": true, "props": { "value": { "type": "number", "editor": "number" }, "min": { "type": "number", "editor": "number" }, "max": { "type": "number", "editor": "number" }, "step": { "type": "number", "editor": "number" }, "placeholder": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "decrementLabel": { "type": "string", "editor": "text" }, "incrementLabel": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: number | null }" }] } }, { "name": "VSearchInput", "meta": { "name": "VSearchInput", "extends": "VControl", "category": "input", "layer2": "vfSearchInput", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "ariaLabel": { "type": "string", "editor": "text" }, "clearLabel": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "debounce": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "clear", "signature": "clear(): void" }, { "name": "focus", "signature": "focus(): void" }], "events": [{ "name": "search", "data": "{ value: string }" }, { "name": "clear", "data": "{}" }] } }, { "name": "VPasswordInput", "meta": { "name": "VPasswordInput", "extends": "VControl", "category": "input", "layer2": "vfPasswordInput", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "visible": { "type": "boolean", "editor": "boolean", "default": false }, "autocomplete": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "minlength": { "type": "number", "editor": "number" }, "maxlength": { "type": "number", "editor": "number" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "showLabel": { "type": "string", "editor": "text" }, "hideLabel": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "toggle", "signature": "toggle(visible?: boolean): void" }], "events": [{ "name": "input", "data": "{ value: string }" }, { "name": "change", "data": "{ value: string }" }, { "name": "toggle", "data": "{ visible: boolean }" }] } }, { "name": "VChipsInput", "meta": { "name": "VChipsInput", "extends": "VControl", "category": "input", "layer2": "vfChipsInput", "value": true, "props": { "value": { "type": "array", "editor": "json" }, "placeholder": { "type": "string", "editor": "text" }, "max": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "addChip", "signature": "addChip(text: string): boolean" }, { "name": "removeChip", "signature": "removeChip(text: string): void" }], "events": [{ "name": "change", "data": "{ value: string[] }" }] } }, { "name": "VRating", "meta": { "name": "VRating", "extends": "VControl", "category": "input", "layer2": "vfRating", "value": true, "props": { "value": { "type": "number", "editor": "number", "default": 0 }, "max": { "type": "number", "editor": "number", "default": 5 }, "readonly": { "type": "boolean", "editor": "boolean", "default": false }, "label": { "type": "string", "editor": "text" }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" } }, "events": [{ "name": "change", "data": "{ value: number }" }] } }, { "name": "VFileInput", "meta": { "name": "VFileInput", "extends": "VControl", "category": "input", "value": true, "props": { "value": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "accept": { "type": "string", "editor": "text" }, "multiple": { "type": "boolean", "editor": "boolean", "default": false }, "maxSize": { "type": "number", "editor": "number" }, "maxFiles": { "type": "number", "editor": "number" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "buttonLabel": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "clear", "signature": "clear(): void" }, { "name": "focus", "signature": "focus(): void" }], "events": [{ "name": "change", "data": "{ files: File[] }" }, { "name": "remove", "data": "{ file: File }" }, { "name": "reject", "data": "{ file: File, reason: 'type' | 'size' | 'count', message: string }" }] } }, { "name": "VSelectButton", "meta": { "name": "VSelectButton", "extends": "VControl", "category": "input", "layer2": "vfSelectButton", "value": true, "props": { "options": { "type": "array", "editor": "json" }, "value": { "type": "string", "editor": "text" }, "multiple": { "type": "boolean", "editor": "boolean", "default": false }, "label": { "type": "string", "editor": "text" }, "ariaLabel": { "type": "string", "editor": "text" }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" } }, "events": [{ "name": "change", "data": "{ value: string | string[] }" }] } }, { "name": "VMaskedInput", "meta": { "name": "VMaskedInput", "extends": "VControl", "category": "input", "layer2": "vfMaskedInput", "value": true, "props": { "mask": { "type": "string", "editor": "text" }, "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "autocomplete": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getRawValue", "signature": "getRawValue(): string" }], "events": [{ "name": "input", "data": "{ value: string; raw: string }" }, { "name": "change", "data": "{ value: string; raw: string }" }] } }, { "name": "VDatePicker", "meta": { "name": "VDatePicker", "extends": "VControl", "category": "input", "layer2": "vfDatePicker", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getDate", "signature": "getDate(): Date | null" }], "events": [{ "name": "change", "data": "{ value: string; date: Date | null }" }] } }, { "name": "VTimePicker", "meta": { "name": "VTimePicker", "extends": "VControl", "category": "input", "layer2": "vfTimePicker", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "step": { "type": "number", "editor": "number" }, "placeholder": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: string }" }] } }, { "name": "VDateRangePicker", "meta": { "name": "VDateRangePicker", "extends": "VControl", "category": "input", "layer2": "vfDateRangePicker", "value": true, "props": { "start": { "type": "string", "editor": "text" }, "end": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "names": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "startLabel": { "type": "string", "editor": "text" }, "endLabel": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" } }, "events": [{ "name": "change", "data": "{ start: string; end: string; startDate: Date | null; endDate: Date | null }" }] } }, { "name": "VListView", "meta": { "name": "VListView", "extends": "VControl", "category": "display", "layer2": "vfListView", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "render": { "type": "function", "editor": "code" }, "itemKey": { "type": "string", "editor": "text" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "selected": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" } }, "methods": [{ "name": "setItems", "signature": "setItems(items: unknown[]): void" }], "events": [{ "name": "select", "data": "{ value: string | string[]; items: unknown[] }" }] } }, { "name": "VCarousel", "meta": { "name": "VCarousel", "extends": "VControl", "category": "display", "layer2": "vfCarousel", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "index": { "type": "number", "editor": "number", "default": 0 }, "loop": { "type": "boolean", "editor": "boolean", "default": false }, "autoplay": { "type": "number", "editor": "number" }, "showDots": { "type": "boolean", "editor": "boolean", "default": true } }, "methods": [{ "name": "next", "signature": "next(): void" }, { "name": "prev", "signature": "prev(): void" }, { "name": "goTo", "signature": "goTo(index: number): void" }, { "name": "play", "signature": "play(): void" }, { "name": "pause", "signature": "pause(): void" }], "events": [{ "name": "change", "data": "{ index: number }" }] } }, { "name": "VBreadcrumb", "meta": { "name": "VBreadcrumb", "extends": "VControl", "category": "navigation", "layer2": "vsBreadcrumb", "props": { "items": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" } } } }, { "name": "VPagination", "meta": { "name": "VPagination", "extends": "VControl", "category": "navigation", "layer2": "vfPagination", "value": true, "props": { "total": { "type": "number", "editor": "number" }, "page": { "type": "number", "editor": "number", "default": 1 }, "pageSize": { "type": "number", "editor": "number" }, "siblings": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "setTotal", "signature": "setTotal(total: number): void" }], "events": [{ "name": "change", "data": "{ page: number }" }] } }, { "name": "VTabs", "meta": { "name": "VTabs", "extends": "VControl", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VAccordion", "meta": { "name": "VAccordion", "extends": "VControl", "category": "navigation", "layer2": "vfAccordion", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "open": { "type": "array", "editor": "json" }, "headingLevel": { "type": "enum", "editor": "select", "options": [2, 3, 4, 5, 6], "default": 3 }, "multiple": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "open", "signature": "open(id: string): void" }, { "name": "close", "signature": "close(id: string): void" }, { "name": "toggle", "signature": "toggle(id: string): void" }], "events": [{ "name": "toggle", "data": "{ id: string; open: boolean; openIds: string[] }" }] } }, { "name": "VStepper", "meta": { "name": "VStepper", "extends": "VControl", "category": "navigation", "layer2": "vfStepper", "value": true, "props": { "steps": { "type": "array", "editor": "json" }, "active": { "type": "number", "editor": "number", "default": 0 }, "clickable": { "type": "boolean", "editor": "boolean", "default": false }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "next", "signature": "next(): void" }, { "name": "prev", "signature": "prev(): void" }, { "name": "goTo", "signature": "goTo(index: number): void" }], "events": [{ "name": "change", "data": "{ index: number }" }] } }, { "name": "VModal", "meta": { "name": "VModal", "extends": "VControl", "category": "overlay", "layer2": "vfModal", "props": { "title": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "content": { "type": "string", "editor": "text" }, "footer": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "dismissible": { "type": "boolean", "editor": "boolean", "default": true }, "initialFocus": { "type": "string", "editor": "text" }, "closeLabel": { "type": "string", "editor": "text" } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(reason?: string): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "open", "data": "{}" }, { "name": "close", "data": "{ reason: string }" }, { "name": "action", "data": "{ action: string }" }] } }, { "name": "VDrawer", "meta": { "name": "VDrawer", "extends": "VControl", "category": "overlay", "layer2": "vfDrawer", "props": { "title": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "content": { "type": "string", "editor": "text" }, "footer": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "dismissible": { "type": "boolean", "editor": "boolean", "default": true }, "initialFocus": { "type": "string", "editor": "text" }, "closeLabel": { "type": "string", "editor": "text" }, "side": { "type": "enum", "editor": "select", "options": ["end", "start", "bottom"], "default": "end" } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(reason?: string): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "open", "data": "{}" }, { "name": "close", "data": "{ reason: string }" }, { "name": "action", "data": "{ action: string }" }] } }, { "name": "VConfirm", "meta": { "name": "VConfirm", "extends": "VControl", "category": "overlay", "layer2": "vfConfirm", "props": { "title": { "type": "string", "editor": "text" }, "message": { "type": "string", "editor": "text" }, "confirmLabel": { "type": "string", "editor": "text" }, "cancelLabel": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["primary", "danger"], "default": "primary" } }, "methods": [{ "name": "open", "signature": "open(): Promise<boolean>" }, { "name": "close", "signature": "close(reason?: string): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }] } }, { "name": "VToast", "meta": { "name": "VToast", "extends": "VControl", "category": "overlay", "layer2": "vfToast", "props": { "position": { "type": "enum", "editor": "select", "options": ["bottom-end", "bottom-start", "bottom-center", "top-end", "top-start", "top-center"] }, "duration": { "type": "number", "editor": "number" }, "max": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "show", "signature": "show(options: object): string" }, { "name": "dismiss", "signature": "dismiss(id: string): void" }, { "name": "clear", "signature": "clear(): void" }] } }, { "name": "VDropdown", "meta": { "name": "VDropdown", "extends": "VControl", "category": "overlay", "layer2": "vfDropdown", "props": { "trigger": { "type": "object", "editor": "json" }, "items": { "type": "array", "editor": "json" }, "placement": { "type": "enum", "editor": "select", "options": ["bottom-start", "bottom-end", "top-start", "top-end"] }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "select", "data": "{ action: string | undefined; item: unknown }" }] } }, { "name": "VPopover", "meta": { "name": "VPopover", "extends": "VControl", "category": "overlay", "layer2": "vfPopover", "props": { "trigger": { "type": "object", "editor": "json" }, "content": { "type": "string", "editor": "text" }, "title": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "placement": { "type": "enum", "editor": "select", "options": ["bottom-start", "bottom-end", "top-start", "top-end"] } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "open", "data": "{}" }, { "name": "close", "data": "{ reason: string }" }] } }, { "name": "VSplitButton", "meta": { "name": "VSplitButton", "extends": "VControl", "category": "navigation", "layer2": "vfSplitButton", "props": { "label": { "type": "string", "editor": "text" }, "action": { "type": "string", "editor": "text" }, "items": { "type": "array", "editor": "json" }, "variant": { "type": "enum", "editor": "select", "options": ["secondary", "primary", "danger", "ghost"], "default": "secondary" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "menuLabel": { "type": "string", "editor": "text" }, "placement": { "type": "enum", "editor": "select", "options": ["bottom-start", "bottom-end", "top-start", "top-end"] } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "click", "data": "{ action: string | undefined }" }, { "name": "select", "data": "{ action: string | undefined; item: unknown }" }] } }, { "name": "VTable", "meta": { "name": "VTable", "extends": "VControl", "category": "data", "layer2": "vsTable", "props": { "columns": { "type": "array", "editor": "json" }, "data": { "type": "array", "editor": "json" }, "sort": { "type": "object", "editor": "json" }, "rowKey": { "type": "string", "editor": "text", "default": "id" }, "selected": { "type": "array", "editor": "json" }, "caption": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "indexBase": { "type": "number", "editor": "number" } }, "events": [{ "name": "sort", "data": "{ key: string }" }, { "name": "rowClick", "data": "{ key: string }" }] } }, { "name": "VSparkline", "meta": { "name": "VSparkline", "extends": "VControl", "category": "data", "layer2": "vsSparkline", "props": { "data": { "type": "array", "editor": "json" }, "type": { "type": "enum", "editor": "select", "options": ["line", "bar"], "default": "line" }, "label": { "type": "string", "editor": "text" }, "format": { "type": "object", "editor": "json" } } } }];
  function metaOf(name) {
    for (var i = 0; i < list3.length; i++) if (list3[i].name === name) return list3[i].meta;
    throw new Error("layer3/catalog.json has no class " + name + ".");
  }
  __name(metaOf, "metaOf");

  // layer3/src/VClass.js
  var hasOwn5 = Object.prototype.hasOwnProperty;
  var DANGEROUS = ["__proto__", "constructor", "prototype"];
  var ACTION = /^[A-Za-z0-9_.:-]+$/;
  function stateOf2(props, extra) {
    const state = {};
    const take = /* @__PURE__ */ __name(function(source) {
      for (const key in source) {
        if (hasOwn5.call(source, key) && DANGEROUS.indexOf(key) < 0 && typeof source[key] !== "function") state[key] = source[key];
      }
    }, "take");
    take(props);
    if (extra) take(extra);
    return state;
  }
  __name(stateOf2, "stateOf");
  function isPromise(value) {
    return !!value && typeof value.then === "function";
  }
  __name(isPromise, "isPromise");
  function VClass(props) {
    const self2 = this;
    this.props = props || {};
    this._kids = [];
    this._outside = [];
    this._live = false;
    this._gone = false;
    reservedNames(this, VClass.prototype);
    const first = this.onInit(this.props);
    const later = isPromise(first) ? first : null;
    const hasTemplate = this.template !== VClass.prototype.template;
    this.vfunc = vfunc_default.vfunc({
      tag: this.rootTag(),
      state: stateOf2(this.props, later ? null : first),
      render: hasTemplate ? function(state) {
        return self2.template(state);
      } : void 0,
      events: this._events(),
      delegates: this._delegates(),
      onMount: /* @__PURE__ */ __name(function() {
        self2._engineMounted();
      }, "onMount"),
      onUpdate: /* @__PURE__ */ __name(function() {
        self2._applyRoot();
        self2.onUpdate();
      }, "onUpdate"),
      onDestroy: /* @__PURE__ */ __name(function() {
        self2.onDestroy();
      }, "onDestroy"),
      onError: /* @__PURE__ */ __name(function(err) {
        self2._fail(err);
      }, "onError")
    });
    this._applyRoot();
    const step = /* @__PURE__ */ __name(function(name) {
      return function() {
        if (!self2._gone) return self2[name]();
      };
    }, "step");
    this.ready = Promise.resolve(later).then(function(extra) {
      if (extra && typeof extra === "object" && !self2._gone) self2.vfunc.setState(stateOf2({}, extra));
    }).then(step("makeControls")).then(step("makeLayout")).then(step("refreshControls")).then(function() {
      return self2;
    }).then(null, function(err) {
      self2._fail(err);
      throw err;
    });
    this.ready.then(null, function() {
    });
  }
  __name(VClass, "VClass");
  var proto2 = VClass.prototype;
  Object.defineProperty(proto2, "$node", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.$node;
  }, "get"), configurable: true });
  Object.defineProperty(proto2, "state", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.state;
  }, "get"), configurable: true });
  Object.defineProperty(proto2, "refs", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.refs;
  }, "get"), configurable: true });
  Object.defineProperty(proto2, "ids", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.ids;
  }, "get"), configurable: true });
  proto2.setState = function(patch) {
    this.vfunc.setState(patch);
  };
  proto2.refresh = function() {
    this.vfunc.refresh();
  };
  proto2.onInit = function() {
  };
  proto2.template = function() {
    return "";
  };
  proto2.delegates = function() {
    return {};
  };
  proto2.rootTag = function() {
    return "div";
  };
  proto2.rootAttrs = function() {
    return {};
  };
  proto2.makeControls = function() {
  };
  proto2.makeLayout = function() {
  };
  proto2.refreshControls = function() {
  };
  proto2.onMount = function() {
  };
  proto2.onUpdate = function() {
  };
  proto2.onDestroy = function() {
  };
  proto2.onError = function(err) {
    if (typeof console !== "undefined" && console.error) console.error("[vfunc-class] " + (this.constructor.meta && this.constructor.meta.name || "VClass") + ":", err);
  };
  proto2._fail = function(err) {
    try {
      this.onError(err);
    } catch (inner) {
    }
  };
  proto2._events = function() {
    const out = [];
    const map = this.delegates() || {};
    for (const key in map) {
      if (!hasOwn5.call(map, key) || key.indexOf(" ") >= 0) continue;
      out.push({ eventType: key, onEvent: this._handler(map[key], key) });
    }
    return out;
  };
  proto2._delegates = function() {
    const out = [];
    const map = this.delegates() || {};
    for (const key in map) {
      if (!hasOwn5.call(map, key)) continue;
      const at = key.indexOf(" ");
      if (at < 0) continue;
      const type = key.slice(0, at);
      const action = key.slice(at + 1).trim();
      if (!type || !ACTION.test(action)) {
        badAction(this, key);
        continue;
      }
      out.push({ eventType: type, selector: '[data-action="' + action + '"]', onEvent: this._handler(map[key], action) });
    }
    return out;
  };
  proto2._handler = function(method, label) {
    const self2 = this;
    return function(e) {
      const fn = typeof method === "function" ? method : self2[method];
      if (typeof fn !== "function") {
        missingMethod(self2, method, label);
        return;
      }
      e.sender = self2;
      fn.call(self2, e);
    };
  };
  proto2._applyRoot = function() {
    const root2 = this.$node;
    const attrs2 = this.rootAttrs(this.state) || {};
    root2.setAttribute("data-vf-class", this.constructor.meta && this.constructor.meta.name || "VClass");
    for (const name in attrs2) {
      if (!hasOwn5.call(attrs2, name) || /^on|^srcdoc$/i.test(name)) continue;
      const value = attrs2[name];
      if (value === null || value === void 0 || value === false) root2.removeAttribute(name);
      else root2.setAttribute(name, value === true ? "" : /^(href|src|action|formaction|poster|xlink:href)$/i.test(name) ? vfunc_default.safeUrl(value) : String(value));
    }
  };
  proto2._engineMounted = function() {
    this._live = true;
    for (let i = 0; i < this._kids.length; i++) {
      const kid = this._kids[i];
      if (kid.pending) {
        kid.pending = false;
        mountKid(kid, kid.node.parentNode);
      }
    }
    this.onMount();
  };
  function mountKid(kid, slot) {
    const child = kid.child;
    if (!child || !child.$node || !slot) return;
    const next = child.$node.parentNode === slot ? child.$node.nextSibling : null;
    if (child.$node.parentNode === slot) slot.removeChild(child.$node);
    if (typeof child._mountInto === "function") child._mountInto(slot);
    else if (child.isvfunc) child.mount(slot);
    else slot.appendChild(child.$node);
    if (next && next.parentNode === slot) slot.insertBefore(child.$node, next);
  }
  __name(mountKid, "mountKid");
  proto2._mountInto = function(parent) {
    this.vfunc.mount(parent);
  };
  proto2.mount = function(parent) {
    const self2 = this;
    return this.ready.then(function() {
      if (!self2._gone) self2.vfunc.mount(parent);
      return self2;
    });
  };
  proto2.destroy = function() {
    if (this._gone) return;
    this._gone = true;
    const kids = this._kids;
    this._kids = [];
    for (let i = 0; i < kids.length; i++) release(this, kids[i]);
    this.vfunc.destroy();
    const listeners = this._outside;
    this._outside = [];
    for (let j = 0; j < listeners.length; j++) {
      listeners[j].target.removeEventListener(listeners[j].type, listeners[j].fn, listeners[j].options);
    }
  };
  function release(owner, kid) {
    const child = kid.child;
    try {
      if (kid.keep || !child || typeof child.destroy !== "function") {
        const node2 = kid.node;
        if (node2 && node2.parentNode) node2.parentNode.removeChild(node2);
      } else {
        child.destroy();
      }
    } catch (err) {
      owner._fail(err);
    }
  }
  __name(release, "release");
  proto2.slot = function(ref, className) {
    return className ? vfunc_default.html`<div class="${className}" data-ref="${ref}" data-vf-keep="${ref}"></div>` : vfunc_default.html`<div data-ref="${ref}" data-vf-keep="${ref}"></div>`;
  };
  proto2.place = function(ref) {
    return this.refs[ref] || null;
  };
  proto2.add = function(child, ref, options) {
    if (this._gone) {
      addAfterDestroy(this);
      return child;
    }
    const node2 = child && (child.$node || (child.nodeType ? child : null));
    if (!node2) throw new TypeError("add(child): expected an instance with a $node or a DOM node.");
    let slot = ref ? this.place(ref) : this.$node;
    if (!slot) {
      noSlot(this, ref);
      slot = this.$node;
    }
    const kid = {
      child,
      node: node2,
      ref: ref || "",
      keep: !!(options && options.keep) || !child.$node,
      internal: !!(options && options.internal),
      pending: false
    };
    slot.appendChild(node2);
    this._kids.push(kid);
    if (child.$node) {
      if (this._live) mountKid(kid, slot);
      else kid.pending = true;
    }
    return child;
  };
  proto2.remove = function(child) {
    for (let i = 0; i < this._kids.length; i++) {
      if (this._kids[i].child === child) {
        const kid = this._kids.splice(i, 1)[0];
        release(this, kid);
        return true;
      }
    }
    return false;
  };
  proto2.children = function() {
    const out = [];
    for (let i = 0; i < this._kids.length; i++) out.push(this._kids[i].child);
    return out;
  };
  proto2.listen = function(target2, type, fn, options) {
    const entry = { target: target2, type, fn, options };
    target2.addEventListener(type, fn, options);
    this._outside.push(entry);
    const self2 = this;
    return function() {
      const at = self2._outside.indexOf(entry);
      if (at >= 0) {
        self2._outside.splice(at, 1);
        target2.removeEventListener(type, fn, options);
      }
    };
  };
  proto2.toJSON = function() {
    const meta = this.constructor.meta || {};
    const props = {};
    const state = this.state;
    const known = meta.props || null;
    for (const key in state) {
      if (hasOwn5.call(state, key) && (!known || hasOwn5.call(known, key))) props[key] = state[key];
    }
    const regions = {};
    for (let i = 0; i < this._kids.length; i++) {
      const kid = this._kids[i];
      if (kid.internal || typeof kid.child.toJSON !== "function") continue;
      const region = kid.ref || "items";
      (regions[region] = regions[region] || []).push(kid.child.toJSON());
    }
    return { name: meta.name || "VClass", props, regions };
  };
  VClass.extend = function(members3, statics) {
    return extendClass(this, members3, statics);
  };
  VClass.register = registry.register;
  VClass.get = registry.get;
  VClass.list = registry.list;
  VClass.create = registry.create;
  VClass.meta = metaOf("VClass");
  registry.register(VClass);

  // layer3/src/VControl.js
  var hasOwn6 = Object.prototype.hasOwnProperty;
  function VControl(props) {
    VClass.call(this, props);
    constructorProps(this, props);
  }
  __name(VControl, "VControl");
  inherit(VControl, VClass);
  var proto3 = VControl.prototype;
  proto3.getProp = function(name) {
    return this.state[name];
  };
  proto3.setProp = function(name, value) {
    const patch = {};
    patch[name] = value;
    this.setProps(patch);
  };
  proto3.setProps = function(patch) {
    const known = this.constructor.meta && this.constructor.meta.props;
    const data = {};
    let fns = null;
    for (const key in patch) {
      if (!hasOwn6.call(patch, key)) continue;
      if (known && !hasOwn6.call(known, key)) unknownProp(this, key);
      if (typeof patch[key] === "function") {
        (this._fn || (this._fn = {}))[key] = patch[key];
        (fns || (fns = {}))[key] = patch[key];
      } else {
        data[key] = patch[key];
      }
    }
    this.applyProps(data, fns);
  };
  proto3.applyProps = function(patch) {
    this.setState(patch);
  };
  proto3.on = function(name, fn) {
    const meta = this.constructor.meta;
    const events = meta && (meta.events || (meta.layer2 ? [] : null));
    if (events && !hasEvent(events, name)) unknownEvent(this, name);
    const handlers = this._handlers || (this._handlers = {});
    (handlers[name] = handlers[name] || []).push(fn);
    return this;
  };
  proto3.off = function(name, fn) {
    const list4 = this._handlers && this._handlers[name];
    if (!list4) return this;
    if (fn === void 0) {
      this._handlers[name] = [];
    } else {
      const at = list4.indexOf(fn);
      if (at >= 0) list4.splice(at, 1);
    }
    return this;
  };
  proto3.emit = function(name, event, data) {
    const list4 = this._handlers && this._handlers[name];
    if (!list4 || !list4.length) return;
    const copy2 = list4.slice();
    for (let i = 0; i < copy2.length; i++) {
      try {
        copy2[i]({ sender: this, event: event || null, data: data || {} });
      } catch (err) {
        this._fail(err);
      }
    }
  };
  proto3.isDisabled = function() {
    return !!this.state.disabled;
  };
  proto3.setDisabled = function(disabled) {
    this.setProp("disabled", !!disabled);
  };
  proto3.isReadonly = function() {
    return !!this.state.readonly;
  };
  proto3.setReadonly = function(readonly) {
    this.setProp("readonly", !!readonly);
  };
  proto3.getValue = function() {
    return this.state.value;
  };
  proto3.setValue = function(value) {
    this.setProps({ value });
  };
  function hasEvent(events, name) {
    for (let i = 0; i < events.length; i++) if (events[i].name === name) return true;
    return false;
  }
  __name(hasEvent, "hasEvent");
  VControl.meta = metaOf("VControl");
  registry.register(VControl);

  // layer3/src/defineControl.js
  var hasOwn7 = Object.prototype.hasOwnProperty;
  function functionProps(self2, meta) {
    const out = {};
    for (const key in meta.props) {
      if (!hasOwn7.call(meta.props, key) || meta.props[key].type !== "function") continue;
      const v = self2._fn && hasOwn7.call(self2._fn, key) ? self2._fn[key] : self2.props[key];
      if (typeof v === "function") out[key] = v;
    }
    return out;
  }
  __name(functionProps, "functionProps");
  function layer2Props(meta, state, fns, force) {
    const out = {};
    for (const key in meta.props) {
      if (hasOwn7.call(meta.props, key) && state[key] !== void 0) out[key] = state[key];
    }
    for (const key in fns) if (hasOwn7.call(fns, key)) out[key] = fns[key];
    for (const key in force) if (hasOwn7.call(force, key)) out[key] = force[key];
    return out;
  }
  __name(layer2Props, "layer2Props");
  function defineControl(spec) {
    const meta = spec.meta || metaOf(spec.name);
    const layer2 = meta.layer2;
    const valueProp = spec.valueProp || "value";
    const Parent = spec.parent || VControl;
    function Control(props) {
      Parent.call(this, props);
    }
    __name(Control, "Control");
    inherit(Control, Parent);
    const proto18 = Control.prototype;
    proto18.rootTag = function() {
      return "span";
    };
    proto18.rootAttrs = function() {
      return { class: "v-control" };
    };
    if (spec.tier === "S") {
      const events = spec.events || [];
      proto18.template = function(state) {
        return ui_default[layer2](layer2Props(meta, state, functionProps(this, meta), spec.force));
      };
      proto18.delegates = function() {
        const map = {};
        events.forEach(function(item, i) {
          map[item.action ? item.dom + " " + item.action : item.dom] = "_ev" + i;
        });
        return map;
      };
      events.forEach(function(item, i) {
        proto18["_ev" + i] = function(e) {
          const data = item.read ? item.read.call(this, e) : {};
          if (data === null) return;
          if (item.sync) for (let k = 0; k < item.sync.length; k++) this.state[item.sync[k]] = data[item.sync[k]];
          this.emit(item.event, e.event, data);
        };
      });
    } else {
      if (!spec.detached) proto18.template = function() {
        return this.slot("inner");
      };
      proto18.makeControls = function() {
        const self2 = this;
        const props = layer2Props(meta, this.state, functionProps(this, meta), spec.force);
        if (spec.lib && this.props.lib != null) props.lib = this.props.lib;
        const callbacks = spec.callbacks || {};
        Object.keys(callbacks).forEach(function(event) {
          props[callbacks[event]] = function(e) {
            self2.emit(event, e.event, e.data);
          };
        });
        const inner = ui_default[layer2](props);
        this._inner = spec.detached ? inner : this.add(inner, "inner");
      };
      if (spec.detached) {
        proto18.onDestroy = function() {
          if (this._inner) this._inner.destroy();
        };
      }
      proto18.applyProps = function(patch, fns) {
        this.setState(patch);
        if (this._inner) this._inner.setState(layer2Props(meta, patch, fns || {}, spec.force));
      };
      proto18.toJSON = function() {
        const json = VClass.prototype.toJSON.call(this);
        if (meta.value && this._inner && hasOwn7.call(meta.props, valueProp)) json.props[valueProp] = this._inner.getValue();
        return json;
      };
      const alias = spec.alias || {};
      (meta.methods || []).forEach(function(method) {
        const target2 = hasOwn7.call(alias, method.name) ? alias[method.name] : method.name;
        const setter = /^set([A-Z]\w*)$/.exec(method.name);
        const key = setter ? setter[1].charAt(0).toLowerCase() + setter[1].slice(1) : null;
        const mirrors = !!key && hasOwn7.call(meta.props, key);
        proto18[method.name] = function() {
          const args = arguments;
          const self2 = this;
          if (mirrors && args.length) this.state[key] = args[0];
          if (!this._inner) return this.ready.then(function() {
            return self2._inner[target2].apply(self2._inner, args);
          });
          return this._inner[target2].apply(this._inner, args);
        };
      });
    }
    if (meta.value) {
      if (spec.tier === "S") {
        proto18.getValue = function() {
          return this.state[valueProp];
        };
        proto18.setValue = function(value) {
          const patch = {};
          patch[valueProp] = value;
          this.setProps(patch);
        };
      } else {
        proto18.getValue = function() {
          return this._inner ? this._inner.getValue() : this.state[valueProp];
        };
        proto18.setValue = function(value) {
          this.state[valueProp] = value;
          if (this._inner) this._inner.setValue(value);
        };
      }
    }
    Control.meta = meta;
    if (spec.lib) Object.defineProperty(Control, "_takesLib", { value: true });
    registry.register(Control);
    return Control;
  }
  __name(defineControl, "defineControl");

  // layer3/src/containers/VBox.js
  var GAPS = ["none", "sm", "md", "lg"];
  var ALIGNS2 = ["stretch", "start", "center", "end"];
  var JUSTIFIES = ["start", "center", "end", "between"];
  function pick(owner, name, value, allowed) {
    if (value === void 0 || value === null || value === "") return null;
    if (allowed.indexOf(value) < 0) {
      badValue(owner, name, value, allowed);
      return null;
    }
    return value;
  }
  __name(pick, "pick");
  function VBox(props) {
    VClass.call(this, props);
  }
  __name(VBox, "VBox");
  inherit(VBox, VClass);
  VBox.direction = "column";
  VBox.prototype.place = function(ref) {
    return ref === "items" ? this.$node : VClass.prototype.place.call(this, ref);
  };
  VBox.prototype.rootAttrs = function(state) {
    return {
      class: "v-box",
      "data-direction": this.constructor.direction || "column",
      "data-gap": pick(this, "gap", state.gap, GAPS),
      "data-align": pick(this, "align", state.align, ALIGNS2),
      "data-justify": pick(this, "justify", state.justify, JUSTIFIES),
      "data-wrap": !!state.wrap,
      "data-fill": !!state.fill
    };
  };
  VBox.prototype.getProp = function(name) {
    return this.state[name];
  };
  VBox.prototype.setProps = function(patch) {
    this.setState(patch);
  };
  VBox.prototype.setProp = function(name, value) {
    const patch = {};
    patch[name] = value;
    this.setState(patch);
  };
  function VVBox(props) {
    VBox.call(this, props);
  }
  __name(VVBox, "VVBox");
  inherit(VVBox, VBox);
  VVBox.direction = "column";
  function VHBox(props) {
    VBox.call(this, props);
  }
  __name(VHBox, "VHBox");
  inherit(VHBox, VBox);
  VHBox.direction = "row";
  VBox.meta = metaOf("VBox");
  VVBox.meta = metaOf("VVBox");
  VHBox.meta = metaOf("VHBox");
  registry.register(VBox);
  registry.register(VVBox);
  registry.register(VHBox);

  // layer3/src/containers/VFrame.js
  function VFrame(props) {
    VClass.call(this, props);
  }
  __name(VFrame, "VFrame");
  inherit(VFrame, VClass);
  VFrame.prototype.rootAttrs = function(state) {
    return { class: "v-frame", "data-scroll": state.scroll === false ? null : "" };
  };
  VFrame.prototype.template = function(state) {
    const title = state.title ? vfunc_default.html`<div class="v-frame__title" data-ref="title">${state.title}</div>` : "";
    return vfunc_default.html`${title}${this.slot("body", "v-frame__body")}`;
  };
  VFrame.prototype.getProp = function(name) {
    return this.state[name];
  };
  VFrame.prototype.setProps = function(patch) {
    this.setState(patch);
  };
  VFrame.prototype.setProp = function(name, value) {
    const patch = {};
    patch[name] = value;
    this.setState(patch);
  };
  VFrame.meta = metaOf("VFrame");
  registry.register(VFrame);

  // layer3/src/_internal/messages.js
  function msg2(key, override, params) {
    if (override != null && override !== "") return override;
    return vfunc_default.t(key, params);
  }
  __name(msg2, "msg");

  // layer3/src/containers/VSplitter.js
  var STEP = 0.05;
  function VSplitter(props) {
    VClass.call(this, props);
  }
  __name(VSplitter, "VSplitter");
  inherit(VSplitter, VClass);
  var proto4 = VSplitter.prototype;
  proto4.onInit = function(props) {
    const p = props || {};
    const min = limit(p.min, 0.1, 0, 0.5);
    return {
      orientation: p.orientation === "vertical" ? "vertical" : "horizontal",
      min,
      ratio: limit(p.ratio, 0.5, min, 1 - min)
    };
  };
  proto4.makeLayout = function() {
    this.onUpdate();
  };
  proto4.onUpdate = function() {
    const first = this.refs.first;
    if (first) first.style.setProperty("flex-basis", percent(this.state.ratio));
  };
  proto4.rootAttrs = function(state) {
    return { class: "v-splitter", "data-orientation": state.orientation };
  };
  proto4.template = function(state) {
    const horizontal = state.orientation !== "vertical";
    return vfunc_default.html`${this.slot("first", "v-splitter__first")}<div class="v-splitter__bar" role="separator" tabindex="0" data-action="split" aria-orientation="${horizontal ? "vertical" : "horizontal"}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(state.ratio * 100)}" aria-label="${msg2("splitter.label", state.label)}"></div>${this.slot("second", "v-splitter__second")}`;
  };
  proto4.delegates = function() {
    return { "keydown split": "onKey", "pointerdown split": "onDown" };
  };
  proto4.setRatio = function(ratio) {
    const min = this.state.min;
    this.setState({ ratio: limit(ratio, 0.5, min, 1 - min) });
  };
  proto4.onKey = function(e) {
    const key = e.event.key;
    const horizontal = this.state.orientation !== "vertical";
    const rtl = isRtl(this.$node, horizontal);
    const less = horizontal ? rtl ? "ArrowRight" : "ArrowLeft" : "ArrowUp";
    const more = horizontal ? rtl ? "ArrowLeft" : "ArrowRight" : "ArrowDown";
    let next = null;
    if (key === less) next = this.state.ratio - STEP;
    else if (key === more) next = this.state.ratio + STEP;
    else if (key === "Home") next = 0;
    else if (key === "End") next = 1;
    if (next === null) return;
    e.event.preventDefault();
    this.setRatio(next);
  };
  proto4.onDown = function(e) {
    const self2 = this;
    const event = e.event;
    if (event.button !== void 0 && event.button !== 0) return;
    event.preventDefault();
    const horizontal = this.state.orientation !== "vertical";
    const rect = this.$node.getBoundingClientRect();
    const rtl = isRtl(this.$node, horizontal);
    const move = /* @__PURE__ */ __name(function(ev) {
      const size = horizontal ? rect.width : rect.height;
      if (!size) return;
      const from = horizontal ? rtl ? rect.right - ev.clientX : ev.clientX - rect.left : ev.clientY - rect.top;
      self2.setRatio(from / size);
    }, "move");
    const stops = [];
    const stop = /* @__PURE__ */ __name(function() {
      while (stops.length) stops.pop()();
    }, "stop");
    stops.push(this.listen(document, "pointermove", move));
    stops.push(this.listen(document, "pointerup", stop));
    stops.push(this.listen(document, "pointercancel", stop));
  };
  function isRtl(node2, horizontal) {
    return horizontal && typeof getComputedStyle === "function" && getComputedStyle(node2).direction === "rtl";
  }
  __name(isRtl, "isRtl");
  function limit(value, fallback, low, high) {
    const n = typeof value === "number" && value === value ? value : fallback;
    return Math.min(Math.max(n, low), high);
  }
  __name(limit, "limit");
  function percent(ratio) {
    return Math.round(ratio * 1e4) / 100 + "%";
  }
  __name(percent, "percent");
  VSplitter.meta = metaOf("VSplitter");
  registry.register(VSplitter);

  // layer3/src/containers/VContainer.js
  function VContainer(props) {
    VClass.call(this, props);
  }
  __name(VContainer, "VContainer");
  inherit(VContainer, VClass);
  var proto5 = VContainer.prototype;
  proto5.rootAttrs = function() {
    return { class: "v-container" };
  };
  proto5.template = function() {
    return this.slot("main", "v-container__main");
  };
  proto5.load = function(Form, props) {
    const Class = typeof Form === "string" ? registry.get(Form) : Form;
    if (typeof Class !== "function") {
      return new Promise(function(resolve, reject) {
        reject(new Error('VContainer.load: no class "' + String(Form) + '".'));
      });
    }
    this.clear();
    const form2 = new Class(props);
    this._form = form2;
    this.add(form2, "main");
    return form2.ready.then(function() {
      return form2;
    });
  };
  proto5._put = function(instance2) {
    this.clear();
    this._form = instance2;
    this.add(instance2, "main");
  };
  proto5.destroy = function() {
    this._form = null;
    VClass.prototype.destroy.call(this);
  };
  proto5.current = function() {
    return this._form || null;
  };
  proto5.clear = function() {
    if (this._form) {
      this.remove(this._form);
      this._form = null;
    }
  };
  VContainer.meta = metaOf("VContainer");
  registry.register(VContainer);

  // layer3/src/controls/VButton.js
  var VButton = defineControl({
    name: "VButton",
    tier: "S",
    events: [{ event: "click", dom: "click" }]
  });

  // layer3/src/controls/overlay.js
  var MODAL = { open: "onOpen", close: "onClose", action: "onAction" };
  var VModal = defineControl({ name: "VModal", tier: "P", detached: true, callbacks: MODAL });
  var VDrawer = defineControl({ name: "VDrawer", tier: "P", detached: true, callbacks: MODAL });
  var VConfirm = defineControl({ name: "VConfirm", tier: "P", detached: true });
  var VToast = defineControl({ name: "VToast", tier: "P", detached: true });
  VModal.open = function(Content, props, options) {
    const opts = options || {};
    const given = props || {};
    let result;
    let modal = null;
    const own = { finish: /* @__PURE__ */ __name(function(value) {
      result = value;
      if (modal) modal.close("finish");
    }, "finish") };
    for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) own[key] = given[key];
    own.finish = function(value) {
      result = value;
      if (modal) modal.close("finish");
    };
    const content = new Content(own);
    return content.ready.then(function() {
      modal = new VModal({ title: opts.title, size: opts.size || "md", dismissible: opts.dismissible, content: content.vfunc });
      return modal.mount(document.body);
    }).then(function() {
      return new Promise(function(resolve) {
        modal.on("close", function() {
          setTimeout(function() {
            content.destroy();
            modal.destroy();
          }, 0);
          resolve(result);
        });
        modal.open();
      });
    }, function(err) {
      content.destroy();
      throw err;
    });
  };
  var toast = null;
  var toastReady = null;
  VToast.notify = function(message, variant, options) {
    const opts = options || {};
    if (!toast) {
      toast = new VToast({ position: opts.position || "bottom-end", duration: opts.duration || 5e3 });
      toastReady = toast.mount(document.body);
    }
    return toastReady.then(function() {
      return toast.show({ message, variant: variant || "info" });
    });
  };
  var VDropdown = defineControl({ name: "VDropdown", tier: "P", callbacks: { select: "onSelect" } });
  var VPopover = defineControl({ name: "VPopover", tier: "P", callbacks: { open: "onOpen", close: "onClose" } });

  // layer3/src/containers/VToolbar.js
  var KEY = /^[A-Za-z][A-Za-z0-9_-]*$/;
  var ALIGNS3 = ["start", "center", "end"];
  function presetOf(name) {
    switch (name) {
      case "add":
        return { label: msg2("toolbar.add"), variant: "primary" };
      case "remove":
        return { label: msg2("toolbar.remove"), variant: "danger" };
      case "save":
        return { label: msg2("toolbar.save"), variant: "primary" };
      case "refresh":
        return { label: msg2("toolbar.refresh") };
      case "excelDownload":
        return { label: msg2("toolbar.excelDownload") };
      case "excelUpload":
        return { label: msg2("toolbar.excelUpload"), upload: true, accept: ".xlsx" };
      default:
        return {};
    }
  }
  __name(presetOf, "presetOf");
  function VToolbar(props) {
    VClass.call(this, props);
  }
  __name(VToolbar, "VToolbar");
  inherit(VToolbar, VClass);
  var proto6 = VToolbar.prototype;
  proto6.rootAttrs = function(state) {
    return { class: "v-toolbar", role: "group", "aria-label": state.label || null };
  };
  proto6.template = function() {
    const places = ALIGNS3.map((align) => this.slot(align, "v-toolbar__" + align));
    const files = (this.props.items || []).map((item) => {
      const preset = presetOf(item.preset);
      return item.upload || preset.upload ? ui_default.html`<input type="file" hidden tabindex="-1" data-action="v-toolbar-file" data-key="${item.key}" accept="${item.accept || preset.accept || ""}">` : "";
    });
    return ui_default.html`${places}${files}`;
  };
  proto6.delegates = function() {
    return { "change v-toolbar-file": "onFile" };
  };
  proto6.makeControls = function() {
    const items = this.props.items || [];
    for (let i = 0; i < items.length; i++) this._addItem(items[i]);
  };
  proto6._addItem = function(item) {
    if (!item || !KEY.test(item.key || "")) throw new TypeError('VToolbar: an item needs a key made of letters, digits, "_" and "-".');
    const self2 = this;
    const preset = presetOf(item.preset);
    const button = new VButton({
      label: item.label || preset.label || item.key,
      variant: item.variant || preset.variant,
      size: item.size,
      disabled: !!item.disabled
    });
    const entry = { item, button, upload: !!(item.upload || preset.upload), busy: false };
    (this._entries || (this._entries = [])).push(entry);
    button.on("click", function() {
      if (entry.upload) {
        const input = self2.$node.querySelector('input[data-key="' + item.key + '"]');
        if (input) input.click();
      } else {
        self2._run(entry);
      }
    });
    this.add(button, ALIGNS3.indexOf(item.align) >= 0 ? item.align : "start", { internal: true });
    if (item.hidden) button.$node.hidden = true;
  };
  function entryOf(bar, key) {
    const list4 = bar._entries || [];
    for (let i = 0; i < list4.length; i++) if (list4[i].item.key === key) return list4[i];
    return null;
  }
  __name(entryOf, "entryOf");
  proto6.onFile = function(e) {
    const input = e.event.target;
    const entry = entryOf(this, input.getAttribute("data-key"));
    const file = input.files && input.files[0];
    input.value = "";
    if (entry && file) this._run(entry, file);
  };
  proto6._run = function(entry, file) {
    if (entry.busy) return;
    const self2 = this;
    const item = entry.item;
    const held = typeof document !== "undefined" && entry.button.$node.contains(document.activeElement);
    const done = /* @__PURE__ */ __name(function() {
      entry.busy = false;
      if (self2._gone) return;
      entry.button.setProps({ loading: false });
      if (!held) return;
      entry.button.vfunc.refresh();
      const node2 = entry.button.$node.querySelector("button");
      if (node2 && (!document.activeElement || document.activeElement === document.body)) node2.focus();
    }, "done");
    const fail = /* @__PURE__ */ __name(function(err) {
      done();
      self2._fail(err);
    }, "fail");
    const act = /* @__PURE__ */ __name(function() {
      const result = item.onClick ? item.onClick.call(self2, file, item.key) : self2.onAction(item.key, file);
      if (result && typeof result.then === "function") {
        if (item.busy !== false) entry.button.setProps({ loading: true });
        result.then(done, fail);
      } else {
        done();
      }
    }, "act");
    entry.busy = true;
    try {
      if (!item.confirm) {
        act();
        return;
      }
      const dialog = new VConfirm({
        title: entry.button.getProp("label"),
        message: item.confirm === true ? msg2("toolbar.confirm") : item.confirm,
        variant: entry.button.getProp("variant") === "danger" ? "danger" : void 0
      });
      dialog.open().then(function(yes) {
        setTimeout(function() {
          dialog.destroy();
        }, 0);
        if (yes && !self2._gone) act();
        else done();
      }).then(null, fail);
    } catch (err) {
      fail(err);
    }
  };
  proto6.onAction = function() {
  };
  proto6.button = function(key) {
    const entry = entryOf(this, key);
    return entry ? entry.button : null;
  };
  proto6.setDisabled = function(key, disabled) {
    const entry = entryOf(this, key);
    if (entry) entry.button.setProps({ disabled: disabled !== false });
  };
  proto6.setHidden = function(key, hidden) {
    const entry = entryOf(this, key);
    if (entry) entry.button.$node.hidden = hidden !== false;
  };
  VToolbar.meta = metaOf("VToolbar");
  registry.register(VToolbar);

  // layer3/src/controls/VRating.js
  var VRating = defineControl({
    name: "VRating",
    tier: "P",
    callbacks: { change: "onChange" }
  });

  // layer3/src/controls/VFileInput.js
  var html49 = ui_default.html;
  function VFileInput(props) {
    VControl.call(this, props);
  }
  __name(VFileInput, "VFileInput");
  inherit(VFileInput, VControl);
  var proto7 = VFileInput.prototype;
  function sizeText(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return Math.round(n / 102.4) / 10 + " KB";
    return Math.round(n / 104857.6) / 10 + " MB";
  }
  __name(sizeText, "sizeText");
  function accepts(file, accept) {
    if (!accept) return true;
    const name = String(file.name || "").toLowerCase();
    const type = String(file.type || "").toLowerCase();
    const tokens = String(accept).toLowerCase().split(",");
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].trim();
      if (!token) continue;
      if (token.charAt(0) === "." ? name.slice(-token.length) === token : token.slice(-2) === "/*" ? type.indexOf(token.slice(0, -1)) === 0 : type === token) return true;
    }
    return false;
  }
  __name(accepts, "accepts");
  function same(a, b) {
    return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
  }
  __name(same, "same");
  proto7.rootAttrs = function(state) {
    return { class: "v-fileinput", "data-disabled": !!(state.disabled || state.readonly) };
  };
  proto7.template = function(state) {
    const self2 = this;
    const files = Array.isArray(state.value) ? state.value : [];
    const locked = !!(state.disabled || state.readonly);
    return ui_default.vsField({
      label: state.label,
      hint: state.hint,
      error: state.error || this._problem || "",
      required: !!state.required,
      control: /* @__PURE__ */ __name(function(a) {
        const button = ui_default.vsButton({
          id: a.id,
          ref: "open",
          action: "open",
          label: state.multiple ? msg2("fileInput.chooseMany", state.buttonLabel) : msg2("fileInput.choose", state.buttonLabel),
          disabled: locked,
          describedBy: a.describedBy
        });
        const accept = state.accept ? html49` accept="${state.accept}"` : "";
        const multiple = state.multiple ? html49` multiple` : "";
        const name = state.name ? html49` name="${state.name}"` : "";
        const empty = files.length ? "" : html49`<span class="v-fileinput__empty">${msg2("fileInput.empty", state.emptyText)}</span>`;
        const list4 = files.length ? html49`<ul class="v-fileinput__list">${files.map(function(file, i) {
          const remove = locked ? "" : html49`<button type="button" class="v-fileinput__remove" data-action="remove" data-index="${i}" aria-label="${msg2("fileInput.remove", null, { name: file.name })}">&times;</button>`;
          return html49`<li class="v-fileinput__item"><span class="v-fileinput__name">${file.name}</span><span class="v-fileinput__size">${sizeText(file.size)}</span>${remove}</li>`;
        })}</ul>` : "";
        return html49`<div class="v-fileinput__zone" data-action="zone">${button}${empty}<input type="file" hidden data-ref="native" data-action="pick" tabindex="-1"${accept}${multiple}${name}></div>${list4}`;
      }, "control")
    });
  };
  proto7.delegates = function() {
    return {
      "click open": "_open",
      "change pick": "_pick",
      "click remove": "_remove",
      "dragover zone": "_dragover",
      "dragleave zone": "_dragleave",
      "drop zone": "_drop"
    };
  };
  proto7._locked = function() {
    return !!(this.state.disabled || this.state.readonly);
  };
  proto7.open = function() {
    if (!this._locked() && this.refs.native) this.refs.native.click();
  };
  proto7.clear = function() {
    if (this._locked() || !(this.state.value || []).length) return;
    this._problem = "";
    this.setState({ value: [] });
    this.emit("change", null, { files: [] });
  };
  proto7.focus = function() {
    if (this.refs.open) this.refs.open.focus();
  };
  proto7.setValue = function(value) {
    this._problem = "";
    this.setState({ value: Array.isArray(value) ? value.slice() : value ? [value] : [] });
  };
  proto7._open = function() {
    this.open();
  };
  proto7._pick = function(e) {
    const input = e.event.target;
    this._take(Array.prototype.slice.call(input.files || []));
    input.value = "";
  };
  proto7._remove = function(e) {
    if (this._locked()) return;
    const list4 = (this.state.value || []).slice();
    const at = Number(e.event.target.closest('[data-action="remove"]').getAttribute("data-index"));
    if (!(at >= 0 && at < list4.length)) return;
    const gone = list4.splice(at, 1)[0];
    this._problem = "";
    this.setState({ value: list4 });
    this.emit("remove", e.event, { file: gone });
    this.emit("change", e.event, { files: list4 });
  };
  proto7._dragover = function(e) {
    if (this._locked()) return;
    e.event.preventDefault();
    this.$node.setAttribute("data-dragging", "");
  };
  proto7._dragleave = function() {
    this.$node.removeAttribute("data-dragging");
  };
  proto7._drop = function(e) {
    e.event.preventDefault();
    this.$node.removeAttribute("data-dragging");
    if (this._locked()) return;
    const dropped = e.event.dataTransfer && e.event.dataTransfer.files;
    this._take(Array.prototype.slice.call(dropped || []));
  };
  proto7._take = function(incoming) {
    const state = this.state;
    const multiple = !!state.multiple;
    const max = multiple ? state.maxFiles > 0 ? state.maxFiles : Infinity : 1;
    let next = multiple ? (state.value || []).slice() : [];
    const before = (state.value || []).slice();
    let problem = "";
    const self2 = this;
    incoming.forEach(function(file) {
      let reason = null;
      if (!accepts(file, state.accept)) reason = "type";
      else if (state.maxSize > 0 && file.size > state.maxSize) reason = "size";
      else if (next.some(function(taken) {
        return same(taken, file);
      })) return;
      else if (next.length >= max) reason = "count";
      if (reason) {
        const params = { name: file.name, max: reason === "size" ? sizeText(state.maxSize) : max };
        const text = reason === "type" ? msg2("fileInput.type", null, params) : reason === "size" ? msg2("fileInput.size", null, params) : msg2("fileInput.count", null, params);
        problem = problem || text;
        self2.emit("reject", null, { file, reason, message: text });
      } else {
        next.push(file);
      }
    });
    this._problem = problem;
    const changed = next.length !== before.length || next.some(function(file, i) {
      return file !== before[i];
    });
    this.setState({ value: next });
    if (changed) this.emit("change", null, { files: next });
  };
  VFileInput.meta = metaOf("VFileInput");
  registry.register(VFileInput);

  // layer3/src/controls/input.js
  var target = /* @__PURE__ */ __name((e) => e.event.target, "target");
  var textValue2 = /* @__PURE__ */ __name((e) => ({ value: target(e).value }), "textValue");
  var checkedValue = /* @__PURE__ */ __name((e) => ({ checked: !!target(e).checked, value: target(e).value }), "checkedValue");
  var NATIVE_TEXT = [
    { event: "input", dom: "input", read: textValue2, sync: ["value"] },
    { event: "change", dom: "change", read: textValue2, sync: ["value"] }
  ];
  var VField = defineControl({ name: "VField", tier: "S" });
  var VInput = defineControl({ name: "VInput", tier: "S", events: NATIVE_TEXT });
  var VTextarea = defineControl({ name: "VTextarea", tier: "S", events: NATIVE_TEXT });
  var VSelect = defineControl({
    name: "VSelect",
    tier: "S",
    events: [{
      event: "change",
      dom: "change",
      sync: ["value"],
      read(e) {
        const select = target(e);
        if (!select.multiple) return { value: select.value };
        return { value: Array.prototype.filter.call(select.options, (o) => o.selected).map((o) => o.value) };
      }
    }]
  });
  var VCheckbox = defineControl({
    name: "VCheckbox",
    tier: "S",
    valueProp: "checked",
    events: [{ event: "change", dom: "change", read: checkedValue, sync: ["checked"] }]
  });
  var VRadioGroup = defineControl({
    name: "VRadioGroup",
    tier: "S",
    events: [{ event: "change", dom: "change", read: /* @__PURE__ */ __name((e) => target(e).type === "radio" ? { value: target(e).value } : null, "read"), sync: ["value"] }]
  });
  var VSwitch = defineControl({
    name: "VSwitch",
    tier: "S",
    valueProp: "checked",
    events: [{ event: "change", dom: "change", read: checkedValue, sync: ["checked"] }]
  });
  var VSlider = defineControl({
    name: "VSlider",
    tier: "S",
    events: [
      { event: "input", dom: "input", read: /* @__PURE__ */ __name((e) => ({ value: Number(target(e).value) }), "read"), sync: ["value"] },
      { event: "change", dom: "change", read: /* @__PURE__ */ __name((e) => ({ value: Number(target(e).value) }), "read"), sync: ["value"] }
    ]
  });
  var VProgress = defineControl({ name: "VProgress", tier: "S" });
  var VNumberInput = defineControl({ name: "VNumberInput", tier: "P", callbacks: { change: "onChange" } });
  var VSearchInput = defineControl({ name: "VSearchInput", tier: "P", callbacks: { search: "onSearch", clear: "onClear" } });
  var VPasswordInput = defineControl({ name: "VPasswordInput", tier: "P", callbacks: { input: "onInput", change: "onChange", toggle: "onToggle" } });
  var VChipsInput = defineControl({ name: "VChipsInput", tier: "P", callbacks: { change: "onChange" }, alias: { addChip: "add", removeChip: "remove" } });
  var VSelectButton = defineControl({ name: "VSelectButton", tier: "P", callbacks: { change: "onChange" } });
  var VMaskedInput = defineControl({ name: "VMaskedInput", tier: "P", callbacks: { input: "onInput", change: "onChange" } });
  var VDatePicker = defineControl({ name: "VDatePicker", tier: "P", callbacks: { change: "onChange" } });
  var VTimePicker = defineControl({ name: "VTimePicker", tier: "P", callbacks: { change: "onChange" } });
  var VDateRangePicker = defineControl({ name: "VDateRangePicker", tier: "P", callbacks: { change: "onChange" } });

  // layer3/src/controls/display.js
  var none = /* @__PURE__ */ __name(() => ({}), "none");
  function actionOf(e) {
    const origin = e.event.target;
    const el2 = origin && origin.closest ? origin.closest("[data-action]") : null;
    return el2 && e.sender.$node.contains(el2) ? el2 : null;
  }
  __name(actionOf, "actionOf");
  var VButtonGroup = defineControl({
    name: "VButtonGroup",
    tier: "S",
    events: [{
      event: "click",
      dom: "click",
      read(e) {
        const el2 = actionOf(e);
        return el2 ? { action: el2.getAttribute("data-action") } : null;
      }
    }]
  });
  var VBadge = defineControl({ name: "VBadge", tier: "S" });
  var VTag = defineControl({
    name: "VTag",
    tier: "S",
    events: [{ event: "remove", dom: "click", action: "remove", read: /* @__PURE__ */ __name((e) => ({ value: e.target.getAttribute("data-value") }), "read") }]
  });
  var VAvatar = defineControl({ name: "VAvatar", tier: "S" });
  var VAlert = defineControl({
    name: "VAlert",
    tier: "S",
    events: [{ event: "dismiss", dom: "click", action: "dismiss", read: none }]
  });
  var VCard = defineControl({ name: "VCard", tier: "S" });
  var VDescriptions = defineControl({ name: "VDescriptions", tier: "S" });
  var VStatCard = defineControl({ name: "VStatCard", tier: "S" });
  var VTimeline = defineControl({ name: "VTimeline", tier: "S" });
  var VEmptyState = defineControl({ name: "VEmptyState", tier: "S" });
  var VSkeleton = defineControl({ name: "VSkeleton", tier: "S" });
  var VSpinner = defineControl({ name: "VSpinner", tier: "S" });
  var VTooltip = defineControl({ name: "VTooltip", tier: "S" });
  var VListView = defineControl({ name: "VListView", tier: "P", valueProp: "selected", callbacks: { select: "onSelect" } });
  var VCarousel = defineControl({ name: "VCarousel", tier: "P", valueProp: "index", callbacks: { change: "onChange" } });
  var VTable = defineControl({
    name: "VTable",
    tier: "S",
    force: { rowAction: "row" },
    events: [
      { event: "sort", dom: "click", action: "sort", read: /* @__PURE__ */ __name((e) => ({ key: e.target.getAttribute("data-value") }), "read") },
      { event: "rowClick", dom: "click", action: "row", read: /* @__PURE__ */ __name((e) => ({ key: e.target.getAttribute("data-value") }), "read") }
    ]
  });
  var VSparkline = defineControl({ name: "VSparkline", tier: "S" });

  // layer3/src/controls/navigation.js
  var VBreadcrumb = defineControl({ name: "VBreadcrumb", tier: "S" });
  var VPagination = defineControl({ name: "VPagination", tier: "P", valueProp: "page", callbacks: { change: "onChange" } });
  var VTabs = defineControl({ name: "VTabs", tier: "P", valueProp: "active", callbacks: { change: "onChange" } });
  var VAccordion = defineControl({ name: "VAccordion", tier: "P", valueProp: "open", callbacks: { toggle: "onToggle" } });
  var VStepper = defineControl({ name: "VStepper", tier: "P", valueProp: "active", callbacks: { change: "onChange" } });
  var VSplitButton = defineControl({ name: "VSplitButton", tier: "P", callbacks: { click: "onClick", select: "onSelect" } });

  // layer3/src/tabs/VTabBar.js
  var BAR = { name: "VTabBar", tier: "P", valueProp: "active", callbacks: { change: "onChange" }, force: { panels: false } };
  var VTabBar = defineControl(BAR);
  var VHTabBar = defineControl({
    name: "VHTabBar",
    parent: VTabBar,
    tier: "P",
    valueProp: "active",
    callbacks: { change: "onChange" },
    force: { panels: false, orientation: "horizontal" }
  });
  var VVTabBar = defineControl({
    name: "VVTabBar",
    parent: VTabBar,
    tier: "P",
    valueProp: "active",
    callbacks: { change: "onChange" },
    force: { panels: false, orientation: "vertical" }
  });

  // layer3/src/tabs/VTab.js
  var hasOwn8 = Object.prototype.hasOwnProperty;
  var counter2 = 0;
  function pickActive(tabs, wanted) {
    let first = null;
    for (let i = 0; i < tabs.length; i++) {
      if (tabs[i].disabled) continue;
      if (first === null) first = tabs[i].id;
      if (wanted !== void 0 && wanted !== null && String(tabs[i].id) === String(wanted)) return tabs[i].id;
    }
    return first;
  }
  __name(pickActive, "pickActive");
  function barTabs(tabs) {
    return tabs.map(function(tab) {
      return { id: tab.id, label: tab.label, disabled: !!tab.disabled };
    });
  }
  __name(barTabs, "barTabs");
  function VTab(props) {
    VVBox.call(this, props);
  }
  __name(VTab, "VTab");
  inherit(VTab, VVBox);
  VTab.TabBar = VHTabBar;
  var proto8 = VTab.prototype;
  proto8.onInit = function(props) {
    const tabs = props && props.tabs || [];
    return { tabs, active: pickActive(tabs, props && props.active) };
  };
  proto8.rootAttrs = function(state) {
    const attrs2 = VBox.prototype.rootAttrs.call(this, state);
    attrs2.class = "v-box v-tab";
    return attrs2;
  };
  proto8.ensure = function() {
    if (this._bar) return;
    const self2 = this;
    counter2 += 1;
    this._base = "v-tab-" + counter2;
    this._panels = {};
    const Bar = this.constructor.TabBar;
    this._barTabs = this.state.tabs;
    this._bar = new Bar({ id: this._base, tabs: barTabs(this.state.tabs), active: this.state.active, label: this.state.label });
    this._bar.on("change", function(e) {
      self2._show(e.data.id);
    });
    this.add(this._bar, null, { internal: true });
    this._sync();
  };
  proto8.makeControls = function() {
    this.ensure();
  };
  proto8.onUpdate = function() {
    if (this._bar) this._sync();
  };
  proto8._sync = function() {
    const tabs = this.state.tabs || [];
    const active = this.state.active;
    const seen = {};
    for (let i = 0; i < tabs.length; i++) {
      const id = String(tabs[i].id);
      seen[id] = true;
      let panel = this._panels[id];
      if (!panel) {
        panel = document.createElement("div");
        panel.className = "v-tab__panel";
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("tabindex", "0");
        this.$node.appendChild(panel);
        this._panels[id] = panel;
      }
      panel.id = this._base + "-panel-" + i;
      panel.setAttribute("aria-labelledby", this._base + "-tab-" + i);
      if (id === String(active)) panel.removeAttribute("hidden");
      else panel.setAttribute("hidden", "");
    }
    for (const id in this._panels) {
      if (!hasOwn8.call(this._panels, id) || seen[id]) continue;
      this._kids.slice().forEach(function(kid) {
        if (kid.ref === id) this.remove(kid.child);
      }, this);
      if (this._panels[id].parentNode) this._panels[id].parentNode.removeChild(this._panels[id]);
      delete this._panels[id];
    }
    if (this._barTabs !== this.state.tabs) {
      this._barTabs = this.state.tabs;
      this._bar.setProps({ tabs: barTabs(tabs) });
    }
    if (this._bar.getValue() !== active) this._bar.setValue(active);
  };
  proto8.place = function(ref) {
    this.ensure();
    return hasOwn8.call(this._panels, ref) ? this._panels[ref] : VBox.prototype.place.call(this, ref);
  };
  proto8._show = function(id) {
    const tabs = this.state.tabs || [];
    for (let i = 0; i < tabs.length; i++) {
      if (String(tabs[i].id) !== String(id)) continue;
      if (tabs[i].disabled || String(this.state.active) === String(id)) return;
      this.setState({ active: tabs[i].id });
      this.onSelect(tabs[i].id, i);
      return;
    }
  };
  proto8.select = function(id) {
    this._show(id);
  };
  proto8.onSelect = function() {
  };
  proto8.getValue = function() {
    return this.state.active;
  };
  function VSideTab(props) {
    VTab.call(this, props);
  }
  __name(VSideTab, "VSideTab");
  inherit(VSideTab, VTab);
  VSideTab.direction = "row";
  VSideTab.TabBar = VVTabBar;
  VTab.meta = metaOf("VTab");
  VSideTab.meta = metaOf("VSideTab");
  registry.register(VTab);
  registry.register(VSideTab);

  // layer3/src/templates/VLayoutForm.js
  var AREAS = [
    "title",
    "search",
    "bodyInfo",
    "bodyInfoButtons",
    "body",
    "bodyButtons",
    "body2Info",
    "body2InfoButtons",
    "body2",
    "body2Buttons",
    "globalButtons",
    "footer"
  ];
  function kebab(name) {
    return name.replace(/([A-Z])/g, "-$1").toLowerCase();
  }
  __name(kebab, "kebab");
  function hookName(area) {
    return "get" + area.charAt(0).toUpperCase() + area.slice(1) + "Layout";
  }
  __name(hookName, "hookName");
  function VLayoutForm(props) {
    VClass.call(this, props);
  }
  __name(VLayoutForm, "VLayoutForm");
  inherit(VLayoutForm, VClass);
  VLayoutForm.areas = AREAS;
  var proto9 = VLayoutForm.prototype;
  proto9.rootAttrs = function() {
    return { class: "v-layout-form" };
  };
  proto9.area = function(area) {
    return this.constructor.areas.indexOf(area) >= 0 ? this.slot(area, "v-layout-form__area v-layout-form__" + kebab(area)) : "";
  };
  proto9.template = function(state) {
    const has = /* @__PURE__ */ __name((area) => this.constructor.areas.indexOf(area) >= 0, "has");
    if (this.makeLayout !== VLayoutForm.prototype.makeLayout) layoutOverridden(this);
    const heading2 = state.title ? vfunc_default.html`<h2 class="v-layout-form__heading">${state.title}</h2>` : "";
    const info = /* @__PURE__ */ __name((left, right) => has(left) || has(right) ? vfunc_default.html`<div class="v-layout-form__info">${this.area(left)}${this.area(right)}</div>` : "", "info");
    const main = has("body") ? vfunc_default.html`<div class="v-layout-form__section">${info("bodyInfo", "bodyInfoButtons")}${this.area("body")}${this.area("bodyButtons")}</div>` : info("bodyInfo", "bodyInfoButtons");
    const second = has("body2") ? vfunc_default.html`<div class="v-layout-form__section">${info("body2Info", "body2InfoButtons")}${this.area("body2")}${this.area("body2Buttons")}</div>` : "";
    const bodies = second ? vfunc_default.html`<div class="v-layout-form__split">${main}${second}</div>` : main;
    return vfunc_default.html`${heading2}${this.area("title")}${this.area("search")}${bodies}${this.area("kpi")}${this.area("cards")}${this.area("tabs")}${this.area("sections")}${this.area("globalButtons")}${this.area("footer")}`;
  };
  proto9.makeLayout = function() {
    const areas = this.constructor.areas;
    for (let i = 0; i < areas.length; i++) {
      const hook = this[hookName(areas[i])];
      const child = typeof hook === "function" ? hook.call(this) : null;
      if (child) this.add(child, areas[i]);
    }
  };
  [].concat(AREAS, ["kpi", "cards", "tabs", "sections"]).forEach(function(area) {
    proto9[hookName(area)] = function() {
      return null;
    };
  });
  function VSingleBodyForm(props) {
    VLayoutForm.call(this, props);
  }
  __name(VSingleBodyForm, "VSingleBodyForm");
  inherit(VSingleBodyForm, VLayoutForm);
  VSingleBodyForm.areas = ["title", "bodyInfo", "bodyInfoButtons", "body", "bodyButtons", "globalButtons", "footer"];
  VLayoutForm.meta = metaOf("VLayoutForm");
  VSingleBodyForm.meta = metaOf("VSingleBodyForm");
  registry.register(VLayoutForm);
  registry.register(VSingleBodyForm);

  // layer3/src/templates/VSearchBodyForm.js
  function VSearchBodyForm(props) {
    VSingleBodyForm.call(this, props);
  }
  __name(VSearchBodyForm, "VSearchBodyForm");
  inherit(VSearchBodyForm, VSingleBodyForm);
  VSearchBodyForm.areas = ["title", "search", "bodyInfo", "bodyInfoButtons", "body", "bodyButtons", "globalButtons", "footer"];
  var proto10 = VSearchBodyForm.prototype;
  proto10.delegates = function() {
    return { keydown: "onKey" };
  };
  proto10.getSearchFields = function() {
    return null;
  };
  proto10.getSearchLayout = function() {
    const self2 = this;
    const bar = new VHBox({ gap: "sm", align: "center", wrap: true });
    const fields = this.getSearchFields();
    if (!fields && this.constructor.searchOptional) return null;
    if (fields) bar.add(fields);
    this._searchButton = new VButton({ label: msg2("layoutForm.search"), variant: "primary" });
    const reset = new VButton({ label: msg2("layoutForm.reset") });
    this._searchButton.on("click", function() {
      self2.search();
    });
    reset.on("click", function() {
      self2.onReset();
    });
    bar.add(this._searchButton);
    bar.add(reset);
    return bar;
  };
  proto10.search = function() {
    const self2 = this;
    const button = this._searchButton;
    const seq = this._searchSeq = (this._searchSeq || 0) + 1;
    const done = /* @__PURE__ */ __name(function() {
      if (button && seq === self2._searchSeq) button.setProps({ loading: false });
    }, "done");
    if (button) button.setProps({ loading: true });
    return new Promise(function(resolve) {
      resolve(self2.onSearch());
    }).then(done, function(err) {
      done();
      self2._fail(err);
    });
  };
  proto10.onSearch = function() {
    return this.refreshControls();
  };
  proto10.onReset = function() {
  };
  proto10.onKey = function(e) {
    const target2 = e.event.target;
    if (e.event.key !== "Enter" || !target2 || target2.tagName !== "INPUT") return;
    if (!this.refs.search || !this.refs.search.contains(target2)) return;
    e.event.preventDefault();
    this.search();
  };
  function VMultiBodyForm(props) {
    VSearchBodyForm.call(this, props);
  }
  __name(VMultiBodyForm, "VMultiBodyForm");
  inherit(VMultiBodyForm, VSearchBodyForm);
  VMultiBodyForm.areas = [
    "title",
    "search",
    "bodyInfo",
    "bodyInfoButtons",
    "body",
    "bodyButtons",
    "body2Info",
    "body2InfoButtons",
    "body2",
    "body2Buttons",
    "globalButtons",
    "footer"
  ];
  VMultiBodyForm.prototype.rootAttrs = function(state) {
    return { class: "v-layout-form", "data-split": state.split === "vertical" ? "vertical" : "horizontal" };
  };
  VMultiBodyForm.prototype.masterSelected = function(item) {
    this.master = item;
    return this.onMasterSelect(item);
  };
  VMultiBodyForm.prototype.onMasterSelect = function() {
  };
  VSearchBodyForm.meta = metaOf("VSearchBodyForm");
  VMultiBodyForm.meta = metaOf("VMultiBodyForm");
  registry.register(VSearchBodyForm);
  registry.register(VMultiBodyForm);

  // layer3/src/templates/VDashboardForm.js
  var COLUMNS = [1, 2, 3, 4];
  function VDashboardForm(props) {
    VLayoutForm.call(this, props);
  }
  __name(VDashboardForm, "VDashboardForm");
  inherit(VDashboardForm, VLayoutForm);
  VDashboardForm.areas = ["title", "kpi", "cards", "footer"];
  VDashboardForm.prototype.rootAttrs = function(state) {
    return { class: "v-layout-form", "data-columns": COLUMNS.indexOf(state.columns) >= 0 ? state.columns : null };
  };
  var proto11 = VDashboardForm.prototype;
  proto11.getKpiCards = function() {
    return [];
  };
  proto11.getWidgets = function() {
    return [];
  };
  proto11.refreshControls = function() {
    return this.refreshDashboard();
  };
  proto11.refreshDashboard = function() {
    const self2 = this;
    const seq = this._dashSeq = (this._dashSeq || 0) + 1;
    return Promise.all([this.getKpiCards(), this.getWidgets()]).then(function(both) {
      if (self2._gone || seq !== self2._dashSeq) return;
      drawDashboard(self2, both[0] || [], both[1] || []);
    });
  };
  function drawDashboard(form2, figures, widgets) {
    const made = form2._drawn || [];
    for (let i = 0; i < made.length; i++) form2.remove(made[i]);
    form2._drawn = [];
    for (let j = 0; j < figures.length; j++) form2._drawn.push(form2.add(new VStatCard(figures[j]), "kpi"));
    const columns = COLUMNS.indexOf(form2.state.columns) >= 0 ? form2.state.columns : 3;
    const bodies = [];
    for (let k = 0; k < widgets.length; k++) {
      const widget = widgets[k];
      const box = new VFrame({ title: widget.title });
      form2._drawn.push(form2.add(box, "cards"));
      const span = Math.min(Number(widget.span) || 1, columns);
      if (span > 1) box.$node.setAttribute("data-span", String(span));
      if (widget.body) {
        box.add(widget.body, "body", { keep: true });
        bodies.push(widget.body);
      }
    }
    destroyBodies(form2._bodies, bodies);
    form2._bodies = bodies;
  }
  __name(drawDashboard, "drawDashboard");
  function destroyBodies(list4, keep) {
    for (let i = 0; i < (list4 || []).length; i++) {
      if (keep.indexOf(list4[i]) < 0 && typeof list4[i].destroy === "function") list4[i].destroy();
    }
  }
  __name(destroyBodies, "destroyBodies");
  proto11.destroy = function() {
    destroyBodies(this._bodies, []);
    this._bodies = [];
    VLayoutForm.prototype.destroy.call(this);
  };
  VDashboardForm.meta = metaOf("VDashboardForm");
  registry.register(VDashboardForm);

  // layer3/src/templates/VTabFrameForm.js
  function VTabFrameForm(props) {
    VLayoutForm.call(this, props);
  }
  __name(VTabFrameForm, "VTabFrameForm");
  inherit(VTabFrameForm, VLayoutForm);
  VTabFrameForm.areas = ["title", "bodyInfo", "bodyInfoButtons", "tabs", "globalButtons", "footer"];
  VTabFrameForm.Tab = VTab;
  var proto12 = VTabFrameForm.prototype;
  var hasOwn9 = Object.prototype.hasOwnProperty;
  proto12.getTabPanels = function() {
    return this.state.tabs || [];
  };
  proto12.getTabContent = function() {
    return null;
  };
  proto12._fillTab = function(id) {
    if (id === void 0 || id === null) return;
    const key = String(id);
    const made = this._made || (this._made = {});
    if (hasOwn9.call(made, key)) return;
    const content = this.getTabContent(id);
    if (!content) return;
    made[key] = content;
    this.add(content, key);
  };
  proto12.refreshTab = function(id) {
    this.ensureTab();
    const target2 = id === void 0 ? this._tab.getValue() : id;
    const key = String(target2);
    if (this._made && hasOwn9.call(this._made, key)) {
      this.remove(this._made[key]);
      delete this._made[key];
    }
    if (String(this._tab.getValue()) === key) this._fillTab(target2);
  };
  proto12.ensureTab = function() {
    if (this._tab) return;
    const self2 = this;
    const Tab = this.constructor.Tab;
    this._tab = new Tab({ tabs: this.getTabPanels() || [], active: this.state.active, label: this.state.label, gap: "none" });
    this._tab.onSelect = function(id, index) {
      self2._fillTab(id);
      self2.onTabSelect(id, index);
    };
    this.add(this._tab, "tabs");
  };
  proto12.getTabsLayout = function() {
    this.ensureTab();
    this._fillTab(this._tab.getValue());
    return null;
  };
  proto12.place = function(ref) {
    const own = VLayoutForm.prototype.place.call(this, ref);
    if (own) return own;
    this.ensureTab();
    return this._tab.place(ref);
  };
  proto12.select = function(id) {
    this.ensureTab();
    this._tab.select(id);
  };
  proto12.onTabSelect = function() {
  };
  VTabFrameForm.meta = metaOf("VTabFrameForm");
  registry.register(VTabFrameForm);

  // layer3/src/templates/VSectionForm.js
  var ID = /^[A-Za-z][A-Za-z0-9_-]*$/;
  var BUTTONS = ":buttons";
  var headings = 0;
  function VSectionForm(props) {
    VLayoutForm.call(this, props);
  }
  __name(VSectionForm, "VSectionForm");
  inherit(VSectionForm, VLayoutForm);
  VSectionForm.areas = ["title", "sections", "globalButtons", "footer"];
  var proto13 = VSectionForm.prototype;
  proto13.rootAttrs = function() {
    return { class: "v-layout-form v-section-form" };
  };
  proto13.getSections = function() {
    return [];
  };
  proto13.getSectionsLayout = function() {
    const specs = this.getSections() || [];
    for (let i = 0; i < specs.length; i++) this.addSection(specs[i]);
    return null;
  };
  proto13.refreshControls = function() {
    this.reload();
  };
  function entryOf2(form2, id) {
    const list4 = form2._sections || [];
    for (let i = 0; i < list4.length; i++) if (list4[i].id === id) return list4[i];
    return null;
  }
  __name(entryOf2, "entryOf");
  proto13.place = function(ref) {
    const name = String(ref);
    const buttons = name.slice(-BUTTONS.length) === BUTTONS;
    const entry = entryOf2(this, buttons ? name.slice(0, -BUTTONS.length) : name);
    if (entry) return buttons ? entry.buttonsNode : entry.bodyNode;
    return VLayoutForm.prototype.place.call(this, ref);
  };
  function frameOf(form2, id, title) {
    const headingId = "v-section-" + ++headings;
    const frame = ui_default.vfunc({
      tag: "section",
      state: { title, status: "idle" },
      render: /* @__PURE__ */ __name(function(s) {
        const busy = s.status === "loading" ? ui_default.html`<div class="v-section-form__status">${ui_default.vsSpinner({ label: msg2("sectionForm.loading") })}</div>` : "";
        const failed = s.status === "error" ? ui_default.html`<div class="v-section-form__error" role="alert"><span>${msg2("sectionForm.error")}</span>${ui_default.vsButton({ label: msg2("sectionForm.retry"), action: "v-section-retry", size: "sm" })}</div>` : "";
        return ui_default.html`<div class="v-section-form__head"><h3 class="v-section-form__title" id="${headingId}">${s.title}</h3><div class="v-section-form__buttons" data-ref="sectionButtons" data-vf-keep="sectionButtons"></div></div>${busy}${failed}<div class="v-section-form__body" data-ref="sectionBody" data-vf-keep="sectionBody"></div>`;
      }, "render"),
      delegates: [{ selector: '[data-action="v-section-retry"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function() {
        form2.reload(id);
      }, "onEvent") }]
    });
    const node2 = frame.$node;
    node2.setAttribute("class", "v-section-form__section");
    node2.setAttribute("data-section", id);
    node2.setAttribute("aria-labelledby", headingId);
    return frame;
  }
  __name(frameOf, "frameOf");
  proto13.addSection = function(spec) {
    if (this._gone) return;
    const id = spec && spec.id;
    if (typeof id !== "string" || !ID.test(id)) throw new TypeError('addSection: a section needs an id made of letters, digits, "_" and "-".');
    if (entryOf2(this, id) || this.constructor.areas.indexOf(id) >= 0) throw new TypeError('addSection: the id "' + id + '" is already used.');
    const frame = frameOf(this, id, spec.title || "");
    const entry = { id, spec, frame, seq: 0, bodyNode: frame.refs.sectionBody, buttonsNode: frame.refs.sectionButtons };
    (this._sections || (this._sections = [])).push(entry);
    this.add(frame, "sections", { internal: true });
    if (spec.buttons) this.add(spec.buttons, id + BUTTONS, { internal: true });
    if (spec.body) this.add(spec.body, id);
    if (spec.visible === false) frame.$node.hidden = true;
    if (this._started) this.reload(id);
  };
  proto13.removeSection = function(id) {
    const entry = entryOf2(this, id);
    if (!entry) return false;
    entry.seq += 1;
    if (entry.spec.buttons) this.remove(entry.spec.buttons);
    if (entry.spec.body) this.remove(entry.spec.body);
    this.remove(entry.frame);
    this._sections.splice(this._sections.indexOf(entry), 1);
    return true;
  };
  proto13.section = function(id) {
    const entry = entryOf2(this, id);
    return entry ? entry.spec.body || null : null;
  };
  proto13.showSection = function(id, visible) {
    const entry = entryOf2(this, id);
    if (entry) entry.frame.$node.hidden = visible === false;
  };
  proto13.scrollToSection = function(id) {
    const entry = entryOf2(this, id);
    if (entry) entry.frame.$node.scrollIntoView();
  };
  function loadSection(form2, entry) {
    const spec = entry.spec;
    if (typeof spec.load !== "function") return Promise.resolve();
    const seq = ++entry.seq;
    const latest = /* @__PURE__ */ __name(function() {
      return !form2._gone && seq === entry.seq;
    }, "latest");
    const mark = /* @__PURE__ */ __name(function(status) {
      entry.frame.setState({ status });
      if (status === "loading") entry.frame.$node.setAttribute("aria-busy", "true");
      else entry.frame.$node.removeAttribute("aria-busy");
    }, "mark");
    mark("loading");
    return new Promise(function(resolve) {
      resolve(spec.load.call(form2, spec.body, form2));
    }).then(function(data) {
      if (!latest()) return;
      if (typeof spec.show === "function" && data !== void 0) spec.show.call(form2, spec.body, data);
      mark("idle");
    }).then(null, function(err) {
      if (!latest()) return;
      mark("error");
      form2.onSectionError(entry.id, err);
    });
  }
  __name(loadSection, "loadSection");
  proto13.reload = function(id) {
    this._started = true;
    const list4 = this._sections || [];
    const jobs = [];
    for (let i = 0; i < list4.length; i++) {
      if (id === void 0 || list4[i].id === id) jobs.push(loadSection(this, list4[i]));
    }
    return Promise.all(jobs).then(function() {
    });
  };
  proto13.onSectionError = function(id, err) {
    this._fail(err);
  };
  VSectionForm.meta = metaOf("VSectionForm");
  registry.register(VSectionForm);

  // layer3/src/templates/VRecordForm.js
  var hasOwn10 = Object.prototype.hasOwnProperty;
  var TEXT_TYPES = ["text", "email", "number", "tel", "url", "date"];
  function controlFor(field2, value) {
    const type = field2.type || "text";
    const props = { label: field2.label, name: field2.key, hint: field2.hint, required: !!field2.required, readonly: !!field2.readonly };
    if (type === "checkbox" || type === "switch") {
      props.checked = !!value;
      props.disabled = !!field2.readonly;
      return type === "switch" ? new VSwitch(props) : new VCheckbox(props);
    }
    props.value = value === void 0 || value === null ? "" : String(value);
    if (type === "select" || type === "radio") {
      props.options = field2.options || [];
      if (type === "radio") return new VRadioGroup(props);
      props.placeholder = field2.placeholder;
      return new VSelect(props);
    }
    props.placeholder = field2.placeholder;
    props.maxlength = field2.maxlength;
    if (type === "textarea") {
      props.rows = field2.rows || 4;
      return new VTextarea(props);
    }
    if (type === "password") {
      props.autocomplete = "new-password";
      return new VPasswordInput(props);
    }
    props.type = TEXT_TYPES.indexOf(type) >= 0 ? type : "text";
    props.autocomplete = "off";
    return new VInput(props);
  }
  __name(controlFor, "controlFor");
  function valueOf(entry) {
    const raw = entry.control.getValue();
    const type = entry.field.type || "text";
    if (entry.field.control) return raw;
    if (type === "checkbox" || type === "switch") return !!raw;
    if (type === "number") return raw === "" || raw === void 0 || raw === null ? null : Number(raw);
    return typeof raw === "string" && type !== "password" ? raw.trim() : raw;
  }
  __name(valueOf, "valueOf");
  function isEmpty(entry, value) {
    if (typeof entry.control.isEmpty === "function") return entry.control.isEmpty();
    return value === "" || value === null || value === void 0 || value === false || Array.isArray(value) && !value.length;
  }
  __name(isEmpty, "isEmpty");
  function VRecordForm(props) {
    VClass.call(this, props);
  }
  __name(VRecordForm, "VRecordForm");
  inherit(VRecordForm, VClass);
  var proto14 = VRecordForm.prototype;
  proto14.onInit = function() {
    return { error: "" };
  };
  proto14.rootAttrs = function(state) {
    return { class: "v-record", "data-columns": state.columns === 2 ? "2" : null };
  };
  proto14.template = function(state) {
    const error = state.error ? ui_default.html`<div class="v-record__error" role="alert" data-ref="error">${state.error}</div>` : "";
    return ui_default.html`<form class="v-record__form" data-action="v-record" novalidate>${error}${this.slot("fields", "v-record__fields")}${this.slot("actions", "v-record__actions")}</form>`;
  };
  proto14.delegates = function() {
    return { "submit v-record": "onSubmit" };
  };
  proto14.getFields = function() {
    return this.props.fields || [];
  };
  proto14.makeControls = function() {
    const self2 = this;
    const fields = this.getFields() || [];
    const values = this.props.values || {};
    this._entries = [];
    for (let i = 0; i < fields.length; i++) {
      const field2 = fields[i];
      const control2 = field2.control || controlFor(field2, hasOwn10.call(values, field2.key) ? values[field2.key] : field2.value);
      this._entries.push({ field: field2, control: control2 });
      this.add(control2, "fields");
      if (field2.span === 2) control2.$node.setAttribute("data-span", "2");
    }
    if (this.props.cancelable !== false) {
      const cancel = new VButton({ label: msg2("record.cancel", this.props.cancelLabel) });
      cancel.on("click", function() {
        self2.onCancel();
      });
      this.add(cancel, "actions", { internal: true });
    }
    this._submit = new VButton({ label: msg2("record.save", this.props.saveLabel), variant: "primary", type: "submit" });
    this.add(this._submit, "actions", { internal: true });
  };
  function entryOf3(form2, key) {
    const list4 = form2._entries || [];
    for (let i = 0; i < list4.length; i++) if (list4[i].field.key === key) return list4[i];
    return null;
  }
  __name(entryOf3, "entryOf");
  proto14.field = function(key) {
    const entry = entryOf3(this, key);
    return entry ? entry.control : null;
  };
  proto14.getValues = function() {
    const out = {};
    const list4 = this._entries || [];
    for (let i = 0; i < list4.length; i++) out[list4[i].field.key] = valueOf(list4[i]);
    return out;
  };
  proto14.setValues = function(values) {
    const list4 = this._entries || [];
    for (let i = 0; i < list4.length; i++) {
      const key = list4[i].field.key;
      if (!hasOwn10.call(values || {}, key)) continue;
      const type = list4[i].field.type;
      const value = values[key];
      if (list4[i].field.control) list4[i].control.setValue(value);
      else if (type === "checkbox" || type === "switch") list4[i].control.setValue(!!value);
      else list4[i].control.setValue(value === void 0 || value === null ? "" : String(value));
    }
  };
  proto14.showErrors = function(fields, message) {
    const given = fields || {};
    const top = message ? [message] : [];
    let first = null;
    const list4 = this._entries || [];
    for (let i = 0; i < list4.length; i++) {
      const entry = list4[i];
      const text = hasOwn10.call(given, entry.field.key) ? String(given[entry.field.key]) : "";
      const meta = entry.control.constructor.meta;
      const has = !!(meta && meta.props && meta.props.error);
      if (has && (text || entry.control.getProp("error"))) entry.control.setProps({ error: text });
      if (text) {
        if (!has) top.push(text);
        if (!first) first = entry.control;
      }
    }
    this.setState({ error: top.join(" ") });
    if (first) {
      this.vfunc.refresh();
      const node2 = first.$node.querySelector("input, select, textarea, button, [tabindex]");
      if (node2) node2.focus();
    }
  };
  proto14.submit = function() {
    const self2 = this;
    if (this._busy) return Promise.resolve(false);
    const values = this.getValues();
    const errors = {};
    let invalid = false;
    const list4 = this._entries || [];
    for (let i = 0; i < list4.length; i++) {
      const entry = list4[i];
      const field2 = entry.field;
      const value = values[field2.key];
      let text = "";
      if (field2.required && isEmpty(entry, value)) text = msg2("record.required", null, { label: field2.label || field2.key });
      else if (field2.validate) text = field2.validate.call(this, value, values) || "";
      if (text) {
        errors[field2.key] = text;
        invalid = true;
      }
    }
    this.showErrors(errors);
    if (invalid) return Promise.resolve(false);
    this._busy = true;
    if (this._submit) this._submit.setProps({ loading: true });
    const done = /* @__PURE__ */ __name(function() {
      self2._busy = false;
      if (self2._submit && !self2._gone) self2._submit.setProps({ loading: false });
    }, "done");
    return new Promise(function(resolve) {
      resolve(self2.save(values));
    }).then(function(result) {
      done();
      self2.onSaved(result, values);
      if (self2.props.finish) self2.props.finish(result === void 0 ? true : result);
      return true;
    }, function(err) {
      done();
      if (!self2._gone) self2.onSaveError(err);
      return false;
    });
  };
  proto14.onSubmit = function(e) {
    e.event.preventDefault();
    this.submit().then(null, (err) => this._fail(err));
  };
  proto14.save = function(values) {
    return this.props.save ? this.props.save.call(this, values) : void 0;
  };
  proto14.onSaved = function() {
  };
  proto14.onSaveError = function(err) {
    this.showErrors(err && err.fields, this.errorMessage(err));
  };
  proto14.errorMessage = function(err) {
    return err && err.userMessage || msg2("record.failed");
  };
  proto14.onCancel = function() {
    if (this.props.finish) this.props.finish();
  };
  VRecordForm.meta = metaOf("VRecordForm");
  registry.register(VRecordForm);

  // layer3/src/templates/VErrorForm.js
  function VErrorForm(props) {
    VClass.call(this, props);
  }
  __name(VErrorForm, "VErrorForm");
  inherit(VErrorForm, VClass);
  var proto15 = VErrorForm.prototype;
  proto15.textFor = function(status) {
    switch (status) {
      case 403:
        return [msg2("errorForm.title403"), msg2("errorForm.message403")];
      case 404:
        return [msg2("errorForm.title404"), msg2("errorForm.message404")];
      case 500:
        return [msg2("errorForm.title500"), msg2("errorForm.message500")];
      case 503:
        return [msg2("errorForm.title503"), msg2("errorForm.message503")];
      case 0:
        return [msg2("errorForm.titleNetwork"), msg2("errorForm.messageNetwork")];
      default:
        return [msg2("app.loadError"), msg2("app.loadErrorHint")];
    }
  };
  proto15.rootAttrs = function() {
    return { class: this.props.className ? "v-error " + this.props.className : "v-error", role: "alert" };
  };
  proto15.template = function(state) {
    const text = this.textFor(state.status);
    const button = /* @__PURE__ */ __name((name, label, variant) => typeof this.props[name] === "function" ? ui_default.vsButton({ label, action: "v-error-" + name, variant }) : "", "button");
    const status = state.status ? ui_default.html`<span class="v-error__status">${String(state.status)}</span>` : "";
    const reference = state.reference ? ui_default.html`<p class="v-error__reference">${msg2("errorForm.reference", null, { id: state.reference })}</p>` : "";
    return ui_default.html`<div class="v-error__box">${status}<h2 class="v-error__title" tabindex="-1" data-ref="heading">${state.title || text[0]}</h2><p class="v-error__message">${state.message || text[1]}</p>${reference}<div class="v-error__actions">${button("retry", msg2("app.retry"), "primary")}${button("signIn", msg2("errorForm.signIn"), "primary")}${button("home", msg2("errorForm.home"))}${button("back", msg2("errorForm.back"))}</div></div>`;
  };
  proto15.delegates = function() {
    return {
      "click v-error-retry": "onRetry",
      "click v-error-signIn": "onSignIn",
      "click v-error-home": "onHome",
      "click v-error-back": "onBack"
    };
  };
  proto15.onRetry = function() {
    this.props.retry();
  };
  proto15.onSignIn = function() {
    this.props.signIn();
  };
  proto15.onHome = function() {
    this.props.home();
  };
  proto15.onBack = function() {
    this.props.back();
  };
  proto15.onMount = function() {
    if (this.refs.heading) this.refs.heading.focus();
  };
  VErrorForm.meta = metaOf("VErrorForm");
  registry.register(VErrorForm);

  // layer3/src/shell/VNavTree.js
  var counter3 = 0;
  function ancestors(items, id, trail) {
    const here = trail || [];
    for (let i = 0; i < (items || []).length; i++) {
      const item = items[i];
      if (String(item.id) === String(id)) return here;
      if (item.children) {
        const found = ancestors(item.children, id, here.concat([String(item.id)]));
        if (found) return found;
      }
    }
    return null;
  }
  __name(ancestors, "ancestors");
  function union(a, b) {
    const out = (a || []).map(String);
    for (let i = 0; i < b.length; i++) if (out.indexOf(b[i]) < 0) out.push(b[i]);
    return out;
  }
  __name(union, "union");
  function firstId(items) {
    return items && items.length ? String(items[0].id) : null;
  }
  __name(firstId, "firstId");
  function hiddenInside(el2, root2) {
    for (let node2 = el2; node2 && node2 !== root2; node2 = node2.parentNode) {
      if (node2.hasAttribute && node2.hasAttribute("hidden")) return true;
    }
    return false;
  }
  __name(hiddenInside, "hiddenInside");
  function VNavTree(props) {
    VControl.call(this, props);
  }
  __name(VNavTree, "VNavTree");
  inherit(VNavTree, VControl);
  var proto16 = VNavTree.prototype;
  proto16.onInit = function(props) {
    counter3 += 1;
    this._base = "v-nav-" + counter3;
    const p = props || {};
    const reveal = p.current !== void 0 && p.current !== null ? ancestors(p.items, p.current) : null;
    return { expanded: union(p.expanded, reveal || []) };
  };
  proto16.rootTag = function() {
    return "nav";
  };
  proto16.rootAttrs = function(state) {
    return { class: "v-nav", "aria-label": msg2("nav.label", state.label) };
  };
  proto16._tabId = function(state) {
    if (this._focusId) return this._focusId;
    if (state.current !== void 0 && state.current !== null && ancestors(state.items, state.current)) return String(state.current);
    return firstId(state.items);
  };
  proto16.template = function(state) {
    const self2 = this;
    const open = (state.expanded || []).map(String);
    const tabId = this._tabId(state);
    const node2 = /* @__PURE__ */ __name(function(item, path, level) {
      const id = String(item.id);
      const tab = id === tabId ? 0 : -1;
      const current = state.current !== void 0 && state.current !== null && String(state.current) === id;
      if (item.children && item.children.length) {
        const isOpen = open.indexOf(id) >= 0;
        return vfunc_default.html`<li class="v-nav__item"><button type="button" class="v-nav__link v-nav__group" data-action="toggle" data-id="${id}" aria-expanded="${isOpen ? "true" : "false"}" aria-controls="${self2._base}-${path}" tabindex="${tab}">${item.label}</button><ul class="v-nav__list" id="${self2._base}-${path}" data-level="${level + 1}"${isOpen ? "" : vfunc_default.html` hidden`}>${item.children.map(function(child, i) {
          return node2(child, path + "-" + i, level + 1);
        })}</ul></li>`;
      }
      const mark = current ? vfunc_default.html` aria-current="page"` : "";
      if (item.href) {
        return vfunc_default.html`<li class="v-nav__item"><a class="v-nav__link" href="${vfunc_default.safeUrl(item.href)}" data-link data-action="go" data-id="${id}" tabindex="${tab}"${mark}>${item.label}</a></li>`;
      }
      return vfunc_default.html`<li class="v-nav__item"><button type="button" class="v-nav__link" data-action="go" data-id="${id}" tabindex="${tab}"${item.disabled ? vfunc_default.html` disabled` : ""}${mark}>${item.label}</button></li>`;
    }, "node");
    return vfunc_default.html`<ul class="v-nav__list" data-level="0">${(state.items || []).map(function(item, i) {
      return node2(item, String(i), 0);
    })}</ul>`;
  };
  proto16.delegates = function() {
    return {
      "click toggle": "onToggle",
      "click go": "onGo",
      "keydown toggle": "onKey",
      "keydown go": "onKey",
      "focusin toggle": "onFocus",
      "focusin go": "onFocus"
    };
  };
  proto16.applyProps = function(patch) {
    const next = patch;
    if (patch.current !== void 0 && patch.current !== null) {
      const items = patch.items !== void 0 ? patch.items : this.state.items;
      const base = patch.expanded !== void 0 ? patch.expanded : this.state.expanded;
      next.expanded = union(base, ancestors(items, patch.current) || []);
    }
    this.setState(next);
  };
  proto16._element = function(id) {
    const all = this.$node.querySelectorAll("[data-id]");
    for (let i = 0; i < all.length; i++) if (all[i].getAttribute("data-id") === String(id)) return all[i];
    return null;
  };
  proto16._visible = function() {
    const all = this.$node.querySelectorAll("[data-id]");
    const out = [];
    for (let i = 0; i < all.length; i++) if (!all[i].disabled && !hiddenInside(all[i], this.$node)) out.push(all[i]);
    return out;
  };
  proto16._setTab = function(id) {
    this._focusId = String(id);
    const all = this.$node.querySelectorAll("[data-id]");
    for (let i = 0; i < all.length; i++) all[i].setAttribute("tabindex", all[i].getAttribute("data-id") === this._focusId ? "0" : "-1");
  };
  proto16.onFocus = function(e) {
    this._setTab(e.target.getAttribute("data-id"));
  };
  proto16.toggle = function(id, open) {
    const key = String(id);
    const list4 = (this.state.expanded || []).map(String);
    const isOpen = list4.indexOf(key) >= 0;
    const wanted = open === void 0 ? !isOpen : !!open;
    if (wanted === isOpen) return;
    this.setProps({ expanded: wanted ? list4.concat([key]) : list4.filter(function(x) {
      return x !== key;
    }) });
  };
  proto16.expand = function(id) {
    this.toggle(id, true);
  };
  proto16.collapse = function(id) {
    this.toggle(id, false);
  };
  proto16.onToggle = function(e) {
    this.toggle(e.target.getAttribute("data-id"));
  };
  proto16.onGo = function(e) {
    const id = e.target.getAttribute("data-id");
    if (e.target.disabled) return;
    this._setTab(id);
    this.emit("select", e.event, { id, href: e.target.getAttribute("href") });
    this.setProps({ current: id });
  };
  proto16.onKey = function(e) {
    const el2 = e.target;
    const key = e.event.key;
    const list4 = this._visible();
    const at = list4.indexOf(el2);
    const group = el2.getAttribute("data-action") === "toggle";
    const open = group && el2.getAttribute("aria-expanded") === "true";
    let to = null;
    if (key === "ArrowDown") to = list4[at + 1];
    else if (key === "ArrowUp") to = list4[at - 1];
    else if (key === "Home") to = list4[0];
    else if (key === "End") to = list4[list4.length - 1];
    else if (key === "ArrowRight" && group) {
      if (!open) this.expand(el2.getAttribute("data-id"));
      else to = list4[at + 1];
    } else if (key === "ArrowLeft") {
      if (group && open) this.collapse(el2.getAttribute("data-id"));
      else {
        const parentList = el2.parentNode && el2.parentNode.parentNode;
        const parent = parentList && parentList.previousElementSibling;
        if (parent && parent.hasAttribute("data-id")) to = parent;
      }
    } else return;
    e.event.preventDefault();
    if (to) {
      this._setTab(to.getAttribute("data-id"));
      to.focus();
    }
  };
  proto16.getValue = function() {
    return this.state.current;
  };
  proto16.setValue = function(id) {
    return this.setProps({ current: id });
  };
  VNavTree.meta = metaOf("VNavTree");
  registry.register(VNavTree);

  // layer3/src/shell/VApplication.js
  var counter4 = 0;
  function itemFor(menu, ctx) {
    let byPattern = null;
    let found = null;
    const walk = /* @__PURE__ */ __name(function(items) {
      for (let i = 0; i < (items || []).length && !found; i++) {
        const item = items[i];
        if (item.route && item.route === ctx.path) found = item;
        else if (item.route && ctx.route && item.route === ctx.route && !byPattern) byPattern = item;
        if (item.children) walk(item.children);
      }
    }, "walk");
    walk(menu);
    return found || byPattern;
  }
  __name(itemFor, "itemFor");
  function VApplication(props) {
    VClass.call(this, props);
  }
  __name(VApplication, "VApplication");
  inherit(VApplication, VClass);
  var proto17 = VApplication.prototype;
  function narrow() {
    return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(max-width: 48rem)").matches;
  }
  __name(narrow, "narrow");
  proto17.onInit = function() {
    counter4 += 1;
    this._mainId = "v-app-main-" + counter4;
    this._visit = 0;
    const given = this.props && this.props.collapsed;
    return { collapsed: given === void 0 ? narrow() : !!given };
  };
  proto17.rootAttrs = function(state) {
    return { class: "v-app", "data-state": state.collapsed ? "collapsed" : null };
  };
  proto17.template = function(state) {
    if (this.makeLayout !== VApplication.prototype.makeLayout) layoutOverridden(this);
    const label = msg2("app.toggleMenu");
    return vfunc_default.html`<header class="v-app__header"><button type="button" class="v-app__toggle" data-action="toggle-menu" aria-expanded="${state.collapsed ? "false" : "true"}" aria-label="${label}"><span class="v-app__toggle-icon" aria-hidden="true"></span></button><span class="v-app__title">${state.title}${state.mark ? vfunc_default.html` ${vfunc_default.vsMark("class")}` : ""}</span>${this.slot("header", "v-app__header-end")}</header><div class="v-app__body"><div class="v-app__sidebar">${this.slot("sidebar", "v-app__sidebar-slot")}</div><main class="v-app__main" id="${this._mainId}">${this.slot("main", "v-app__main-slot")}</main></div>${this.slot("footer", "v-app__footer")}`;
  };
  proto17.delegates = function() {
    return { "click toggle-menu": "onToggleMenu" };
  };
  proto17.onToggleMenu = function() {
    this.toggleMenu();
  };
  proto17.toggleMenu = function(collapsed) {
    this.setState({ collapsed: collapsed === void 0 ? !this.state.collapsed : !!collapsed });
  };
  proto17.makeLayout = function() {
    const self2 = this;
    const routes = {};
    const given = this.props.routes || {};
    Object.keys(given).forEach(function(pattern) {
      routes[pattern] = function(ctx) {
        self2._enter(ctx, given[pattern]);
      };
    });
    this.router = vfunc_default.router({
      mode: this.props.mode === "history" ? "history" : "hash",
      base: this.props.base,
      routes,
      notFound: this.props.notFound ? function(ctx) {
        self2._enter(ctx, self2.props.notFound);
      } : void 0,
      onChange: /* @__PURE__ */ __name(function(ctx) {
        self2._markCurrent(ctx);
      }, "onChange"),
      focus: "#" + this._mainId
    });
    this.container = new VContainer();
    this.add(this.container, "main");
    const router2 = this.router;
    const mapItems = /* @__PURE__ */ __name(function(items) {
      return (items || []).map(function(item) {
        const out = { id: item.id, label: item.label, disabled: item.disabled };
        if (item.route) out.href = router2.href(item.route);
        if (item.children) out.children = mapItems(item.children);
        return out;
      });
    }, "mapItems");
    this.nav = new VNavTree({ items: mapItems(this.state.menu) });
    this.add(this.nav, "sidebar");
    this.router.start();
  };
  proto17.destroy = function() {
    if (this.router) this.router.stop();
    VClass.prototype.destroy.call(this);
  };
  proto17._markCurrent = function(ctx) {
    const item = itemFor(this.state.menu, ctx);
    if (this.nav && item) this.nav.setProps({ current: item.id });
  };
  proto17._enter = function(ctx, target2) {
    const self2 = this;
    const visit = ++this._visit;
    new Promise(function(resolve) {
      resolve(self2.canEnter(ctx));
    }).then(function(answer) {
      if (visit !== self2._visit || self2._gone) return void 0;
      if (typeof answer === "string") {
        if (answer !== ctx.path) self2.router.replace(answer);
        return void 0;
      }
      if (!answer) {
        self2.onDenied(ctx);
        return void 0;
      }
      if (narrow() && !self2.state.collapsed) self2.toggleMenu(true);
      const props = { params: ctx.params, query: ctx.query, path: ctx.path, route: ctx.route };
      return self2.container.load(target2, props).then(function(form2) {
        if (visit === self2._visit) return self2.onRoute(ctx, form2);
        return void 0;
      }, function(err) {
        if (visit !== self2._visit) return void 0;
        self2._fail(err);
        return self2.onLoadError(err, ctx, target2);
      });
    }).then(null, function(err) {
      self2._fail(err);
    });
  };
  proto17.onLoadError = function(err, ctx, target2) {
    const self2 = this;
    if (err && err.status === 401 && this.onUnauthorized(ctx, err) === true) {
      this.container.clear();
      return void 0;
    }
    this.showError(err, { retry: /* @__PURE__ */ __name(function() {
      self2._enter(ctx, target2);
    }, "retry") });
    return void 0;
  };
  proto17.onUnauthorized = function() {
    return false;
  };
  proto17.showError = function(err, options) {
    const self2 = this;
    const given = options || {};
    const props = { status: err ? err.status : void 0, reference: err ? err.reference : void 0, className: "v-app__error" };
    const at = this.router && this.router.current();
    const routes = this.props.routes || {};
    if (Object.prototype.hasOwnProperty.call(routes, "/") && at && at.path !== "/") props.home = function() {
      self2.go("/");
    };
    for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) props[key] = given[key];
    this._visit += 1;
    const Form = this.constructor.ErrorForm;
    const view = new Form(props);
    this.container._put(view);
    return view;
  };
  proto17.canEnter = function() {
    return true;
  };
  proto17.onDenied = function(ctx) {
    this.container.clear();
    const to = this.state.deniedRoute;
    if (to && to !== ctx.path) this.router.replace(to);
  };
  proto17.onRoute = function() {
  };
  proto17.go = function(path) {
    this.router.go(path);
  };
  proto17.current = function() {
    return this.router.current();
  };
  VApplication.ErrorForm = VErrorForm;
  VApplication.meta = metaOf("VApplication");
  registry.register(VApplication);

  // layer3/src/index.js
  ui_default.i18n.add("en", en_default2, { defaults: true });
  Object.defineProperty(VClass, "version", {
    value: true ? "0.9.3" : "0.0.0-dev",
    enumerable: false,
    writable: true,
    configurable: true
    // writable: a subclass may have its own
  });
  oldEngine(ui_default.version, true ? "1.5.0" : "");
  VControl.define = defineControl;
  var members2 = {
    VClass,
    VControl,
    VBox,
    VVBox,
    VHBox,
    VFrame,
    VSplitter,
    VContainer,
    VTabBar,
    VHTabBar,
    VVTabBar,
    VTab,
    VSideTab,
    VLayoutForm,
    VSingleBodyForm,
    VSearchBodyForm,
    VMultiBodyForm,
    VDashboardForm,
    VTabFrameForm,
    VSectionForm,
    VRecordForm,
    VErrorForm,
    VToolbar,
    VNavTree,
    VApplication,
    VButton,
    VRating,
    VFileInput,
    VField,
    VInput,
    VTextarea,
    VSelect,
    VCheckbox,
    VRadioGroup,
    VSwitch,
    VSlider,
    VProgress,
    VNumberInput,
    VSearchInput,
    VPasswordInput,
    VChipsInput,
    VSelectButton,
    VMaskedInput,
    VDatePicker,
    VTimePicker,
    VDateRangePicker,
    VButtonGroup,
    VBadge,
    VTag,
    VAvatar,
    VAlert,
    VCard,
    VDescriptions,
    VStatCard,
    VTimeline,
    VEmptyState,
    VSkeleton,
    VSpinner,
    VTooltip,
    VListView,
    VCarousel,
    VTable,
    VSparkline,
    VBreadcrumb,
    VPagination,
    VTabs,
    VAccordion,
    VStepper,
    VSplitButton,
    VModal,
    VDrawer,
    VConfirm,
    VToast,
    VDropdown,
    VPopover
  };
  var hasOwn11 = Object.prototype.hasOwnProperty;
  for (const key in members2) {
    if (!hasOwn11.call(members2, key) || hasOwn11.call(ui_default, key)) continue;
    Object.defineProperty(ui_default, key, { value: members2[key], enumerable: true, writable: false, configurable: false });
  }
})();
//# sourceMappingURL=vfunc-full.js.map
