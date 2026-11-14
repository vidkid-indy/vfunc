// SPDX-License-Identifier: Apache-2.0
//
// A lost password in three steps: the user id, the code check (OtpBody) that gives a one-time
// ticket, then a new password that the user types (with the rules shown as they type). The server
// never sends a password anywhere; the ticket is what proves that the owner of the account is here.

import { call, ApiError } from '../api/client.js';
import { checkPassword } from '../common/passwordPolicy.js';
import { openDialog } from './openDialog.js';
import { verifyOtp } from './OtpBody.js';

class ForgotBody extends vf.VClass {
  onInit() {
    return { error: '', step: 'id', done: false, password: '', confirm: '' };
  }

  async makeControls() {
    this.policy = (await call('config.public')).passwordPolicy;
    this.userId = new vf.VInput({ label: vf.t('forgot.userId'), name: 'userId', autocomplete: 'username', required: true });
    this.submit = new vf.VButton({ label: vf.t('forgot.submit'), variant: 'primary', type: 'submit' });
    this.cancel = new vf.VButton({ label: vf.t('common.cancel') });
    this.cancel.on('click', () => this.props.finish());
    this.password = new vf.VPasswordInput({ label: vf.t('forgot.newPassword'), name: 'newPassword', autocomplete: 'new-password', required: true });
    this.confirm = new vf.VPasswordInput({ label: vf.t('forgot.passwordConfirm'), name: 'newConfirm', autocomplete: 'new-password', required: true });
    this.setButton = new vf.VButton({ label: vf.t('forgot.set'), variant: 'primary', type: 'submit' });
    this.close = new vf.VButton({ label: vf.t('common.close'), variant: 'primary' });
    this.close.on('click', () => this.props.finish());
    ['userId', 'submit', 'cancel', 'password', 'confirm', 'setButton', 'close'].forEach((key) => this.add(this[key], key));
  }

  template(state) {
    const hidden = (...keys) => vf.html`<div hidden>${keys.map((k) => this.slot(k))}</div>`;
    if (state.done) {
      return vf.html`<div class="sf-form"><p data-ref="done">${vf.t('forgot.done')}</p>
        <div class="sf-actions">${this.slot('close')}</div>
        ${hidden('userId', 'cancel', 'submit', 'password', 'confirm', 'setButton')}</div>`;
    }
    if (state.step === 'password') {
      const rules = checkPassword(state.password, state.confirm, this.policy || { minLength: 8 });
      return vf.html`<form class="sf-form" data-action="forgot-set" novalidate>
        <p>${vf.t('forgot.chooseLead')}</p>
        ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
        ${this.slot('password')}${this.slot('confirm')}
        <div class="sf-rules" data-ref="rules"><p class="sf-rules__title">${vf.t('register.rules')}</p>
          <ul class="sf-rules__list" aria-live="polite">${rules.map((r) => vf.html`<li class="sf-rules__item" data-rule="${r.rule}" data-state="${r.ok ? 'ok' : 'todo'}">${vf.t('register.rule.' + r.rule, { count: r.value })}</li>`)}</ul></div>
        <div class="sf-actions">${this.slot('cancel')}${this.slot('setButton')}</div>
        ${hidden('userId', 'submit', 'close')}
      </form>`;
    }
    return vf.html`<form class="sf-form" data-action="forgot" novalidate>
      <p>${vf.t('forgot.lead')}</p>
      ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
      ${this.slot('userId')}
      <div class="sf-actions">${this.slot('cancel')}${this.slot('submit')}</div>
      ${hidden('password', 'confirm', 'setButton', 'close')}
    </form>`;
  }

  delegates() {
    return { input: 'onTyping', 'submit forgot': 'onForgot', 'submit forgot-set': 'onSet' };
  }

  /** The rules follow the two password fields while they are typed in. */
  onTyping(e) {
    const field = e.event.target;
    if (field.name === 'newPassword') this.setState({ password: field.value });
    else if (field.name === 'newConfirm') this.setState({ confirm: field.value });
  }

  async onForgot(e) {
    e.event.preventDefault();
    const userId = String(this.userId.getValue() || '').trim();
    if (!userId) {
      this.setState({ error: vf.t('forgot.error.NO_USER') });
      return;
    }
    const ticket = await verifyOtp(userId);
    if (!ticket) return;
    this.userIdValue = userId;
    this.ticket = ticket;
    this.setState({ step: 'password', error: '' });
  }

  async onSet(e) {
    e.event.preventDefault();
    try {
      await call('auth.resetPassword', {
        userId: this.userIdValue,
        ticket: this.ticket,
        newPassword: this.password.getValue(),
        passwordConfirm: this.confirm.getValue()
      });
      this.ticket = '';
      this.setState({ done: true, error: '' });
    } catch (error) {
      const known = ['NO_USER', 'BAD_TICKET', 'BAD_PASSWORD', 'TOO_MANY_REQUESTS'];
      const key = error instanceof ApiError && known.indexOf(error.code) >= 0 ? error.code : 'default';
      this.setState({ error: vf.t('forgot.error.' + key) });
    }
  }
}

export function forgotPassword() {
  return openDialog(ForgotBody, {}, { title: vf.t('forgot.title'), size: 'sm' });
}
