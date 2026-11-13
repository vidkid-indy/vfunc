// SPDX-License-Identifier: Apache-2.0
//
// Users (VSearchGridForm): a search by id, name, status and role; a grid with check boxes; add,
// change (name, e-mail, status, roles), approve the waiting ones, lift a lock, delete. What an
// administrator may not do to their own account is refused by the server (SELF).

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { editRecord } from '../dialogs/RecordBody.js';

const STATUSES = ['ACTIVE', 'PENDING', 'DORMANT', 'WITHDRAWN'];
const statusName = (status) => label('code.user_status.' + String(status).toLowerCase());

export class UserManageForm extends vf.VSearchGridForm {
  onInit() {
    return { title: label('menu.user'), pageSize: 10, selectable: 'multiple' };
  }

  async makeControls() {
    this.roles = await call('roles.list');
    this.userIdField = new vf.VInput({ label: vf.t('users.userId'), name: 'userId', autocomplete: 'off' });
    this.nameField = new vf.VInput({ label: vf.t('users.name'), name: 'name', autocomplete: 'off' });
    this.statusField = new vf.VSelect({ label: vf.t('users.status'), name: 'status', placeholder: vf.t('common.all'), options: STATUSES.map((s) => ({ value: s, label: statusName(s) })) });
    this.roleField = new vf.VSelect({ label: vf.t('users.role'), name: 'role', placeholder: vf.t('common.all'), options: this.roles.map((r) => ({ value: r.role_id, label: r.role_name })) });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    [this.userIdField, this.nameField, this.statusField, this.roleField].forEach((control) => this.fields.add(control));
    this.bar = makeToolbar([
      { key: 'add', label: vf.t('users.add'), variant: 'primary', onClick: () => this.edit(true) },
      { key: 'edit', label: vf.t('common.edit'), disabled: true, onClick: () => this.edit(false) },
      { key: 'approve', label: vf.t('users.approve'), disabled: true, onClick: () => this.setStatus('ACTIVE') },
      { key: 'unlock', label: vf.t('users.unlock'), disabled: true, onClick: () => this.unlock() },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() }
    ]);
  }

  getSearchFields() { return this.fields; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    return [
      { key: 'user_id', label: vf.t('users.userId') },
      { key: 'user_name', label: vf.t('users.name') },
      { key: 'role_names', label: vf.t('users.role') },
      { key: 'status_name', label: vf.t('users.status') },
      { key: 'last_login_at', label: vf.t('users.lastLogin') }
    ];
  }

  async getGridData() {
    const rows = await call('users.search', { userId: this.userIdField.getValue(), name: this.nameField.getValue(), status: this.statusField.getValue(), role: this.roleField.getValue() });
    const names = {};
    this.roles.forEach((r) => { names[r.role_id] = r.role_name; });
    return rows.map((u) => Object.assign({
      id: u.user_id,
      role_names: u.roles.map((r) => names[r] || r).join(', '),
      status_name: statusName(u.status) + (u.locked_until ? ' · ' + vf.t('users.locked') : ''),
      last_login_at: u.last_login_at || '—'
    }, u));
  }

  async refreshControls() {
    await vf.VSearchGridForm.prototype.refreshControls.call(this);
    if (this._wired) return;
    this._wired = true;
    this.grid.on('select', () => this.follow());
  }

  /** The buttons follow what is checked. */
  follow() {
    const chosen = this.grid.getSelection();
    this.bar.buttons.edit.setDisabled(chosen.length !== 1);
    this.bar.buttons.approve.setDisabled(!chosen.some((u) => u.status !== 'ACTIVE'));
    this.bar.buttons.unlock.setDisabled(!chosen.some((u) => u.locked_until));
    this.bar.buttons.del.setDisabled(chosen.length === 0);
  }

  async reload() {
    this.grid.clearSelection();
    await this.refreshGrid();
    this.follow();
  }

  async edit(isNew) {
    const user = isNew ? { roles: ['R_USER'], status: 'ACTIVE' } : this.grid.getSelection()[0];
    const fields = [
      { key: 'userId', label: vf.t('users.userId'), required: true, readonly: !isNew, hint: vf.t('users.userIdHint'), maxlength: 16 }
    ];
    if (isNew) fields.push({ key: 'password', label: vf.t('users.password'), type: 'password', required: true, hint: vf.t('users.passwordHint') });
    fields.push(
      { key: 'name', label: vf.t('users.name'), required: true },
      { key: 'email', label: vf.t('users.email'), type: 'email' },
      { key: 'status', label: vf.t('users.status'), type: 'select', options: STATUSES.map((s) => ({ value: s, label: statusName(s) })) },
      { key: 'roleIds', label: vf.t('users.roles'), type: 'transfer', items: this.roles.map((r) => ({ key: r.role_id, label: r.role_name })), sourceTitle: vf.t('users.unassigned'), targetTitle: vf.t('users.assigned') }
    );
    const done = await editRecord({
      title: vf.t(isNew ? 'users.add' : 'users.edit'),
      size: 'lg',
      fields,
      values: { userId: user.user_id, name: user.user_name, email: user.email, status: user.status, roleIds: user.roles },
      save: (values) => call('users.save', Object.assign({ isNew }, values))
    });
    if (done) { notify(vf.t('common.saved'), 'success'); await this.reload(); }
  }

  async setStatus(status) {
    const ids = this.grid.getSelection().map((u) => u.user_id);
    try {
      await call('users.setStatus', { userIds: ids, status });
      notify(vf.t('common.saved'), 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    await this.reload();
  }

  async unlock() {
    await call('users.unlock', { userIds: this.grid.getSelection().filter((u) => u.locked_until).map((u) => u.user_id) });
    notify(vf.t('common.saved'), 'success');
    await this.reload();
  }

  async removeRows() {
    const ids = this.grid.getSelection().map((u) => u.user_id);
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: ids.join(', ') }), message: vf.t('users.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('users.delete', { userIds: ids });
      notify(vf.t('common.deleted'), 'success');
    } catch (error) {
      notify(describe(error), 'danger');
    }
    await this.reload();
  }
}
