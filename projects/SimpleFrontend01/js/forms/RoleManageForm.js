// SPDX-License-Identifier: Apache-2.0
//
// Roles (VSearchGridForm): the list with how many users and menus each has, a form to add or change
// one with the menus it may open (a VTransfer: the second list is the value), and a delete that the
// server refuses for the built-in roles and for a role that still has users.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { editRecord } from '../dialogs/RecordBody.js';

const ADMIN = 'R_ADMIN';

export class RoleManageForm extends vf.VSearchGridForm {
  onInit() {
    return { title: label('menu.role'), pageSize: 10, selectable: 'multiple' };
  }

  makeControls() {
    this.query = new vf.VInput({ label: vf.t('roles.search'), name: 'q', autocomplete: 'off' });
    this.bar = makeToolbar([
      { key: 'add', label: vf.t('roles.add'), variant: 'primary', onClick: () => this.edit(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.edit(false) },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() }
    ]);
  }

  getSearchFields() { return this.query; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    return [
      { key: 'role_id', label: vf.t('roles.roleId') },
      { key: 'role_name', label: vf.t('roles.name') },
      { key: 'description', label: vf.t('roles.description') },
      { key: 'user_count', label: vf.t('roles.users'), align: 'end' },
      { key: 'menu_count', label: vf.t('roles.menus'), align: 'end' }
    ];
  }

  async getGridData() {
    const q = String(this.query.getValue() || '').toLowerCase();
    const rows = await call('roles.list');
    return rows.filter((r) => !q || (r.role_id + ' ' + r.role_name).toLowerCase().indexOf(q) >= 0).map((r) => Object.assign({ id: r.role_id }, r));
  }

  async refreshControls() {
    await vf.VSearchGridForm.prototype.refreshControls.call(this);
    if (this._wired) return;
    this._wired = true;
    this.grid.on('select', () => {
      const chosen = this.grid.getSelection().length;
      this.bar.buttons.edit.setDisabled(chosen !== 1);
      this.bar.buttons.del.setDisabled(chosen === 0);
    });
  }

  async edit(isNew) {
    const role = isNew ? {} : this.grid.getSelection()[0];
    const menus = await call('menus.all');
    const own = !isNew && role.role_id !== ADMIN ? await call('rolemenus.get', { roleId: role.role_id }) : [];
    const fields = [
      { key: 'roleId', label: vf.t('roles.roleId'), required: true, readonly: !isNew, hint: vf.t('roles.roleIdHint'), maxlength: 30 },
      { key: 'name', label: vf.t('roles.name'), required: true },
      { key: 'description', label: vf.t('roles.description'), type: 'textarea', rows: 3 }
    ];
    // The administrator role keeps every menu: its list is not offered (the server refuses it too).
    if (isNew || role.role_id !== ADMIN) {
      fields.push({ key: 'menuIds', label: vf.t('roles.assign'), type: 'transfer', items: menus.map((m) => ({ key: m.menu_id, label: (m.program_id ? '' : '▸ ') + label(m.menu_name) })), sourceTitle: vf.t('roles.unassigned'), targetTitle: vf.t('roles.assigned') });
    }
    const done = await editRecord({
      title: vf.t(isNew ? 'roles.add' : 'roles.edit'),
      size: 'lg',
      fields,
      values: { roleId: role.role_id, name: role.role_name, description: role.description, menuIds: own },
      save: (values) => call('roles.save', Object.assign({ isNew }, values))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); this.grid.clearSelection(); await this.refreshControls(); this.bar.buttons.edit.setDisabled(true); this.bar.buttons.del.setDisabled(true); }
  }

  async removeRows() {
    const roles = this.grid.getSelection();
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: roles.map((r) => r.role_id).join(', ') }), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('roles.delete', { roleIds: roles.map((r) => r.role_id) });
      notify(vf.t('common.deleted'), 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    this.grid.clearSelection();
    await this.refreshGrid();
    this.bar.buttons.edit.setDisabled(true);
    this.bar.buttons.del.setDisabled(true);
  }
}
