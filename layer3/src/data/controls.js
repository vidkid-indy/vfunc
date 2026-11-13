// SPDX-License-Identifier: Apache-2.0
//
// The V* controls of the layer 2 data file (D-049 7, D-051): VGrid, VChart, VTree and VTransfer.

import vf from '../_internal/core.js';
import { metaOf } from '../_internal/catalog.js';

const define = vf.VControl.define;

export const VGrid = define({
  meta: metaOf('VGrid'),
  tier: 'P',
  callbacks: { rowClick: 'onRowClick', select: 'onSelect', sort: 'onSort', page: 'onPage' }
});

export const VChart = define({
  meta: metaOf('VChart'),
  tier: 'P',
  valueProp: 'data',
  callbacks: { click: 'onClick' }
});

export const VTree = define({
  meta: metaOf('VTree'),
  tier: 'P',
  valueProp: 'selected',
  callbacks: { select: 'onSelect', toggle: 'onToggle', check: 'onCheck' }
});

// The checked ids of a checkable tree go through setChecked(): a parent id in the list stands for the items below it.
const applyTreeProps = VTree.prototype.applyProps;
VTree.prototype.applyProps = function (patch, fns) {
  if (!this._inner || !Object.prototype.hasOwnProperty.call(patch, 'checked')) {
    applyTreeProps.call(this, patch, fns);
    return;
  }
  const rest = {};
  for (const key in patch) if (Object.prototype.hasOwnProperty.call(patch, key) && key !== 'checked') rest[key] = patch[key];
  applyTreeProps.call(this, rest, fns);
  this._inner.setChecked(patch.checked || []);
};

export const VTransfer = define({
  meta: metaOf('VTransfer'),
  tier: 'P',
  callbacks: { change: 'onChange' }
});
