// SPDX-License-Identifier: Apache-2.0
//
// The menu log (VSearchGridChartForm): how often each menu was opened in a period and by how many
// people, as a table and as a chart. The shell tells the server which menu a user opened
// (`logs.visit`); this screen is what those add up to. Administrator only.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';

export class MenuLogForm extends vf.VSearchGridChartForm {
  onInit() {
    return { title: label('menu.menulog'), pageSize: 8, chartType: 'bar', split: 'horizontal' };
  }

  makeControls() {
    this.fromField = new vf.VInput({ label: vf.t('accesslog.from'), name: 'from', type: 'date' });
    this.toField = new vf.VInput({ label: vf.t('accesslog.to'), name: 'to', type: 'date' });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    this.fields.add(this.fromField);
    this.fields.add(this.toField);
  }

  getSearchFields() { return this.fields; }

  getMasterGridColumns() {
    return [
      { key: 'menu_id', label: vf.t('menulog.menuId') },
      { key: 'name', label: vf.t('menulog.menu') },
      { key: 'views', label: vf.t('menulog.views'), align: 'end' },
      { key: 'visitors', label: vf.t('menulog.visitors'), align: 'end' },
      { key: 'last_at', label: vf.t('menulog.last') }
    ];
  }

  /** The numbers of the period; the chart and the table both read them. */
  async summary() {
    try {
      this.rows = await call('menulogs.summary', { from: this.fromField.getValue(), to: this.toField.getValue() });
    } catch (error) {
      notify(describe(error), 'danger');
      this.rows = [];
    }
    return this.rows;
  }

  async getMasterGridData() {
    const rows = await this.summary();
    return rows.map((r) => Object.assign({ id: r.menu_id, name: label(r.menu_name || r.menu_id) }, r));
  }

  /** The table first: the chart reads the same numbers. */
  async refreshControls() {
    await this.refreshMasterGrid();
    await this.refreshDetailChart();
  }

  getDetailChartData() {
    const rows = this.rows || [];
    return { labels: rows.map((r) => label(r.menu_name || r.menu_id)), series: [{ name: vf.t('menulog.views'), data: rows.map((r) => r.views) }] };
  }
}
