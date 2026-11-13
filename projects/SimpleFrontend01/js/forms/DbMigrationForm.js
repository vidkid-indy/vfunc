// SPDX-License-Identifier: Apache-2.0
//
// Database migration (VSingleBodyForm): the tables in the order a real database takes them, with the
// number of rows and the state of the move. "Run all" moves the tables one after the other. With the
// mock server nothing is written anywhere (the server counts the rows and answers `dryRun`); with a
// real backend the same calls write the rows. Administrator only.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';

export class DbMigrationForm extends vf.VSingleBodyForm {
  onInit() {
    return { title: label('menu.dbmigration'), running: false };
  }

  async makeControls() {
    this.tables = await call('migration.tables');
    this.states = {};
    this.grid = new vf.VGrid({ columns: [
      { key: 'table', label: vf.t('migration.table') },
      { key: 'rows', label: vf.t('migration.rows'), align: 'end' },
      { key: 'state_text', label: vf.t('migration.state') },
      { key: 'note', label: vf.t('migration.note') }
    ], pageSize: 20 });
    this.bar = makeToolbar([{ key: 'run', label: vf.t('migration.runAll'), variant: 'primary', onClick: () => this.runAll() }]);
    this.notice = new vf.VAlert({ variant: 'warning', message: vf.t('migration.warning') });
  }

  getBodyInfoLayout() { return this.notice; }
  getBodyLayout() { return this.grid; }
  getBodyButtonsLayout() { return this.bar.box; }

  rowsOf() {
    return this.tables.map((t) => {
      const st = this.states[t.table] || { state: 'PENDING' };
      return { id: t.table, table: t.table, rows: t.rows, state_text: vf.t('migration.s.' + st.state), note: st.note || '' };
    });
  }

  refreshControls() {
    this.grid.setData(this.rowsOf());
  }

  async runAll() {
    if (!await confirmAction({ title: vf.t('migration.confirm', { count: this.tables.length }), message: vf.t('migration.confirmHint'), confirmLabel: vf.t('migration.runAll') })) return;
    this.bar.buttons.run.setDisabled(true);
    this.states = {};
    let failed = 0;
    for (const t of this.tables) {
      this.states[t.table] = { state: 'RUNNING' };
      this.refreshControls();
      try {
        const result = await call('migration.run', { table: t.table });
        this.states[t.table] = { state: 'SUCCESS', note: result.dryRun ? vf.t('migration.dryRun', { count: result.processed }) : vf.t('migration.moved', { count: result.processed }) };
      } catch (error) {
        failed += 1;
        this.states[t.table] = { state: 'FAIL', note: describe(error) };
      }
      this.refreshControls();
    }
    this.bar.buttons.run.setDisabled(false);
    notify(vf.t('migration.done', { ok: this.tables.length - failed, failed }), failed ? 'danger' : 'success');
  }
}
