// SPDX-License-Identifier: Apache-2.0
//
// defineControl — makes a V* control that wraps a layer 2 component (D-049 13). It is also the
// public VControl.define(spec) for an app's own wrappers. A V* control is a VControl with one
// shape, so most of it is the same for every component:
//
//   tier 'S'  layer 2 gives markup (vsInput): the control draws it in its template and turns the
//             DOM events listed in `events` into control events. The value lives in the state:
//             an event that has `sync` writes the keys it names back (without drawing again), so
//             a later draw does not lose what the user typed.
//   tier 'P'  layer 2 gives an instance (vfRating, vfModal): the control creates it, owns it,
//             passes prop changes and calls of `methods` on to it, and turns its callbacks into
//             events. (F components are the same: they have an instance and no markup function.)
//
// The props are the keys of meta.props; the ones the component does not know are never passed. A
// prop of type 'function' (render, control …) is kept apart from the state, which has no functions.

import { VControl } from './VControl.js';
import { VClass } from './VClass.js';
import { registry } from './_internal/registry.js';
import { metaOf } from './_internal/catalog.js';
import { inherit } from './_internal/subclass.js';
import ui from './_internal/ui.js';

const hasOwn = Object.prototype.hasOwnProperty;

/** The function-valued props of the control: set later with setProps, or given to the constructor. */
function functionProps(self, meta) {
  const out = {};
  for (const key in meta.props) {
    if (!hasOwn.call(meta.props, key) || meta.props[key].type !== 'function') continue;
    const v = self._fn && hasOwn.call(self._fn, key) ? self._fn[key] : self.props[key];
    if (typeof v === 'function') out[key] = v;
  }
  return out;
}

/** The props of the layer 2 function: the keys of meta.props that have a value, and the functions. */
function layer2Props(meta, state, fns, force) {
  const out = {};
  for (const key in meta.props) {
    if (hasOwn.call(meta.props, key) && state[key] !== undefined) out[key] = state[key];
  }
  for (const key in fns) if (hasOwn.call(fns, key)) out[key] = fns[key];
  for (const key in force) if (hasOwn.call(force, key)) out[key] = force[key];
  return out;
}

/**
 * @param {Object} spec
 * @param {string} [spec.name] - a catalog.json entry; without it give `spec.meta`
 * @param {Object} [spec.meta] - the metadata, for a class that is not in catalog.json (meta.layer2 names the wrapped function)
 * @param {Function} [spec.parent] - the class to extend, a VControl subclass (default VControl); meta.extends names it
 * @param {'S'|'P'} spec.tier
 * @param {Object} [spec.force] - tier S: props the control sets itself (for example { rowAction: 'row' })
 * @param {Array} [spec.events] - tier S: { event, dom, action?, read?(e) → data | null, sync?: [state keys] }
 * @param {Object<string, string>} [spec.callbacks] - tier P: control event → callback prop of the layer 2 function
 * @param {Object<string, string>} [spec.alias] - tier P: a method of the control → the method of the layer 2 instance it calls, when the names differ
 * @param {boolean} [spec.lib] - tier P: the layer 2 function takes a vendor library as `lib` (a third-party wrapper): the control passes on the `lib` it was given
 * @param {boolean} [spec.detached] - tier P: the instance puts itself in document.body when it opens (modal, drawer, confirm, toast); the control owns it but does not put it in its element
 * @param {string} [spec.valueProp] - the state key of getValue/setValue, default 'value'
 * @returns {Function} the registered class
 */
