// SPDX-License-Identifier: Apache-2.0
//
// VBox, VVBox, VHBox — boxes that lay their children out in a column or a row (D-049 13, pilot
// names). VBox is the base: gap, alignment, wrapping and filling are the same for both, and the
// direction comes from the subclass (`VVBox.direction`, `VHBox.direction`). Children are added
// with add(child); the layout is CSS on the data-* attributes of the root (rule 21).

import { VClass } from '../VClass.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { badValue } from '../_internal/dev.js';

const GAPS = ['none', 'sm', 'md', 'lg'];
const ALIGNS = ['stretch', 'start', 'center', 'end'];
const JUSTIFIES = ['start', 'center', 'end', 'between'];

/** The value when it is one of the allowed ones, otherwise nothing (the CSS default applies). */
function pick(owner, name, value, allowed) {
  if (value === undefined || value === null || value === '') return null;
  if (allowed.indexOf(value) < 0) {
    badValue(owner, name, value, allowed);
    return null;
  }
  return value;
}

/** @constructor */
export function VBox(props) {
  VClass.call(this, props);
}
inherit(VBox, VClass);

VBox.direction = 'column';

/** The place "items" is the box itself. */
VBox.prototype.place = function (ref) {
  return ref === 'items' ? this.$node : VClass.prototype.place.call(this, ref);
};

VBox.prototype.rootAttrs = function (state) {
  return {
    class: 'v-box',
    'data-direction': this.constructor.direction || 'column',
    'data-gap': pick(this, 'gap', state.gap, GAPS),
    'data-align': pick(this, 'align', state.align, ALIGNS),
    'data-justify': pick(this, 'justify', state.justify, JUSTIFIES),
    'data-wrap': !!state.wrap,
    'data-fill': !!state.fill
  };
};

// The props of a box are read and changed like those of a control (getProp, setProp, setProps).
VBox.prototype.getProp = function (name) { return this.state[name]; };
VBox.prototype.setProps = function (patch) { this.setState(patch); };
VBox.prototype.setProp = function (name, value) {
  const patch = {};
  patch[name] = value;
  this.setState(patch);
};

/** A box that lays its children out in a column. */
export function VVBox(props) {
  VBox.call(this, props);
}
inherit(VVBox, VBox);
VVBox.direction = 'column';

/** A box that lays its children out in a row. */
export function VHBox(props) {
  VBox.call(this, props);
}
inherit(VHBox, VBox);
VHBox.direction = 'row';

VBox.meta = metaOf('VBox');
VVBox.meta = metaOf('VVBox');
VHBox.meta = metaOf('VHBox');
registry.register(VBox);
registry.register(VVBox);
registry.register(VHBox);
