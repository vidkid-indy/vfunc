// SPDX-License-Identifier: Apache-2.0
//
// Common codes: the groups on one side, the codes of the chosen group on the other (a master and a
// detail grid under a search bar, VSearchGridGridForm). Names are dictionary keys when the seed
// gave them so, plain text when an administrator typed them. Changing is for the administrator; the
// server refuses anybody else, whatever buttons the page shows.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { editRecord } from '../dialogs/RecordBody.js';

export class CodeManageForm extends vf.VSearchGridGridForm {
  onInit() {
    return { title: label('menu.code'), pageSize: 8, selectable: 'single', detailSelectable: 'single', split: 'horizontal' };
  }

  makeControls() {
    this.query = new vf.VInput({ label: vf.t('codes.search'), name: 'q', autocomplete: 'off' });
    this.groupBar = makeToolbar([
      { key: 'add', label: vf.t('codes.addGroup'), variant: 'primary', onClick: () => this.editGroup(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.editGroup(false) },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.deleteGroup() }
    ]);
    this.codeBar = makeToolbar([
      { key: 'add', label: vf.t('codes.addCode'), variant: 'primary', disabled: true, onClick: () => this.editCode(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.editCode(false) },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.deleteCode() }
    ]);
  }

  getSearchFields() { return this.query; }
  getBodyButtonsLayout() { return this.groupBar.box; }
  getBody2ButtonsLayout() { return this.codeBar.box; }

  getMasterGridColumns() {
    return [
      { key: 'group_id', label: vf.t('codes.groupId') },
      { key: 'name', label: vf.t('codes.groupName') },
      { key: 'description', label: vf.t('codes.description') }
    ];
  }

  getDetailGridColumns() {
    return [
      { key: 'code_id', label: vf.t('codes.code') },
      { key: 'name', label: vf.t('codes.name') },
      { key: 'sort_order', label: vf.t('codes.order'), align: 'end' },
      { key: 'active', label: vf.t('codes.active') }
    ];
  }

  async getMasterGridData() {
    const rows = await call('codes.groups', { q: this.query.getValue() || undefined });
    return rows.map((g) => Object.assign({ id: g.group_id, name: label(g.group_name) }, g));
  }

  async getDetailGridData() {
    const group = this.chosenGroup();
    if (!group) return [];
    const rows = await call('codes.list', { groupId: group.group_id });
    return rows.map((c) => Object.assign({ id: c.group_id + ':' + c.code_id, name: label(c.code_name), active: vf.t(c.is_active ? 'common.yes' : 'common.no') }, c));
  }

  async refreshControls() {
    await vf.VSearchGridGridForm.prototype.refreshControls.call(this);
    if (this._wired) return;
    this._wired = true;
    this.masterGrid.on('select', () => { this.chooseGroup(); });
    this.detailGrid.on('select', () => { this.chooseCode(); });
    this.chooseGroup();
  }

  chosenGroup() { return this.masterGrid ? this.masterGrid.getSelection()[0] : null; }
  chosenCode() { return this.detailGrid ? this.detailGrid.getSelection()[0] : null; }

  /** The detail follows the chosen group; the buttons follow what is chosen. */
  chooseGroup() {
    const group = this.chosenGroup();
    this.groupBar.buttons.edit.setDisabled(!group);
    this.groupBar.buttons.del.setDisabled(!group);
    this.codeBar.buttons.add.setDisabled(!group);
    this.detailGrid.clearSelection();
    this.chooseCode();
    return this.refreshDetailGrid();
  }

  chooseCode() {
    const code = this.chosenCode();
    this.codeBar.buttons.edit.setDisabled(!code);
    this.codeBar.buttons.del.setDisabled(!code);
  }

  async editGroup(isNew) {
    const group = isNew ? {} : this.chosenGroup();
    const done = await editRecord({
      title: vf.t(isNew ? 'codes.addGroup' : 'codes.editGroup'),
      fields: [
        { key: 'groupId', label: vf.t('codes.groupId'), required: true, readonly: !isNew, hint: vf.t('codes.groupIdHint'), maxlength: 31 },
        { key: 'name', label: vf.t('codes.groupName'), required: true },
        { key: 'description', label: vf.t('codes.description'), type: 'textarea', rows: 3 }
      ],
      values: { groupId: group.group_id, name: group.group_name, description: group.description },
      save: (values) => call('codes.saveGroup', Object.assign({ isNew }, values))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); this.masterGrid.clearSelection(); await this.refreshControls(); this.chooseGroup(); }
  }

  async deleteGroup() {
    const group = this.chosenGroup();
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: group.group_id }), message: vf.t('codes.deleteGroupHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('codes.deleteGroup', { groupId: group.group_id });
      notify(vf.t('common.deleted'), 'success');
      this.masterGrid.clearSelection();
      await this.refreshMasterGrid();
      this.chooseGroup();
    } catch (error) {
      notify(describe(error), 'danger');
    }
  }

  async editCode(isNew) {
    const group = this.chosenGroup();
    const code = isNew ? {} : this.chosenCode();
    const done = await editRecord({
      title: vf.t(isNew ? 'codes.addCode' : 'codes.editCode') + ' · ' + group.group_id,
      fields: [
        { key: 'codeId', label: vf.t('codes.code'), required: true, readonly: !isNew, maxlength: 30 },
        { key: 'name', label: vf.t('codes.name'), required: true },
        { key: 'sortOrder', label: vf.t('codes.order'), type: 'number' },
        { key: 'active', label: vf.t('codes.active'), type: 'checkbox' }
      ],
      values: { codeId: code.code_id, name: code.code_name, sortOrder: code.sort_order == null ? 1 : code.sort_order, active: code.is_active == null ? true : !!code.is_active },
      save: (values) => call('codes.saveCode', Object.assign({ isNew, groupId: group.group_id }, values))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); this.detailGrid.clearSelection(); await this.refreshDetailGrid(); this.chooseCode(); }
  }

  async deleteCode() {
    const group = this.chosenGroup();
    const code = this.chosenCode();
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: code.code_id }), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('codes.deleteCode', { groupId: group.group_id, codeId: code.code_id });
      notify(vf.t('common.deleted'), 'success');
      this.detailGrid.clearSelection();
      await this.refreshDetailGrid();
      this.chooseCode();
    } catch (error) {
      notify(describe(error), 'danger');
    }
  }
}
