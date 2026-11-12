// SPDX-License-Identifier: Apache-2.0
//
// The first screen of the sample: a search bar over a grid (VSearchGridForm). It shows that the
// pieces meet: the class from layer 3, the rows from the API (the mock server), the names from the
// dictionary in the language in use. S2 turns it into the common-code screen.

import { call } from '../api/client.js';
import { label } from '../i18n.js';

export class CodesForm extends vf.VSearchGridForm {
  onInit() {
    return { title: vf.t('codes.title'), pageSize: 6 };
  }

  async makeControls() {
    const groups = await call('codes.groups');
    this.groupNames = {};
    groups.forEach((g) => { this.groupNames[g.group_id] = label(g.group_name); });
    this.groupSelect = new vf.VSelect({
      label: vf.t('codes.group'),
      name: 'group',
      placeholder: vf.t('common.all'),
      options: groups.map((g) => ({ value: g.group_id, label: this.groupNames[g.group_id] }))
    });
  }

  getSearchFields() {
    return this.groupSelect;
  }

  getGridColumns() {
    return [
      { key: 'group', label: vf.t('codes.group') },
      { key: 'code', label: vf.t('codes.code') },
      { key: 'name', label: vf.t('codes.name') },
      { key: 'order', label: vf.t('codes.order'), align: 'end' }
    ];
  }

  async getGridData() {
    const rows = await call('codes.list', { groupId: this.groupSelect.getValue() || undefined });
    return rows.map((r) => ({
      id: r.group_id + ':' + r.code_id,
      group: this.groupNames[r.group_id] || r.group_id,
      code: r.code_id,
      name: label(r.code_name),
      order: r.sort_order
    }));
  }
}
