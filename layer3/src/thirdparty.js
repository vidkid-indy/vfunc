// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class-thirdparty — layer 3 on the official third-party adapters of layer 2 (D-051): the grids
// VGridAg and VGridTabulator, the charts VChartEcharts and VChartChartjs, the editor VEditorSun
// and the spreadsheet helper VExcelSheetjs. The vendor libraries are not part of it (rule 23):
// load vfunc.js and vfunc-class.js, the vendor's library, and the adapter file of layer 2 for each
// control you use (vfunc-grid-ag.js …), then this file. It adds its classes to the same `vf`
// object, read-only and without replacing existing members, and registers them like the core ones.

import vf from './_internal/core.js';
import { VGridAg, VGridTabulator, VChartEcharts, VChartChartjs, VEditorSun } from './thirdparty/controls.js';
import { VExcelSheetjs } from './thirdparty/VExcelSheetjs.js';

const members = { VGridAg, VGridTabulator, VChartEcharts, VChartChartjs, VEditorSun, VExcelSheetjs };

const hasOwn = Object.prototype.hasOwnProperty;
for (const key in members) {
  if (!hasOwn.call(members, key) || hasOwn.call(vf, key)) continue; // an existing member is kept
  Object.defineProperty(vf, key, { value: members[key], enumerable: true, writable: false, configurable: false });
}

export { VGridAg, VGridTabulator, VChartEcharts, VChartChartjs, VEditorSun, VExcelSheetjs };
export default members;
