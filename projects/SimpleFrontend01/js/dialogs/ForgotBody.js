// SPDX-License-Identifier: Apache-2.0
//
// A lost password: the user id, then the code check (OtpBody), then a temporary password is issued.
// A real server sends the temporary password to the owner of the account; the mock server hands it
// back so that the sample can show it (config.mode 'mock' only).

import { call, ApiError } from '../api/client.js';
import { config } from '../config.js';
import { openDialog } from './openDialog.js';
import { verifyOtp } from './OtpBody.js';

class ForgotBody extends vf.VClass {
  onInit() {
    return { error: '', done: false, temp: '' };
  }

  makeControls() {
    this.userId = new vf.VInput({ label: vf.t('forgot.userId'), name: 'userId', autocomplete: 'username', required: true });
    this.submit = new vf.VButton({ label: vf.t('forgot.submit'), variant: 'primary', type: 'submit' });
    this.cancel = new vf.VButton({ label: vf.t('common.cancel') });
    this.cancel.on('click', () => this.props.finish());
    this.add(this.userId, 'userId');
    this.add(this.submit, 'submit');
    this.add(this.cancel, 'cancel');
    this.close = new vf.VButton({ label: vf.t('common.close'), variant: 'primary' });
    this.close.on('click', () => this.props.finish());
    this.add(this.close, 'close');
  }

  template(state) {
    if (state.done) {
      return vf.html`<div class="sf-form"><p data-ref="done">${vf.t('forgot.done')}</p>
        ${state.temp ? vf.html`<p class="sf-note" data-ref="mock">${vf.t('forgot.mockTemp', { password: state.temp })}</p>` : ''}
        <div class="sf-actions">${this.slot('close')}</div>
        <div hidden>${this.slot('userId')}${this.slot('cancel')}${this.slot('submit')}</div></div>`;
    }
    return vf.html`<form class="sf-form" data-action="forgot" novalidate>
      <p>${vf.t('forgot.lead')}</p>
      ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
      ${this.slot('userId')}
      <div class="sf-actions">${this.slot('cancel')}${this.slot('submit')}</div>
      <div hidden>${this.slot('close')}</div>
    </form>`;
  }

  delegates() {
    return { 'submit forgot': 'onForgot' };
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
    try {
      const answer = await call('auth.resetPassword', { userId, ticket });
      this.setState({ done: true, error: '', temp: config.mode === 'mock' ? answer.mockTempPassword : '' });
    } catch (error) {
      const key = error instanceof ApiError && ['NO_USER', 'BAD_TICKET'].indexOf(error.code) >= 0 ? error.code : 'default';
      this.setState({ error: vf.t('forgot.error.' + key) });
    }
  }
}

export function forgotPassword() {
  return openDialog(ForgotBody, {}, { title: vf.t('forgot.title'), size: 'sm' });
}
