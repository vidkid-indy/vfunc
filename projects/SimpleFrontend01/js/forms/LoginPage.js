// SPDX-License-Identifier: Apache-2.0
//
// The page of a visitor: the login form, the way to a new account or a lost password, the demo
// accounts (mock mode), the latest notices and questions, and the terms. A signed-out page may only
// call what routes.js marks public.

import { call, ApiError } from '../api/client.js';
import { config } from '../config.js';
import { DEMO_ACCOUNTS } from '../demo.js';
import { LOCALES, changeLocale } from '../i18n.js';
import { register } from '../dialogs/RegisterBody.js';
import { forgotPassword } from '../dialogs/ForgotBody.js';
import { showSysMessage } from '../dialogs/SysMessageBody.js';
import { showLicenses } from '../dialogs/LicenseNoticeBody.js';

export class LoginPage extends vf.VClass {
  onInit() {
    return { error: '', notices: [], faq: [], busy: false };
  }

  async makeControls() {
    this.userId = new vf.VInput({ label: vf.t('login.userId'), name: 'userId', autocomplete: 'username', required: true });
    this.password = new vf.VPasswordInput({ label: vf.t('login.password'), name: 'password', autocomplete: 'current-password', required: true });
    this.submit = new vf.VButton({ label: vf.t('login.submit'), variant: 'primary', type: 'submit' });
    this.register = new vf.VButton({ label: vf.t('login.register'), variant: 'ghost' });
    this.forgot = new vf.VButton({ label: vf.t('login.forgot'), variant: 'ghost' });
    this.terms = new vf.VButton({ label: vf.t('login.terms'), variant: 'ghost', size: 'sm' });
    this.privacy = new vf.VButton({ label: vf.t('login.privacy'), variant: 'ghost', size: 'sm' });
    this.licenses = new vf.VButton({ label: vf.t('login.licenses'), variant: 'ghost', size: 'sm' });
    this.language = new vf.VSelectButton({ ariaLabel: vf.t('app.language'), options: LOCALES, value: vf.i18n.locale() });
    this.register.on('click', () => register());
    this.forgot.on('click', () => forgotPassword());
    this.terms.on('click', () => showSysMessage('terms', vf.t('login.terms')));
    this.privacy.on('click', () => showSysMessage('privacy', vf.t('login.privacy')));
    this.licenses.on('click', () => showLicenses());
    this.language.on('change', async (e) => {
      await changeLocale(e.data.value);
      this.props.relocalize();
    });
    ['userId', 'password', 'submit', 'register', 'forgot', 'terms', 'privacy', 'licenses', 'language'].forEach((key) => this.add(this[key], key));
    if (config.mode === 'mock') {
      this.demo = DEMO_ACCOUNTS.map((account) => {
        const button = new vf.VButton({ label: account.userId + ' · ' + vf.t('role.' + account.role), size: 'sm' });
        button.on('click', () => {
          this.userId.setValue(account.userId);
          this.password.setValue(account.password);
        });
        return button;
      });
      this.demo.forEach((button, i) => this.add(button, 'demo' + i));
    }
  }

  async refreshControls() {
    const [notices, faq] = await Promise.all([call('boards.latest', { type: 'NOTICE', limit: 4 }), call('boards.latest', { type: 'FAQ', limit: 4 })]);
    this.setState({ notices, faq });
  }

  template(state) {
    const list = (rows) => (rows.length
      ? vf.html`<ul class="sf-login__list">${rows.map((r) => vf.html`<li>${r.title}</li>`)}</ul>`
      : vf.html`<p class="sf-login__none">${vf.t('common.none')}</p>`);
    return vf.html`<div class="sf-login">
      <header class="sf-login__header"><h1 class="sf-login__title">${vf.t('app.title')}</h1>${this.slot('language')}</header>
      <div class="sf-login__body">
        <form class="sf-login__card" data-action="login" novalidate>
          <h2 class="sf-login__heading">${vf.t('login.title')}</h2>
          <p class="sf-login__lead">${vf.t('login.lead')}</p>
          ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
          ${this.slot('userId')}${this.slot('password')}
          <div class="sf-actions sf-actions--stretch">${this.slot('submit')}</div>
          <div class="sf-login__links">${this.slot('register')}${this.slot('forgot')}</div>
          ${config.mode === 'mock' ? vf.html`<section class="sf-login__demo" aria-label="${vf.t('login.demoTitle')}" data-ref="demo"><h3 class="sf-login__subheading">${vf.t('login.demoTitle')}</h3><p class="sf-login__hint">${vf.t('login.demoHint')}</p>
            <div class="sf-login__chips">${DEMO_ACCOUNTS.map((a, i) => this.slot('demo' + i))}</div></section>` : ''}
        </form>
        <div class="sf-login__side">
          <section class="sf-login__panel" data-ref="notices"><h3 class="sf-login__subheading">${vf.t('login.notices')}</h3>${list(state.notices)}</section>
          <section class="sf-login__panel" data-ref="faq"><h3 class="sf-login__subheading">${vf.t('login.faq')}</h3>${list(state.faq)}</section>
        </div>
      </div>
      <footer class="sf-login__footer">${this.slot('terms')}${this.slot('privacy')}${this.slot('licenses')}</footer>
    </div>`;
  }

  delegates() {
    return { 'submit login': 'onLogin' };
  }

  async onLogin(e) {
    e.event.preventDefault();
    if (this.state.busy) return;
    this.setState({ busy: true, error: '' });
    try {
      const user = await call('auth.login', { userId: String(this.userId.getValue() || '').trim(), password: this.password.getValue() });
      this.props.onLogin(user);
    } catch (error) {
      const known = ['BAD_LOGIN', 'LOCKED', 'PENDING', 'NOT_ACTIVE'];
      const key = error instanceof ApiError && known.indexOf(error.code) >= 0 ? error.code : 'default';
      this.setState({ busy: false, error: vf.t('login.error.' + key) });
    }
  }
}
