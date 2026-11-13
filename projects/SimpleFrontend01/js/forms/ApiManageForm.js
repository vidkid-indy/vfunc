// SPDX-License-Identifier: Apache-2.0
//
// The API list (VSearchGridGridForm): the calls of the server on one side, the history of the chosen
// call on the other. Administrators and developers add and change; a new version needs a change note
// that goes to the history. The list goes to an Excel file, rows come from one (layer 3
// VExcelSheetjs), and "from the routes" adds the calls `api/routes.js` knows (the contract with the
// backend) that the list does not have yet.

import { call } from '../api/client.js';
import { routes } from '../api/routes.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { exportRows } from '../common/excel.js';
import { editRecord } from '../dialogs/RecordBody.js';
import { openDialog } from '../dialogs/openDialog.js';
import { ImportBody } from '../dialogs/ImportBody.js';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const STATUSES = ['ACTIVE', 'DEPRECATED', 'STOPPED'];
const DEV_STATUSES = ['READY', 'DOING', 'DONE'];
const CHANGES = ['INITIAL', 'PARAM_CHANGED', 'URL_CHANGED', 'DEPRECATED', 'FIX'];
const options = (prefix, values) => values.map((v) => ({ value: v, label: vf.t(prefix + '.' + v) }));

/** The headers of the spreadsheet, and the keys the server takes. */
const COLUMNS = [
  ['apiId', 'api.id'], ['group', 'api.group'], ['name', 'api.name'], ['method', 'api.method'], ['url', 'api.url'], ['version', 'api.version'],
  ['status', 'api.status'], ['devStatus', 'api.devStatus'], ['developerId', 'api.developer'], ['usedInForms', 'api.forms'], ['description', 'api.description']
];

export class ApiManageForm extends vf.VSearchGridGridForm {
  onInit() {
    return { title: label('menu.api'), pageSize: 8, selectable: 'single', split: 'horizontal' };
  }

