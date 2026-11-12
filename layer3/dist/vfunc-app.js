/*! vfunc-app (vfunc.js layer 3) v1.2.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer3/src/_internal/ui.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-app] load vfunc.js before this file.");
  if (typeof vf.vsButton !== "function") throw new Error("[vfunc-app] load vfunc-ui.js before this file.");
  var ui_default = vf;

  // layer3/src/_internal/vf.js
  var vf2 = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf2 || typeof vf2.vfunc !== "function") throw new Error("[vfunc-app] load vfunc.js before this file.");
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

  // layer3/src/_internal/dev.js
  function warn(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-app] " + message);
  }
  __name(warn, "warn");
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
  function badValue(owner, name, value, allowed) {
    warn(nameOf(owner) + ": " + name + ' "' + value + '" is not one of ' + allowed.join(", ") + ".");
  }
  __name(badValue, "badValue");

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
  function checkList(list, label, problems, check) {
    if (list === void 0) return;
    if (!Array.isArray(list)) {
      problems.push(label + " must be a list");
      return;
    }
    const names = [];
    list.forEach((item, i) => {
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
    function list(filter) {
      const category = filter && filter.category;
      return order.map(metaOf2).filter((meta) => category === void 0 || meta.category === category);
    }
    __name(list, "list");
    function create(name, props) {
      const Class = get(name);
      if (!Class) throw new Error('No class is registered as "' + name + '".');
      return new Class(props);
    }
    __name(create, "create");
    return { register, get, list, create };
  }
  __name(createRegistry, "createRegistry");
  var registry = createRegistry();

  // layer3/src/_internal/subclass.js
  var hasOwn = Object.prototype.hasOwnProperty;
  function copy(target, source, skip) {
    for (const key in source) {
      if (hasOwn.call(source, key) && (!skip || skip.indexOf(key) < 0)) target[key] = source[key];
    }
    return target;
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

  // layer3/catalog.json
  var catalog_default = {
    $comment: "Single source for the layer 3 class list and the metadata an editor reads (D-049 9). The classes take their static `meta` from here (src/_internal/catalog.js), so file and class cannot disagree; layer3/test/catalog.test.js also checks that each class does what its meta says. An entry is { id, name, kind, category, meta } with kind: base | control | container | tab | template | shell. Descriptions are messages (rule 22), not stored here.",
    categories: [
      "base",
      "input",
      "display",
      "navigation",
      "overlay",
      "data",
      "layout",
      "template",
      "shell"
    ],
    components: [
      {
        id: "class",
        name: "VClass",
        kind: "base",
        category: "base",
        meta: {
          name: "VClass",
          extends: null,
          category: "base",
          methods: [
            { name: "add", signature: "add(child, ref?, options?: { keep?: boolean }): child" },
            { name: "remove", signature: "remove(child): boolean" },
            { name: "children", signature: "children(): child[]" },
            { name: "setState", signature: "setState(patch): void" },
            { name: "refresh", signature: "refresh(): void" },
            { name: "listen", signature: "listen(target, type, fn, options?): () => void" },
            { name: "mount", signature: "mount(parent): Promise<this>" },
            { name: "destroy", signature: "destroy(): void" },
            { name: "toJSON", signature: "toJSON(): { name, props, regions }" }
          ],
          hooks: [
            { name: "onInit", kind: "lifecycle" },
            { name: "template", kind: "render" },
            { name: "delegates", kind: "data" },
            { name: "rootTag", kind: "render" },
            { name: "rootAttrs", kind: "render" },
            { name: "place", kind: "render" },
            { name: "makeControls", kind: "lifecycle" },
            { name: "makeLayout", kind: "lifecycle" },
            { name: "refreshControls", kind: "data" },
            { name: "onMount", kind: "lifecycle" },
            { name: "onUpdate", kind: "lifecycle" },
            { name: "onDestroy", kind: "lifecycle" },
            { name: "onError", kind: "lifecycle" }
          ]
        }
      },
      {
        id: "control",
        name: "VControl",
        kind: "base",
        category: "base",
        meta: {
          name: "VControl",
          extends: "VClass",
          category: "base",
          props: {
            disabled: { type: "boolean", editor: "boolean", default: false },
            readonly: { type: "boolean", editor: "boolean", default: false }
          },
          methods: [
            { name: "getProp", signature: "getProp(name): any" },
            { name: "setProp", signature: "setProp(name, value): void" },
            { name: "setProps", signature: "setProps(patch): void" },
            { name: "on", signature: "on(event, fn): this" },
            { name: "off", signature: "off(event, fn?): this" },
            { name: "isDisabled", signature: "isDisabled(): boolean" },
            { name: "setDisabled", signature: "setDisabled(disabled): void" },
            { name: "isReadonly", signature: "isReadonly(): boolean" },
            { name: "setReadonly", signature: "setReadonly(readonly): void" }
          ],
          hooks: [
            { name: "applyProps", kind: "lifecycle" }
          ]
        }
      },
      {
        id: "box",
        name: "VBox",
        kind: "container",
        category: "layout",
        meta: {
          name: "VBox",
          extends: "VClass",
          category: "layout",
          props: {
            gap: { type: "enum", editor: "select", options: ["none", "sm", "md", "lg"], default: "md" },
            align: { type: "enum", editor: "select", options: ["stretch", "start", "center", "end"], default: "stretch" },
            justify: { type: "enum", editor: "select", options: ["start", "center", "end", "between"], default: "start" },
            wrap: { type: "boolean", editor: "boolean", default: false },
            fill: { type: "boolean", editor: "boolean", default: false }
          },
          regions: [{ name: "items" }]
        }
      },
      {
        id: "vbox",
        name: "VVBox",
        kind: "container",
        category: "layout",
        meta: {
          name: "VVBox",
          extends: "VBox",
          category: "layout",
          props: {
            gap: { type: "enum", editor: "select", options: ["none", "sm", "md", "lg"], default: "md" },
            align: { type: "enum", editor: "select", options: ["stretch", "start", "center", "end"], default: "stretch" },
            justify: { type: "enum", editor: "select", options: ["start", "center", "end", "between"], default: "start" },
            wrap: { type: "boolean", editor: "boolean", default: false },
            fill: { type: "boolean", editor: "boolean", default: false }
          },
          regions: [{ name: "items" }]
        }
      },
      {
        id: "hbox",
        name: "VHBox",
        kind: "container",
        category: "layout",
        meta: {
          name: "VHBox",
          extends: "VBox",
          category: "layout",
          props: {
            gap: { type: "enum", editor: "select", options: ["none", "sm", "md", "lg"], default: "md" },
            align: { type: "enum", editor: "select", options: ["stretch", "start", "center", "end"], default: "stretch" },
            justify: { type: "enum", editor: "select", options: ["start", "center", "end", "between"], default: "start" },
            wrap: { type: "boolean", editor: "boolean", default: false },
            fill: { type: "boolean", editor: "boolean", default: false }
          },
          regions: [{ name: "items" }]
        }
      },
      {
        id: "frame",
        name: "VFrame",
        kind: "container",
        category: "layout",
        meta: {
          name: "VFrame",
          extends: "VClass",
          category: "layout",
          props: {
            title: { type: "string", editor: "text", default: "" },
            scroll: { type: "boolean", editor: "boolean", default: true }
          },
          regions: [{ name: "body" }]
        }
      },
      {
        id: "splitter",
        name: "VSplitter",
        kind: "container",
        category: "layout",
        meta: {
          name: "VSplitter",
          extends: "VClass",
          category: "layout",
          props: {
            orientation: { type: "enum", editor: "select", options: ["horizontal", "vertical"], default: "horizontal" },
            ratio: { type: "number", editor: "number", default: 0.5 },
            min: { type: "number", editor: "number", default: 0.1 },
            label: { type: "string", editor: "text", default: "" }
          },
          methods: [
            { name: "setRatio", signature: "setRatio(ratio: number): void" }
          ],
          regions: [{ name: "first" }, { name: "second" }]
        }
      },
      {
        id: "container",
        name: "VContainer",
        kind: "container",
        category: "layout",
        meta: {
          name: "VContainer",
          extends: "VClass",
          category: "layout",
          methods: [
            { name: "load", signature: "load(FormClass | name, props?): Promise<instance>" },
            { name: "current", signature: "current(): instance | null" },
            { name: "clear", signature: "clear(): void" }
          ],
          regions: [{ name: "main" }]
        }
      },
      {
        id: "button",
        name: "VButton",
        kind: "control",
        category: "display",
        meta: {
          name: "VButton",
          extends: "VControl",
          category: "display",
          layer2: "vsButton",
          props: {
            label: { type: "string", editor: "text", default: "" },
            variant: { type: "enum", editor: "select", options: ["secondary", "primary", "danger", "ghost"], default: "secondary" },
            size: { type: "enum", editor: "select", options: ["md", "sm", "lg"], default: "md" },
            type: { type: "enum", editor: "select", options: ["button", "submit", "reset"], default: "button" },
            action: { type: "string", editor: "text" },
            disabled: { type: "boolean", editor: "boolean", default: false },
            loading: { type: "boolean", editor: "boolean", default: false },
            loadingText: { type: "string", editor: "text" },
            ariaLabel: { type: "string", editor: "text" }
          },
          events: [{ name: "click", data: "{}" }]
        }
      },
      {
        id: "rating",
        name: "VRating",
        kind: "control",
        category: "input",
        meta: {
          name: "VRating",
          extends: "VControl",
          category: "input",
          layer2: "vfRating",
          value: true,
          props: {
            value: { type: "number", editor: "number", default: 0 },
            max: { type: "number", editor: "number", default: 5 },
            readonly: { type: "boolean", editor: "boolean", default: false },
            label: { type: "string", editor: "text" },
            name: { type: "string", editor: "text" },
            disabled: { type: "boolean", editor: "boolean", default: false },
            required: { type: "boolean", editor: "boolean", default: false },
            hint: { type: "string", editor: "text" },
            error: { type: "string", editor: "text" }
          },
          events: [{ name: "change", data: "{ value: number }" }]
        }
      }
    ]
  };

  // layer3/src/_internal/catalog.js
  function metaOf(name) {
    const list = catalog_default.components;
    for (let i = 0; i < list.length; i++) {
      if (list[i].name === name) return list[i].meta;
    }
    throw new Error('layer3/catalog.json has no class "' + name + '".');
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
    if (typeof console !== "undefined" && console.error) console.error("[vfunc-app] " + (this.constructor.meta && this.constructor.meta.name || "VClass") + ":", err);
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
      if (!hasOwn2.call(attrs, name) || /^on/i.test(name)) continue;
      const value = attrs[name];
      if (value === null || value === void 0 || value === false) root.removeAttribute(name);
      else root.setAttribute(name, value === true ? "" : String(value));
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
    if (child.$node.parentNode === slot) slot.removeChild(child.$node);
    if (typeof child._mountInto === "function") child._mountInto(slot);
    else if (child.isvfunc) child.mount(slot);
    else slot.appendChild(child.$node);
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
  proto.listen = function(target, type, fn, options) {
    const entry = { target, type, fn, options };
    target.addEventListener(type, fn, options);
    this._outside.push(entry);
    const self = this;
    return function() {
      const at = self._outside.indexOf(entry);
      if (at >= 0) {
        self._outside.splice(at, 1);
        target.removeEventListener(type, fn, options);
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
      if (typeof kid.child.toJSON !== "function") continue;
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
    if (known) {
      for (const key in patch) {
        if (hasOwn3.call(patch, key) && !hasOwn3.call(known, key)) unknownProp(this, key);
      }
    }
    this.applyProps(patch);
  };
  proto2.applyProps = function(patch) {
    this.setState(patch);
  };
  proto2.on = function(name, fn) {
    const events = this.constructor.meta && this.constructor.meta.events;
    if (events && !hasEvent(events, name)) unknownEvent(this, name);
    const handlers = this._handlers || (this._handlers = {});
    (handlers[name] = handlers[name] || []).push(fn);
    return this;
  };
  proto2.off = function(name, fn) {
    const list = this._handlers && this._handlers[name];
    if (!list) return this;
    if (fn === void 0) {
      this._handlers[name] = [];
    } else {
      const at = list.indexOf(fn);
      if (at >= 0) list.splice(at, 1);
    }
    return this;
  };
  proto2.emit = function(name, event, data) {
    const list = this._handlers && this._handlers[name];
    if (!list || !list.length) return;
    const copy2 = list.slice();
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
  VFrame.meta = metaOf("VFrame");
  registry.register(VFrame);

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
    const label = state.label ? vf_default.html` aria-label="${state.label}"` : "";
    return vf_default.html`${this.slot("first", "v-splitter__first")}<div class="v-splitter__bar" role="separator" tabindex="0" data-action="split" aria-orientation="${horizontal ? "vertical" : "horizontal"}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(state.ratio * 100)}"${label}></div>${this.slot("second", "v-splitter__second")}`;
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

  // layer3/src/defineControl.js
  var hasOwn4 = Object.prototype.hasOwnProperty;
  function layer2Props(meta, state) {
    const out = {};
    for (const key in meta.props) {
      if (hasOwn4.call(meta.props, key) && state[key] !== void 0) out[key] = state[key];
    }
    return out;
  }
  __name(layer2Props, "layer2Props");
  function defineControl(spec) {
    const meta = metaOf(spec.name);
    const layer2 = meta.layer2;
    function Control(props) {
      VControl.call(this, props);
    }
    __name(Control, "Control");
    inherit(Control, VControl);
    const proto5 = Control.prototype;
    proto5.rootTag = function() {
      return "span";
    };
    proto5.rootAttrs = function() {
      return { class: "v-control" };
    };
    if (spec.tier === "S") {
      proto5.template = function(state) {
        return ui_default[layer2](layer2Props(meta, state));
      };
      proto5.delegates = function() {
        const map = {};
        const events = spec.events || [];
        for (let i = 0; i < events.length; i++) map[events[i].dom] = "_dom_" + events[i].event;
        return map;
      };
      (spec.events || []).forEach(function(item) {
        proto5["_dom_" + item.event] = function(e) {
          this.emit(item.event, e.event, {});
        };
      });
    } else {
      proto5.template = function() {
        return this.slot("inner");
      };
      proto5.makeControls = function() {
        const self = this;
        const props = layer2Props(meta, this.state);
        const callbacks = spec.callbacks || {};
        Object.keys(callbacks).forEach(function(event) {
          props[callbacks[event]] = function(e) {
            self.emit(event, e.event, e.data);
          };
        });
        this._inner = this.add(ui_default[layer2](props), "inner");
      };
      proto5.applyProps = function(patch) {
        this.setState(patch);
        if (this._inner) this._inner.setState(layer2Props(meta, patch));
      };
      if (meta.value) {
        proto5.getValue = function() {
          return this._inner ? this._inner.getValue() : this.state.value;
        };
        proto5.setValue = function(value) {
          this.state.value = value;
          if (this._inner) this._inner.setValue(value);
          else this.setState({ value });
        };
      }
      (meta.methods || []).forEach(function(method) {
        proto5[method.name] = function() {
          const inner = this._inner;
          return inner[method.name].apply(inner, arguments);
        };
      });
    }
    Control.meta = meta;
    registry.register(Control);
    return Control;
  }
  __name(defineControl, "defineControl");

  // layer3/src/controls/VButton.js
  var VButton = defineControl({
    name: "VButton",
    tier: "S",
    events: [{ event: "click", dom: "click" }]
  });

  // layer3/src/controls/VRating.js
  var VRating = defineControl({
    name: "VRating",
    tier: "P",
    callbacks: { change: "onChange" }
  });

  // layer3/src/index.js
  var members = { VClass, VControl, VBox, VVBox, VHBox, VFrame, VSplitter, VContainer, VButton, VRating };
  var hasOwn5 = Object.prototype.hasOwnProperty;
  for (const key in members) {
    if (!hasOwn5.call(members, key) || hasOwn5.call(ui_default, key)) continue;
    Object.defineProperty(ui_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  var index_default = members;
})();
//# sourceMappingURL=vfunc-app.js.map
