// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class-data — what needs the layer 2 data file (D-049 7, D-051): the V* controls VGrid, VChart,
// VTree and VTransfer, and the forms that fill their body with a grid, a chart, a frame or a tree.
// Load it after vfunc-class.js and vfunc-ui-data.js. It adds its classes to the same `vf` object,
// read-only and without replacing existing members, and registers them like the core classes.

import vf from './_internal/core.js';
import { VGrid, VChart, VTree, VTransfer } from './data/controls.js';
import {
  VSearchGridForm, VSearchChartForm, VSearchFrameForm, VSearchGridGridForm, VSearchGridChartForm,
  VSearchChartGridForm, VSearchChartChartForm, VSearchGridFrameForm, VSearchChartFrameForm, VTreeMasterForm
} from './data/forms.js';

const members = {
  VGrid, VChart, VTree, VTransfer,
  VSearchGridForm, VSearchChartForm, VSearchFrameForm, VSearchGridGridForm, VSearchGridChartForm,
  VSearchChartGridForm, VSearchChartChartForm, VSearchGridFrameForm, VSearchChartFrameForm, VTreeMasterForm
};

const hasOwn = Object.prototype.hasOwnProperty;
for (const key in members) {
  if (!hasOwn.call(members, key) || hasOwn.call(vf, key)) continue; // an existing member is kept
  Object.defineProperty(vf, key, { value: members[key], enumerable: true, writable: false, configurable: false });
}

export {
  VGrid, VChart, VTree, VTransfer,
  VSearchGridForm, VSearchChartForm, VSearchFrameForm, VSearchGridGridForm, VSearchGridChartForm,
  VSearchChartGridForm, VSearchChartChartForm, VSearchGridFrameForm, VSearchChartFrameForm, VTreeMasterForm
};
export default members;