  async makeControls() {
    const me = await call('auth.me');
    this.admin = me.roles.indexOf('R_ADMIN') >= 0;
    this.groups = await call('apis.groups');
    this.queryField = new vf.VInput({ label: vf.t('api.query'), name: 'q', autocomplete: 'off' });
    this.groupField = new vf.VSelect({ label: vf.t('api.group'), name: 'group', placeholder: vf.t('common.all'), options: this.groups.map((g) => ({ value: g, label: g })) });
    this.statusField = new vf.VSelect({ label: vf.t('api.status'), name: 'status', placeholder: vf.t('common.all'), options: options('api.s', STATUSES) });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    [this.queryField, this.groupField, this.statusField].forEach((c) => this.fields.add(c));
    const buttons = [
      { key: 'add', label: vf.t('api.add'), variant: 'primary', onClick: () => this.edit(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.edit(false) }
    ];
    if (this.admin) buttons.push({ key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() });
    buttons.push({ key: 'export', label: vf.t('common.exportExcel'), onClick: () => this.exportList() });
    buttons.push({ key: 'import', label: vf.t('api.importExcel'), onClick: () => this.importFile() });
    buttons.push({ key: 'routes', label: vf.t('api.fromRoutes'), onClick: () => this.fromRoutes() });
    this.bar = makeToolbar(buttons);
  }

  getSearchFields() { return this.fields; }
  getBodyButtonsLayout() { return this.bar.box; }

  getMasterGridColumns() {
    return [
      { key: 'api_id', label: vf.t('api.id') },
      { key: 'api_name', label: vf.t('api.name') },
      { key: 'api_method', label: vf.t('api.method') },
      { key: 'api_url', label: vf.t('api.url') },
      { key: 'api_version', label: vf.t('api.version') },
      { key: 'status_text', label: vf.t('api.status') },
      { key: 'dev_text', label: vf.t('api.devStatus') }
    ];
  }

  getDetailGridColumns() {
    return [
      { key: 'api_version', label: vf.t('api.version') },
      { key: 'change_text', label: vf.t('api.change') },
      { key: 'change_log', label: vf.t('api.changeLog') },
      { key: 'updated_by', label: vf.t('api.by') },
      { key: 'updated_at', label: vf.t('api.at') }
    ];
  }

  async getMasterGridData() {
    const rows = await call('apis.search', { q: this.queryField.getValue(), group: this.groupField.getValue(), status: this.statusField.getValue() });
    this.rows = rows;
    return rows.map((r) => Object.assign({ id: r.api_id, status_text: vf.t('api.s.' + r.api_status), dev_text: vf.t('api.d.' + r.dev_status) }, r));
  }

  async getDetailGridData() {
    const api = this.chosen();
    if (!api) return [];
    const rows = await call('apis.history', { apiId: api.api_id });
    return rows.map((r) => Object.assign({ id: r.history_id, change_text: vf.t('api.c.' + r.change_type) }, r));
  }

  async refreshControls() {
    await vf.VSearchGridGridForm.prototype.refreshControls.call(this);
    if (this._wired) return;
    this._wired = true;
    this.masterGrid.on('select', () => this.follow());
  }

  chosen() { return this.masterGrid ? this.masterGrid.getSelection()[0] : null; }

  /** The history follows the chosen API; the buttons follow what is chosen. */
  async follow() {
    const api = this.chosen();
    this.bar.buttons.edit.setDisabled(!api);
    if (this.bar.buttons.del) this.bar.buttons.del.setDisabled(!api);
    await this.refreshDetailGrid();
  }

  async reload() {
    this.masterGrid.clearSelection();
    await this.refreshMasterGrid();
    await this.follow();
  }

  async edit(isNew) {
    const api = isNew ? { api_method: 'GET', api_status: 'ACTIVE', dev_status: 'READY', api_version: 'v1.0' } : this.chosen();
    const fields = [
      { key: 'apiId', label: vf.t('api.id'), required: true, readonly: !isNew, hint: vf.t('api.idHint') },
      { key: 'group', label: vf.t('api.group'), required: true },
      { key: 'name', label: vf.t('api.name'), required: true },
      { key: 'method', label: vf.t('api.method'), type: 'select', options: METHODS.map((m) => ({ value: m, label: m })) },
      { key: 'url', label: vf.t('api.url'), required: true, hint: '/…' },
      { key: 'version', label: vf.t('api.version'), required: true, hint: 'v1.0' },
      { key: 'status', label: vf.t('api.status'), type: 'select', options: options('api.s', STATUSES) },
      { key: 'devStatus', label: vf.t('api.devStatus'), type: 'select', options: options('api.d', DEV_STATUSES) },
      { key: 'developerId', label: vf.t('api.developer') },
      { key: 'usedInForms', label: vf.t('api.forms') },
      { key: 'description', label: vf.t('api.description'), type: 'textarea', rows: 3 }
    ];
    if (!isNew) {
      fields.push({ key: 'changeType', label: vf.t('api.change'), type: 'select', options: options('api.c', CHANGES) });
      fields.push({ key: 'changeLog', label: vf.t('api.changeLog'), type: 'textarea', rows: 2, hint: vf.t('api.changeHint') });
    }
    const done = await editRecord({
      title: vf.t(isNew ? 'api.add' : 'api.edit'),
      size: 'lg',
      fields,
      values: { apiId: api.api_id, group: api.api_group, name: api.api_name, method: api.api_method, url: api.api_url, version: api.api_version, status: api.api_status, devStatus: api.dev_status, developerId: api.developer_id, usedInForms: api.used_in_forms, description: api.description, changeType: 'PARAM_CHANGED' },
      save: (v) => call('apis.save', Object.assign({ isNew }, v))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); await this.reload(); }
  }

  async removeRows() {
    const api = this.chosen();
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: api.api_id }), message: vf.t('api.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('apis.delete', { apiIds: [api.api_id] });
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
          { key: 'api_id', label: vf.t('api.id') }, { key: 'api_group', label: vf.t('api.group') }, { key: 'api_name', label: vf.t('api.name') }, { key: 'api_method', label: vf.t('api.method') },
          { key: 'api_url', label: vf.t('api.url') }, { key: 'api_version', label: vf.t('api.version') }, { key: 'api_status', label: vf.t('api.status') }, { key: 'dev_status', label: vf.t('api.devStatus') },
          { key: 'developer_id', label: vf.t('api.developer') }, { key: 'used_in_forms', label: vf.t('api.forms') }, { key: 'description', label: vf.t('api.description') }
        ],
        fileName: 'apis.xlsx',
        sheetName: 'APIs'
      });
    } catch (error) {
      notify(vf.t('common.exportFailed'), 'danger');
    }
  }

  /** Rows from a spreadsheet whose headers are the ones the export writes. */
  async importFile() {
    const headerMap = {};
    COLUMNS.forEach((pair) => { headerMap[vf.t(pair[1])] = pair[0]; });
    const changed = await openDialog(ImportBody, {
      hint: vf.t('api.importHint'),
      headerMap,
      run: (rows) => call('apis.import', { rows })
    }, { title: vf.t('api.importExcel'), size: 'md' });
    if (changed) await this.reload();
  }

  /** Adds the calls of `api/routes.js` the list does not have: the list documents the contract. */
  async fromRoutes() {
    const rows = Object.keys(routes).map((name) => ({
      apiId: 'API_' + name.toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
      group: name.split('.')[0],
      name,
      method: routes[name][0],
      url: routes[name][1],
      status: 'ACTIVE',
      devStatus: 'DONE'
    }));
    try {
      const result = await call('apis.import', { rows });
      notify(vf.t('api.fromRoutesDone', { created: result.created, skipped: result.skipped }), result.errors.length ? 'warning' : 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    this.groups = await call('apis.groups');
    await this.reload();
  }
}
