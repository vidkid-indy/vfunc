// SPDX-License-Identifier: Apache-2.0
//
// A new account: the id, the password with its rules shown as you type (a convenience: the server
// checks them again), the name, the e-mail and the agreements. The server answers with the state of
// the account (it may wait for an administrator).

import { call, ApiError } from '../api/client.js';
import { checkPassword } from '../common/passwordPolicy.js';
import { notify } from '../common/notify.js';
import { openDialog } from './openDialog.js';
import { showSysMessage } from './SysMessageBody.js';

class RegisterBody extends vf.VClass {
  onInit() {
    return { password: '', confirm: '', error: '' };
  }

  async makeControls() {
    this.policy = (await call('config.public')).passwordPolicy;
    const field = (Control, props) => new Control(Object.assign({ autocomplete: 'off' }, props));
    this.userId = field(vf.VInput, { label: vf.t('register.userId'), name: 'userId', hint: vf.t('register.userIdHint'), required: true, maxlength: 16 });
    this.password = field(vf.VPasswordInput, { label: vf.t('register.password'), name: 'password', autocomplete: 'new-password', required: true });
    this.confirm = field(vf.VPasswordInput, { label: vf.t('register.passwordConfirm'), name: 'confirm', autocomplete: 'new-password', required: true });
    this.name = field(vf.VInput, { label: vf.t('register.name'), name: 'name', required: true });
    this.email = field(vf.VInput, { label: vf.t('register.email'), name: 'email', type: 'email', autocomplete: 'email' });
    this.agreeTerms = new vf.VCheckbox({ label: vf.t('register.required') + ' · ' + vf.t('register.agreeTerms'), name: 'agreeTerms' });
    this.agreePrivacy = new vf.VCheckbox({ label: vf.t('register.required') + ' · ' + vf.t('register.agreePrivacy'), name: 'agreePrivacy' });
    this.agreeMarketing = new vf.VCheckbox({ label: vf.t('register.optional') + ' · ' + vf.t('register.agreeMarketing'), name: 'agreeMarketing' });
    this.agreeNight = new vf.VCheckbox({ label: vf.t('register.optional') + ' · ' + vf.t('register.agreeNight'), name: 'agreeNight' });
    this.readTerms = new vf.VButton({ label: vf.t('register.view'), variant: 'ghost', size: 'sm' });
    this.readPrivacy = new vf.VButton({ label: vf.t('register.view'), variant: 'ghost', size: 'sm' });
    this.cancel = new vf.VButton({ label: vf.t('common.cancel') });
    this.submit = new vf.VButton({ label: vf.t('register.submit'), variant: 'primary', type: 'submit' });
    this.readTerms.on('click', () => showSysMessage('MSG_TERMS', vf.t('login.terms')));
    this.readPrivacy.on('click', () => showSysMessage('MSG_PRIVACY', vf.t('login.privacy')));
    this.cancel.on('click', () => this.props.finish());
    ['userId', 'password', 'confirm', 'name', 'email', 'agreeTerms', 'agreePrivacy', 'agreeMarketing', 'agreeNight', 'readTerms', 'readPrivacy', 'cancel', 'submit']
      .forEach((key) => this.add(this[key], key));
    this.refresh(); // the rules of the server are known now
  }

  template(state) {
    const rules = checkPassword(state.password, state.confirm, this.policy || { minLength: 8 });
    return vf.html`<form class="sf-form" data-action="register" novalidate>
      ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
      ${this.slot('userId')}${this.slot('password')}${this.slot('confirm')}
      <div class="sf-rules" data-ref="rules"><p class="sf-rules__title">${vf.t('register.rules')}</p>
        <ul class="sf-rules__list" aria-live="polite">${rules.map((r) => vf.html`<li class="sf-rules__item" data-rule="${r.rule}" data-state="${r.ok ? 'ok' : 'todo'}">${vf.t('register.rule.' + r.rule, { count: r.value })}</li>`)}</ul></div>
      ${this.slot('name')}${this.slot('email')}
      <fieldset class="sf-fieldset"><legend>${vf.t('register.agreements')}</legend>
        <div class="sf-form__row">${this.slot('agreeTerms')}${this.slot('readTerms')}</div>
        <div class="sf-form__row">${this.slot('agreePrivacy')}${this.slot('readPrivacy')}</div>
        ${this.slot('agreeMarketing')}${this.slot('agreeNight')}
      </fieldset>
      <div class="sf-actions">${this.slot('cancel')}${this.slot('submit')}</div>
    </form>`;
  }

  delegates() {
    return { input: 'onTyping', 'submit register': 'onRegister' };
  }

  /** The rules follow the two password fields while they are typed in. */
  onTyping(e) {
    const field = e.event.target;
    if (field.name === 'password') this.setState({ password: field.value });
    else if (field.name === 'confirm') this.setState({ confirm: field.value });
  }

  async onRegister(e) {
    e.event.preventDefault();
    const password = this.password.getValue();
    const confirm = this.confirm.getValue();
    try {
      const answer = await call('auth.register', {
        userId: String(this.userId.getValue() || '').trim(),
        password,
        passwordConfirm: confirm,
        name: this.name.getValue(),
        email: this.email.getValue() || undefined,
        agreeTerms: !!this.agreeTerms.getValue(),
        agreePrivacy: !!this.agreePrivacy.getValue(),
        agreeMarketing: !!this.agreeMarketing.getValue(),
        agreeNight: !!this.agreeNight.getValue()
      });
      notify(vf.t(answer.status === 'ACTIVE' ? 'register.doneActive' : 'register.donePending'), 'success');
      this.props.finish(answer);
    } catch (error) {
      const known = ['DUPLICATE_ID', 'BAD_USER_ID', 'NAME_REQUIRED', 'AGREE_REQUIRED', 'BAD_PASSWORD'];
      const key = error instanceof ApiError && known.indexOf(error.code) >= 0 ? error.code : 'default';
      this.setState({ error: vf.t('register.error.' + key) });
    }
  }
}

/** @returns {Promise<{userId: string, status: string}|undefined>} the new account, or undefined when dismissed */
export function register() {
  return openDialog(RegisterBody, {}, { title: vf.t('register.title'), size: 'lg' });
}
