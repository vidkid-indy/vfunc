// SPDX-License-Identifier: Apache-2.0
//
// Proving that it is you: a 6-digit code for a user id, good for three minutes, with a countdown,
// a new code on request and the messages of the server for a wrong, an old or a too often tried
// code. It finishes with the ticket the server gives (the next call needs it), or nothing.

import { call, ApiError } from '../api/client.js';
import { config } from '../config.js';
import { openDialog } from './openDialog.js';

class OtpBody extends vf.VClass {
  onInit() {
    return { remaining: 0, error: '', mockCode: '' };
  }

  async makeControls() {
    this.code = new vf.VInput({ label: vf.t('otp.code'), name: 'otp', inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' });
    this.alert = null;
    this.resend = new vf.VButton({ label: vf.t('otp.resend') });
    this.verify = new vf.VButton({ label: vf.t('otp.verify'), variant: 'primary', type: 'submit' });
    this.cancel = new vf.VButton({ label: vf.t('common.cancel') });
    this.resend.on('click', () => this.send());
    this.cancel.on('click', () => this.props.finish());
    this.add(this.code, 'code');
    this.add(this.resend, 'resend');
    this.add(this.verify, 'verify');
    this.add(this.cancel, 'cancel');
    await this.send();
  }

  template(state) {
    const minutes = Math.floor(state.remaining / 60);
    const seconds = String(state.remaining % 60).padStart(2, '0');
    return vf.html`<form class="sf-form" data-action="verify" novalidate>
      <p>${vf.t('otp.sent')}</p>
      ${state.mockCode ? vf.html`<p class="sf-note" data-ref="mock">${vf.t('otp.mock', { code: state.mockCode })}</p>` : ''}
      ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
      <div class="sf-form__row">${this.slot('code')}${this.slot('resend')}</div>
      <p class="sf-timer" data-ref="timer" aria-live="off">${state.remaining > 0 ? vf.t('otp.expires', { time: minutes + ':' + seconds }) : vf.t('otp.expired')}</p>
      <div class="sf-actions">${this.slot('cancel')}${this.slot('verify')}</div>
    </form>`;
  }

  delegates() {
    return { 'submit verify': 'onVerify' };
  }

  /** Asks for a code (the first one and each "send again") and starts the countdown. */
  async send() {
    try {
      const answer = await call('otp.send', { target: this.props.target });
      this.setState({ remaining: answer.expiresIn, error: '', mockCode: config.mode === 'mock' ? answer.mockCode : '' });
      this.code.setValue('');
      this.tick();
    } catch (error) {
      this.setState({ error: vf.t('otp.error.default') });
    }
  }

  tick() {
    clearInterval(this._timer);
    this._timer = setInterval(() => {
      if (this.state.remaining <= 1) clearInterval(this._timer);
      this.setState({ remaining: Math.max(0, this.state.remaining - 1) });
    }, 1000);
  }

  async onVerify(e) {
    e.event.preventDefault();
    const code = String(this.code.getValue() || '').trim();
    try {
      const answer = await call('otp.verify', { target: this.props.target, code });
      this.props.finish(answer.ticket);
    } catch (error) {
      const key = error instanceof ApiError && error.code.indexOf('OTP_') === 0 ? error.code : 'default';
      this.setState({ error: vf.t('otp.error.' + key) });
    }
  }

  onDestroy() {
    clearInterval(this._timer);
  }
}

/**
 * @param {string} target - the user id the code is for
 * @returns {Promise<string|undefined>} the ticket of a verified code, or undefined when the dialog was dismissed
 */
export function verifyOtp(target) {
  return openDialog(OtpBody, { target }, { title: vf.t('otp.title'), size: 'sm' });
}
