/*! vfunc-ui (vfunc.js layer 2) v1.4.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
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
  function register(members) {
    for (const key in members) {
      if (!Object.prototype.hasOwnProperty.call(members, key) || Object.prototype.hasOwnProperty.call(vf_default, key)) continue;
      Object.defineProperty(vf_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
    }
  }
  __name(register, "register");

  // layer2/adapters/editor-sun/index.js
  var BUTTONS = [
    ["undo", "redo"],
    ["fontSize", "formatBlock"],
    ["paragraphStyle", "blockquote"],
    ["bold", "underline", "italic", "strike", "subscript", "superscript"],
    ["fontColor", "hiliteColor", "textStyle"],
    ["removeFormat"],
    ["outdent", "indent"],
    ["align", "horizontalRule", "list", "lineHeight"],
    ["table", "link", "image"],
    ["fullScreen", "showBlocks", "codeView"]
  ];
  function px(height) {
    return typeof height === "number" ? height + "px" : height || "300px";
  }
  __name(px, "px");
  function vfEditorSun(props) {
    const p = props || {};
    let editor = null;
    let quiet = false;
    const state = stateOf(p, "editor-sun", { value: p.value == null ? "" : String(p.value), readonly: !!p.readonly, instance: null });
    delete state.lib;
    delete state.options;
    delete state.buttons;
    function silently(fn) {
      quiet = true;
      try {
        fn();
      } finally {
        quiet = false;
      }
    }
    __name(silently, "silently");
    return instance({
      state,
      render: /* @__PURE__ */ __name(function(s) {
        return hostMarkup(s, "vf-editor-sun");
      }, "render"),
      methods: {
        getValue: /* @__PURE__ */ __name(function() {
          return editor ? editor.getContents() : this.state.value;
        }, "getValue"),
        // The text without the tags, and whether anything is written: a picture, a table or a rule counts as written.
        getText: /* @__PURE__ */ __name(function() {
          return editor && typeof editor.getText === "function" ? editor.getText() : String(this.state.value).replace(/<[^>]*>/g, "");
        }, "getText"),
        isEmpty: /* @__PURE__ */ __name(function() {
          return this.getText().replace(/\s+/g, "") === "" && !/<(img|table|hr|iframe|video)\b/i.test(this.getValue());
        }, "isEmpty"),
        setValue: /* @__PURE__ */ __name(function(html2) {
          this.state.value = html2 == null ? "" : String(html2);
          if (editor) silently(function() {
            editor.setContents(state.value);
          });
        }, "setValue"),
        focus: /* @__PURE__ */ __name(function() {
          if (editor && editor.core && typeof editor.core.focus === "function") editor.core.focus();
        }, "focus"),
        setReadonly: /* @__PURE__ */ __name(function(readonly) {
          this.state.readonly = !!readonly;
          if (editor) editor.readOnly(!!readonly);
        }, "setReadonly")
      },
      onMount: /* @__PURE__ */ __name(function(self) {
        const Lib = vendorLib(p, "SUNEDITOR", "vfEditorSun");
        const host = hostOf(self);
        host.setAttribute("role", "group");
        host.setAttribute("aria-label", self.state.label || vf_default.t("editor.label"));
        const area = document.createElement("textarea");
        host.appendChild(area);
        const options = {
          value: self.state.value,
          width: "100%",
          height: px(self.state.height),
          placeholder: self.state.placeholder,
          buttonList: p.buttons || BUTTONS
        };
        const given = p.options || {};
        for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) options[key] = given[key];
        editor = Lib.create(area, options);
        self.state.instance = editor;
        if (self.state.readonly) editor.readOnly(true);
        editor.onChange = function(contents) {
          if (quiet) return;
          self.state.value = contents;
          emit(p.onChange, self, null, { value: contents });
        };
      }, "onMount"),
      onDestroy: /* @__PURE__ */ __name(function(self) {
        if (editor) editor.destroy();
        editor = null;
        self.state.instance = null;
      }, "onDestroy")
    });
  }
  __name(vfEditorSun, "vfEditorSun");
  register({ vfEditorSun });
  var index_default = vfEditorSun;
})();
//# sourceMappingURL=vfunc-editor-sun.js.map
