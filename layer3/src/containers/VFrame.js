// SPDX-License-Identifier: Apache-2.0
//
// VFrame — one area with an optional title and a body that scrolls on its own (D-049 13). The
// default cell of a template. Put children in the place "body": add(child, 'body').

import vf from '../_internal/vf.js';
import { VClass } from '../VClass.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';

/** @constructor */
export function VFrame(props) {
  VClass.call(this, props);
}
inherit(VFrame, VClass);

VFrame.prototype.rootAttrs = function (state) {
  return { class: 'v-frame', 'data-scroll': state.scroll === false ? null : '' };
};

VFrame.prototype.template = function (state) {
  const title = state.title ? vf.html`<div class="v-frame__title" data-ref="title">${state.title}</div>` : '';
  return vf.html`${title}${this.slot('body', 'v-frame__body')}`;
};

// The props of a container are read and changed like those of a control (getProp, setProp, setProps).
VFrame.prototype.getProp = function (name) { return this.state[name]; };
VFrame.prototype.setProps = function (patch) { this.setState(patch); };
VFrame.prototype.setProp = function (name, value) {
  const patch = {};
  patch[name] = value;
  this.setState(patch);
};

VFrame.meta = metaOf('VFrame');
registry.register(VFrame);
