// SPDX-License-Identifier: Apache-2.0
//
// System messages (VSearchGridForm): the terms of use and the privacy policy, a version for each
// language. The newest version of a language is the one the login page shows. A new version is added
// with its own number; an old one can be changed or deleted (the last version of a message the
// settings use stays).

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { editRecord } from '../dialogs/RecordBody.js';
import { SelectGridForm } from './SelectGridForm.js';

export class SysMessageForm extends SelectGridForm {
  onInit() {
    return { title: label('menu.sysmessage'), pageSize: 10, selectable: 'single' };
  }

  makeControls() {
    this.keyField = new vf.VInput({ label: vf.t('sysmsg.key'), name: 'key', autocomplete: 'off' });
    this.langField = new vf.VSelect({ label: vf.t('sysmsg.lang'), name: 'lang', placeholder: vf.t('common.all'), options: [{ value: 'en', label: 'English' }, { value: 'ko', label: '한국어' }] });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    this.fields.add(this.keyField);
    this.fields.add(this.langField);
    this.bar = makeToolbar([
      { key: 'add', label: vf.t('sysmsg.add'), variant: 'primary', onClick: () => this.edit(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.edit(false) },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() }
    ]);
  }

  getSearchFields() { return this.fields; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    return [
      { key: 'msg_key', label: vf.t('sysmsg.key') },
      { key: 'version', label: vf.t('sysmsg.version') },
      { key: 'lang_code', label: vf.t('sysmsg.lang') },
      { key: 'title', label: vf.t('sysmsg.title') },
      { key: 'apply_date', label: vf.t('sysmsg.applyDate') }
    ];
  }

  async getGridData() {
    const rows = await call('sysmessages.list', { key: this.keyField.getValue(), lang: this.langField.getValue() });
    return rows.map((m) => Object.assign({ id: m.msg_key + '|' + m.version + '|' + m.lang_code }, m));
  }

  follow() {
    const n = this.chosen().length;
    this.bar.buttons.edit.setDisabled(n !== 1);
    this.bar.buttons.del.setDisabled(n !== 1);
  }

  async edit(isNew) {
    const m = isNew ? (this.chosen()[0] || {}) : this.chosen()[0];
    const done = await editRecord({
      title: vf.t(isNew ? 'sysmsg.add' : 'sysmsg.edit'),
      size: 'lg',
      fields: [
        { key: 'key', label: vf.t('sysmsg.key'), required: true, readonly: !isNew, maxlength: 40, hint: vf.t('sysmsg.keyHint') },
        { key: 'version', label: vf.t('sysmsg.version'), required: true, readonly: !isNew, maxlength: 7, hint: vf.t('sysmsg.versionHint') },
        { key: 'lang', label: vf.t('sysmsg.lang'), type: 'select', required: true, readonly: !isNew, options: [{ value: 'en', label: 'English' }, { value: 'ko', label: '한국어' }] },
        { key: 'title', label: vf.t('sysmsg.title'), required: true, maxlength: 200 },
        { key: 'content', label: vf.t('sysmsg.content'), type: 'textarea', rows: 8, required: true },
        { key: 'applyDate', label: vf.t('sysmsg.applyDate'), type: 'date' }
      ],
      values: isNew
        ? { key: m.msg_key, version: '', lang: m.lang_code || 'en', title: m.title, content: m.content, applyDate: '' }
        : { key: m.msg_key, version: m.version, lang: m.lang_code, title: m.title, content: m.content, applyDate: m.apply_date },
      save: (v) => call('sysmessages.save', Object.assign({ isNew }, v))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); await this.reload(); }
  }

  async removeRows() {
    const m = this.chosen()[0];
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: m.msg_key + ' ' + m.version + ' (' + m.lang_code + ')' }), message: vf.t('sysmsg.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('sysmessages.delete', { key: m.msg_key, version: m.version, lang: m.lang_code });
      notify(vf.t('common.deleted'), 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    await this.reload();
  }
}
