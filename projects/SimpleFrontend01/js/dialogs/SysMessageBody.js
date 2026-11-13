// SPDX-License-Identifier: Apache-2.0
//
// The text of a system message (the terms of use, the privacy policy) in the language in use. Which
// message is the terms and which the privacy policy is a setting (TERMS_MSG_KEY, PRIVACY_MSG_KEY); the
// privacy policy also names who answers privacy questions (PRIVACY_OFFICER_EMAIL).

import { call } from '../api/client.js';
import { openDialog } from './openDialog.js';

class SysMessageBody extends vf.VClass {
  async onInit() {
    const row = await call('sysmessages.active', { key: this.props.key, lang: vf.i18n.locale() });
    return { title: row ? row.title : '', text: row ? row.content : '', version: row ? row.version : '', applyDate: row ? row.apply_date : '', officer: this.props.officer || '' };
  }

  template(state) {
    return vf.html`<p class="sf-message__meta">${state.version ? 'v' + state.version : ''} ${state.applyDate}</p><p class="sf-message">${state.text}</p>${state.officer ? vf.html`<p class="sf-meta" data-ref="officer">${vf.t('login.privacyOfficer', { email: state.officer })}</p>` : ''}<div class="sf-actions">${this.slot('close')}</div>`;
  }

  makeControls() {
    const close = new vf.VButton({ label: vf.t('common.close'), variant: 'primary' });
    close.on('click', () => this.props.finish());
    this.add(close, 'close');
  }
}

/** Opens the terms (`kind` 'terms') or the privacy policy (`kind` 'privacy'): the message the settings name. */
export async function showSysMessage(kind, title) {
  const config = await call('config.public');
  const privacy = kind === 'privacy';
  await openDialog(SysMessageBody, { key: privacy ? config.privacyKey : config.termsKey, officer: privacy ? config.privacyOfficerEmail : '' }, { title, size: 'md' });
}
