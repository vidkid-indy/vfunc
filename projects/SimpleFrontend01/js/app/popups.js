// SPDX-License-Identifier: Apache-2.0
//
// The notices an administrator marked as popups, shown once after the sign-in. "Do not show again
// today" is a preference of the browser (not a login): it is kept per notice and per day.

import { call } from '../api/client.js';
import { openDialog } from '../dialogs/openDialog.js';
import { richHtml } from '../common/sanitize.js';

const today = () => new Date().toISOString().slice(0, 10);
const hiddenKey = (id) => 'sf.popup.' + id;

function hiddenToday(id) {
  try { return localStorage.getItem(hiddenKey(id)) === today(); } catch (error) { return false; }
}

function hideToday(id) {
  try { localStorage.setItem(hiddenKey(id), today()); } catch (error) { /* a browser without storage shows it again: fine */ }
}

class PopupBody extends vf.VClass {
  onInit() {
    return { hide: false };
  }

  makeControls() {
    this.hideToday = new vf.VCheckbox({ label: vf.t('popup.hideToday'), name: 'hideToday' });
    this.close = new vf.VButton({ label: vf.t('popup.close'), variant: 'primary' });
    this.close.on('click', () => this.props.finish(!!this.hideToday.getValue()));
    this.add(this.hideToday, 'hide');
    this.add(this.close, 'close');
  }

  template() {
    return vf.html`<div class="sf-form"><div class="sf-richtext">${richHtml(this.props.text)}</div><div class="sf-actions">${this.slot('hide')}${this.slot('close')}</div></div>`;
  }
}

/** Shows the popup notices of the signed-in user, one after the other. */
export async function showPopups() {
  const notices = await call('boards.popups');
  for (const notice of notices) {
    if (hiddenToday(notice.board_id)) continue;
    const hide = await openDialog(PopupBody, { text: notice.content }, { title: notice.title, size: 'md' });
    if (hide) hideToday(notice.board_id);
  }
}
