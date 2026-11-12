/*! vfunc-app (vfunc.js layer 3) v1.2.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer3/src/_internal/vf.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-app] load vfunc.js before this file.");
  var vf_default = vf;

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
    function metaOf(name) {
      return classes[name].meta;
    }
    __name(metaOf, "metaOf");
    function register(Class) {
      const meta = Class && Class.meta;
      if (typeof Class !== "function" || !meta || typeof meta.name !== "string") {
        throw new TypeError("register(Class) needs a class with a static meta that has a name.");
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
      return order.map(metaOf).filter((meta) => category === void 0 || meta.category === category);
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

  // layer3/src/index.js
  if (!vf_default || typeof vf_default.vfunc !== "function") throw new Error("[vfunc-app] the engine is missing.");
  var index_default = { registry };
})();
//# sourceMappingURL=vfunc-app.js.map
