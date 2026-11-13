// SPDX-License-Identifier: Apache-2.0
//
// The access log (VSearchGridForm): who did what and when, searched by period, user and kind of
// action, and exported to an Excel file through the layer 3 class VExcelSheetjs. Administrator only.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { makeToolbar } from '../common/toolbar.js';
import { exportRows } from '../common/excel.js';

export class AccessLogForm extends vf.VSearchGridForm {
  onInit() {
    return { title: label('menu.accesslog'), pageSize: 12 };
  }

  async makeControls() {
    const first = await call('accesslogs.search', {});
    this.actions = first.actions;
    this.fromField = new vf.VInput({ label: vf.t('accesslog.from'), name: 'from', type: 'date' });
    this.toField = new vf.VInput({ label: vf.t('accesslog.to'), name: 'to', type: 'date' });
    this.userField = new vf.VInput({ label: vf.t('accesslog.user'), name: 'userId', autocomplete: 'off' });
    this.actionField = new vf.VSelect({ label: vf.t('accesslog.action'), name: 'action', placeholder: vf.t('common.all'), options: this.actions.map((a) => ({ value: a, label: a })) });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    [this.fromField, this.toField, this.userField, this.actionField].forEach((c) => this.fields.add(c));
    this.bar = makeToolbar([{ key: 'export', label: vf.t('common.exportExcel'), onClick: () => this.exportList() }]);
  }

  getSearchFields() { return this.fields; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    return [
      { key: 'created_at', label: vf.t('accesslog.at') },
      { key: 'user_id', label: vf.t('accesslog.user') },
      { key: 'action_type', label: vf.t('accesslog.action') },
      { key: 'target_menu', label: vf.t('accesslog.menu') },
      { key: 'detail_msg', label: vf.t('accesslog.detail') },
      { key: 'client_ip', label: 'IP' }
    ];
  }

  query() {
    return { from: this.fromField.getValue(), to: this.toField.getValue(), userId: this.userField.getValue(), action: this.actionField.getValue() };
  }

  async getGridData() {
    try {
      const result = await call('accesslogs.search', this.query());
      this.rows = result.items;
      return result.items.map((r) => Object.assign({ id: r.log_id }, r));
    } catch (error) {
      notify(describe(error), 'danger');
      this.rows = [];
      return [];
    }
  }

  async exportList() {
    try {
      await exportRows({
        rows: this.rows || [],
        columns: this.getGridColumns().map((c) => ({ key: c.key, label: c.label })),
        fileName: 'access-log.xlsx',
        sheetName: 'Access log'
      });
    } catch (error) {
      notify(vf.t('common.exportFailed'), 'danger');
    }
  }
}
