// SPDX-License-Identifier: Apache-2.0
//
// Licenses (VSearchGridForm): the libraries the site uses and their licenses. The administrator adds,
// changes and deletes; the list goes to an Excel file through the layer 3 class VExcelSheetjs.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { exportRows } from '../common/excel.js';
import { editRecord } from '../dialogs/RecordBody.js';
import { SelectGridForm } from './SelectGridForm.js';

export class LicenseManageForm extends SelectGridForm {
  onInit() {
    return { title: label('menu.license'), pageSize: 10, selectable: 'multiple' };
  }

  async makeControls() {
    const me = await call('auth.me');
    const admin = me.roles.indexOf('R_ADMIN') >= 0;
    this.queryField = new vf.VInput({ label: vf.t('license.query'), name: 'q', autocomplete: 'off' });
    const buttons = [];
    if (admin) {
      buttons.push({ key: 'add', label: vf.t('license.add'), variant: 'primary', onClick: () => this.edit(true) });
      buttons.push({ key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.edit(false) });
      buttons.push({ key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() });
    }
    buttons.push({ key: 'export', label: vf.t('common.exportExcel'), onClick: () => this.exportList() });
    this.bar = makeToolbar(buttons);
  }

  getSearchFields() { return this.queryField; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    return [
      { key: 'library_name', label: vf.t('license.library') },
      { key: 'version', label: vf.t('license.version') },
      { key: 'license_type', label: vf.t('license.type') },
      { key: 'used_scope', label: vf.t('license.scope') },
      { key: 'copyright_notice', label: vf.t('license.copyright') }
    ];
  }

  async getGridData() {
    const rows = await call('licenses.list', { q: this.queryField.getValue() });
    this.rows = rows;
    return rows.map((r) => Object.assign({ id: r.license_id }, r));
  }

  follow() {
    const n = this.chosen().length;
    if (this.bar.buttons.edit) this.bar.buttons.edit.setDisabled(n !== 1);
    if (this.bar.buttons.del) this.bar.buttons.del.setDisabled(n === 0);
  }

  async edit(isNew) {
    const row = isNew ? { is_active: 1 } : this.chosen()[0];
    const done = await editRecord({
      title: vf.t(isNew ? 'license.add' : 'license.edit'),
      size: 'lg',
      fields: [
        { key: 'libraryName', label: vf.t('license.library'), required: true },
        { key: 'version', label: vf.t('license.version') },
        { key: 'licenseType', label: vf.t('license.type'), required: true, hint: 'MIT, Apache-2.0, …' },
        { key: 'homepageUrl', label: vf.t('license.homepage'), type: 'text', placeholder: 'https://' },
        { key: 'usedScope', label: vf.t('license.scope') },
        { key: 'copyrightNotice', label: vf.t('license.copyright') },
        { key: 'licenseText', label: vf.t('license.text'), type: 'textarea', rows: 6 },
        { key: 'isActive', label: vf.t('license.active'), type: 'checkbox' }
      ],
      values: { libraryName: row.library_name, version: row.version, licenseType: row.license_type, homepageUrl: row.homepage_url, usedScope: row.used_scope, copyrightNotice: row.copyright_notice, licenseText: row.license_text, isActive: !!row.is_active },
      save: (v) => call('licenses.save', Object.assign({ id: isNew ? undefined : row.license_id }, v))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); await this.reload(); }
  }

  async removeRows() {
    const rows = this.chosen();
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: rows.map((r) => r.library_name).join(', ') }), message: vf.t('license.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('licenses.delete', { ids: rows.map((r) => r.license_id) });
      notify(vf.t('common.deleted'), 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    await this.reload();
  }

  async exportList() {
    try {
      await exportRows({
        rows: this.rows || [],
        columns: [
          { key: 'library_name', label: vf.t('license.library') }, { key: 'version', label: vf.t('license.version') }, { key: 'license_type', label: vf.t('license.type') },
          { key: 'homepage_url', label: vf.t('license.homepage') }, { key: 'used_scope', label: vf.t('license.scope') }, { key: 'copyright_notice', label: vf.t('license.copyright') }
        ],
        fileName: 'licenses.xlsx',
        sheetName: 'Licenses'
      });
    } catch (error) {
      notify(vf.t('common.exportFailed'), 'danger');
    }
  }
}
