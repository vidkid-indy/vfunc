// SPDX-License-Identifier: Apache-2.0
//
// VLoginForm — the sign-in screen (D-060), in the optional file vfunc-class-auth.js. It talks to no
// server itself: getAuth() (or the prop auth) gives it the functions of the app.
//
// A second step (login resolves { next: 'code' }) needs verifyCode. Without it the answer is a
// failure, never a sign-in (and a development warning says why).
//
//   { login({ userId, password }),      // → the user, or { next: 'code', … } for a second step
//     verifyCode?({ userId, code, … }),  // → the user (it gets what login returned too)
//     sendCode?({ userId, … }),          // "Send again" in the code step
//     register?(), forgotPassword?(),    // a button for each that is given
//     providers?: [{ id, label }], providerLogin?(id) }   // other ways to sign in (no vendor SDK here)
//
// onSignedIn(user) (a method, or the prop) is called after a success. A rejection shows
// err.userMessage, else a plain text that does not say whether the id exists; the password is cleared.
//
// Rules of a sign-in: nothing is stored here (keep the session in an HttpOnly cookie), and the server
// does the locking and the limit of tries.

import vf from '../_internal/core.js';
import { metaOf } from '../_internal/catalog.js';
import { msg } from '../_internal/messages.js';
import { stepRefused } from '../_internal/dev.js';

const html = vf.html;

function button(form, name, props, onClick) {
  const made = new vf.VButton(props);
  if (onClick) made.on('click', onClick);
  return form.add(made, name, { internal: true });
}

/** Runs one call to the app: busy until it is settled, a rejection shown. */
function attempt(form, work, done) {
  if (form._busy) return Promise.resolve(false);
  const submit = form.state.step === 'code' ? form._verify : form._submit;
  form._busy = true;
  submit.setProps({ loading: true });
  form.setState({ error: '' });
  const end = function () {
    form._busy = false;
    if (!form._gone) submit.setProps({ loading: false });
  };
  return new Promise(function (resolve) { resolve(work()); }).then(function (result) {
    end();
    if (!form._gone) done(result);
    return true;
  }, function (err) {
    end();
    if (!form._gone) form.onFailed(err);
    return false;
  });
}

/** A new object with the fields of both (Object.assign has no polyfill for IE11). */
function merged(a, b) {
  const out = {};
  [a || {}, b || {}].forEach(function (from) { Object.keys(from).forEach(function (key) { out[key] = from[key]; }); });
  return out;
}

/** Signed in: nothing of the sign-in stays in the form (password, code, what the second step needed). */
function signedIn(form, user) {
  form.password.setValue('');
  if (form.code) form.code.setValue('');
  form._pending = null;
  form.onSignedIn(user);
}

