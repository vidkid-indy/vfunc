// SPDX-License-Identifier: Apache-2.0
//
// VControl — the base of the controls (D-049 13): a VClass with props that can be read and changed
// (getProp, setProp, setProps), events (on, off) and the disabled / readonly state. Every V*
// control has this shape, whatever layer 2 component it wraps, so an editor or a screen definition
// handles them all the same way.

import { VClass } from './VClass.js';
import { registry } from './_internal/registry.js';
import { metaOf } from './_internal/catalog.js';
import { unknownProp, unknownEvent, constructorProps } from './_internal/dev.js';
import { inherit } from './_internal/subclass.js';

const hasOwn = Object.prototype.hasOwnProperty;

/** @constructor */
export function VControl(props) {
  VClass.call(this, props);
  constructorProps(this, props);
}

inherit(VControl, VClass);
const proto = VControl.prototype;

/** The value of a prop. */
proto.getProp = function (name) { return this.state[name]; };

/** Changes a prop and draws again. */
proto.setProp = function (name, value) {
  const patch = {};
  patch[name] = value;
  this.setProps(patch);
};

/**
 * Changes several props at once. Functions (render, control …) are kept apart from the state, which
 * has none; a subclass that wraps another instance overrides applyProps.
 */
proto.setProps = function (patch) {
  const known = this.constructor.meta && this.constructor.meta.props;
  const data = {};
  let fns = null;
  for (const key in patch) {
    if (!hasOwn.call(patch, key)) continue;
    if (known && !hasOwn.call(known, key)) unknownProp(this, key);
    if (typeof patch[key] === 'function') {
      (this._fn || (this._fn = {}))[key] = patch[key];
      (fns || (fns = {}))[key] = patch[key];
    } else {
      data[key] = patch[key];
    }
  }
  this.applyProps(data, fns);
};

/** Puts changed props to work. The default sets the state; a wrapper also tells the instance inside. */
proto.applyProps = function (patch) { this.setState(patch); };

/** Calls `fn({ sender, event, data })` when the control fires the event (a name from meta.events). */
proto.on = function (name, fn) {
  // A wrapper of a layer 2 function (meta.layer2) lists all its events; a plain subclass need not.
  const meta = this.constructor.meta;
  const events = meta && (meta.events || (meta.layer2 ? [] : null));
  if (events && !hasEvent(events, name)) unknownEvent(this, name);
  const handlers = this._handlers || (this._handlers = {});
  (handlers[name] = handlers[name] || []).push(fn);
  return this;
};

/** Removes a handler given to on(). Without `fn`, removes every handler of the event. */
proto.off = function (name, fn) {
  const list = this._handlers && this._handlers[name];
  if (!list) return this;
  if (fn === undefined) {
    this._handlers[name] = [];
  } else {
    const at = list.indexOf(fn);
    if (at >= 0) list.splice(at, 1);
  }
  return this;
};

/** Fires an event: the handlers get `{ sender, event, data }`. A handler that throws goes to onError. */
proto.emit = function (name, event, data) {
  const list = this._handlers && this._handlers[name];
  if (!list || !list.length) return;
  const copy = list.slice();
  for (let i = 0; i < copy.length; i++) {
    try {
      copy[i]({ sender: this, event: event || null, data: data || {} });
    } catch (err) {
      this._fail(err);
    }
  }
};

proto.isDisabled = function () { return !!this.state.disabled; };
proto.setDisabled = function (disabled) { this.setProp('disabled', !!disabled); };
proto.isReadonly = function () { return !!this.state.readonly; };
proto.setReadonly = function (readonly) { this.setProp('readonly', !!readonly); };

/** The value of a control with a value (meta.value). setValue never fires an event. */
proto.getValue = function () { return this.state.value; };
proto.setValue = function (value) { this.setProps({ value: value }); };

function hasEvent(events, name) {
  for (let i = 0; i < events.length; i++) if (events[i].name === name) return true;
  return false;
}

VControl.meta = metaOf('VControl');
registry.register(VControl);
