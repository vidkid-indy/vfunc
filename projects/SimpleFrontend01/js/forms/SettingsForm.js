// SPDX-License-Identifier: Apache-2.0
//
// Settings (VSearchGridForm): the keys of tb_config with their values. A row opens a dialog to change
// the value; the field follows the kind of the setting (yes/no, a number, a message, an e-mail). The
// server checks the value again, whatever the dialog allowed.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { editRecord } from '../dialogs/RecordForm.js';

/** The kind of each setting (the server has the same table with the limits). */
const KINDS = {
  AUTO_APPROVE_USER: 'bool', LNB_DEFAULT_OPEN: 'bool', PW_REQUIRE_NUMBER: 'yn', PW_REQUIRE_UPPER: 'yn', PW_REQUIRE_SPECIAL: 'yn',
  MAX_TABS: 'int', LOGIN_FAIL_LIMIT: 'int', LOGIN_LOCK_MINUTES: 'int', PW_MIN_LENGTH: 'int',
  TERMS_MSG_KEY: 'message', PRIVACY_MSG_KEY: 'message', PRIVACY_OFFICER_EMAIL: 'email'
};

export class SettingsForm extends vf.VSearchGridForm {
  onInit() {
    return { title: label('menu.settings'), pageSize: 12 };
  }

  makeControls() {
    this.keyField = new vf.VInput({ label: vf.t('settings.key'), name: 'key', autocomplete: 'off' });
  }

  getSearchFields() { return this.keyField; }

  getGridColumns() {
    return [
      { key: 'config_key', label: vf.t('settings.key') },
      { key: 'config_value', label: vf.t('settings.value') },
      { key: 'meaning', label: vf.t('settings.meaning') }
    ];
  }

  async getGridData() {
    const needle = String(this.keyField.getValue() || '').toLowerCase();
    const rows = await call('config.all');
    return rows.filter((r) => !needle || r.config_key.toLowerCase().indexOf(needle) >= 0)
      .map((r) => Object.assign({ id: r.config_key, meaning: vf.t('settings.d.' + r.config_key) }, r));
  }

  async onGridRowClick(row) {
    const kind = KINDS[row.config_key] || 'text';
    const field = { key: 'value', label: vf.t('settings.value'), required: true, hint: vf.t('settings.d.' + row.config_key) };
    if (kind === 'bool') Object.assign(field, { type: 'select', options: [{ value: 'true', label: vf.t('common.yes') }, { value: 'false', label: vf.t('common.no') }] });
    else if (kind === 'yn') Object.assign(field, { type: 'select', options: [{ value: 'Y', label: vf.t('common.yes') }, { value: 'N', label: vf.t('common.no') }] });
    else if (kind === 'int') field.type = 'number';
    else if (kind === 'email') field.type = 'email';
    else if (kind === 'message') {
      const keys = {};
      (await call('sysmessages.list')).forEach((m) => { keys[m.msg_key] = true; });
      Object.assign(field, { type: 'select', options: Object.keys(keys).sort().map((k) => ({ value: k, label: k })) });
    }
    const done = await editRecord({
      title: row.config_key,
      fields: [field],
      values: { value: row.config_value },
      save: (v) => call('config.save', { key: row.config_key, value: String(v.value) })
    });
    if (done) { notify(vf.t('common.saved'), 'success'); await this.refreshGrid(); }
  }
}