export const VLoginForm = vf.VClass.register(vf.VClass.extend({
  onInit() {
    return { step: 'password', error: '' };
  },

  rootAttrs(state) {
    return { class: 'v-login', 'data-step': state.step };
  },

  template(state) {
    const heading = html`<h2 class="v-login__title">${state.title || msg('login.title')}</h2>`;
    const lead = state.lead ? html`<p class="v-login__lead">${state.lead}</p>` : '';
    const error = state.error ? html`<div class="v-login__error" role="alert" data-ref="error">${state.error}</div>` : '';
    return html`<form class="v-login__form" data-action="v-login" novalidate>${heading}${lead}${error}
      <div class="v-login__password">${this.slot('fields', 'v-login__fields')}${this.slot('submit', 'v-login__submit')}${this.slot('links', 'v-login__links')}${this.slot('providers', 'v-login__providers')}</div>
      <div class="v-login__code"><p class="v-login__hint">${msg('login.codeHint')}</p>${this.slot('code', 'v-login__fields')}${this.slot('verify', 'v-login__submit')}${this.slot('codeLinks', 'v-login__links')}</div>
    </form>${this.slot('extra', 'v-login__extra')}`;
  },

  delegates() {
    return { 'submit v-login': 'onSubmit' };
  },

  /** The functions of the app. */
  getAuth() {
    return this.props.auth || {};
  },

  makeControls() {
    const self = this;
    const auth = this.getAuth() || {};
    this._auth = auth;
    this.userId = new vf.VInput({ label: msg('login.userId', this.props.userIdLabel), name: 'userId', autocomplete: 'username', required: true });
    this.password = new vf.VPasswordInput({ label: msg('login.password'), name: 'password', autocomplete: 'current-password', required: true });
    this.add(this.userId, 'fields', { internal: true });
    this.add(this.password, 'fields', { internal: true });
    this._submit = button(this, 'submit', { label: msg('login.submit'), variant: 'primary', type: 'submit' });
    if (auth.register) button(this, 'links', { label: msg('login.register'), variant: 'ghost' }, function () { auth.register(); });
    if (auth.forgotPassword) button(this, 'links', { label: msg('login.forgot'), variant: 'ghost' }, function () { auth.forgotPassword(); });
    (auth.providers || []).forEach(function (provider) {
      button(self, 'providers', { label: provider.label }, function () {
        attempt(self, function () { return auth.providerLogin(provider.id); }, function (user) { if (user) signedIn(self, user); });
      });
    });
    if (!auth.verifyCode) return; // no second step: no hidden fields in the page
    this.code = new vf.VInput({ label: msg('login.code'), name: 'code', autocomplete: 'one-time-code', inputmode: 'numeric', maxlength: 12 });
    this.add(this.code, 'code', { internal: true });
    this._verify = button(this, 'verify', { label: msg('login.verify'), variant: 'primary', type: 'submit' });
    if (auth.sendCode) {
      button(this, 'codeLinks', { label: msg('login.resend'), variant: 'ghost' }, function () {
        attempt(self, function () { return auth.sendCode(self._pending); }, function () {});
      });
    }
    button(this, 'codeLinks', { label: msg('login.back'), variant: 'ghost' }, function () { self.reset(); });
  },

  onSubmit(e) {
    e.event.preventDefault();
    this.submit().then(null, (err) => this._fail(err));
  },

  /** Signs in with what the fields hold (or sends the code in the second step). */
  submit() {
    const self = this;
    const auth = this._auth || {};
    if (this.state.step === 'code') {
      const code = String(this.code.getValue() || '').trim();
      if (!code) return Promise.resolve(false);
      const given = merged(this._pending, { code: code });
      return attempt(this, function () { return auth.verifyCode(given); }, function (user) {
        if (user && !user.next) signedIn(self, user);
        else self.onFailed(null);
      });
    }
    const userId = String(this.userId.getValue() || '').trim();
    const password = this.password.getValue() || '';
    if (!userId || !password) {
      this.setState({ error: msg('login.required') });
      return Promise.resolve(false);
    }
    return attempt(this, function () { return auth.login({ userId: userId, password: password }); }, function (result) {
      if (result && result.next) {
        // A step this form cannot take is a failure: it must never count as signed in.
        if (result.next !== 'code' || !self.code) {
          stepRefused(result.next);
          self.onFailed(null);
          return;
        }
        self._pending = merged({ userId: userId }, result);
        delete self._pending.next;
        self.password.setValue('');
        self.code.setValue('');
        self.setState({ step: 'code' });
        self.vfunc.refresh();
        const input = self.code.$node.querySelector('input');
        if (input) input.focus();
      } else if (!result) {
        self.onFailed(null); // no user: not signed in
      } else {
        signedIn(self, result);
      }
    });
  },

  /** Back to the first step, with an empty password. */
  reset() {
    this._pending = null;
    this.password.setValue('');
    if (this.code) this.code.setValue('');
    this.setState({ step: 'password', error: '' });
  },

  /** Signed in: the default calls the prop onSignedIn. */
  onSignedIn(user) {
    if (this.props.onSignedIn) this.props.onSignedIn(user);
  },

  /** A call to the app failed. */
  onFailed(err) {
    if (this.state.step === 'password') this.password.setValue('');
    this.setState({ error: (err && err.userMessage) || (this.state.step === 'code' ? msg('login.badCode') : msg('login.failed')) });
  }
}, { meta: metaOf('VLoginForm') }));