export function defineControl(spec) {
  const meta = spec.meta || metaOf(spec.name);
  const layer2 = meta.layer2;
  const valueProp = spec.valueProp || 'value';

  const Parent = spec.parent || VControl;
  function Control(props) {
    Parent.call(this, props);
  }
  inherit(Control, Parent);
  const proto = Control.prototype;

  proto.rootTag = function () { return 'span'; };
  proto.rootAttrs = function () { return { class: 'v-control' }; };

  if (spec.tier === 'S') {
    const events = spec.events || [];
    proto.template = function (state) {
      return ui[layer2](layer2Props(meta, state, functionProps(this, meta), spec.force));
    };
    proto.delegates = function () {
      const map = {};
      events.forEach(function (item, i) {
        map[item.action ? item.dom + ' ' + item.action : item.dom] = '_ev' + i;
      });
      return map;
    };
    events.forEach(function (item, i) {
      proto['_ev' + i] = function (e) {
        const data = item.read ? item.read.call(this, e) : {};
        if (data === null) return;
        if (item.sync) for (let k = 0; k < item.sync.length; k++) this.state[item.sync[k]] = data[item.sync[k]];
        this.emit(item.event, e.event, data);
      };
    });
  } else {
    // A detached instance (modal, drawer, confirm, toast) is not part of the page until it opens
    // itself in document.body, so the control owns it but never puts it in its own element.
    if (!spec.detached) proto.template = function () { return this.slot('inner'); };
    proto.makeControls = function () {
      const self = this;
      const props = layer2Props(meta, this.state, functionProps(this, meta), spec.force);
      // The vendor library of a third-party wrapper is code, not data: it is passed on from the props
      // it was given (it never becomes state, so toJSON() and the editors do not see it).
      if (spec.lib && this.props.lib != null) props.lib = this.props.lib;
      const callbacks = spec.callbacks || {};
      Object.keys(callbacks).forEach(function (event) {
        props[callbacks[event]] = function (e) { self.emit(event, e.event, e.data); };
      });
      const inner = ui[layer2](props);
      this._inner = spec.detached ? inner : this.add(inner, 'inner');
    };
    if (spec.detached) {
      proto.onDestroy = function () {
        if (this._inner) this._inner.destroy();
      };
    }
    proto.applyProps = function (patch, fns) {
      this.setState(patch);
      if (this._inner) this._inner.setState(layer2Props(meta, patch, fns || {}, spec.force));
    };
    // The value belongs to the instance inside; the state follows it when someone asks to describe the control.
    proto.toJSON = function () {
      const json = VClass.prototype.toJSON.call(this);
      if (meta.value && this._inner && hasOwn.call(meta.props, valueProp)) json.props[valueProp] = this._inner.getValue();
      return json;
    };
    const alias = spec.alias || {};
    (meta.methods || []).forEach(function (method) {
      const target = hasOwn.call(alias, method.name) ? alias[method.name] : method.name;
      // setData(rows) is also the prop `data`: a setter named after a prop keeps the state (and so toJSON()) in step.
      const setter = /^set([A-Z]\w*)$/.exec(method.name);
      const key = setter ? setter[1].charAt(0).toLowerCase() + setter[1].slice(1) : null;
      const mirrors = !!key && hasOwn.call(meta.props, key);
      proto[method.name] = function () {
        const args = arguments;
        const self = this;
        if (mirrors && args.length) this.state[key] = args[0]; // no setState: the instance draws itself, nothing is drawn twice
        // Before `ready` the instance does not exist yet: the call waits for it and returns a promise.
        if (!this._inner) return this.ready.then(function () { return self._inner[target].apply(self._inner, args); });
        return this._inner[target].apply(this._inner, args);
      };
    });
  }

  if (meta.value) {
    if (spec.tier === 'S') {
      proto.getValue = function () { return this.state[valueProp]; };
      proto.setValue = function (value) {
        const patch = {};
        patch[valueProp] = value;
        this.setProps(patch);
      };
    } else {
      proto.getValue = function () { return this._inner ? this._inner.getValue() : this.state[valueProp]; };
      proto.setValue = function (value) {
        this.state[valueProp] = value;
        if (this._inner) this._inner.setValue(value);
      };
    }
  }

  Control.meta = meta;
  // `lib` (a vendor library) is a prop of a third-party wrapper that is not in its metadata: it is code,
  // not data. The development check of the constructor reads this mark (_internal/dev.js).
  if (spec.lib) Object.defineProperty(Control, '_takesLib', { value: true });
  registry.register(Control);
  return Control;
}
