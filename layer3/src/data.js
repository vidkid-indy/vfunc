// SPDX-License-Identifier: Apache-2.0
//
// vfunc-app-data — the V* controls of the layer 2 data file (D-049 7): VGrid and VChart. Load it
// after vfunc-app.js and vfunc-ui-data.js. It adds its classes to the same `vf` object, read-only
// and without replacing existing members, and registers them like the core classes.

import vf from './_internal/core.js';
import { metaOf } from './_internal/catalog.js';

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

const members = { VGrid, VChart };

const hasOwn = Object.prototype.hasOwnProperty;
for (const key in members) {
  if (!hasOwn.call(members, key) || hasOwn.call(vf, key)) continue; // an existing member is kept
  Object.defineProperty(vf, key, { value: members[key], enumerable: true, writable: false, configurable: false });
}

export default members;
