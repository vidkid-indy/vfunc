// SPDX-License-Identifier: Apache-2.0
//
// Batch jobs (VSearchGridGridForm): a button for each job the server has (run it now), the log of the
// runs, and under it the audit trail of what administrators did to the personal data of users
// (written by the user screens). Administrator only: the server refuses anybody else.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';

export class BatchManageForm extends vf.VSearchGridGridForm {
  onInit() {
    return { title: label('menu.batch'), pageSize: 6, split: 'horizontal' };
  }

  async makeControls() {
    this.jobs = await call('batch.jobs');
    this.keyField = new vf.VInput({ label: vf.t('batch.search'), name: 'jobKey', autocomplete: 'off' });
    this.bar = makeToolbar(this.jobs.map((job) => ({
      key: job.jobKey,
      label: vf.t('batch.run', { name: vf.t('batch.j.' + job.jobKey), schedule: job.schedule }),
      onClick: () => this.run(job)
    })));
    this.logTitle = new vf.VBadge({ label: vf.t('batch.logTitle'), variant: 'info' });
    this.privacyTitle = new vf.VBadge({ label: vf.t('batch.privacyTitle'), variant: 'info' });
    this.refreshButton = makeToolbar([{ key: 'refresh', label: vf.t('batch.refresh'), onClick: () => this.reload() }]);
  }

  getSearchFields() { return this.keyField; }
  getBodyInfoLayout() { return this.logTitle; }
  getBody2InfoLayout() { return this.privacyTitle; }
  getBodyButtonsLayout() { return this.bar.box; }
  getBody2ButtonsLayout() { return this.refreshButton.box; }

  getMasterGridColumns() {
    return [
      { key: 'job_key', label: vf.t('batch.key') },
      { key: 'name_text', label: vf.t('batch.name') },
      { key: 'status_text', label: vf.t('batch.status') },
      { key: 'processed_count', label: vf.t('batch.count'), align: 'end' },
      { key: 'message', label: vf.t('batch.message') },
      { key: 'executed_at', label: vf.t('batch.at') }
    ];
  }

  getDetailGridColumns() {
    return [
      { key: 'operator_id', label: vf.t('batch.operator') },
      { key: 'target_user_id', label: vf.t('batch.target') },
      { key: 'action_text', label: vf.t('batch.action') },
      { key: 'action_reason', label: vf.t('batch.reason') },
      { key: 'action_at', label: vf.t('batch.at') }
    ];
  }

  async getMasterGridData() {
    const rows = await call('batch.logs', { jobKey: this.keyField.getValue() });
    return rows.map((r) => Object.assign({ id: r.batch_id, name_text: vf.t('batch.j.' + r.job_key), status_text: vf.t('batch.s.' + r.status) }, r));
  }

  async getDetailGridData() {
    const rows = await call('privacy.logs', { userId: this.keyField.getValue() });
    return rows.map((r) => Object.assign({ id: r.log_id, action_text: vf.t('batch.a.' + r.action_type) }, r));
  }

  async reload() {
    await this.refreshMasterGrid();
    await this.refreshDetailGrid();
  }

  async run(job) {
    if (!await confirmAction({ title: vf.t('batch.runTitle', { name: vf.t('batch.j.' + job.jobKey) }), message: vf.t('batch.runHint'), confirmLabel: vf.t('batch.runNow') })) return;
    try {
      const result = await call('batch.run', { jobKey: job.jobKey });
      notify(vf.t('batch.done.' + result.status, { name: vf.t('batch.j.' + job.jobKey), count: result.count }), result.status === 'SUCCESS' ? 'success' : 'warning');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    await this.reload();
  }
}
