// SPDX-License-Identifier: Apache-2.0
//
// VErrorForm — what is shown when a screen cannot be shown (D-060): not allowed, not found, the
// server or the network failed. It is not for a failed save (that stays on the screen) nor for one
// part of a screen. Props: status (403, 404, 500, 503, 0 for the network; others get a general
// text), title and message to say something else, reference (a number to give to support), and the
// functions retry, home, back, signIn: a button for each that is given. What a server answered is
// never shown. A VApplication uses its `static ErrorForm` for a form it cannot load.

import ui from '../_internal/ui.js';
import { VClass } from '../VClass.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

/** @constructor */
export function VErrorForm(props) {
  VClass.call(this, props);
}
inherit(VErrorForm, VClass);
const proto = VErrorForm.prototype;

/** [title, message] for a status. */
proto.textFor = function (status) {
  switch (status) {
    case 403: return [msg('errorForm.title403'), msg('errorForm.message403')];
    case 404: return [msg('errorForm.title404'), msg('errorForm.message404')];
    case 500: return [msg('errorForm.title500'), msg('errorForm.message500')];
    case 503: return [msg('errorForm.title503'), msg('errorForm.message503')];
    case 0: return [msg('errorForm.titleNetwork'), msg('errorForm.messageNetwork')];
    default: return [msg('app.loadError'), msg('app.loadErrorHint')];
  }
};

proto.rootAttrs = function () {
  return { class: this.props.className ? 'v-error ' + this.props.className : 'v-error', role: 'alert' };
};

proto.template = function (state) {
  const text = this.textFor(state.status);
  const button = (name, label, variant) => (typeof this.props[name] === 'function'
    ? ui.vsButton({ label: label, action: 'v-error-' + name, variant: variant }) : '');
  const status = state.status ? ui.html`<span class="v-error__status">${String(state.status)}</span>` : '';
  const reference = state.reference ? ui.html`<p class="v-error__reference">${msg('errorForm.reference', null, { id: state.reference })}</p>` : '';
  return ui.html`<div class="v-error__box">${status}<h2 class="v-error__title" tabindex="-1" data-ref="heading">${state.title || text[0]}</h2><p class="v-error__message">${state.message || text[1]}</p>${reference}<div class="v-error__actions">${button('retry', msg('app.retry'), 'primary')}${button('signIn', msg('errorForm.signIn'), 'primary')}${button('home', msg('errorForm.home'))}${button('back', msg('errorForm.back'))}</div></div>`;
};

proto.delegates = function () {
  return {
    'click v-error-retry': 'onRetry',
    'click v-error-signIn': 'onSignIn',
    'click v-error-home': 'onHome',
    'click v-error-back': 'onBack'
  };
};

proto.onRetry = function () { this.props.retry(); };
proto.onSignIn = function () { this.props.signIn(); };
proto.onHome = function () { this.props.home(); };
proto.onBack = function () { this.props.back(); };

/** The heading takes the focus, so that a screen reader and the keyboard are at the message. */
proto.onMount = function () {
  if (this.refs.heading) this.refs.heading.focus();
};

VErrorForm.meta = metaOf('VErrorForm');
registry.register(VErrorForm);
