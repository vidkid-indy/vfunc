/*! vfunc-class (vfunc.js layer 3) v0.9.3 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target2, value) => __defProp(target2, "name", { value, configurable: true });

  // layer3/src/_internal/ui.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-class] load vfunc.js before this file.");
  if (typeof vf.vsButton !== "function") throw new Error("[vfunc-class] load vfunc-ui.js before this file.");
  var ui_default = vf;

  // layer3/src/_internal/dev.js
  function warn(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-class] " + message);
  }
  __name(warn, "warn");
  function oldEngine(have, needs) {
    if (!needs || !have || have === "0.0.0-dev") return;
    const a = String(have).split(/[.-]/).map(Number);
    const b = String(needs).split(/[.-]/).map(Number);
    const older = a[0] !== b[0] || a[1] < b[1] || a[1] === b[1] && a[2] < b[2];
    if (older) warn("vfunc " + have + " is loaded; this vfunc-class needs vfunc " + needs + " or newer (same major version).");
  }
  __name(oldEngine, "oldEngine");
  function nameOf(owner) {
    const meta = owner && owner.constructor && owner.constructor.meta;
    return meta && meta.name || owner && owner.constructor && owner.constructor.name || "VClass";
  }
  __name(nameOf, "nameOf");
  function missingMethod(owner, method, action) {
    warn(nameOf(owner) + ': delegates() maps "' + action + '" to "' + method + '", which is not a method.');
  }
  __name(missingMethod, "missingMethod");
  function badAction(owner, key) {
    warn(nameOf(owner) + ': delegates() key "' + key + '" must be "<event>" or "<event> <data-action>" with a plain action name.');
  }
  __name(badAction, "badAction");
  function noSlot(owner, ref) {
    warn(nameOf(owner) + ': no element with data-ref="' + ref + '" (put this.slot("' + ref + '") in template()); the child went into the root.');
  }
  __name(noSlot, "noSlot");
  function addAfterDestroy(owner) {
    warn(nameOf(owner) + ": add() after destroy() does nothing.");
  }
  __name(addAfterDestroy, "addAfterDestroy");
  function unknownProp(owner, name) {
    warn(nameOf(owner) + ': "' + name + '" is not in meta.props.');
  }
  __name(unknownProp, "unknownProp");
  function unknownEvent(owner, name) {
    warn(nameOf(owner) + ': "' + name + '" is not in meta.events.');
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
      if (event && typeof props[key] === "function") warn(nameOf(owner) + ': "' + key + `" is not a prop and is ignored; use on('` + event + "', fn).");
      else if (meta.props) unknownProp(owner, key);
    }
  }
  __name(constructorProps, "constructorProps");
  function badValue(owner, name, value, allowed) {
    warn(nameOf(owner) + ": " + name + ' "' + value + '" is not one of ' + allowed.join(", ") + ".");
  }
  __name(badValue, "badValue");
  function layoutOverridden(owner) {
    warn(nameOf(owner) + ": makeLayout() is sealed (D-049) in this class; fill the place hooks or use makeControls() instead.");
  }
  __name(layoutOverridden, "layoutOverridden");

  // layer3/src/locales/en.js
  var en_default = {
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

  // layer3/src/_internal/vf.js
  var vf2 = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf2 || typeof vf2.vfunc !== "function") throw new Error("[vfunc-class] load vfunc.js before this file.");
  var vf_default = vf2;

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
  function checkList(list2, label, problems, check) {
    if (list2 === void 0) return;
    if (!Array.isArray(list2)) {
      problems.push(label + " must be a list");
      return;
    }
    const names = [];
    list2.forEach((item, i) => {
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
    if (problems.length) warn(meta.name + " metadata: " + problems.join("; "));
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
    function list2(filter) {
      const category = filter && filter.category;
      return order.map(metaOf2).filter((meta) => category === void 0 || meta.category === category);
    }
    __name(list2, "list");
    function create(name, props) {
      const Class = get(name);
      if (!Class) throw new Error('No class is registered as "' + name + '".');
      return new Class(props);
    }
    __name(create, "create");
    return { register, get, list: list2, create };
  }
  __name(createRegistry, "createRegistry");
  var registry = createRegistry();

  // layer3/src/_internal/subclass.js
  var hasOwn = Object.prototype.hasOwnProperty;
  function copy(target2, source, skip) {
    for (const key in source) {
      if (hasOwn.call(source, key) && (!skip || skip.indexOf(key) < 0)) target2[key] = source[key];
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
  function extendClass(Parent, members2, statics) {
    const m = members2 || {};
    const Child = hasOwn.call(m, "constructor") && typeof m.constructor === "function" ? m.constructor : function() {
      return Parent.apply(this, arguments);
    };
    inherit(Child, Parent);
    copy(Child.prototype, m, ["constructor"]);
    copy(Child, statics);
    return Child;
  }
  __name(extendClass, "extendClass");

  // layer3/src/_internal/reserved.js
  var RESERVED = ["add", "remove", "slot", "area", "children", "place", "listen", "mount", "destroy", "setState", "refresh", "search", "rootTag", "rootAttrs"];
  var checked = [];
  function reservedNames(owner, base) {
    const own = Object.prototype.hasOwnProperty;
    for (let p = Object.getPrototypeOf(owner); p && p !== base && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
      const ctor = p.constructor;
      if (!ctor || checked.indexOf(ctor) >= 0) continue;
      if (own.call(ctor, "meta") && ctor.meta && String(ctor.meta.name || "").indexOf("ext.") !== 0) continue;
      for (let i = 0; i < RESERVED.length; i += 1) {
        if (own.call(p, RESERVED[i]) && typeof p[RESERVED[i]] === "function") {
          throw new TypeError("[vfunc-class] " + (ctor.name || "VClass") + ': "' + RESERVED[i] + '()" is a method of the engine; use another name (addPost, removeRows …).');
        }
      }
      checked.push(ctor);
    }
  }
  __name(reservedNames, "reservedNames");

  // layer3/src/_internal/catalog.js
  var list = [{ "name": "VClass", "meta": { "name": "VClass", "extends": null, "category": "base", "methods": [{ "name": "add", "signature": "add(child, ref?, options?: { keep?: boolean }): child" }, { "name": "remove", "signature": "remove(child): boolean" }, { "name": "children", "signature": "children(): child[]" }, { "name": "setState", "signature": "setState(patch): void" }, { "name": "refresh", "signature": "refresh(): void" }, { "name": "listen", "signature": "listen(target, type, fn, options?): () => void" }, { "name": "mount", "signature": "mount(parent): Promise<this>" }, { "name": "destroy", "signature": "destroy(): void" }, { "name": "toJSON", "signature": "toJSON(): { name, props, regions }" }], "hooks": [{ "name": "onInit", "kind": "lifecycle" }, { "name": "template", "kind": "render" }, { "name": "delegates", "kind": "data" }, { "name": "rootTag", "kind": "render" }, { "name": "rootAttrs", "kind": "render" }, { "name": "place", "kind": "render" }, { "name": "makeControls", "kind": "lifecycle" }, { "name": "makeLayout", "kind": "lifecycle" }, { "name": "refreshControls", "kind": "data" }, { "name": "onMount", "kind": "lifecycle" }, { "name": "onUpdate", "kind": "lifecycle" }, { "name": "onDestroy", "kind": "lifecycle" }, { "name": "onError", "kind": "lifecycle" }] } }, { "name": "VControl", "meta": { "name": "VControl", "extends": "VClass", "category": "base", "props": { "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getProp", "signature": "getProp(name): any" }, { "name": "setProp", "signature": "setProp(name, value): void" }, { "name": "setProps", "signature": "setProps(patch): void" }, { "name": "on", "signature": "on(event, fn): this" }, { "name": "off", "signature": "off(event, fn?): this" }, { "name": "isDisabled", "signature": "isDisabled(): boolean" }, { "name": "setDisabled", "signature": "setDisabled(disabled): void" }, { "name": "isReadonly", "signature": "isReadonly(): boolean" }, { "name": "setReadonly", "signature": "setReadonly(readonly): void" }], "hooks": [{ "name": "applyProps", "kind": "lifecycle" }] } }, { "name": "VBox", "meta": { "name": "VBox", "extends": "VClass", "category": "layout", "props": { "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "regions": [{ "name": "items" }] } }, { "name": "VVBox", "meta": { "name": "VVBox", "extends": "VBox", "category": "layout", "props": { "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "regions": [{ "name": "items" }] } }, { "name": "VHBox", "meta": { "name": "VHBox", "extends": "VBox", "category": "layout", "props": { "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "regions": [{ "name": "items" }] } }, { "name": "VFrame", "meta": { "name": "VFrame", "extends": "VClass", "category": "layout", "props": { "title": { "type": "string", "editor": "text", "default": "" }, "scroll": { "type": "boolean", "editor": "boolean", "default": true } }, "regions": [{ "name": "body" }] } }, { "name": "VSplitter", "meta": { "name": "VSplitter", "extends": "VClass", "category": "layout", "props": { "orientation": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" }, "ratio": { "type": "number", "editor": "number", "default": 0.5 }, "min": { "type": "number", "editor": "number", "default": 0.1 }, "label": { "type": "string", "editor": "text", "default": "" } }, "methods": [{ "name": "setRatio", "signature": "setRatio(ratio: number): void" }], "regions": [{ "name": "first" }, { "name": "second" }] } }, { "name": "VContainer", "meta": { "name": "VContainer", "extends": "VClass", "category": "layout", "methods": [{ "name": "load", "signature": "load(FormClass | name, props?): Promise<instance>" }, { "name": "current", "signature": "current(): instance | null" }, { "name": "clear", "signature": "clear(): void" }], "regions": [{ "name": "main" }] } }, { "name": "VToolbar", "meta": { "name": "VToolbar", "extends": "VClass", "category": "layout", "props": { "label": { "type": "string", "editor": "text" }, "items": { "type": "array", "editor": "json" } }, "hooks": [{ "name": "onAction", "kind": "event" }], "regions": [{ "name": "start" }, { "name": "center" }, { "name": "end" }], "methods": [{ "name": "button", "signature": "button(key: string): VButton | null" }, { "name": "setDisabled", "signature": "setDisabled(key: string, disabled?: boolean): void" }, { "name": "setHidden", "signature": "setHidden(key: string, hidden?: boolean): void" }] } }, { "name": "VTabBar", "meta": { "name": "VTabBar", "extends": "VControl", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "id": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VHTabBar", "meta": { "name": "VHTabBar", "extends": "VTabBar", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "id": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VVTabBar", "meta": { "name": "VVTabBar", "extends": "VTabBar", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "id": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VTab", "meta": { "name": "VTab", "extends": "VVBox", "category": "navigation", "props": { "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }, { "name": "getValue", "signature": "getValue(): string | null" }], "hooks": [{ "name": "onSelect", "kind": "event" }, { "name": "place", "kind": "render" }], "regionsFrom": "tabs" } }, { "name": "VSideTab", "meta": { "name": "VSideTab", "extends": "VTab", "category": "navigation", "props": { "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "gap": { "type": "enum", "editor": "select", "options": ["none", "sm", "md", "lg"], "default": "md" }, "align": { "type": "enum", "editor": "select", "options": ["stretch", "start", "center", "end"], "default": "stretch" }, "justify": { "type": "enum", "editor": "select", "options": ["start", "center", "end", "between"], "default": "start" }, "wrap": { "type": "boolean", "editor": "boolean", "default": false }, "fill": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }, { "name": "getValue", "signature": "getValue(): string | null" }], "hooks": [{ "name": "onSelect", "kind": "event" }, { "name": "place", "kind": "render" }], "regionsFrom": "tabs" } }, { "name": "VLayoutForm", "meta": { "name": "VLayoutForm", "extends": "VClass", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }] } }, { "name": "VSingleBodyForm", "meta": { "name": "VSingleBodyForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }] } }, { "name": "VSearchBodyForm", "meta": { "name": "VSearchBodyForm", "extends": "VSingleBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }] } }, { "name": "VMultiBodyForm", "meta": { "name": "VMultiBodyForm", "extends": "VSearchBodyForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "split": { "type": "enum", "editor": "select", "options": ["horizontal", "vertical"], "default": "horizontal" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSearchLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getBodyLayout", "kind": "render" }, { "name": "getBodyButtonsLayout", "kind": "render" }, { "name": "getBody2InfoLayout", "kind": "render" }, { "name": "getBody2InfoButtonsLayout", "kind": "render" }, { "name": "getBody2Layout", "kind": "render" }, { "name": "getBody2ButtonsLayout", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "getSearchFields", "kind": "render" }, { "name": "onSearch", "kind": "event" }, { "name": "onReset", "kind": "event" }, { "name": "onMasterSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "search" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "body" }, { "name": "bodyButtons" }, { "name": "body2Info" }, { "name": "body2InfoButtons" }, { "name": "body2" }, { "name": "body2Buttons" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "search", "signature": "search(): Promise<void>" }, { "name": "masterSelected", "signature": "masterSelected(item: unknown): unknown" }] } }, { "name": "VDashboardForm", "meta": { "name": "VDashboardForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "columns": { "type": "enum", "editor": "select", "options": [1, 2, 3, 4], "default": 3 } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getKpiCards", "kind": "data" }, { "name": "getWidgets", "kind": "data" }, { "name": "getCardsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }], "regions": [{ "name": "title" }, { "name": "kpi" }, { "name": "cards" }, { "name": "footer" }], "methods": [{ "name": "refreshDashboard", "signature": "refreshDashboard(): Promise<void>" }] } }, { "name": "VTabFrameForm", "meta": { "name": "VTabFrameForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getBodyInfoLayout", "kind": "render" }, { "name": "getBodyInfoButtonsLayout", "kind": "render" }, { "name": "getTabPanels", "kind": "data" }, { "name": "getTabContent", "kind": "render" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "onTabSelect", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "bodyInfo" }, { "name": "bodyInfoButtons" }, { "name": "tabs" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "select", "signature": "select(id: string): void" }, { "name": "refreshTab", "signature": "refreshTab(id?: string): void" }], "regionsFrom": "tabs" } }, { "name": "VSectionForm", "meta": { "name": "VSectionForm", "extends": "VLayoutForm", "category": "template", "props": { "title": { "type": "string", "editor": "text" } }, "hooks": [{ "name": "getTitleLayout", "kind": "render" }, { "name": "getSections", "kind": "data" }, { "name": "getGlobalButtonsLayout", "kind": "render" }, { "name": "getFooterLayout", "kind": "render" }, { "name": "onSectionError", "kind": "event" }], "regions": [{ "name": "title" }, { "name": "sections" }, { "name": "globalButtons" }, { "name": "footer" }], "methods": [{ "name": "reload", "signature": "reload(id?: string): Promise<void>" }, { "name": "section", "signature": "section(id: string): any" }, { "name": "addSection", "signature": "addSection(spec: VSectionSpec): void" }, { "name": "removeSection", "signature": "removeSection(id: string): boolean" }, { "name": "showSection", "signature": "showSection(id: string, visible?: boolean): void" }, { "name": "scrollToSection", "signature": "scrollToSection(id: string): void" }] } }, { "name": "VRecordForm", "meta": { "name": "VRecordForm", "extends": "VClass", "category": "template", "props": { "fields": { "type": "array", "editor": "json" }, "values": { "type": "object", "editor": "json" }, "columns": { "type": "enum", "editor": "select", "options": [1, 2], "default": 1 }, "saveLabel": { "type": "string", "editor": "text" }, "cancelLabel": { "type": "string", "editor": "text" }, "cancelable": { "type": "boolean", "editor": "boolean", "default": true } }, "hooks": [{ "name": "getFields", "kind": "data" }, { "name": "save", "kind": "data" }, { "name": "onSaved", "kind": "event" }, { "name": "onSaveError", "kind": "event" }, { "name": "errorMessage", "kind": "data" }, { "name": "onCancel", "kind": "event" }], "regions": [{ "name": "fields" }, { "name": "actions" }], "methods": [{ "name": "submit", "signature": "submit(): Promise<boolean>" }, { "name": "getValues", "signature": "getValues(): Record<string, unknown>" }, { "name": "setValues", "signature": "setValues(values: Record<string, unknown>): void" }, { "name": "field", "signature": "field(key: string): any" }, { "name": "showErrors", "signature": "showErrors(fields?: Record<string, string>, message?: string): void" }] } }, { "name": "VErrorForm", "meta": { "name": "VErrorForm", "extends": "VClass", "category": "template", "props": { "status": { "type": "number", "editor": "number" }, "title": { "type": "string", "editor": "text" }, "message": { "type": "string", "editor": "text" }, "reference": { "type": "string", "editor": "text" }, "className": { "type": "string", "editor": "text" }, "retry": { "type": "function", "editor": "code" }, "home": { "type": "function", "editor": "code" }, "back": { "type": "function", "editor": "code" }, "signIn": { "type": "function", "editor": "code" } }, "hooks": [{ "name": "textFor", "kind": "data" }] } }, { "name": "VNavTree", "meta": { "name": "VNavTree", "extends": "VControl", "category": "navigation", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "current": { "type": "string", "editor": "text" }, "expanded": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "expand", "signature": "expand(id: string): void" }, { "name": "collapse", "signature": "collapse(id: string): void" }, { "name": "toggle", "signature": "toggle(id: string, open?: boolean): void" }], "events": [{ "name": "select", "data": "{ id: string; href: string | null }" }] } }, { "name": "VApplication", "meta": { "name": "VApplication", "extends": "VClass", "category": "shell", "props": { "title": { "type": "string", "editor": "text" }, "menu": { "type": "array", "editor": "json" }, "routes": { "type": "object", "editor": "json" }, "notFound": { "type": "string", "editor": "text" }, "mode": { "type": "enum", "editor": "select", "options": ["hash", "history"], "default": "hash" }, "base": { "type": "string", "editor": "text" }, "deniedRoute": { "type": "string", "editor": "text" }, "collapsed": { "type": "boolean", "editor": "boolean", "default": false }, "mark": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "go", "signature": "go(path: string): void" }, { "name": "toggleMenu", "signature": "toggleMenu(collapsed?: boolean): void" }, { "name": "current", "signature": "current(): object" }, { "name": "showError", "signature": "showError(err?: unknown, options?: VErrorFormProps): VErrorForm" }], "hooks": [{ "name": "canEnter", "kind": "data" }, { "name": "onDenied", "kind": "event" }, { "name": "onLoadError", "kind": "event" }, { "name": "onRoute", "kind": "event" }, { "name": "onUnauthorized", "kind": "event" }], "regions": [{ "name": "header" }, { "name": "sidebar" }, { "name": "main" }, { "name": "footer" }] } }, { "name": "VButton", "meta": { "name": "VButton", "extends": "VControl", "category": "display", "layer2": "vsButton", "props": { "label": { "type": "string", "editor": "text", "default": "" }, "variant": { "type": "enum", "editor": "select", "options": ["secondary", "primary", "danger", "ghost"], "default": "secondary" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "type": { "type": "enum", "editor": "select", "options": ["button", "submit", "reset"], "default": "button" }, "action": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "loadingText": { "type": "string", "editor": "text" }, "ariaLabel": { "type": "string", "editor": "text" } }, "events": [{ "name": "click", "data": "{}" }] } }, { "name": "VField", "meta": { "name": "VField", "extends": "VControl", "category": "input", "layer2": "vsField", "props": { "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "control": { "type": "function", "editor": "code" } } } }, { "name": "VInput", "meta": { "name": "VInput", "extends": "VControl", "category": "input", "layer2": "vsInput", "value": true, "props": { "type": { "type": "enum", "editor": "select", "options": ["text", "email", "tel", "url", "number", "search", "password", "date", "time", "datetime-local", "month", "week"], "default": "text" }, "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "autocomplete": { "type": "string", "editor": "text" }, "inputmode": { "type": "string", "editor": "text" }, "pattern": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "step": { "type": "string", "editor": "text" }, "minlength": { "type": "number", "editor": "number" }, "maxlength": { "type": "number", "editor": "number" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "input", "data": "{ value: string }" }, { "name": "change", "data": "{ value: string }" }] } }, { "name": "VTextarea", "meta": { "name": "VTextarea", "extends": "VControl", "category": "input", "layer2": "vsTextarea", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "rows": { "type": "number", "editor": "number", "default": 3 }, "placeholder": { "type": "string", "editor": "text" }, "minlength": { "type": "number", "editor": "number" }, "maxlength": { "type": "number", "editor": "number" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "input", "data": "{ value: string }" }, { "name": "change", "data": "{ value: string }" }] } }, { "name": "VSelect", "meta": { "name": "VSelect", "extends": "VControl", "category": "input", "layer2": "vsSelect", "value": true, "props": { "options": { "type": "array", "editor": "json" }, "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "multiple": { "type": "boolean", "editor": "boolean", "default": false }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: string | string[] }" }] } }, { "name": "VCheckbox", "meta": { "name": "VCheckbox", "extends": "VControl", "category": "input", "layer2": "vsCheckbox", "value": true, "props": { "checked": { "type": "boolean", "editor": "boolean", "default": false }, "value": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ checked: boolean; value: string }" }] } }, { "name": "VRadioGroup", "meta": { "name": "VRadioGroup", "extends": "VControl", "category": "input", "layer2": "vsRadioGroup", "value": true, "props": { "options": { "type": "array", "editor": "json" }, "value": { "type": "string", "editor": "text" }, "direction": { "type": "enum", "editor": "select", "options": ["vertical", "horizontal"], "default": "vertical" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: string }" }] } }, { "name": "VSwitch", "meta": { "name": "VSwitch", "extends": "VControl", "category": "input", "layer2": "vsSwitch", "value": true, "props": { "checked": { "type": "boolean", "editor": "boolean", "default": false }, "value": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ checked: boolean; value: string }" }] } }, { "name": "VSlider", "meta": { "name": "VSlider", "extends": "VControl", "category": "input", "layer2": "vsSlider", "value": true, "props": { "value": { "type": "number", "editor": "number" }, "min": { "type": "number", "editor": "number", "default": 0 }, "max": { "type": "number", "editor": "number", "default": 100 }, "step": { "type": "number", "editor": "number", "default": 1 }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "input", "data": "{ value: number }" }, { "name": "change", "data": "{ value: number }" }] } }, { "name": "VProgress", "meta": { "name": "VProgress", "extends": "VControl", "category": "input", "layer2": "vsProgress", "props": { "value": { "type": "number", "editor": "number" }, "max": { "type": "number", "editor": "number", "default": 100 }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "showValue": { "type": "boolean", "editor": "boolean", "default": false } } } }, { "name": "VButtonGroup", "meta": { "name": "VButtonGroup", "extends": "VControl", "category": "display", "layer2": "vsButtonGroup", "props": { "buttons": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "attached": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "click", "data": "{ action: string }" }] } }, { "name": "VBadge", "meta": { "name": "VBadge", "extends": "VControl", "category": "display", "layer2": "vsBadge", "props": { "label": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["neutral", "primary", "success", "warning", "danger", "info"] }, "dot": { "type": "boolean", "editor": "boolean", "default": false } } } }, { "name": "VTag", "meta": { "name": "VTag", "extends": "VControl", "category": "display", "layer2": "vsTag", "props": { "label": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["neutral", "primary", "success", "warning", "danger", "info"] }, "value": { "type": "string", "editor": "text" }, "removable": { "type": "boolean", "editor": "boolean", "default": false }, "removeLabel": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "remove", "data": "{ value: string }" }] } }, { "name": "VAvatar", "meta": { "name": "VAvatar", "extends": "VControl", "category": "display", "layer2": "vsAvatar", "props": { "name": { "type": "string", "editor": "text" }, "src": { "type": "string", "editor": "text" }, "alt": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" } } } }, { "name": "VAlert", "meta": { "name": "VAlert", "extends": "VControl", "category": "display", "layer2": "vsAlert", "props": { "message": { "type": "string", "editor": "text" }, "title": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["info", "success", "warning", "danger"] }, "dismissible": { "type": "boolean", "editor": "boolean", "default": false }, "dismissLabel": { "type": "string", "editor": "text" } }, "events": [{ "name": "dismiss", "data": "{}" }] } }, { "name": "VCard", "meta": { "name": "VCard", "extends": "VControl", "category": "display", "layer2": "vsCard", "props": { "title": { "type": "string", "editor": "text" }, "subtitle": { "type": "string", "editor": "text" }, "actions": { "type": "string", "editor": "text" }, "body": { "type": "string", "editor": "text" }, "footer": { "type": "string", "editor": "text" }, "headingLevel": { "type": "enum", "editor": "select", "options": [2, 3, 4, 5, 6] } } } }, { "name": "VDescriptions", "meta": { "name": "VDescriptions", "extends": "VControl", "category": "display", "layer2": "vsDescriptions", "props": { "items": { "type": "array", "editor": "json" }, "columns": { "type": "enum", "editor": "select", "options": [1, 2, 3, 4] }, "title": { "type": "string", "editor": "text" } } } }, { "name": "VStatCard", "meta": { "name": "VStatCard", "extends": "VControl", "category": "display", "layer2": "vsStatCard", "props": { "label": { "type": "string", "editor": "text" }, "value": { "type": "string", "editor": "text" }, "format": { "type": "object", "editor": "json" }, "delta": { "type": "number", "editor": "number" }, "deltaLabel": { "type": "string", "editor": "text" }, "description": { "type": "string", "editor": "text" }, "icon": { "type": "string", "editor": "text" } } } }, { "name": "VTimeline", "meta": { "name": "VTimeline", "extends": "VControl", "category": "display", "layer2": "vsTimeline", "props": { "items": { "type": "array", "editor": "json" }, "timeFormat": { "type": "object", "editor": "json" } } } }, { "name": "VEmptyState", "meta": { "name": "VEmptyState", "extends": "VControl", "category": "display", "layer2": "vsEmptyState", "props": { "title": { "type": "string", "editor": "text" }, "description": { "type": "string", "editor": "text" }, "icon": { "type": "string", "editor": "text" }, "action": { "type": "string", "editor": "text" } } } }, { "name": "VSkeleton", "meta": { "name": "VSkeleton", "extends": "VControl", "category": "display", "layer2": "vsSkeleton", "props": { "variant": { "type": "enum", "editor": "select", "options": ["text", "rect", "circle"] }, "lines": { "type": "number", "editor": "number" } } } }, { "name": "VSpinner", "meta": { "name": "VSpinner", "extends": "VControl", "category": "display", "layer2": "vsSpinner", "props": { "label": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" } } } }, { "name": "VTooltip", "meta": { "name": "VTooltip", "extends": "VControl", "category": "display", "layer2": "vsTooltip", "props": { "text": { "type": "string", "editor": "text" }, "trigger": { "type": "function", "editor": "code" }, "placement": { "type": "enum", "editor": "select", "options": ["top", "bottom", "start", "end"] } } } }, { "name": "VNumberInput", "meta": { "name": "VNumberInput", "extends": "VControl", "category": "input", "layer2": "vfNumberInput", "value": true, "props": { "value": { "type": "number", "editor": "number" }, "min": { "type": "number", "editor": "number" }, "max": { "type": "number", "editor": "number" }, "step": { "type": "number", "editor": "number" }, "placeholder": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "decrementLabel": { "type": "string", "editor": "text" }, "incrementLabel": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: number | null }" }] } }, { "name": "VSearchInput", "meta": { "name": "VSearchInput", "extends": "VControl", "category": "input", "layer2": "vfSearchInput", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "ariaLabel": { "type": "string", "editor": "text" }, "clearLabel": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "debounce": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "clear", "signature": "clear(): void" }, { "name": "focus", "signature": "focus(): void" }], "events": [{ "name": "search", "data": "{ value: string }" }, { "name": "clear", "data": "{}" }] } }, { "name": "VPasswordInput", "meta": { "name": "VPasswordInput", "extends": "VControl", "category": "input", "layer2": "vfPasswordInput", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "visible": { "type": "boolean", "editor": "boolean", "default": false }, "autocomplete": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "minlength": { "type": "number", "editor": "number" }, "maxlength": { "type": "number", "editor": "number" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "showLabel": { "type": "string", "editor": "text" }, "hideLabel": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "toggle", "signature": "toggle(visible?: boolean): void" }], "events": [{ "name": "input", "data": "{ value: string }" }, { "name": "change", "data": "{ value: string }" }, { "name": "toggle", "data": "{ visible: boolean }" }] } }, { "name": "VChipsInput", "meta": { "name": "VChipsInput", "extends": "VControl", "category": "input", "layer2": "vfChipsInput", "value": true, "props": { "value": { "type": "array", "editor": "json" }, "placeholder": { "type": "string", "editor": "text" }, "max": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "addChip", "signature": "addChip(text: string): boolean" }, { "name": "removeChip", "signature": "removeChip(text: string): void" }], "events": [{ "name": "change", "data": "{ value: string[] }" }] } }, { "name": "VRating", "meta": { "name": "VRating", "extends": "VControl", "category": "input", "layer2": "vfRating", "value": true, "props": { "value": { "type": "number", "editor": "number", "default": 0 }, "max": { "type": "number", "editor": "number", "default": 5 }, "readonly": { "type": "boolean", "editor": "boolean", "default": false }, "label": { "type": "string", "editor": "text" }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" } }, "events": [{ "name": "change", "data": "{ value: number }" }] } }, { "name": "VFileInput", "meta": { "name": "VFileInput", "extends": "VControl", "category": "input", "value": true, "props": { "value": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "accept": { "type": "string", "editor": "text" }, "multiple": { "type": "boolean", "editor": "boolean", "default": false }, "maxSize": { "type": "number", "editor": "number" }, "maxFiles": { "type": "number", "editor": "number" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "buttonLabel": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "clear", "signature": "clear(): void" }, { "name": "focus", "signature": "focus(): void" }], "events": [{ "name": "change", "data": "{ files: File[] }" }, { "name": "remove", "data": "{ file: File }" }, { "name": "reject", "data": "{ file: File, reason: 'type' | 'size' | 'count', message: string }" }] } }, { "name": "VSelectButton", "meta": { "name": "VSelectButton", "extends": "VControl", "category": "input", "layer2": "vfSelectButton", "value": true, "props": { "options": { "type": "array", "editor": "json" }, "value": { "type": "string", "editor": "text" }, "multiple": { "type": "boolean", "editor": "boolean", "default": false }, "label": { "type": "string", "editor": "text" }, "ariaLabel": { "type": "string", "editor": "text" }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" } }, "events": [{ "name": "change", "data": "{ value: string | string[] }" }] } }, { "name": "VMaskedInput", "meta": { "name": "VMaskedInput", "extends": "VControl", "category": "input", "layer2": "vfMaskedInput", "value": true, "props": { "mask": { "type": "string", "editor": "text" }, "value": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "autocomplete": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getRawValue", "signature": "getRawValue(): string" }], "events": [{ "name": "input", "data": "{ value: string; raw: string }" }, { "name": "change", "data": "{ value: string; raw: string }" }] } }, { "name": "VDatePicker", "meta": { "name": "VDatePicker", "extends": "VControl", "category": "input", "layer2": "vfDatePicker", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "placeholder": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "getDate", "signature": "getDate(): Date | null" }], "events": [{ "name": "change", "data": "{ value: string; date: Date | null }" }] } }, { "name": "VTimePicker", "meta": { "name": "VTimePicker", "extends": "VControl", "category": "input", "layer2": "vfTimePicker", "value": true, "props": { "value": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "step": { "type": "number", "editor": "number" }, "placeholder": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "label": { "type": "string", "editor": "text" }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "name": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false } }, "events": [{ "name": "change", "data": "{ value: string }" }] } }, { "name": "VDateRangePicker", "meta": { "name": "VDateRangePicker", "extends": "VControl", "category": "input", "layer2": "vfDateRangePicker", "value": true, "props": { "start": { "type": "string", "editor": "text" }, "end": { "type": "string", "editor": "text" }, "min": { "type": "string", "editor": "text" }, "max": { "type": "string", "editor": "text" }, "names": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "startLabel": { "type": "string", "editor": "text" }, "endLabel": { "type": "string", "editor": "text" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "readonly": { "type": "boolean", "editor": "boolean", "default": false }, "required": { "type": "boolean", "editor": "boolean", "default": false }, "hint": { "type": "string", "editor": "text" }, "error": { "type": "string", "editor": "text" } }, "events": [{ "name": "change", "data": "{ start: string; end: string; startDate: Date | null; endDate: Date | null }" }] } }, { "name": "VListView", "meta": { "name": "VListView", "extends": "VControl", "category": "display", "layer2": "vfListView", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "render": { "type": "function", "editor": "code" }, "itemKey": { "type": "string", "editor": "text" }, "selectable": { "type": "enum", "editor": "select", "options": ["none", "single", "multiple"] }, "selected": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" } }, "methods": [{ "name": "setItems", "signature": "setItems(items: unknown[]): void" }], "events": [{ "name": "select", "data": "{ value: string | string[]; items: unknown[] }" }] } }, { "name": "VCarousel", "meta": { "name": "VCarousel", "extends": "VControl", "category": "display", "layer2": "vfCarousel", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" }, "index": { "type": "number", "editor": "number", "default": 0 }, "loop": { "type": "boolean", "editor": "boolean", "default": false }, "autoplay": { "type": "number", "editor": "number" }, "showDots": { "type": "boolean", "editor": "boolean", "default": true } }, "methods": [{ "name": "next", "signature": "next(): void" }, { "name": "prev", "signature": "prev(): void" }, { "name": "goTo", "signature": "goTo(index: number): void" }, { "name": "play", "signature": "play(): void" }, { "name": "pause", "signature": "pause(): void" }], "events": [{ "name": "change", "data": "{ index: number }" }] } }, { "name": "VBreadcrumb", "meta": { "name": "VBreadcrumb", "extends": "VControl", "category": "navigation", "layer2": "vsBreadcrumb", "props": { "items": { "type": "array", "editor": "json" }, "label": { "type": "string", "editor": "text" } } } }, { "name": "VPagination", "meta": { "name": "VPagination", "extends": "VControl", "category": "navigation", "layer2": "vfPagination", "value": true, "props": { "total": { "type": "number", "editor": "number" }, "page": { "type": "number", "editor": "number", "default": 1 }, "pageSize": { "type": "number", "editor": "number" }, "siblings": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "setTotal", "signature": "setTotal(total: number): void" }], "events": [{ "name": "change", "data": "{ page: number }" }] } }, { "name": "VTabs", "meta": { "name": "VTabs", "extends": "VControl", "category": "navigation", "layer2": "vfTabs", "value": true, "props": { "tabs": { "type": "array", "editor": "json" }, "active": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "select", "signature": "select(id: string): void" }], "events": [{ "name": "change", "data": "{ id: string; index: number }" }] } }, { "name": "VAccordion", "meta": { "name": "VAccordion", "extends": "VControl", "category": "navigation", "layer2": "vfAccordion", "value": true, "props": { "items": { "type": "array", "editor": "json" }, "open": { "type": "array", "editor": "json" }, "headingLevel": { "type": "enum", "editor": "select", "options": [2, 3, 4, 5, 6], "default": 3 }, "multiple": { "type": "boolean", "editor": "boolean", "default": false } }, "methods": [{ "name": "open", "signature": "open(id: string): void" }, { "name": "close", "signature": "close(id: string): void" }, { "name": "toggle", "signature": "toggle(id: string): void" }], "events": [{ "name": "toggle", "data": "{ id: string; open: boolean; openIds: string[] }" }] } }, { "name": "VStepper", "meta": { "name": "VStepper", "extends": "VControl", "category": "navigation", "layer2": "vfStepper", "value": true, "props": { "steps": { "type": "array", "editor": "json" }, "active": { "type": "number", "editor": "number", "default": 0 }, "clickable": { "type": "boolean", "editor": "boolean", "default": false }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "next", "signature": "next(): void" }, { "name": "prev", "signature": "prev(): void" }, { "name": "goTo", "signature": "goTo(index: number): void" }], "events": [{ "name": "change", "data": "{ index: number }" }] } }, { "name": "VModal", "meta": { "name": "VModal", "extends": "VControl", "category": "overlay", "layer2": "vfModal", "props": { "title": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "content": { "type": "string", "editor": "text" }, "footer": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "dismissible": { "type": "boolean", "editor": "boolean", "default": true }, "initialFocus": { "type": "string", "editor": "text" }, "closeLabel": { "type": "string", "editor": "text" } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(reason?: string): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "open", "data": "{}" }, { "name": "close", "data": "{ reason: string }" }, { "name": "action", "data": "{ action: string }" }] } }, { "name": "VDrawer", "meta": { "name": "VDrawer", "extends": "VControl", "category": "overlay", "layer2": "vfDrawer", "props": { "title": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "content": { "type": "string", "editor": "text" }, "footer": { "type": "string", "editor": "text" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "dismissible": { "type": "boolean", "editor": "boolean", "default": true }, "initialFocus": { "type": "string", "editor": "text" }, "closeLabel": { "type": "string", "editor": "text" }, "side": { "type": "enum", "editor": "select", "options": ["end", "start", "bottom"], "default": "end" } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(reason?: string): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "open", "data": "{}" }, { "name": "close", "data": "{ reason: string }" }, { "name": "action", "data": "{ action: string }" }] } }, { "name": "VConfirm", "meta": { "name": "VConfirm", "extends": "VControl", "category": "overlay", "layer2": "vfConfirm", "props": { "title": { "type": "string", "editor": "text" }, "message": { "type": "string", "editor": "text" }, "confirmLabel": { "type": "string", "editor": "text" }, "cancelLabel": { "type": "string", "editor": "text" }, "variant": { "type": "enum", "editor": "select", "options": ["primary", "danger"], "default": "primary" } }, "methods": [{ "name": "open", "signature": "open(): Promise<boolean>" }, { "name": "close", "signature": "close(reason?: string): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }] } }, { "name": "VToast", "meta": { "name": "VToast", "extends": "VControl", "category": "overlay", "layer2": "vfToast", "props": { "position": { "type": "enum", "editor": "select", "options": ["bottom-end", "bottom-start", "bottom-center", "top-end", "top-start", "top-center"] }, "duration": { "type": "number", "editor": "number" }, "max": { "type": "number", "editor": "number" }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "show", "signature": "show(options: object): string" }, { "name": "dismiss", "signature": "dismiss(id: string): void" }, { "name": "clear", "signature": "clear(): void" }] } }, { "name": "VDropdown", "meta": { "name": "VDropdown", "extends": "VControl", "category": "overlay", "layer2": "vfDropdown", "props": { "trigger": { "type": "object", "editor": "json" }, "items": { "type": "array", "editor": "json" }, "placement": { "type": "enum", "editor": "select", "options": ["bottom-start", "bottom-end", "top-start", "top-end"] }, "label": { "type": "string", "editor": "text" } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "select", "data": "{ action: string | undefined; item: unknown }" }] } }, { "name": "VPopover", "meta": { "name": "VPopover", "extends": "VControl", "category": "overlay", "layer2": "vfPopover", "props": { "trigger": { "type": "object", "editor": "json" }, "content": { "type": "string", "editor": "text" }, "title": { "type": "string", "editor": "text" }, "label": { "type": "string", "editor": "text" }, "placement": { "type": "enum", "editor": "select", "options": ["bottom-start", "bottom-end", "top-start", "top-end"] } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "open", "data": "{}" }, { "name": "close", "data": "{ reason: string }" }] } }, { "name": "VSplitButton", "meta": { "name": "VSplitButton", "extends": "VControl", "category": "navigation", "layer2": "vfSplitButton", "props": { "label": { "type": "string", "editor": "text" }, "action": { "type": "string", "editor": "text" }, "items": { "type": "array", "editor": "json" }, "variant": { "type": "enum", "editor": "select", "options": ["secondary", "primary", "danger", "ghost"], "default": "secondary" }, "size": { "type": "enum", "editor": "select", "options": ["md", "sm", "lg"], "default": "md" }, "disabled": { "type": "boolean", "editor": "boolean", "default": false }, "menuLabel": { "type": "string", "editor": "text" }, "placement": { "type": "enum", "editor": "select", "options": ["bottom-start", "bottom-end", "top-start", "top-end"] } }, "methods": [{ "name": "open", "signature": "open(): void" }, { "name": "close", "signature": "close(): void" }, { "name": "isOpen", "signature": "isOpen(): boolean" }], "events": [{ "name": "click", "data": "{ action: string | undefined }" }, { "name": "select", "data": "{ action: string | undefined; item: unknown }" }] } }, { "name": "VTable", "meta": { "name": "VTable", "extends": "VControl", "category": "data", "layer2": "vsTable", "props": { "columns": { "type": "array", "editor": "json" }, "data": { "type": "array", "editor": "json" }, "sort": { "type": "object", "editor": "json" }, "rowKey": { "type": "string", "editor": "text", "default": "id" }, "selected": { "type": "array", "editor": "json" }, "caption": { "type": "string", "editor": "text" }, "emptyText": { "type": "string", "editor": "text" }, "loading": { "type": "boolean", "editor": "boolean", "default": false }, "indexBase": { "type": "number", "editor": "number" } }, "events": [{ "name": "sort", "data": "{ key: string }" }, { "name": "rowClick", "data": "{ key: string }" }] } }, { "name": "VSparkline", "meta": { "name": "VSparkline", "extends": "VControl", "category": "data", "layer2": "vsSparkline", "props": { "data": { "type": "array", "editor": "json" }, "type": { "type": "enum", "editor": "select", "options": ["line", "bar"], "default": "line" }, "label": { "type": "string", "editor": "text" }, "format": { "type": "object", "editor": "json" } } } }];
  function metaOf(name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].meta;
    throw new Error("layer3/catalog.json has no class " + name + ".");
  }
  __name(metaOf, "metaOf");

  // layer3/src/VClass.js
  var hasOwn2 = Object.prototype.hasOwnProperty;
  var DANGEROUS = ["__proto__", "constructor", "prototype"];
  var ACTION = /^[A-Za-z0-9_.:-]+$/;
  function stateOf(props, extra) {
    const state = {};
    const take = /* @__PURE__ */ __name(function(source) {
      for (const key in source) {
        if (hasOwn2.call(source, key) && DANGEROUS.indexOf(key) < 0 && typeof source[key] !== "function") state[key] = source[key];
      }
    }, "take");
    take(props);
    if (extra) take(extra);
    return state;
  }
  __name(stateOf, "stateOf");
  function isPromise(value) {
    return !!value && typeof value.then === "function";
  }
  __name(isPromise, "isPromise");
  function VClass(props) {
    const self = this;
    this.props = props || {};
    this._kids = [];
    this._outside = [];
    this._live = false;
    this._gone = false;
    reservedNames(this, VClass.prototype);
    const first = this.onInit(this.props);
    const later = isPromise(first) ? first : null;
    const hasTemplate = this.template !== VClass.prototype.template;
    this.vfunc = vf_default.vfunc({
      tag: this.rootTag(),
      state: stateOf(this.props, later ? null : first),
      render: hasTemplate ? function(state) {
        return self.template(state);
      } : void 0,
      events: this._events(),
      delegates: this._delegates(),
      onMount: /* @__PURE__ */ __name(function() {
        self._engineMounted();
      }, "onMount"),
      onUpdate: /* @__PURE__ */ __name(function() {
        self._applyRoot();
        self.onUpdate();
      }, "onUpdate"),
      onDestroy: /* @__PURE__ */ __name(function() {
        self.onDestroy();
      }, "onDestroy"),
      onError: /* @__PURE__ */ __name(function(err) {
        self._fail(err);
      }, "onError")
    });
    this._applyRoot();
    const step = /* @__PURE__ */ __name(function(name) {
      return function() {
        if (!self._gone) return self[name]();
      };
    }, "step");
    this.ready = Promise.resolve(later).then(function(extra) {
      if (extra && typeof extra === "object" && !self._gone) self.vfunc.setState(stateOf({}, extra));
    }).then(step("makeControls")).then(step("makeLayout")).then(step("refreshControls")).then(function() {
      return self;
    }).then(null, function(err) {
      self._fail(err);
      throw err;
    });
    this.ready.then(null, function() {
    });
  }
  __name(VClass, "VClass");
  var proto = VClass.prototype;
  Object.defineProperty(proto, "$node", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.$node;
  }, "get"), configurable: true });
  Object.defineProperty(proto, "state", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.state;
  }, "get"), configurable: true });
  Object.defineProperty(proto, "refs", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.refs;
  }, "get"), configurable: true });
  Object.defineProperty(proto, "ids", { get: /* @__PURE__ */ __name(function() {
    return this.vfunc.ids;
  }, "get"), configurable: true });
  proto.setState = function(patch) {
    this.vfunc.setState(patch);
  };
  proto.refresh = function() {
    this.vfunc.refresh();
  };
  proto.onInit = function() {
  };
  proto.template = function() {
    return "";
  };
  proto.delegates = function() {
    return {};
  };
  proto.rootTag = function() {
    return "div";
  };
  proto.rootAttrs = function() {
    return {};
  };
  proto.makeControls = function() {
  };
  proto.makeLayout = function() {
  };
  proto.refreshControls = function() {
  };
  proto.onMount = function() {
  };
  proto.onUpdate = function() {
  };
  proto.onDestroy = function() {
  };
  proto.onError = function(err) {
    if (typeof console !== "undefined" && console.error) console.error("[vfunc-class] " + (this.constructor.meta && this.constructor.meta.name || "VClass") + ":", err);
  };
  proto._fail = function(err) {
    try {
      this.onError(err);
    } catch (inner) {
    }
  };
  proto._events = function() {
    const out = [];
    const map = this.delegates() || {};
    for (const key in map) {
      if (!hasOwn2.call(map, key) || key.indexOf(" ") >= 0) continue;
      out.push({ eventType: key, onEvent: this._handler(map[key], key) });
    }
    return out;
  };
  proto._delegates = function() {
    const out = [];
    const map = this.delegates() || {};
    for (const key in map) {
      if (!hasOwn2.call(map, key)) continue;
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
  proto._handler = function(method, label) {
    const self = this;
    return function(e) {
      const fn = typeof method === "function" ? method : self[method];
      if (typeof fn !== "function") {
        missingMethod(self, method, label);
        return;
      }
      e.sender = self;
      fn.call(self, e);
    };
  };
  proto._applyRoot = function() {
    const root = this.$node;
    const attrs = this.rootAttrs(this.state) || {};
    root.setAttribute("data-vf-class", this.constructor.meta && this.constructor.meta.name || "VClass");
    for (const name in attrs) {
      if (!hasOwn2.call(attrs, name) || /^on|^srcdoc$/i.test(name)) continue;
      const value = attrs[name];
      if (value === null || value === void 0 || value === false) root.removeAttribute(name);
      else root.setAttribute(name, value === true ? "" : /^(href|src|action|formaction|poster|xlink:href)$/i.test(name) ? vf_default.safeUrl(value) : String(value));
    }
  };
  proto._engineMounted = function() {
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
  proto._mountInto = function(parent) {
    this.vfunc.mount(parent);
  };
  proto.mount = function(parent) {
    const self = this;
    return this.ready.then(function() {
      if (!self._gone) self.vfunc.mount(parent);
      return self;
    });
  };
  proto.destroy = function() {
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
        const node = kid.node;
        if (node && node.parentNode) node.parentNode.removeChild(node);
      } else {
        child.destroy();
      }
    } catch (err) {
      owner._fail(err);
    }
  }
  __name(release, "release");
  proto.slot = function(ref, className) {
    return className ? vf_default.html`<div class="${className}" data-ref="${ref}" data-vf-keep="${ref}"></div>` : vf_default.html`<div data-ref="${ref}" data-vf-keep="${ref}"></div>`;
  };
  proto.place = function(ref) {
    return this.refs[ref] || null;
  };
  proto.add = function(child, ref, options) {
    if (this._gone) {
      addAfterDestroy(this);
      return child;
    }
    const node = child && (child.$node || (child.nodeType ? child : null));
    if (!node) throw new TypeError("add(child): expected an instance with a $node or a DOM node.");
    let slot = ref ? this.place(ref) : this.$node;
    if (!slot) {
      noSlot(this, ref);
      slot = this.$node;
    }
    const kid = {
      child,
      node,
      ref: ref || "",
      keep: !!(options && options.keep) || !child.$node,
      internal: !!(options && options.internal),
      pending: false
    };
    slot.appendChild(node);
    this._kids.push(kid);
    if (child.$node) {
      if (this._live) mountKid(kid, slot);
      else kid.pending = true;
    }
    return child;
  };
  proto.remove = function(child) {
    for (let i = 0; i < this._kids.length; i++) {
      if (this._kids[i].child === child) {
        const kid = this._kids.splice(i, 1)[0];
        release(this, kid);
        return true;
      }
    }
    return false;
  };
  proto.children = function() {
    const out = [];
    for (let i = 0; i < this._kids.length; i++) out.push(this._kids[i].child);
    return out;
  };
  proto.listen = function(target2, type, fn, options) {
    const entry = { target: target2, type, fn, options };
    target2.addEventListener(type, fn, options);
    this._outside.push(entry);
    const self = this;
    return function() {
      const at = self._outside.indexOf(entry);
      if (at >= 0) {
        self._outside.splice(at, 1);
        target2.removeEventListener(type, fn, options);
      }
    };
  };
  proto.toJSON = function() {
    const meta = this.constructor.meta || {};
    const props = {};
    const state = this.state;
    const known = meta.props || null;
    for (const key in state) {
      if (hasOwn2.call(state, key) && (!known || hasOwn2.call(known, key))) props[key] = state[key];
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
  VClass.extend = function(members2, statics) {
    return extendClass(this, members2, statics);
  };
  VClass.register = registry.register;
  VClass.get = registry.get;
  VClass.list = registry.list;
  VClass.create = registry.create;
  VClass.meta = metaOf("VClass");
  registry.register(VClass);

  // layer3/src/VControl.js
  var hasOwn3 = Object.prototype.hasOwnProperty;
  function VControl(props) {
    VClass.call(this, props);
    constructorProps(this, props);
  }
  __name(VControl, "VControl");
  inherit(VControl, VClass);
  var proto2 = VControl.prototype;
  proto2.getProp = function(name) {
    return this.state[name];
  };
  proto2.setProp = function(name, value) {
    const patch = {};
    patch[name] = value;
    this.setProps(patch);
  };
  proto2.setProps = function(patch) {
    const known = this.constructor.meta && this.constructor.meta.props;
    const data = {};
    let fns = null;
    for (const key in patch) {
      if (!hasOwn3.call(patch, key)) continue;
      if (known && !hasOwn3.call(known, key)) unknownProp(this, key);
      if (typeof patch[key] === "function") {
        (this._fn || (this._fn = {}))[key] = patch[key];
        (fns || (fns = {}))[key] = patch[key];
      } else {
        data[key] = patch[key];
      }
    }
    this.applyProps(data, fns);
  };
  proto2.applyProps = function(patch) {
    this.setState(patch);
  };
  proto2.on = function(name, fn) {
    const meta = this.constructor.meta;
    const events = meta && (meta.events || (meta.layer2 ? [] : null));
    if (events && !hasEvent(events, name)) unknownEvent(this, name);
    const handlers = this._handlers || (this._handlers = {});
    (handlers[name] = handlers[name] || []).push(fn);
    return this;
  };
  proto2.off = function(name, fn) {
    const list2 = this._handlers && this._handlers[name];
    if (!list2) return this;
    if (fn === void 0) {
      this._handlers[name] = [];
    } else {
      const at = list2.indexOf(fn);
      if (at >= 0) list2.splice(at, 1);
    }
    return this;
  };
  proto2.emit = function(name, event, data) {
    const list2 = this._handlers && this._handlers[name];
    if (!list2 || !list2.length) return;
    const copy2 = list2.slice();
    for (let i = 0; i < copy2.length; i++) {
      try {
        copy2[i]({ sender: this, event: event || null, data: data || {} });
      } catch (err) {
        this._fail(err);
      }
    }
  };
  proto2.isDisabled = function() {
    return !!this.state.disabled;
  };
  proto2.setDisabled = function(disabled) {
    this.setProp("disabled", !!disabled);
  };
  proto2.isReadonly = function() {
    return !!this.state.readonly;
  };
  proto2.setReadonly = function(readonly) {
    this.setProp("readonly", !!readonly);
  };
  proto2.getValue = function() {
    return this.state.value;
  };
  proto2.setValue = function(value) {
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
  var hasOwn4 = Object.prototype.hasOwnProperty;
  function functionProps(self, meta) {
    const out = {};
    for (const key in meta.props) {
      if (!hasOwn4.call(meta.props, key) || meta.props[key].type !== "function") continue;
      const v = self._fn && hasOwn4.call(self._fn, key) ? self._fn[key] : self.props[key];
      if (typeof v === "function") out[key] = v;
    }
    return out;
  }
  __name(functionProps, "functionProps");
  function layer2Props(meta, state, fns, force) {
    const out = {};
    for (const key in meta.props) {
      if (hasOwn4.call(meta.props, key) && state[key] !== void 0) out[key] = state[key];
    }
    for (const key in fns) if (hasOwn4.call(fns, key)) out[key] = fns[key];
    for (const key in force) if (hasOwn4.call(force, key)) out[key] = force[key];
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
    const proto17 = Control.prototype;
    proto17.rootTag = function() {
      return "span";
    };
    proto17.rootAttrs = function() {
      return { class: "v-control" };
    };
    if (spec.tier === "S") {
      const events = spec.events || [];
      proto17.template = function(state) {
        return ui_default[layer2](layer2Props(meta, state, functionProps(this, meta), spec.force));
      };
      proto17.delegates = function() {
        const map = {};
        events.forEach(function(item, i) {
          map[item.action ? item.dom + " " + item.action : item.dom] = "_ev" + i;
        });
        return map;
      };
      events.forEach(function(item, i) {
        proto17["_ev" + i] = function(e) {
          const data = item.read ? item.read.call(this, e) : {};
          if (data === null) return;
          if (item.sync) for (let k = 0; k < item.sync.length; k++) this.state[item.sync[k]] = data[item.sync[k]];
          this.emit(item.event, e.event, data);
        };
      });
    } else {
      if (!spec.detached) proto17.template = function() {
        return this.slot("inner");
      };
      proto17.makeControls = function() {
        const self = this;
        const props = layer2Props(meta, this.state, functionProps(this, meta), spec.force);
        if (spec.lib && this.props.lib != null) props.lib = this.props.lib;
        const callbacks = spec.callbacks || {};
        Object.keys(callbacks).forEach(function(event) {
          props[callbacks[event]] = function(e) {
            self.emit(event, e.event, e.data);
          };
        });
        const inner = ui_default[layer2](props);
        this._inner = spec.detached ? inner : this.add(inner, "inner");
      };
      if (spec.detached) {
        proto17.onDestroy = function() {
          if (this._inner) this._inner.destroy();
        };
      }
      proto17.applyProps = function(patch, fns) {
        this.setState(patch);
        if (this._inner) this._inner.setState(layer2Props(meta, patch, fns || {}, spec.force));
      };
      proto17.toJSON = function() {
        const json = VClass.prototype.toJSON.call(this);
        if (meta.value && this._inner && hasOwn4.call(meta.props, valueProp)) json.props[valueProp] = this._inner.getValue();
        return json;
      };
      const alias = spec.alias || {};
      (meta.methods || []).forEach(function(method) {
        const target2 = hasOwn4.call(alias, method.name) ? alias[method.name] : method.name;
        const setter = /^set([A-Z]\w*)$/.exec(method.name);
        const key = setter ? setter[1].charAt(0).toLowerCase() + setter[1].slice(1) : null;
        const mirrors = !!key && hasOwn4.call(meta.props, key);
        proto17[method.name] = function() {
          const args = arguments;
          const self = this;
          if (mirrors && args.length) this.state[key] = args[0];
          if (!this._inner) return this.ready.then(function() {
            return self._inner[target2].apply(self._inner, args);
          });
          return this._inner[target2].apply(this._inner, args);
        };
      });
    }
    if (meta.value) {
      if (spec.tier === "S") {
        proto17.getValue = function() {
          return this.state[valueProp];
        };
        proto17.setValue = function(value) {
          const patch = {};
          patch[valueProp] = value;
          this.setProps(patch);
        };
      } else {
        proto17.getValue = function() {
          return this._inner ? this._inner.getValue() : this.state[valueProp];
        };
        proto17.setValue = function(value) {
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
  var ALIGNS = ["stretch", "start", "center", "end"];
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
      "data-align": pick(this, "align", state.align, ALIGNS),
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
    const title = state.title ? vf_default.html`<div class="v-frame__title" data-ref="title">${state.title}</div>` : "";
    return vf_default.html`${title}${this.slot("body", "v-frame__body")}`;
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
  function msg(key, override, params) {
    if (override != null && override !== "") return override;
    return vf_default.t(key, params);
  }
  __name(msg, "msg");

  // layer3/src/containers/VSplitter.js
  var STEP = 0.05;
  function VSplitter(props) {
    VClass.call(this, props);
  }
  __name(VSplitter, "VSplitter");
  inherit(VSplitter, VClass);
  var proto3 = VSplitter.prototype;
  proto3.onInit = function(props) {
    const p = props || {};
    const min = limit(p.min, 0.1, 0, 0.5);
    return {
      orientation: p.orientation === "vertical" ? "vertical" : "horizontal",
      min,
      ratio: limit(p.ratio, 0.5, min, 1 - min)
    };
  };
  proto3.makeLayout = function() {
    this.onUpdate();
  };
  proto3.onUpdate = function() {
    const first = this.refs.first;
    if (first) first.style.setProperty("flex-basis", percent(this.state.ratio));
  };
  proto3.rootAttrs = function(state) {
    return { class: "v-splitter", "data-orientation": state.orientation };
  };
  proto3.template = function(state) {
    const horizontal = state.orientation !== "vertical";
    return vf_default.html`${this.slot("first", "v-splitter__first")}<div class="v-splitter__bar" role="separator" tabindex="0" data-action="split" aria-orientation="${horizontal ? "vertical" : "horizontal"}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(state.ratio * 100)}" aria-label="${msg("splitter.label", state.label)}"></div>${this.slot("second", "v-splitter__second")}`;
  };
  proto3.delegates = function() {
    return { "keydown split": "onKey", "pointerdown split": "onDown" };
  };
  proto3.setRatio = function(ratio) {
    const min = this.state.min;
    this.setState({ ratio: limit(ratio, 0.5, min, 1 - min) });
  };
  proto3.onKey = function(e) {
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
  proto3.onDown = function(e) {
    const self = this;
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
      self.setRatio(from / size);
    }, "move");
    const stops = [];
    const stop = /* @__PURE__ */ __name(function() {
      while (stops.length) stops.pop()();
    }, "stop");
    stops.push(this.listen(document, "pointermove", move));
    stops.push(this.listen(document, "pointerup", stop));
    stops.push(this.listen(document, "pointercancel", stop));
  };
  function isRtl(node, horizontal) {
    return horizontal && typeof getComputedStyle === "function" && getComputedStyle(node).direction === "rtl";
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
  var proto4 = VContainer.prototype;
  proto4.rootAttrs = function() {
    return { class: "v-container" };
  };
  proto4.template = function() {
    return this.slot("main", "v-container__main");
  };
  proto4.load = function(Form, props) {
    const Class = typeof Form === "string" ? registry.get(Form) : Form;
    if (typeof Class !== "function") {
      return new Promise(function(resolve, reject) {
        reject(new Error('VContainer.load: no class "' + String(Form) + '".'));
      });
    }
    this.clear();
    const form = new Class(props);
    this._form = form;
    this.add(form, "main");
    return form.ready.then(function() {
      return form;
    });
  };
  proto4._put = function(instance) {
    this.clear();
    this._form = instance;
    this.add(instance, "main");
  };
  proto4.destroy = function() {
    this._form = null;
    VClass.prototype.destroy.call(this);
  };
  proto4.current = function() {
    return this._form || null;
  };
  proto4.clear = function() {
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
  var ALIGNS2 = ["start", "center", "end"];
  function presetOf(name) {
    switch (name) {
      case "add":
        return { label: msg("toolbar.add"), variant: "primary" };
      case "remove":
        return { label: msg("toolbar.remove"), variant: "danger" };
      case "save":
        return { label: msg("toolbar.save"), variant: "primary" };
      case "refresh":
        return { label: msg("toolbar.refresh") };
      case "excelDownload":
        return { label: msg("toolbar.excelDownload") };
      case "excelUpload":
        return { label: msg("toolbar.excelUpload"), upload: true, accept: ".xlsx" };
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
  var proto5 = VToolbar.prototype;
  proto5.rootAttrs = function(state) {
    return { class: "v-toolbar", role: "group", "aria-label": state.label || null };
  };
  proto5.template = function() {
    const places = ALIGNS2.map((align) => this.slot(align, "v-toolbar__" + align));
    const files = (this.props.items || []).map((item) => {
      const preset = presetOf(item.preset);
      return item.upload || preset.upload ? ui_default.html`<input type="file" hidden tabindex="-1" data-action="v-toolbar-file" data-key="${item.key}" accept="${item.accept || preset.accept || ""}">` : "";
    });
    return ui_default.html`${places}${files}`;
  };
  proto5.delegates = function() {
    return { "change v-toolbar-file": "onFile" };
  };
  proto5.makeControls = function() {
    const items = this.props.items || [];
    for (let i = 0; i < items.length; i++) this._addItem(items[i]);
  };
  proto5._addItem = function(item) {
    if (!item || !KEY.test(item.key || "")) throw new TypeError('VToolbar: an item needs a key made of letters, digits, "_" and "-".');
    const self = this;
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
        const input = self.$node.querySelector('input[data-key="' + item.key + '"]');
        if (input) input.click();
      } else {
        self._run(entry);
      }
    });
    this.add(button, ALIGNS2.indexOf(item.align) >= 0 ? item.align : "start", { internal: true });
    if (item.hidden) button.$node.hidden = true;
  };
  function entryOf(bar, key) {
    const list2 = bar._entries || [];
    for (let i = 0; i < list2.length; i++) if (list2[i].item.key === key) return list2[i];
    return null;
  }
  __name(entryOf, "entryOf");
  proto5.onFile = function(e) {
    const input = e.event.target;
    const entry = entryOf(this, input.getAttribute("data-key"));
    const file = input.files && input.files[0];
    input.value = "";
    if (entry && file) this._run(entry, file);
  };
  proto5._run = function(entry, file) {
    if (entry.busy) return;
    const self = this;
    const item = entry.item;
    const held = typeof document !== "undefined" && entry.button.$node.contains(document.activeElement);
    const done = /* @__PURE__ */ __name(function() {
      entry.busy = false;
      if (self._gone) return;
      entry.button.setProps({ loading: false });
      if (!held) return;
      entry.button.vfunc.refresh();
      const node = entry.button.$node.querySelector("button");
      if (node && (!document.activeElement || document.activeElement === document.body)) node.focus();
    }, "done");
    const fail = /* @__PURE__ */ __name(function(err) {
      done();
      self._fail(err);
    }, "fail");
    const act = /* @__PURE__ */ __name(function() {
      const result = item.onClick ? item.onClick.call(self, file, item.key) : self.onAction(item.key, file);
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
        message: item.confirm === true ? msg("toolbar.confirm") : item.confirm,
        variant: entry.button.getProp("variant") === "danger" ? "danger" : void 0
      });
      dialog.open().then(function(yes) {
        setTimeout(function() {
          dialog.destroy();
        }, 0);
        if (yes && !self._gone) act();
        else done();
      }).then(null, fail);
    } catch (err) {
      fail(err);
    }
  };
  proto5.onAction = function() {
  };
  proto5.button = function(key) {
    const entry = entryOf(this, key);
    return entry ? entry.button : null;
  };
  proto5.setDisabled = function(key, disabled) {
    const entry = entryOf(this, key);
    if (entry) entry.button.setProps({ disabled: disabled !== false });
  };
  proto5.setHidden = function(key, hidden) {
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
  var html = ui_default.html;
  function VFileInput(props) {
    VControl.call(this, props);
  }
  __name(VFileInput, "VFileInput");
  inherit(VFileInput, VControl);
  var proto6 = VFileInput.prototype;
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
  proto6.rootAttrs = function(state) {
    return { class: "v-fileinput", "data-disabled": !!(state.disabled || state.readonly) };
  };
  proto6.template = function(state) {
    const self = this;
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
          label: state.multiple ? msg("fileInput.chooseMany", state.buttonLabel) : msg("fileInput.choose", state.buttonLabel),
          disabled: locked,
          describedBy: a.describedBy
        });
        const accept = state.accept ? html` accept="${state.accept}"` : "";
        const multiple = state.multiple ? html` multiple` : "";
        const name = state.name ? html` name="${state.name}"` : "";
        const empty = files.length ? "" : html`<span class="v-fileinput__empty">${msg("fileInput.empty", state.emptyText)}</span>`;
        const list2 = files.length ? html`<ul class="v-fileinput__list">${files.map(function(file, i) {
          const remove = locked ? "" : html`<button type="button" class="v-fileinput__remove" data-action="remove" data-index="${i}" aria-label="${msg("fileInput.remove", null, { name: file.name })}">&times;</button>`;
          return html`<li class="v-fileinput__item"><span class="v-fileinput__name">${file.name}</span><span class="v-fileinput__size">${sizeText(file.size)}</span>${remove}</li>`;
        })}</ul>` : "";
        return html`<div class="v-fileinput__zone" data-action="zone">${button}${empty}<input type="file" hidden data-ref="native" data-action="pick" tabindex="-1"${accept}${multiple}${name}></div>${list2}`;
      }, "control")
    });
  };
  proto6.delegates = function() {
    return {
      "click open": "_open",
      "change pick": "_pick",
      "click remove": "_remove",
      "dragover zone": "_dragover",
      "dragleave zone": "_dragleave",
      "drop zone": "_drop"
    };
  };
  proto6._locked = function() {
    return !!(this.state.disabled || this.state.readonly);
  };
  proto6.open = function() {
    if (!this._locked() && this.refs.native) this.refs.native.click();
  };
  proto6.clear = function() {
    if (this._locked() || !(this.state.value || []).length) return;
    this._problem = "";
    this.setState({ value: [] });
    this.emit("change", null, { files: [] });
  };
  proto6.focus = function() {
    if (this.refs.open) this.refs.open.focus();
  };
  proto6.setValue = function(value) {
    this._problem = "";
    this.setState({ value: Array.isArray(value) ? value.slice() : value ? [value] : [] });
  };
  proto6._open = function() {
    this.open();
  };
  proto6._pick = function(e) {
    const input = e.event.target;
    this._take(Array.prototype.slice.call(input.files || []));
    input.value = "";
  };
  proto6._remove = function(e) {
    if (this._locked()) return;
    const list2 = (this.state.value || []).slice();
    const at = Number(e.event.target.closest('[data-action="remove"]').getAttribute("data-index"));
    if (!(at >= 0 && at < list2.length)) return;
    const gone = list2.splice(at, 1)[0];
    this._problem = "";
    this.setState({ value: list2 });
    this.emit("remove", e.event, { file: gone });
    this.emit("change", e.event, { files: list2 });
  };
  proto6._dragover = function(e) {
    if (this._locked()) return;
    e.event.preventDefault();
    this.$node.setAttribute("data-dragging", "");
  };
  proto6._dragleave = function() {
    this.$node.removeAttribute("data-dragging");
  };
  proto6._drop = function(e) {
    e.event.preventDefault();
    this.$node.removeAttribute("data-dragging");
    if (this._locked()) return;
    const dropped = e.event.dataTransfer && e.event.dataTransfer.files;
    this._take(Array.prototype.slice.call(dropped || []));
  };
  proto6._take = function(incoming) {
    const state = this.state;
    const multiple = !!state.multiple;
    const max = multiple ? state.maxFiles > 0 ? state.maxFiles : Infinity : 1;
    let next = multiple ? (state.value || []).slice() : [];
    const before = (state.value || []).slice();
    let problem = "";
    const self = this;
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
        const text = reason === "type" ? msg("fileInput.type", null, params) : reason === "size" ? msg("fileInput.size", null, params) : msg("fileInput.count", null, params);
        problem = problem || text;
        self.emit("reject", null, { file, reason, message: text });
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
  var textValue = /* @__PURE__ */ __name((e) => ({ value: target(e).value }), "textValue");
  var checkedValue = /* @__PURE__ */ __name((e) => ({ checked: !!target(e).checked, value: target(e).value }), "checkedValue");
  var NATIVE_TEXT = [
    { event: "input", dom: "input", read: textValue, sync: ["value"] },
    { event: "change", dom: "change", read: textValue, sync: ["value"] }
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
    const el = origin && origin.closest ? origin.closest("[data-action]") : null;
    return el && e.sender.$node.contains(el) ? el : null;
  }
  __name(actionOf, "actionOf");
  var VButtonGroup = defineControl({
    name: "VButtonGroup",
    tier: "S",
    events: [{
      event: "click",
      dom: "click",
      read(e) {
        const el = actionOf(e);
        return el ? { action: el.getAttribute("data-action") } : null;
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
  var hasOwn5 = Object.prototype.hasOwnProperty;
  var counter = 0;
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
  var proto7 = VTab.prototype;
  proto7.onInit = function(props) {
    const tabs = props && props.tabs || [];
    return { tabs, active: pickActive(tabs, props && props.active) };
  };
  proto7.rootAttrs = function(state) {
    const attrs = VBox.prototype.rootAttrs.call(this, state);
    attrs.class = "v-box v-tab";
    return attrs;
  };
  proto7.ensure = function() {
    if (this._bar) return;
    const self = this;
    counter += 1;
    this._base = "v-tab-" + counter;
    this._panels = {};
    const Bar = this.constructor.TabBar;
    this._barTabs = this.state.tabs;
    this._bar = new Bar({ id: this._base, tabs: barTabs(this.state.tabs), active: this.state.active, label: this.state.label });
    this._bar.on("change", function(e) {
      self._show(e.data.id);
    });
    this.add(this._bar, null, { internal: true });
    this._sync();
  };
  proto7.makeControls = function() {
    this.ensure();
  };
  proto7.onUpdate = function() {
    if (this._bar) this._sync();
  };
  proto7._sync = function() {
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
      if (!hasOwn5.call(this._panels, id) || seen[id]) continue;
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
  proto7.place = function(ref) {
    this.ensure();
    return hasOwn5.call(this._panels, ref) ? this._panels[ref] : VBox.prototype.place.call(this, ref);
  };
  proto7._show = function(id) {
    const tabs = this.state.tabs || [];
    for (let i = 0; i < tabs.length; i++) {
      if (String(tabs[i].id) !== String(id)) continue;
      if (tabs[i].disabled || String(this.state.active) === String(id)) return;
      this.setState({ active: tabs[i].id });
      this.onSelect(tabs[i].id, i);
      return;
    }
  };
  proto7.select = function(id) {
    this._show(id);
  };
  proto7.onSelect = function() {
  };
  proto7.getValue = function() {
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
  var proto8 = VLayoutForm.prototype;
  proto8.rootAttrs = function() {
    return { class: "v-layout-form" };
  };
  proto8.area = function(area) {
    return this.constructor.areas.indexOf(area) >= 0 ? this.slot(area, "v-layout-form__area v-layout-form__" + kebab(area)) : "";
  };
  proto8.template = function(state) {
    const has = /* @__PURE__ */ __name((area) => this.constructor.areas.indexOf(area) >= 0, "has");
    if (this.makeLayout !== VLayoutForm.prototype.makeLayout) layoutOverridden(this);
    const heading = state.title ? vf_default.html`<h2 class="v-layout-form__heading">${state.title}</h2>` : "";
    const info = /* @__PURE__ */ __name((left, right) => has(left) || has(right) ? vf_default.html`<div class="v-layout-form__info">${this.area(left)}${this.area(right)}</div>` : "", "info");
    const main = has("body") ? vf_default.html`<div class="v-layout-form__section">${info("bodyInfo", "bodyInfoButtons")}${this.area("body")}${this.area("bodyButtons")}</div>` : info("bodyInfo", "bodyInfoButtons");
    const second = has("body2") ? vf_default.html`<div class="v-layout-form__section">${info("body2Info", "body2InfoButtons")}${this.area("body2")}${this.area("body2Buttons")}</div>` : "";
    const bodies = second ? vf_default.html`<div class="v-layout-form__split">${main}${second}</div>` : main;
    return vf_default.html`${heading}${this.area("title")}${this.area("search")}${bodies}${this.area("kpi")}${this.area("cards")}${this.area("tabs")}${this.area("sections")}${this.area("globalButtons")}${this.area("footer")}`;
  };
  proto8.makeLayout = function() {
    const areas = this.constructor.areas;
    for (let i = 0; i < areas.length; i++) {
      const hook = this[hookName(areas[i])];
      const child = typeof hook === "function" ? hook.call(this) : null;
      if (child) this.add(child, areas[i]);
    }
  };
  [].concat(AREAS, ["kpi", "cards", "tabs", "sections"]).forEach(function(area) {
    proto8[hookName(area)] = function() {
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
  var proto9 = VSearchBodyForm.prototype;
  proto9.delegates = function() {
    return { keydown: "onKey" };
  };
  proto9.getSearchFields = function() {
    return null;
  };
  proto9.getSearchLayout = function() {
    const self = this;
    const bar = new VHBox({ gap: "sm", align: "center", wrap: true });
    const fields = this.getSearchFields();
    if (!fields && this.constructor.searchOptional) return null;
    if (fields) bar.add(fields);
    this._searchButton = new VButton({ label: msg("layoutForm.search"), variant: "primary" });
    const reset = new VButton({ label: msg("layoutForm.reset") });
    this._searchButton.on("click", function() {
      self.search();
    });
    reset.on("click", function() {
      self.onReset();
    });
    bar.add(this._searchButton);
    bar.add(reset);
    return bar;
  };
  proto9.search = function() {
    const self = this;
    const button = this._searchButton;
    const seq = this._searchSeq = (this._searchSeq || 0) + 1;
    const done = /* @__PURE__ */ __name(function() {
      if (button && seq === self._searchSeq) button.setProps({ loading: false });
    }, "done");
    if (button) button.setProps({ loading: true });
    return new Promise(function(resolve) {
      resolve(self.onSearch());
    }).then(done, function(err) {
      done();
      self._fail(err);
    });
  };
  proto9.onSearch = function() {
    return this.refreshControls();
  };
  proto9.onReset = function() {
  };
  proto9.onKey = function(e) {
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
  var proto10 = VDashboardForm.prototype;
  proto10.getKpiCards = function() {
    return [];
  };
  proto10.getWidgets = function() {
    return [];
  };
  proto10.refreshControls = function() {
    return this.refreshDashboard();
  };
  proto10.refreshDashboard = function() {
    const self = this;
    const seq = this._dashSeq = (this._dashSeq || 0) + 1;
    return Promise.all([this.getKpiCards(), this.getWidgets()]).then(function(both) {
      if (self._gone || seq !== self._dashSeq) return;
      drawDashboard(self, both[0] || [], both[1] || []);
    });
  };
  function drawDashboard(form, figures, widgets) {
    const made = form._drawn || [];
    for (let i = 0; i < made.length; i++) form.remove(made[i]);
    form._drawn = [];
    for (let j = 0; j < figures.length; j++) form._drawn.push(form.add(new VStatCard(figures[j]), "kpi"));
    const columns = COLUMNS.indexOf(form.state.columns) >= 0 ? form.state.columns : 3;
    const bodies = [];
    for (let k = 0; k < widgets.length; k++) {
      const widget = widgets[k];
      const box = new VFrame({ title: widget.title });
      form._drawn.push(form.add(box, "cards"));
      const span = Math.min(Number(widget.span) || 1, columns);
      if (span > 1) box.$node.setAttribute("data-span", String(span));
      if (widget.body) {
        box.add(widget.body, "body", { keep: true });
        bodies.push(widget.body);
      }
    }
    destroyBodies(form._bodies, bodies);
    form._bodies = bodies;
  }
  __name(drawDashboard, "drawDashboard");
  function destroyBodies(list2, keep) {
    for (let i = 0; i < (list2 || []).length; i++) {
      if (keep.indexOf(list2[i]) < 0 && typeof list2[i].destroy === "function") list2[i].destroy();
    }
  }
  __name(destroyBodies, "destroyBodies");
  proto10.destroy = function() {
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
  var proto11 = VTabFrameForm.prototype;
  var hasOwn6 = Object.prototype.hasOwnProperty;
  proto11.getTabPanels = function() {
    return this.state.tabs || [];
  };
  proto11.getTabContent = function() {
    return null;
  };
  proto11._fillTab = function(id) {
    if (id === void 0 || id === null) return;
    const key = String(id);
    const made = this._made || (this._made = {});
    if (hasOwn6.call(made, key)) return;
    const content = this.getTabContent(id);
    if (!content) return;
    made[key] = content;
    this.add(content, key);
  };
  proto11.refreshTab = function(id) {
    this.ensureTab();
    const target2 = id === void 0 ? this._tab.getValue() : id;
    const key = String(target2);
    if (this._made && hasOwn6.call(this._made, key)) {
      this.remove(this._made[key]);
      delete this._made[key];
    }
    if (String(this._tab.getValue()) === key) this._fillTab(target2);
  };
  proto11.ensureTab = function() {
    if (this._tab) return;
    const self = this;
    const Tab = this.constructor.Tab;
    this._tab = new Tab({ tabs: this.getTabPanels() || [], active: this.state.active, label: this.state.label, gap: "none" });
    this._tab.onSelect = function(id, index) {
      self._fillTab(id);
      self.onTabSelect(id, index);
    };
    this.add(this._tab, "tabs");
  };
  proto11.getTabsLayout = function() {
    this.ensureTab();
    this._fillTab(this._tab.getValue());
    return null;
  };
  proto11.place = function(ref) {
    const own = VLayoutForm.prototype.place.call(this, ref);
    if (own) return own;
    this.ensureTab();
    return this._tab.place(ref);
  };
  proto11.select = function(id) {
    this.ensureTab();
    this._tab.select(id);
  };
  proto11.onTabSelect = function() {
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
  var proto12 = VSectionForm.prototype;
  proto12.rootAttrs = function() {
    return { class: "v-layout-form v-section-form" };
  };
  proto12.getSections = function() {
    return [];
  };
  proto12.getSectionsLayout = function() {
    const specs = this.getSections() || [];
    for (let i = 0; i < specs.length; i++) this.addSection(specs[i]);
    return null;
  };
  proto12.refreshControls = function() {
    this.reload();
  };
  function entryOf2(form, id) {
    const list2 = form._sections || [];
    for (let i = 0; i < list2.length; i++) if (list2[i].id === id) return list2[i];
    return null;
  }
  __name(entryOf2, "entryOf");
  proto12.place = function(ref) {
    const name = String(ref);
    const buttons = name.slice(-BUTTONS.length) === BUTTONS;
    const entry = entryOf2(this, buttons ? name.slice(0, -BUTTONS.length) : name);
    if (entry) return buttons ? entry.buttonsNode : entry.bodyNode;
    return VLayoutForm.prototype.place.call(this, ref);
  };
  function frameOf(form, id, title) {
    const headingId = "v-section-" + ++headings;
    const frame = ui_default.vfunc({
      tag: "section",
      state: { title, status: "idle" },
      render: /* @__PURE__ */ __name(function(s) {
        const busy = s.status === "loading" ? ui_default.html`<div class="v-section-form__status">${ui_default.vsSpinner({ label: msg("sectionForm.loading") })}</div>` : "";
        const failed = s.status === "error" ? ui_default.html`<div class="v-section-form__error" role="alert"><span>${msg("sectionForm.error")}</span>${ui_default.vsButton({ label: msg("sectionForm.retry"), action: "v-section-retry", size: "sm" })}</div>` : "";
        return ui_default.html`<div class="v-section-form__head"><h3 class="v-section-form__title" id="${headingId}">${s.title}</h3><div class="v-section-form__buttons" data-ref="sectionButtons" data-vf-keep="sectionButtons"></div></div>${busy}${failed}<div class="v-section-form__body" data-ref="sectionBody" data-vf-keep="sectionBody"></div>`;
      }, "render"),
      delegates: [{ selector: '[data-action="v-section-retry"]', eventType: "click", onEvent: /* @__PURE__ */ __name(function() {
        form.reload(id);
      }, "onEvent") }]
    });
    const node = frame.$node;
    node.setAttribute("class", "v-section-form__section");
    node.setAttribute("data-section", id);
    node.setAttribute("aria-labelledby", headingId);
    return frame;
  }
  __name(frameOf, "frameOf");
  proto12.addSection = function(spec) {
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
  proto12.removeSection = function(id) {
    const entry = entryOf2(this, id);
    if (!entry) return false;
    entry.seq += 1;
    if (entry.spec.buttons) this.remove(entry.spec.buttons);
    if (entry.spec.body) this.remove(entry.spec.body);
    this.remove(entry.frame);
    this._sections.splice(this._sections.indexOf(entry), 1);
    return true;
  };
  proto12.section = function(id) {
    const entry = entryOf2(this, id);
    return entry ? entry.spec.body || null : null;
  };
  proto12.showSection = function(id, visible) {
    const entry = entryOf2(this, id);
    if (entry) entry.frame.$node.hidden = visible === false;
  };
  proto12.scrollToSection = function(id) {
    const entry = entryOf2(this, id);
    if (entry) entry.frame.$node.scrollIntoView();
  };
  function loadSection(form, entry) {
    const spec = entry.spec;
    if (typeof spec.load !== "function") return Promise.resolve();
    const seq = ++entry.seq;
    const latest = /* @__PURE__ */ __name(function() {
      return !form._gone && seq === entry.seq;
    }, "latest");
    const mark = /* @__PURE__ */ __name(function(status) {
      entry.frame.setState({ status });
      if (status === "loading") entry.frame.$node.setAttribute("aria-busy", "true");
      else entry.frame.$node.removeAttribute("aria-busy");
    }, "mark");
    mark("loading");
    return new Promise(function(resolve) {
      resolve(spec.load.call(form, spec.body, form));
    }).then(function(data) {
      if (!latest()) return;
      if (typeof spec.show === "function" && data !== void 0) spec.show.call(form, spec.body, data);
      mark("idle");
    }).then(null, function(err) {
      if (!latest()) return;
      mark("error");
      form.onSectionError(entry.id, err);
    });
  }
  __name(loadSection, "loadSection");
  proto12.reload = function(id) {
    this._started = true;
    const list2 = this._sections || [];
    const jobs = [];
    for (let i = 0; i < list2.length; i++) {
      if (id === void 0 || list2[i].id === id) jobs.push(loadSection(this, list2[i]));
    }
    return Promise.all(jobs).then(function() {
    });
  };
  proto12.onSectionError = function(id, err) {
    this._fail(err);
  };
  VSectionForm.meta = metaOf("VSectionForm");
  registry.register(VSectionForm);

  // layer3/src/templates/VRecordForm.js
  var hasOwn7 = Object.prototype.hasOwnProperty;
  var TEXT_TYPES = ["text", "email", "number", "tel", "url", "date"];
  function controlFor(field, value) {
    const type = field.type || "text";
    const props = { label: field.label, name: field.key, hint: field.hint, required: !!field.required, readonly: !!field.readonly };
    if (type === "checkbox" || type === "switch") {
      props.checked = !!value;
      props.disabled = !!field.readonly;
      return type === "switch" ? new VSwitch(props) : new VCheckbox(props);
    }
    props.value = value === void 0 || value === null ? "" : String(value);
    if (type === "select" || type === "radio") {
      props.options = field.options || [];
      if (type === "radio") return new VRadioGroup(props);
      props.placeholder = field.placeholder;
      return new VSelect(props);
    }
    props.placeholder = field.placeholder;
    props.maxlength = field.maxlength;
    if (type === "textarea") {
      props.rows = field.rows || 4;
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
  var proto13 = VRecordForm.prototype;
  proto13.onInit = function() {
    return { error: "" };
  };
  proto13.rootAttrs = function(state) {
    return { class: "v-record", "data-columns": state.columns === 2 ? "2" : null };
  };
  proto13.template = function(state) {
    const error = state.error ? ui_default.html`<div class="v-record__error" role="alert" data-ref="error">${state.error}</div>` : "";
    return ui_default.html`<form class="v-record__form" data-action="v-record" novalidate>${error}${this.slot("fields", "v-record__fields")}${this.slot("actions", "v-record__actions")}</form>`;
  };
  proto13.delegates = function() {
    return { "submit v-record": "onSubmit" };
  };
  proto13.getFields = function() {
    return this.props.fields || [];
  };
  proto13.makeControls = function() {
    const self = this;
    const fields = this.getFields() || [];
    const values = this.props.values || {};
    this._entries = [];
    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      const control = field.control || controlFor(field, hasOwn7.call(values, field.key) ? values[field.key] : field.value);
      this._entries.push({ field, control });
      this.add(control, "fields");
      if (field.span === 2) control.$node.setAttribute("data-span", "2");
    }
    if (this.props.cancelable !== false) {
      const cancel = new VButton({ label: msg("record.cancel", this.props.cancelLabel) });
      cancel.on("click", function() {
        self.onCancel();
      });
      this.add(cancel, "actions", { internal: true });
    }
    this._submit = new VButton({ label: msg("record.save", this.props.saveLabel), variant: "primary", type: "submit" });
    this.add(this._submit, "actions", { internal: true });
  };
  function entryOf3(form, key) {
    const list2 = form._entries || [];
    for (let i = 0; i < list2.length; i++) if (list2[i].field.key === key) return list2[i];
    return null;
  }
  __name(entryOf3, "entryOf");
  proto13.field = function(key) {
    const entry = entryOf3(this, key);
    return entry ? entry.control : null;
  };
  proto13.getValues = function() {
    const out = {};
    const list2 = this._entries || [];
    for (let i = 0; i < list2.length; i++) out[list2[i].field.key] = valueOf(list2[i]);
    return out;
  };
  proto13.setValues = function(values) {
    const list2 = this._entries || [];
    for (let i = 0; i < list2.length; i++) {
      const key = list2[i].field.key;
      if (!hasOwn7.call(values || {}, key)) continue;
      const type = list2[i].field.type;
      const value = values[key];
      if (list2[i].field.control) list2[i].control.setValue(value);
      else if (type === "checkbox" || type === "switch") list2[i].control.setValue(!!value);
      else list2[i].control.setValue(value === void 0 || value === null ? "" : String(value));
    }
  };
  proto13.showErrors = function(fields, message) {
    const given = fields || {};
    const top = message ? [message] : [];
    let first = null;
    const list2 = this._entries || [];
    for (let i = 0; i < list2.length; i++) {
      const entry = list2[i];
      const text = hasOwn7.call(given, entry.field.key) ? String(given[entry.field.key]) : "";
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
      const node = first.$node.querySelector("input, select, textarea, button, [tabindex]");
      if (node) node.focus();
    }
  };
  proto13.submit = function() {
    const self = this;
    if (this._busy) return Promise.resolve(false);
    const values = this.getValues();
    const errors = {};
    let invalid = false;
    const list2 = this._entries || [];
    for (let i = 0; i < list2.length; i++) {
      const entry = list2[i];
      const field = entry.field;
      const value = values[field.key];
      let text = "";
      if (field.required && isEmpty(entry, value)) text = msg("record.required", null, { label: field.label || field.key });
      else if (field.validate) text = field.validate.call(this, value, values) || "";
      if (text) {
        errors[field.key] = text;
        invalid = true;
      }
    }
    this.showErrors(errors);
    if (invalid) return Promise.resolve(false);
    this._busy = true;
    if (this._submit) this._submit.setProps({ loading: true });
    const done = /* @__PURE__ */ __name(function() {
      self._busy = false;
      if (self._submit && !self._gone) self._submit.setProps({ loading: false });
    }, "done");
    return new Promise(function(resolve) {
      resolve(self.save(values));
    }).then(function(result) {
      done();
      self.onSaved(result, values);
      if (self.props.finish) self.props.finish(result === void 0 ? true : result);
      return true;
    }, function(err) {
      done();
      if (!self._gone) self.onSaveError(err);
      return false;
    });
  };
  proto13.onSubmit = function(e) {
    e.event.preventDefault();
    this.submit().then(null, (err) => this._fail(err));
  };
  proto13.save = function(values) {
    return this.props.save ? this.props.save.call(this, values) : void 0;
  };
  proto13.onSaved = function() {
  };
  proto13.onSaveError = function(err) {
    this.showErrors(err && err.fields, this.errorMessage(err));
  };
  proto13.errorMessage = function(err) {
    return err && err.userMessage || msg("record.failed");
  };
  proto13.onCancel = function() {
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
  var proto14 = VErrorForm.prototype;
  proto14.textFor = function(status) {
    switch (status) {
      case 403:
        return [msg("errorForm.title403"), msg("errorForm.message403")];
      case 404:
        return [msg("errorForm.title404"), msg("errorForm.message404")];
      case 500:
        return [msg("errorForm.title500"), msg("errorForm.message500")];
      case 503:
        return [msg("errorForm.title503"), msg("errorForm.message503")];
      case 0:
        return [msg("errorForm.titleNetwork"), msg("errorForm.messageNetwork")];
      default:
        return [msg("app.loadError"), msg("app.loadErrorHint")];
    }
  };
  proto14.rootAttrs = function() {
    return { class: this.props.className ? "v-error " + this.props.className : "v-error", role: "alert" };
  };
  proto14.template = function(state) {
    const text = this.textFor(state.status);
    const button = /* @__PURE__ */ __name((name, label, variant) => typeof this.props[name] === "function" ? ui_default.vsButton({ label, action: "v-error-" + name, variant }) : "", "button");
    const status = state.status ? ui_default.html`<span class="v-error__status">${String(state.status)}</span>` : "";
    const reference = state.reference ? ui_default.html`<p class="v-error__reference">${msg("errorForm.reference", null, { id: state.reference })}</p>` : "";
    return ui_default.html`<div class="v-error__box">${status}<h2 class="v-error__title" tabindex="-1" data-ref="heading">${state.title || text[0]}</h2><p class="v-error__message">${state.message || text[1]}</p>${reference}<div class="v-error__actions">${button("retry", msg("app.retry"), "primary")}${button("signIn", msg("errorForm.signIn"), "primary")}${button("home", msg("errorForm.home"))}${button("back", msg("errorForm.back"))}</div></div>`;
  };
  proto14.delegates = function() {
    return {
      "click v-error-retry": "onRetry",
      "click v-error-signIn": "onSignIn",
      "click v-error-home": "onHome",
      "click v-error-back": "onBack"
    };
  };
  proto14.onRetry = function() {
    this.props.retry();
  };
  proto14.onSignIn = function() {
    this.props.signIn();
  };
  proto14.onHome = function() {
    this.props.home();
  };
  proto14.onBack = function() {
    this.props.back();
  };
  proto14.onMount = function() {
    if (this.refs.heading) this.refs.heading.focus();
  };
  VErrorForm.meta = metaOf("VErrorForm");
  registry.register(VErrorForm);

  // layer3/src/shell/VNavTree.js
  var counter2 = 0;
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
  function hiddenInside(el, root) {
    for (let node = el; node && node !== root; node = node.parentNode) {
      if (node.hasAttribute && node.hasAttribute("hidden")) return true;
    }
    return false;
  }
  __name(hiddenInside, "hiddenInside");
  function VNavTree(props) {
    VControl.call(this, props);
  }
  __name(VNavTree, "VNavTree");
  inherit(VNavTree, VControl);
  var proto15 = VNavTree.prototype;
  proto15.onInit = function(props) {
    counter2 += 1;
    this._base = "v-nav-" + counter2;
    const p = props || {};
    const reveal = p.current !== void 0 && p.current !== null ? ancestors(p.items, p.current) : null;
    return { expanded: union(p.expanded, reveal || []) };
  };
  proto15.rootTag = function() {
    return "nav";
  };
  proto15.rootAttrs = function(state) {
    return { class: "v-nav", "aria-label": msg("nav.label", state.label) };
  };
  proto15._tabId = function(state) {
    if (this._focusId) return this._focusId;
    if (state.current !== void 0 && state.current !== null && ancestors(state.items, state.current)) return String(state.current);
    return firstId(state.items);
  };
  proto15.template = function(state) {
    const self = this;
    const open = (state.expanded || []).map(String);
    const tabId = this._tabId(state);
    const node = /* @__PURE__ */ __name(function(item, path, level) {
      const id = String(item.id);
      const tab = id === tabId ? 0 : -1;
      const current = state.current !== void 0 && state.current !== null && String(state.current) === id;
      if (item.children && item.children.length) {
        const isOpen = open.indexOf(id) >= 0;
        return vf_default.html`<li class="v-nav__item"><button type="button" class="v-nav__link v-nav__group" data-action="toggle" data-id="${id}" aria-expanded="${isOpen ? "true" : "false"}" aria-controls="${self._base}-${path}" tabindex="${tab}">${item.label}</button><ul class="v-nav__list" id="${self._base}-${path}" data-level="${level + 1}"${isOpen ? "" : vf_default.html` hidden`}>${item.children.map(function(child, i) {
          return node(child, path + "-" + i, level + 1);
        })}</ul></li>`;
      }
      const mark = current ? vf_default.html` aria-current="page"` : "";
      if (item.href) {
        return vf_default.html`<li class="v-nav__item"><a class="v-nav__link" href="${vf_default.safeUrl(item.href)}" data-link data-action="go" data-id="${id}" tabindex="${tab}"${mark}>${item.label}</a></li>`;
      }
      return vf_default.html`<li class="v-nav__item"><button type="button" class="v-nav__link" data-action="go" data-id="${id}" tabindex="${tab}"${item.disabled ? vf_default.html` disabled` : ""}${mark}>${item.label}</button></li>`;
    }, "node");
    return vf_default.html`<ul class="v-nav__list" data-level="0">${(state.items || []).map(function(item, i) {
      return node(item, String(i), 0);
    })}</ul>`;
  };
  proto15.delegates = function() {
    return {
      "click toggle": "onToggle",
      "click go": "onGo",
      "keydown toggle": "onKey",
      "keydown go": "onKey",
      "focusin toggle": "onFocus",
      "focusin go": "onFocus"
    };
  };
  proto15.applyProps = function(patch) {
    const next = patch;
    if (patch.current !== void 0 && patch.current !== null) {
      const items = patch.items !== void 0 ? patch.items : this.state.items;
      const base = patch.expanded !== void 0 ? patch.expanded : this.state.expanded;
      next.expanded = union(base, ancestors(items, patch.current) || []);
    }
    this.setState(next);
  };
  proto15._element = function(id) {
    const all = this.$node.querySelectorAll("[data-id]");
    for (let i = 0; i < all.length; i++) if (all[i].getAttribute("data-id") === String(id)) return all[i];
    return null;
  };
  proto15._visible = function() {
    const all = this.$node.querySelectorAll("[data-id]");
    const out = [];
    for (let i = 0; i < all.length; i++) if (!all[i].disabled && !hiddenInside(all[i], this.$node)) out.push(all[i]);
    return out;
  };
  proto15._setTab = function(id) {
    this._focusId = String(id);
    const all = this.$node.querySelectorAll("[data-id]");
    for (let i = 0; i < all.length; i++) all[i].setAttribute("tabindex", all[i].getAttribute("data-id") === this._focusId ? "0" : "-1");
  };
  proto15.onFocus = function(e) {
    this._setTab(e.target.getAttribute("data-id"));
  };
  proto15.toggle = function(id, open) {
    const key = String(id);
    const list2 = (this.state.expanded || []).map(String);
    const isOpen = list2.indexOf(key) >= 0;
    const wanted = open === void 0 ? !isOpen : !!open;
    if (wanted === isOpen) return;
    this.setProps({ expanded: wanted ? list2.concat([key]) : list2.filter(function(x) {
      return x !== key;
    }) });
  };
  proto15.expand = function(id) {
    this.toggle(id, true);
  };
  proto15.collapse = function(id) {
    this.toggle(id, false);
  };
  proto15.onToggle = function(e) {
    this.toggle(e.target.getAttribute("data-id"));
  };
  proto15.onGo = function(e) {
    const id = e.target.getAttribute("data-id");
    if (e.target.disabled) return;
    this._setTab(id);
    this.emit("select", e.event, { id, href: e.target.getAttribute("href") });
    this.setProps({ current: id });
  };
  proto15.onKey = function(e) {
    const el = e.target;
    const key = e.event.key;
    const list2 = this._visible();
    const at = list2.indexOf(el);
    const group = el.getAttribute("data-action") === "toggle";
    const open = group && el.getAttribute("aria-expanded") === "true";
    let to = null;
    if (key === "ArrowDown") to = list2[at + 1];
    else if (key === "ArrowUp") to = list2[at - 1];
    else if (key === "Home") to = list2[0];
    else if (key === "End") to = list2[list2.length - 1];
    else if (key === "ArrowRight" && group) {
      if (!open) this.expand(el.getAttribute("data-id"));
      else to = list2[at + 1];
    } else if (key === "ArrowLeft") {
      if (group && open) this.collapse(el.getAttribute("data-id"));
      else {
        const parentList = el.parentNode && el.parentNode.parentNode;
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
  proto15.getValue = function() {
    return this.state.current;
  };
  proto15.setValue = function(id) {
    return this.setProps({ current: id });
  };
  VNavTree.meta = metaOf("VNavTree");
  registry.register(VNavTree);

  // layer3/src/shell/VApplication.js
  var counter3 = 0;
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
  var proto16 = VApplication.prototype;
  function narrow() {
    return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(max-width: 48rem)").matches;
  }
  __name(narrow, "narrow");
  proto16.onInit = function() {
    counter3 += 1;
    this._mainId = "v-app-main-" + counter3;
    this._visit = 0;
    const given = this.props && this.props.collapsed;
    return { collapsed: given === void 0 ? narrow() : !!given };
  };
  proto16.rootAttrs = function(state) {
    return { class: "v-app", "data-state": state.collapsed ? "collapsed" : null };
  };
  proto16.template = function(state) {
    if (this.makeLayout !== VApplication.prototype.makeLayout) layoutOverridden(this);
    const label = msg("app.toggleMenu");
    return vf_default.html`<header class="v-app__header"><button type="button" class="v-app__toggle" data-action="toggle-menu" aria-expanded="${state.collapsed ? "false" : "true"}" aria-label="${label}"><span class="v-app__toggle-icon" aria-hidden="true"></span></button><span class="v-app__title">${state.title}${state.mark ? vf_default.html` ${vf_default.vsMark("class")}` : ""}</span>${this.slot("header", "v-app__header-end")}</header><div class="v-app__body"><div class="v-app__sidebar">${this.slot("sidebar", "v-app__sidebar-slot")}</div><main class="v-app__main" id="${this._mainId}">${this.slot("main", "v-app__main-slot")}</main></div>${this.slot("footer", "v-app__footer")}`;
  };
  proto16.delegates = function() {
    return { "click toggle-menu": "onToggleMenu" };
  };
  proto16.onToggleMenu = function() {
    this.toggleMenu();
  };
  proto16.toggleMenu = function(collapsed) {
    this.setState({ collapsed: collapsed === void 0 ? !this.state.collapsed : !!collapsed });
  };
  proto16.makeLayout = function() {
    const self = this;
    const routes = {};
    const given = this.props.routes || {};
    Object.keys(given).forEach(function(pattern) {
      routes[pattern] = function(ctx) {
        self._enter(ctx, given[pattern]);
      };
    });
    this.router = vf_default.router({
      mode: this.props.mode === "history" ? "history" : "hash",
      base: this.props.base,
      routes,
      notFound: this.props.notFound ? function(ctx) {
        self._enter(ctx, self.props.notFound);
      } : void 0,
      onChange: /* @__PURE__ */ __name(function(ctx) {
        self._markCurrent(ctx);
      }, "onChange"),
      focus: "#" + this._mainId
    });
    this.container = new VContainer();
    this.add(this.container, "main");
    const router = this.router;
    const mapItems = /* @__PURE__ */ __name(function(items) {
      return (items || []).map(function(item) {
        const out = { id: item.id, label: item.label, disabled: item.disabled };
        if (item.route) out.href = router.href(item.route);
        if (item.children) out.children = mapItems(item.children);
        return out;
      });
    }, "mapItems");
    this.nav = new VNavTree({ items: mapItems(this.state.menu) });
    this.add(this.nav, "sidebar");
    this.router.start();
  };
  proto16.destroy = function() {
    if (this.router) this.router.stop();
    VClass.prototype.destroy.call(this);
  };
  proto16._markCurrent = function(ctx) {
    const item = itemFor(this.state.menu, ctx);
    if (this.nav && item) this.nav.setProps({ current: item.id });
  };
  proto16._enter = function(ctx, target2) {
    const self = this;
    const visit = ++this._visit;
    new Promise(function(resolve) {
      resolve(self.canEnter(ctx));
    }).then(function(answer) {
      if (visit !== self._visit || self._gone) return void 0;
      if (typeof answer === "string") {
        if (answer !== ctx.path) self.router.replace(answer);
        return void 0;
      }
      if (!answer) {
        self.onDenied(ctx);
        return void 0;
      }
      if (narrow() && !self.state.collapsed) self.toggleMenu(true);
      const props = { params: ctx.params, query: ctx.query, path: ctx.path, route: ctx.route };
      return self.container.load(target2, props).then(function(form) {
        if (visit === self._visit) return self.onRoute(ctx, form);
        return void 0;
      }, function(err) {
        if (visit !== self._visit) return void 0;
        self._fail(err);
        return self.onLoadError(err, ctx, target2);
      });
    }).then(null, function(err) {
      self._fail(err);
    });
  };
  proto16.onLoadError = function(err, ctx, target2) {
    const self = this;
    if (err && err.status === 401 && this.onUnauthorized(ctx, err) === true) {
      this.container.clear();
      return void 0;
    }
    this.showError(err, { retry: /* @__PURE__ */ __name(function() {
      self._enter(ctx, target2);
    }, "retry") });
    return void 0;
  };
  proto16.onUnauthorized = function() {
    return false;
  };
  proto16.showError = function(err, options) {
    const self = this;
    const given = options || {};
    const props = { status: err ? err.status : void 0, reference: err ? err.reference : void 0, className: "v-app__error" };
    const at = this.router && this.router.current();
    const routes = this.props.routes || {};
    if (Object.prototype.hasOwnProperty.call(routes, "/") && at && at.path !== "/") props.home = function() {
      self.go("/");
    };
    for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) props[key] = given[key];
    this._visit += 1;
    const Form = this.constructor.ErrorForm;
    const view = new Form(props);
    this.container._put(view);
    return view;
  };
  proto16.canEnter = function() {
    return true;
  };
  proto16.onDenied = function(ctx) {
    this.container.clear();
    const to = this.state.deniedRoute;
    if (to && to !== ctx.path) this.router.replace(to);
  };
  proto16.onRoute = function() {
  };
  proto16.go = function(path) {
    this.router.go(path);
  };
  proto16.current = function() {
    return this.router.current();
  };
  VApplication.ErrorForm = VErrorForm;
  VApplication.meta = metaOf("VApplication");
  registry.register(VApplication);

  // layer3/src/index.js
  ui_default.i18n.add("en", en_default, { defaults: true });
  Object.defineProperty(VClass, "version", {
    value: true ? "0.9.3" : "0.0.0-dev",
    enumerable: false,
    writable: true,
    configurable: true
    // writable: a subclass may have its own
  });
  oldEngine(ui_default.version, true ? "1.5.0" : "");
  VControl.define = defineControl;
  var members = {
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
  var hasOwn8 = Object.prototype.hasOwnProperty;
  for (const key in members) {
    if (!hasOwn8.call(members, key) || hasOwn8.call(ui_default, key)) continue;
    Object.defineProperty(ui_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  var index_default = members;
})();
//# sourceMappingURL=vfunc-class.js.map
