// SPDX-License-Identifier: Apache-2.0
//
// Menus (VTreeMasterForm): the tree of folders and screens on one side, the form of the chosen menu
// on the other. A menu has an id (the path of its screen: lowercase), a parent folder, a type, the
// program (the class of the screen), a sort order and its names in both languages, which go to the
// dictionary under `menu.<id>`. Order is changed with the up and down buttons (no dragging). The menu
// of the open page is read once at sign-in: a change shows after the next sign-in.

import { call } from '../api/client.js';
import { label, refreshDictionary } from '../i18n.js';
import { notify } from '../common/notify.js';
import { describe } from '../common/errors.js';
import { confirmAction } from '../common/confirm.js';
import { makeToolbar } from '../common/toolbar.js';
import { PROGRAMS } from '../app/programs.js';
import { RecordBody } from '../dialogs/RecordBody.js';

/** The flat list of the server as nested nodes for the tree. */
function nest(rows) {
  const nodes = {};
  rows.forEach((m) => { nodes[m.menu_id] = { id: m.menu_id, label: label(m.menu_name) + (m.is_active ? '' : ' (' + vf.t('menus.off') + ')'), children: [] }; });
  const roots = [];
  rows.forEach((m) => { (m.parent_id && nodes[m.parent_id] ? nodes[m.parent_id].children : roots).push(nodes[m.menu_id]); });
  return roots;
}

export class MenuManageForm extends vf.VTreeMasterForm {
  onInit() {
    return { title: label('menu.menu'), split: 'horizontal' };
  }

  makeControls() {
    this.rows = [];
    this.current = null; // the menu shown on the right (a row, or { isNew, parent_id, type })
    this.bar = makeToolbar([
      { key: 'folder', label: vf.t('menus.newFolder'), variant: 'primary', onClick: () => this.startNew('folder') },
      { key: 'screen', label: vf.t('menus.newScreen'), variant: 'primary', onClick: () => this.startNew('screen') },
      { key: 'up', label: vf.t('menus.up'), disabled: true, onClick: () => this.move(-1) },
      { key: 'down', label: vf.t('menus.down'), disabled: true, onClick: () => this.move(1) },
      { key: 'del', label: vf.t('common.delete'), variant: 'danger', disabled: true, onClick: () => this.removeRows() }
    ]);
  }

  getBodyButtonsLayout() { return this.bar.box; }

  async getTreeData() {
    this.rows = await call('menus.all');
    return nest(this.rows);
  }

  async refreshControls() {
    await vf.VTreeMasterForm.prototype.refreshControls.call(this);
    this.tree.expandAll();
  }

  /** A node was chosen: its menu opens on the right. */
  onTreeNodeClick(node) {
    this.current = this.rows.find((m) => m.menu_id === node.id);
    this.follow();
    this.refreshDetail();
  }

  follow() {
    const real = this.current && !this.current.isNew;
    ['up', 'down', 'del'].forEach((key) => this.bar.buttons[key].setDisabled(!real));
  }

  /** The folders a menu may sit in, with the root first. */
  parentOptions() {
    return [{ value: '', label: vf.t('menus.root') }].concat(this.rows.filter((m) => !m.program_id).map((m) => ({ value: m.menu_id, label: label(m.menu_name) + ' (' + m.menu_id + ')' })));
  }

  getDetailLayout() {
    const menu = this.current;
    if (!menu) return new vf.VEmptyState({ title: vf.t('menus.choose') });
    const isNew = !!menu.isNew;
    const screen = (menu.type || (menu.program_id ? 'screen' : 'folder')) === 'screen';
    const fields = [
      { key: 'menuId', label: vf.t('menus.id'), required: true, readonly: !isNew, hint: vf.t('menus.idHint'), maxlength: 31 },
      { key: 'parentId', label: vf.t('menus.parent'), type: 'select', options: this.parentOptions() }
    ];
    if (screen) fields.push({ key: 'programId', label: vf.t('menus.program'), type: 'select', required: true, options: PROGRAMS.map((p) => ({ value: p, label: p })), placeholder: vf.t('menus.pick') });
    fields.push(
      { key: 'nameEn', label: vf.t('menus.nameEn'), required: true },
      { key: 'nameKo', label: vf.t('menus.nameKo'), required: true },
      { key: 'sortOrder', label: vf.t('menus.order'), type: 'number' },
      { key: 'active', label: vf.t('menus.active'), type: 'checkbox' }
    );
    return new RecordBody({
      fields,
      cancelable: false,
      values: {
        menuId: menu.menu_id, parentId: menu.parent_id || '', programId: menu.program_id || '',
        nameEn: menu.names ? menu.names.en : '', nameKo: menu.names ? menu.names.ko : '',
        sortOrder: menu.sort_order == null ? 999 : menu.sort_order, active: menu.is_active == null ? true : !!menu.is_active
      },
      save: (values) => call('menus.save', Object.assign({ isNew, type: screen ? 'screen' : 'folder' }, values)),
      finish: (result) => this.saved(result)
    });
  }

  /** The form was saved: the tree is read again and the saved menu stays chosen. */
  async saved(result) {
    notify(vf.t('common.saved'), 'success');
    await refreshDictionary(); // the names of the menu are in the dictionary
    await this.refreshTree();
    this.tree.expandAll();
    this.tree.setValue(result.menuId);
    this.current = this.rows.find((m) => m.menu_id === result.menuId) || null;
    this.follow();
    this.refreshDetail();
  }

  /** A blank form for a new folder or screen: inside the chosen folder, or at the root. */
  startNew(type) {
    const parent = this.current && !this.current.isNew && !this.current.program_id ? this.current.menu_id : (this.current && this.current.parent_id) || '';
    this.current = { isNew: true, type, parent_id: parent };
    this.follow();
    this.refreshDetail();
  }

  async move(direction) {
    try {
      await call('menus.move', { menuId: this.current.menu_id, direction });
      await this.refreshTree();
      this.tree.expandAll();
      this.tree.setValue(this.current.menu_id);
    } catch (error) {
      notify(describe(error), 'danger');
    }
  }

  async removeRows() {
    const menu = this.current;
    if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: menu.menu_id }), message: vf.t('menus.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return;
    try {
      await call('menus.delete', { menuId: menu.menu_id });
      notify(vf.t('common.deleted'), 'success');
      this.current = null;
      await this.refreshTree();
      this.tree.expandAll();
      this.follow();
      this.refreshDetail();
    } catch (error) {
      notify(describe(error), 'danger');
    }
  }
}
