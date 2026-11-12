// SPDX-License-Identifier: Apache-2.0
//
// VSplitter — two areas with a bar between them that moves by drag or by the arrow keys
// (D-049 13). Children go in the places "first" and "second". `ratio` is the share of the first
// area (0 to 1); the bar is a `role="separator"` that can be focused, with Home and End jumping to
// the limits `min` and `1 - min`. The share is a number per instance, so it is written as the
// flex-basis of the first area; everything else is CSS (rule 21).

import vf from '../_internal/vf.js';
import { VClass } from '../VClass.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

const STEP = 0.05;

/** @constructor */
export function VSplitter(props) {
  VClass.call(this, props);
}
inherit(VSplitter, VClass);
const proto = VSplitter.prototype;

proto.onInit = function (props) {
  const p = props || {};
  const min = limit(p.min, 0.1, 0, 0.5);
  return {
    orientation: p.orientation === 'vertical' ? 'vertical' : 'horizontal',
    min: min,
    ratio: limit(p.ratio, 0.5, min, 1 - min)
  };
};

// The share is a number per instance: it goes to the first area, once now and after every draw.
proto.makeLayout = function () {
  this.onUpdate();
};

proto.onUpdate = function () {
  const first = this.refs.first;
  if (first) first.style.setProperty('flex-basis', percent(this.state.ratio));
};

proto.rootAttrs = function (state) {
  return { class: 'v-splitter', 'data-orientation': state.orientation };
};

proto.template = function (state) {
  const horizontal = state.orientation !== 'vertical';
  return vf.html`${this.slot('first', 'v-splitter__first')}<div class="v-splitter__bar" role="separator" tabindex="0" data-action="split" aria-orientation="${horizontal ? 'vertical' : 'horizontal'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(state.ratio * 100)}" aria-label="${msg('splitter.label', state.label)}"></div>${this.slot('second', 'v-splitter__second')}`;
};

proto.delegates = function () {
  return { 'keydown split': 'onKey', 'pointerdown split': 'onDown' };
};

/** Sets the share of the first area, within [min, 1 - min]. */
proto.setRatio = function (ratio) {
  const min = this.state.min;
  this.setState({ ratio: limit(ratio, 0.5, min, 1 - min) });
};

proto.onKey = function (e) {
  const key = e.event.key;
  const horizontal = this.state.orientation !== 'vertical';
  const rtl = isRtl(this.$node, horizontal);
  const less = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
  const more = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
  let next = null;
  if (key === less) next = this.state.ratio - STEP;
  else if (key === more) next = this.state.ratio + STEP;
  else if (key === 'Home') next = 0;
  else if (key === 'End') next = 1;
  if (next === null) return;
  e.event.preventDefault();
  this.setRatio(next);
};

proto.onDown = function (e) {
  const self = this;
  const event = e.event;
  if (event.button !== undefined && event.button !== 0) return;
  event.preventDefault();
  const horizontal = this.state.orientation !== 'vertical';
  const rect = this.$node.getBoundingClientRect();
  const rtl = isRtl(this.$node, horizontal);
  const move = function (ev) {
    const size = horizontal ? rect.width : rect.height;
    if (!size) return;
    const from = horizontal ? (rtl ? rect.right - ev.clientX : ev.clientX - rect.left) : ev.clientY - rect.top;
    self.setRatio(from / size);
  };
  const stops = [];
  const stop = function () {
    while (stops.length) stops.pop()();
  };
  stops.push(this.listen(document, 'pointermove', move));
  stops.push(this.listen(document, 'pointerup', stop));
  stops.push(this.listen(document, 'pointercancel', stop));
};

/** Side by side in a right-to-left page: the first area is on the right. */
function isRtl(node, horizontal) {
  return horizontal && typeof getComputedStyle === 'function' && getComputedStyle(node).direction === 'rtl';
}

function limit(value, fallback, low, high) {
  const n = typeof value === 'number' && value === value ? value : fallback;
  return Math.min(Math.max(n, low), high);
}

function percent(ratio) {
  return Math.round(ratio * 10000) / 100 + '%';
}

VSplitter.meta = metaOf('VSplitter');
registry.register(VSplitter);
