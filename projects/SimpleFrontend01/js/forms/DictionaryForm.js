// SPDX-License-Identifier: Apache-2.0
//
// The dictionary (VSearchGridForm): the dynamic texts in two languages. Menu, code and group names
// are keys of it, so a key they use cannot be deleted. A change shows in the screens the next time
// they are built (the page reads the dictionary again after a save).

import { call } from '../api/client.js';
import { label, refreshDictionary } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { editRecord } from '../dialogs/RecordBody.js';
import { SelectGridForm } from './SelectGridForm.js';

export class DictionaryForm extends SelectGridForm {
  onInit() {
    return { title: label('menu.dictionary'), pageSize: 12, selectable: 'multiple' };
  }

  makeControls() {
    this.queryField = new vf.VInput({ label: vf.t('dict.query'), name: 'q', autocomplete: 'off' });
    this.bar = makeToolbar([
      { key: 'add', label: vf.t('dict.add'), variant: 'primary', onClick: () => this.edit(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.edit(false) },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() }
    ]);
  }

  getSearchFields() { return this.queryField; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    return [
      { key: 'key', label: vf.t('dict.key') },
      { key: 'en', label: 'English' },
      { key: 'ko', label: '한국어' }
    ];
  }

  async getGridData() {
    const rows = await call('dictionary.list', { q: this.queryField.getValue() });
    return rows.map((r) => Object.assign({ id: r.key }, r));
  }

  follow() {
    const n = this.chosen().length;
    this.bar.buttons.edit.setDisabled(n !== 1);
    this.bar.buttons.del.setDisabled(n === 0);
  }

  async edit(isNew) {
    const row = isNew ? {} : this.chosen()[0];
    const done = await editRecord({
      title: vf.t(isNew ? 'dict.add' : 'dict.edit'),
      fields: [
        { key: 'key', label: vf.t('dict.key'), required: true, readonly: !isNew, maxlength: 61, hint: vf.t('dict.keyHint') },
        { key: 'en', label: 'English', required: true },
        { key: 'ko', label: '한국어', required: true }
      ],
      values: { key: row.key, en: row.en, ko: row.ko },
      save: (v) => call('dictionary.save', Object.assign({ isNew }, v))
    });
    if (done) { await refreshDictionary(); notify(vf.t('common.saved'), 'success'); await this.reload(); }
  }

  async removeRows() {
    const keys = this.chosen().map((r) => r.key);
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: keys.join(', ') }), message: vf.t('dict.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('dictionary.delete', { keys });
      await refreshDictionary();
      notify(vf.t('common.deleted'), 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    await this.reload();
  }
}
