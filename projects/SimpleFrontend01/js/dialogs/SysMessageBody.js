// SPDX-License-Identifier: Apache-2.0
//
// The text of a system message (the terms of use, the privacy policy) in the language in use.

import { call } from '../api/client.js';
import { openDialog } from './openDialog.js';

class SysMessageBody extends vf.VClass {
  async onInit() {
    const row = await call('sysmessages.active', { key: this.props.key, lang: vf.i18n.locale() });
    return { title: row ? row.title : '', text: row ? row.content : '', version: row ? row.version : '', applyDate: row ? row.apply_date : '' };
  }

  template(state) {
    return vf.html`<p class="sf-message__meta">${state.version ? 'v' + state.version : ''} ${state.applyDate}</p><p class="sf-message">${state.text}</p><div class="sf-actions">${this.slot('close')}</div>`;
  }

  makeControls() {
    const close = new vf.VButton({ label: vf.t('common.close'), variant: 'primary' });
    close.on('click', () => this.props.finish());
    this.add(close, 'close');
  }
}

/** Opens the text of the system message `key` (MSG_TERMS, MSG_PRIVACY …). */
export async function showSysMessage(key, title) {
  await openDialog(SysMessageBody, { key }, { title, size: 'md' });
}
