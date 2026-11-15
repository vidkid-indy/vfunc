// SPDX-License-Identifier: Apache-2.0
//
// VContainer — the area of a screen where forms are exchanged (D-049 13). load(Form, props) destroys
// the form that is there, makes the new one and puts it in. `Form` is a class or the name of a
// registered class. The router of a VApplication calls it for every route.

import { VClass } from '../VClass.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';

/** @constructor */
export function VContainer(props) {
  VClass.call(this, props);
}
inherit(VContainer, VClass);
const proto = VContainer.prototype;

proto.rootAttrs = function () {
  return { class: 'v-container' };
};

proto.template = function () {
  return this.slot('main', 'v-container__main');
};

/**
 * Replaces the form. Resolves with the new form once its `ready` has settled; a form that fails
 * stays in (its onError has been called) and the promise rejects. A call made while the earlier
 * form is still loading wins: the earlier form is destroyed.
 * @param {Function|string} Form
 * @param {Object} [props]
 * @returns {Promise<VClass>}
 */
proto.load = function (Form, props) {
  const Class = typeof Form === 'string' ? registry.get(Form) : Form;
  if (typeof Class !== 'function') {
    // new Promise, not Promise.reject: the legacy polyfill has no reject.
    return new Promise(function (resolve, reject) { reject(new Error('VContainer.load: no class "' + String(Form) + '".')); });
  }
  this.clear();
  const form = new Class(props);
  this._form = form;
  this.add(form, 'main');
  return form.ready.then(function () { return form; });
};

/** Puts an instance in as the content (the shell's load-error view): load() and clear() replace it like a form. Internal. */
proto._put = function (instance) {
  this.clear();
  this._form = instance;
  this.add(instance, 'main');
};

/** Destroys the form with the container; current() is null afterwards. */
proto.destroy = function () {
  this._form = null;
  VClass.prototype.destroy.call(this);
};

/** The form that is in, or null. */
proto.current = function () {
  return this._form || null;
};

/** Destroys the form that is in. */
proto.clear = function () {
  if (this._form) {
    this.remove(this._form);
    this._form = null;
  }
};

VContainer.meta = metaOf('VContainer');
registry.register(VContainer);
