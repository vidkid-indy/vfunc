// SPDX-License-Identifier: Apache-2.0
//
// The V* controls on the official third-party adapters of layer 2 (D-051): the grids, the charts and
// the HTML editor. They are named V + kind + vendor (VGridAg, VChartEcharts, VEditorSun) and have
// the same props, methods and events as the built-in ones of their kind (VGrid, VChart), so a form
// can take one in place of the other (`static Grid`). The vendor library is not part of this file
// nor of the adapter: load it (or pass it as `lib`), then the adapter file of layer 2.

import vf from '../_internal/core.js';
import { metaOf } from '../_internal/catalog.js';

const define = vf.VControl.define;

/** A control on an adapter: it says clearly what is missing when the adapter was not loaded. */
function wrap(name, spec) {
  const options = { meta: metaOf(name), tier: 'P', lib: true };
  for (const key in spec) if (Object.prototype.hasOwnProperty.call(spec, key)) options[key] = spec[key];
  const Control = define(options);
  const make = Control.prototype.makeControls;
  const adapter = Control.meta.layer2;
  Control.prototype.makeControls = function () {
    if (typeof vf[adapter] !== 'function') {
      throw new Error('[vfunc-class-thirdparty] ' + name + ' needs ' + adapter + ': load the vendor library, then its adapter file of layer 2 (vfunc-*.js), before this control is made.');
    }
    return make.apply(this, arguments);
  };
  return Control;
}

const GRID = { callbacks: { rowClick: 'onRowClick', select: 'onSelect', sort: 'onSort', page: 'onPage' } };
const CHART = { valueProp: 'data', callbacks: { click: 'onClick' } };

export const VGridAg = wrap('VGridAg', GRID);
export const VGridTabulator = wrap('VGridTabulator', GRID);
export const VChartEcharts = wrap('VChartEcharts', CHART);
export const VChartChartjs = wrap('VChartChartjs', CHART);
export const VEditorSun = wrap('VEditorSun', { callbacks: { change: 'onChange' } });

// The editor's read-only state lives in the vendor: a change of the prop is told to it.
const applyEditorProps = VEditorSun.prototype.applyProps;
VEditorSun.prototype.applyProps = function (patch, fns) {
  applyEditorProps.call(this, patch, fns);
  if (this._inner && Object.prototype.hasOwnProperty.call(patch, 'readonly')) this._inner.setReadonly(!!patch.readonly);
};
