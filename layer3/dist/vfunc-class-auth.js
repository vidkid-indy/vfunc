/*! vfunc-class (vfunc.js layer 3) v0.8.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // layer3/src/_internal/core.js
  var vf = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf || typeof vf.vfunc !== "function") throw new Error("[vfunc-class-auth] load vfunc.js before this file.");
  if (typeof vf.VControl !== "function") throw new Error("[vfunc-class-auth] load vfunc-class.js before this file.");
  var core_default = vf;

  // layer3/src/locales/auth.en.js
  var auth_en_default = {
    login: {
      title: "Sign in",
      userId: "User ID",
      password: "Password",
      submit: "Sign in",
      register: "Create an account",
      forgot: "Forgot your password?",
      required: "Enter your user ID and password.",
      failed: "Sign-in failed. Check your user ID and password.",
      code: "Verification code",
      codeHint: "Enter the code that was sent to you.",
      verify: "Verify",
      resend: "Send again",
      back: "Back",
      badCode: "The code could not be verified."
    }
  };

  // layer3/src/locales/auth.ko.js
  var auth_ko_default = {
    login: {
      title: "로그인",
      userId: "아이디",
      password: "비밀번호",
      submit: "로그인",
      register: "회원 가입",
      forgot: "비밀번호를 잊으셨나요?",
      required: "아이디와 비밀번호를 입력하세요.",
      failed: "로그인하지 못했습니다. 아이디와 비밀번호를 확인하세요.",
      code: "인증번호",
      codeHint: "받으신 인증번호를 입력하세요.",
      verify: "확인",
      resend: "다시 보내기",
      back: "뒤로",
      badCode: "인증번호를 확인하지 못했습니다."
    }
  };

  // layer3/src/_internal/catalog.js
  var list = [{ "name": "VLoginForm", "meta": { "name": "VLoginForm", "extends": "VClass", "category": "template", "props": { "title": { "type": "string", "editor": "text" }, "lead": { "type": "string", "editor": "text" }, "userIdLabel": { "type": "string", "editor": "text" }, "auth": { "type": "object", "editor": "code" }, "onSignedIn": { "type": "function", "editor": "code" } }, "hooks": [{ "name": "getAuth", "kind": "data" }, { "name": "onSignedIn", "kind": "event" }, { "name": "onFailed", "kind": "event" }], "regions": [{ "name": "extra" }], "methods": [{ "name": "submit", "signature": "submit(): Promise<boolean>" }, { "name": "reset", "signature": "reset(): void" }] } }];
  function metaOf(name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i].meta;
    throw new Error("layer3/catalog.json has no class " + name + ".");
  }
  __name(metaOf, "metaOf");

  // layer3/src/_internal/vf.js
  var vf2 = typeof window !== "undefined" ? window.vf : void 0;
  if (!vf2 || typeof vf2.vfunc !== "function") throw new Error("[vfunc-class-auth] load vfunc.js before this file.");
  var vf_default = vf2;

  // layer3/src/_internal/messages.js
  function msg(key, override, params) {
    if (override != null && override !== "") return override;
    return vf_default.t(key, params);
  }
  __name(msg, "msg");

  // layer3/src/_internal/dev.js
  function warn(message) {
    if (typeof console !== "undefined" && console.warn) console.warn("[vfunc-class] " + message);
  }
  __name(warn, "warn");
  function stepRefused(next) {
    warn('VLoginForm: the sign-in needs the step "' + next + '", which needs auth.verifyCode; it was refused.');
  }
  __name(stepRefused, "stepRefused");

  // layer3/src/auth/VLoginForm.js
  var html = core_default.html;
  function button(form, name, props, onClick) {
    const made = new core_default.VButton(props);
    if (onClick) made.on("click", onClick);
    return form.add(made, name, { internal: true });
  }
  __name(button, "button");
  function attempt(form, work, done) {
    if (form._busy) return Promise.resolve(false);
    const submit = form.state.step === "code" ? form._verify : form._submit;
    form._busy = true;
    submit.setProps({ loading: true });
    form.setState({ error: "" });
    const end = /* @__PURE__ */ __name(function() {
      form._busy = false;
      if (!form._gone) submit.setProps({ loading: false });
    }, "end");
    return new Promise(function(resolve) {
      resolve(work());
    }).then(function(result) {
      end();
      if (!form._gone) done(result);
      return true;
    }, function(err) {
      end();
      if (!form._gone) form.onFailed(err);
      return false;
    });
  }
  __name(attempt, "attempt");
  function merged(a, b) {
    const out = {};
    [a || {}, b || {}].forEach(function(from) {
      Object.keys(from).forEach(function(key) {
        out[key] = from[key];
      });
    });
    return out;
  }
  __name(merged, "merged");
  function signedIn(form, user) {
    form.password.setValue("");
    if (form.code) form.code.setValue("");
    form._pending = null;
    form.onSignedIn(user);
  }
  __name(signedIn, "signedIn");
  var VLoginForm = core_default.VClass.register(core_default.VClass.extend({
    onInit() {
      return { step: "password", error: "" };
    },
    rootAttrs(state) {
      return { class: "v-login", "data-step": state.step };
    },
    template(state) {
      const heading = html`<h2 class="v-login__title">${state.title || msg("login.title")}</h2>`;
      const lead = state.lead ? html`<p class="v-login__lead">${state.lead}</p>` : "";
      const error = state.error ? html`<div class="v-login__error" role="alert" data-ref="error">${state.error}</div>` : "";
      return html`<form class="v-login__form" data-action="v-login" novalidate>${heading}${lead}${error}
      <div class="v-login__password">${this.slot("fields", "v-login__fields")}${this.slot("submit", "v-login__submit")}${this.slot("links", "v-login__links")}${this.slot("providers", "v-login__providers")}</div>
      <div class="v-login__code"><p class="v-login__hint">${msg("login.codeHint")}</p>${this.slot("code", "v-login__fields")}${this.slot("verify", "v-login__submit")}${this.slot("codeLinks", "v-login__links")}</div>
    </form>${this.slot("extra", "v-login__extra")}`;
    },
    delegates() {
      return { "submit v-login": "onSubmit" };
    },
    /** The functions of the app. */
    getAuth() {
      return this.props.auth || {};
    },
    makeControls() {
      const self = this;
      const auth = this.getAuth() || {};
      this._auth = auth;
      this.userId = new core_default.VInput({ label: msg("login.userId", this.props.userIdLabel), name: "userId", autocomplete: "username", required: true });
      this.password = new core_default.VPasswordInput({ label: msg("login.password"), name: "password", autocomplete: "current-password", required: true });
      this.add(this.userId, "fields", { internal: true });
      this.add(this.password, "fields", { internal: true });
      this._submit = button(this, "submit", { label: msg("login.submit"), variant: "primary", type: "submit" });
      if (auth.register) button(this, "links", { label: msg("login.register"), variant: "ghost" }, function() {
        auth.register();
      });
      if (auth.forgotPassword) button(this, "links", { label: msg("login.forgot"), variant: "ghost" }, function() {
        auth.forgotPassword();
      });
      (auth.providers || []).forEach(function(provider) {
        button(self, "providers", { label: provider.label }, function() {
          attempt(self, function() {
            return auth.providerLogin(provider.id);
          }, function(user) {
            if (user) signedIn(self, user);
          });
        });
      });
      if (!auth.verifyCode) return;
      this.code = new core_default.VInput({ label: msg("login.code"), name: "code", autocomplete: "one-time-code", inputmode: "numeric", maxlength: 12 });
      this.add(this.code, "code", { internal: true });
      this._verify = button(this, "verify", { label: msg("login.verify"), variant: "primary", type: "submit" });
      if (auth.sendCode) {
        button(this, "codeLinks", { label: msg("login.resend"), variant: "ghost" }, function() {
          attempt(self, function() {
            return auth.sendCode(self._pending);
          }, function() {
          });
        });
      }
      button(this, "codeLinks", { label: msg("login.back"), variant: "ghost" }, function() {
        self.reset();
      });
    },
    onSubmit(e) {
      e.event.preventDefault();
      this.submit().then(null, (err) => this._fail(err));
    },
    /** Signs in with what the fields hold (or sends the code in the second step). */
    submit() {
      const self = this;
      const auth = this._auth || {};
      if (this.state.step === "code") {
        const code = String(this.code.getValue() || "").trim();
        if (!code) return Promise.resolve(false);
        const given = merged(this._pending, { code });
        return attempt(this, function() {
          return auth.verifyCode(given);
        }, function(user) {
          if (user && !user.next) signedIn(self, user);
          else self.onFailed(null);
        });
      }
      const userId = String(this.userId.getValue() || "").trim();
      const password = this.password.getValue() || "";
      if (!userId || !password) {
        this.setState({ error: msg("login.required") });
        return Promise.resolve(false);
      }
      return attempt(this, function() {
        return auth.login({ userId, password });
      }, function(result) {
        if (result && result.next) {
          if (result.next !== "code" || !self.code) {
            stepRefused(result.next);
            self.onFailed(null);
            return;
          }
          self._pending = merged({ userId }, result);
          delete self._pending.next;
          self.password.setValue("");
          self.code.setValue("");
          self.setState({ step: "code" });
          self.vfunc.refresh();
          const input = self.code.$node.querySelector("input");
          if (input) input.focus();
        } else if (!result) {
          self.onFailed(null);
        } else {
          signedIn(self, result);
        }
      });
    },
    /** Back to the first step, with an empty password. */
    reset() {
      this._pending = null;
      this.password.setValue("");
      if (this.code) this.code.setValue("");
      this.setState({ step: "password", error: "" });
    },
    /** Signed in: the default calls the prop onSignedIn. */
    onSignedIn(user) {
      if (this.props.onSignedIn) this.props.onSignedIn(user);
    },
    /** A call to the app failed. */
    onFailed(err) {
      if (this.state.step === "password") this.password.setValue("");
      this.setState({ error: err && err.userMessage || (this.state.step === "code" ? msg("login.badCode") : msg("login.failed")) });
    }
  }, { meta: metaOf("VLoginForm") }));

  // layer3/src/auth.js
  core_default.i18n.add("en", auth_en_default, { defaults: true });
  core_default.i18n.add("ko", auth_ko_default, { defaults: true });
  var members = { VLoginForm };
  var hasOwn = Object.prototype.hasOwnProperty;
  for (const key in members) {
    if (!hasOwn.call(members, key) || hasOwn.call(core_default, key)) continue;
    Object.defineProperty(core_default, key, { value: members[key], enumerable: true, writable: false, configurable: false });
  }
  var auth_default = members;
})();
//# sourceMappingURL=vfunc-class-auth.js.map
