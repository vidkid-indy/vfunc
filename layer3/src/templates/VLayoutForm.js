// SPDX-License-Identifier: Apache-2.0
//
// VLayoutForm and VSingleBodyForm — the base of the layout templates (D-049 8). A template is a
// screen with places: title, search, a body with an info line and buttons, a second body, global
// buttons, footer. A subclass says what goes in a place by returning it from the hook of that place
// (getTitleLayout(), getBodyLayout() …): a VClass or vfunc instance or a DOM node, made in
// makeControls(). The layout itself is sealed (pilot decision #4): makeLayout() draws the places and
// puts what the hooks return in them, so a subclass fills the hooks and does not override it.

import vf from '../_internal/vf.js';
import { VClass } from '../VClass.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { layoutOverridden } from '../_internal/dev.js';

/** All the places of VLayoutForm, in the order they are drawn. */
export const AREAS = ['title', 'search', 'bodyInfo', 'bodyInfoButtons', 'body', 'bodyButtons',
  'body2Info', 'body2InfoButtons', 'body2', 'body2Buttons', 'globalButtons', 'footer'];

/** 'body2Info' → 'body2-info', for the class of the place. */
export function kebab(name) {
  return name.replace(/([A-Z])/g, '-$1').toLowerCase();
}

/** The hook of a place: 'bodyInfo' → 'getBodyInfoLayout'. */
export function hookName(area) {
  return 'get' + area.charAt(0).toUpperCase() + area.slice(1) + 'Layout';
}

/** @constructor */
export function VLayoutForm(props) {
  VClass.call(this, props);
}
inherit(VLayoutForm, VClass);
VLayoutForm.areas = AREAS;
const proto = VLayoutForm.prototype;

proto.rootAttrs = function () {
  return { class: 'v-layout-form' };
};

/** The place `area` of this class, or nothing when the class does not have it. */
proto.area = function (area) {
  return this.constructor.areas.indexOf(area) >= 0
    ? this.slot(area, 'v-layout-form__area v-layout-form__' + kebab(area))
    : '';
};

proto.template = function (state) {
  const has = (area) => this.constructor.areas.indexOf(area) >= 0;
  if (this.makeLayout !== VLayoutForm.prototype.makeLayout) layoutOverridden(this);
  const heading = state.title ? vf.html`<h2 class="v-layout-form__heading">${state.title}</h2>` : '';
  const info = (left, right) => (has(left) || has(right)
    ? vf.html`<div class="v-layout-form__info">${this.area(left)}${this.area(right)}</div>` : '');
  const main = has('body')
    ? vf.html`<div class="v-layout-form__section">${info('bodyInfo', 'bodyInfoButtons')}${this.area('body')}${this.area('bodyButtons')}</div>` : info('bodyInfo', 'bodyInfoButtons');
  const second = has('body2')
    ? vf.html`<div class="v-layout-form__section">${info('body2Info', 'body2InfoButtons')}${this.area('body2')}${this.area('body2Buttons')}</div>` : '';
  const bodies = second ? vf.html`<div class="v-layout-form__split">${main}${second}</div>` : main;
  return vf.html`${heading}${this.area('title')}${this.area('search')}${bodies}${this.area('kpi')}${this.area('cards')}${this.area('tabs')}${this.area('sections')}${this.area('globalButtons')}${this.area('footer')}`;
};

/** Sealed: draws nothing itself, puts what the hooks of the places return in them. */
proto.makeLayout = function () {
  const areas = this.constructor.areas;
  for (let i = 0; i < areas.length; i++) {
    const hook = this[hookName(areas[i])];
    const child = typeof hook === 'function' ? hook.call(this) : null;
    if (child) this.add(child, areas[i]);
  }
};

// The hooks of the places: nothing by default.
[].concat(AREAS, ['kpi', 'cards', 'tabs', 'sections']).forEach(function (area) {
  proto[hookName(area)] = function () { return null; };
});

/** A form with a title, one body, its info line and buttons, global buttons and a footer. */
export function VSingleBodyForm(props) {
  VLayoutForm.call(this, props);
}
inherit(VSingleBodyForm, VLayoutForm);
VSingleBodyForm.areas = ['title', 'bodyInfo', 'bodyInfoButtons', 'body', 'bodyButtons', 'globalButtons', 'footer'];

VLayoutForm.meta = metaOf('VLayoutForm');
VSingleBodyForm.meta = metaOf('VSingleBodyForm');
registry.register(VLayoutForm);
registry.register(VSingleBodyForm);
