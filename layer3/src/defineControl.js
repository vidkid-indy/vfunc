// SPDX-License-Identifier: Apache-2.0
//
// defineControl — makes a V* control that wraps a layer 2 component (D-049 13). A V* control
// is a VControl with one shape, so most of it is the same for every component:
//
//   tier 'S'  layer 2 gives markup (vsButton): the control draws it in its template and turns the
//             DOM events listed in `events` into control events.
//   tier 'P'  layer 2 gives an instance (vfRating): the control creates it, owns it, passes
//             prop changes and calls of `methods` on to it, and turns its callbacks into events.
//
// The props are the keys of meta.props; the ones the component does not know are never passed.

import { VControl } from './VControl.js';
import { registry } from './_internal/registry.js';
import { metaOf } from './_internal/catalog.js';
import { inherit } from './_internal/subclass.js';
import ui from './_internal/ui.js';

const hasOwn = Object.prototype.hasOwnProperty;

/** The state as the props of the layer 2 function: only the keys of meta.props that have a value. */
function layer2Props(meta, state) {
  const out = {};
  for (const key in meta.props) {
    if (hasOwn.call(meta.props, key) && state[key] !== undefined) out[key] = state[key];
  }
  return out;
}

/**
 * @param {Object} spec
 * @param {string} spec.name - the class name, a catalog.json entry
 * @param {'S'|'P'} spec.tier
 * @param {Array<{ event: string, dom: string }>} [spec.events] - tier S: control event ← DOM event of the markup
 * @param {Object<string, string>} [spec.callbacks] - tier P: control event → the callback prop of the layer 2 function
 * @returns {Function} the registered class
 */
export function defineControl(spec) {
  const meta = metaOf(spec.name);
  const layer2 = meta.layer2;

  function Control(props) {
    VControl.call(this, props);
  }
  inherit(Control, VControl);
  const proto = Control.prototype;

  proto.rootTag = function () { return 'span'; };
  proto.rootAttrs = function () { return { class: 'v-control' }; };

  if (spec.tier === 'S') {
    proto.template = function (state) { return ui[layer2](layer2Props(meta, state)); };
    proto.delegates = function () {
      const map = {};
      const events = spec.events || [];
      for (let i = 0; i < events.length; i++) map[events[i].dom] = '_dom_' + events[i].event;
      return map;
    };
    (spec.events || []).forEach(function (item) {
      proto['_dom_' + item.event] = function (e) { this.emit(item.event, e.event, {}); };
    });
  } else {
    proto.template = function () { return this.slot('inner'); };
    proto.makeControls = function () {
      const self = this;
      const props = layer2Props(meta, this.state);
      const callbacks = spec.callbacks || {};
      Object.keys(callbacks).forEach(function (event) {
        props[callbacks[event]] = function (e) { self.emit(event, e.event, e.data); };
      });
      this._inner = this.add(ui[layer2](props), 'inner');
    };
    proto.applyProps = function (patch) {
      this.setState(patch);
      if (this._inner) this._inner.setState(layer2Props(meta, patch));
    };
    if (meta.value) {
      proto.getValue = function () { return this._inner ? this._inner.getValue() : this.state.value; };
      proto.setValue = function (value) {
        this.state.value = value;
        if (this._inner) this._inner.setValue(value);
        else this.setState({ value: value });
      };
    }
    (meta.methods || []).forEach(function (method) {
      proto[method.name] = function () {
        const inner = this._inner;
        return inner[method.name].apply(inner, arguments);
      };
    });
  }

  Control.meta = meta;
  registry.register(Control);
  return Control;
}
