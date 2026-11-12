// SPDX-License-Identifier: Apache-2.0
//
// What a role may open (VMultiBodyForm): the roles on one side, on the other a VTransfer of the
// menus: the second list is what the role gets. Choosing a screen opens the folder above it too (the
// server does that when it saves). The administrator role keeps every menu and is shown read-only.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { makeToolbar } from '../common/toolbar.js';

const ADMIN = 'R_ADMIN';

export class RoleMenuMapForm extends vf.VMultiBodyForm {
  onInit() {
    return { title: label('menu.rolemenu'), split: 'horizontal' };
  }

  async makeControls() {
    this.roles = await call('roles.list');
    this.menus = await call('menus.all');
    this.list = new vf.VListView({
      label: vf.t('rolemenu.roles'),
      itemKey: 'id',
      selectable: 'single',
      items: this.roles.map((r) => ({ id: r.role_id, name: r.role_name })),
      render: (item) => item.name + ' (' + item.id + ')'
    });
    this.transfer = new vf.VTransfer({
      label: vf.t('rolemenu.menus'),
      items: this.menus.map((m) => ({ key: m.menu_id, label: (m.program_id ? '' : '▸ ') + label(m.menu_name) })),
      value: [],
      sourceTitle: vf.t('roles.unassigned'),
      targetTitle: vf.t('roles.assigned')
    });
    this.bar = makeToolbar([
      { key: 'all', label: vf.t('rolemenu.all'), disabled: true, onClick: () => this.transfer.setValue(this.menus.map((m) => m.menu_id)) },
      { key: 'none', label: vf.t('rolemenu.none'), disabled: true, onClick: () => this.transfer.setValue([]) },
      { key: 'save', label: vf.t('common.save'), variant: 'primary', disabled: true, onClick: () => this.save() }
    ]);
    this.list.on('select', (e) => this.choose(e.data.value));
  }

  getBodyLayout() { return this.list; }
  getBody2Layout() { return this.transfer; }
  getBody2ButtonsLayout() { return this.bar.box; }

  async choose(roleId) {
    this.role = roleId;
    const own = await call('rolemenus.get', { roleId });
    this.transfer.setValue(own);
    const locked = roleId === ADMIN;
    this.bar.buttons.all.setDisabled(locked);
    this.bar.buttons.none.setDisabled(locked);
    this.bar.buttons.save.setDisabled(locked);
    if (locked) notify(vf.t('rolemenu.adminKeeps'), 'info');
  }

  async save() {
    try {
      await call('rolemenus.save', { roleId: this.role, menuIds: this.transfer.getValue() });
      notify(vf.t('common.saved'), 'success');
      await this.choose(this.role); // the folders above the chosen screens are in the list now
    } catch (error) {
      notify(describe(error), 'danger');
    }
  }
}
