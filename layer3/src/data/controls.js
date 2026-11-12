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
  callbacks: { select: 'onSelect', toggle: 'onToggle' }
});

export const VTransfer = define({
  meta: metaOf('VTransfer'),
  tier: 'P',
  callbacks: { change: 'onChange' }
});
