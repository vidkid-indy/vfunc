// SPDX-License-Identifier: Apache-2.0
//
// VClass — the base of layer 3 (D-049 2): a thin class on top of vf.vfunc. Each instance owns one
// engine instance, which renders, delegates events and cleans up; VClass adds the pilot's hook
// names (onInit, makeControls, makeLayout, refreshControls …), the `ready` promise, children that
// are owned or borrowed, and the class registry on the constructor.
//
// Written as a constructor function, not with `class` (rule 19; see _internal/subclass.js).
// `class Foo extends VClass` and `VClass.extend({...})` both work.

import vf from './_internal/vf.js';
import { registry } from './_internal/registry.js';
import { extendClass } from './_internal/subclass.js';
import { missingMethod, badAction, noSlot, addAfterDestroy } from './_internal/dev.js';
import { reservedNames } from './_internal/reserved.js';
import { metaOf } from './_internal/catalog.js';

const hasOwn = Object.prototype.hasOwnProperty;
const DANGEROUS = ['__proto__', 'constructor', 'prototype'];
const ACTION = /^[A-Za-z0-9_.:-]+$/;

/** The state of a new instance: the props without functions (callbacks stay out), plus `extra`. */
function stateOf(props, extra) {
  const state = {};
  const take = function (source) {
    for (const key in source) {
      if (hasOwn.call(source, key) && DANGEROUS.indexOf(key) < 0 && typeof source[key] !== 'function') state[key] = source[key];
    }
  };
  take(props);
  if (extra) take(extra);
  return state;
}

function isPromise(value) {
  return !!value && typeof value.then === 'function';
}

/**
 * @param {Object} [props] - becomes `state` (functions left out); a subclass documents its own props
 * @constructor
 */
export function VClass(props) {
  const self = this;
  this.props = props || {};
  this._kids = [];       // { child, node, ref, keep, pending }
  this._outside = [];  // { target, type, fn, options } from listen()
  this._live = false;    // mounted: children get their onMount at once
  this._gone = false;
  reservedNames(this, VClass.prototype);

  // onInit runs first, before anything is drawn. It may return an object (more initial state) or
  // a promise of one (merged when it settles; ready waits for it).
  const first = this.onInit(this.props);
  const later = isPromise(first) ? first : null;

  const hasTemplate = this.template !== VClass.prototype.template;
  this.vfunc = vf.vfunc({
    tag: this.rootTag(),
    state: stateOf(this.props, later ? null : first),
    render: hasTemplate ? function (state) { return self.template(state); } : undefined,
    events: this._events(),
    delegates: this._delegates(),
    onMount: function () { self._engineMounted(); },
    onUpdate: function () { self._applyRoot(); self.onUpdate(); },
    onDestroy: function () { self.onDestroy(); },
    onError: function (err) { self._fail(err); }
  });
  this._applyRoot();

  const step = function (name) {
    return function () {
      if (!self._gone) return self[name]();
    };
  };
  this.ready = Promise.resolve(later)
    .then(function (extra) {
      if (extra && typeof extra === 'object' && !self._gone) self.vfunc.setState(stateOf({}, extra));
    })
    .then(step('makeControls'))
    .then(step('makeLayout'))
    .then(step('refreshControls'))
    .then(function () { return self; })
    .then(null, function (err) {
      self._fail(err);
      throw err;
    });
  this.ready.then(null, function () { /* the caller of ready sees it; this one only marks it handled */ });
}

const proto = VClass.prototype;

// --- the engine's view -------------------------------------------------------------------------

Object.defineProperty(proto, '$node', { get: function () { return this.vfunc.$node; }, configurable: true });
Object.defineProperty(proto, 'state', { get: function () { return this.vfunc.state; }, configurable: true });
Object.defineProperty(proto, 'refs', { get: function () { return this.vfunc.refs; }, configurable: true });
Object.defineProperty(proto, 'ids', { get: function () { return this.vfunc.ids; }, configurable: true });

/** Shallow-merges state and draws once per tick (the engine's setState). */
proto.setState = function (patch) { this.vfunc.setState(patch); };

/** Draws again now. */
proto.refresh = function () { this.vfunc.refresh(); };

// --- hooks: a subclass overrides what it needs -------------------------------------------------

/** First hook, before anything is drawn. Return an object (or a promise of one) with more initial state. */
proto.onInit = function () {};

/** The markup for the current state, built with vf.html. Leave it out for a class that builds its DOM by hand. */
proto.template = function () { return ''; };

/** Event map: 'click save' is a click on [data-action="save"] and calls this.onSave(e); a bare 'click' listens on the root. */
proto.delegates = function () { return {}; };

/** Tag of the root element. */
proto.rootTag = function () { return 'div'; };

/** Attributes of the root for the current state, for example { 'data-gap': 'md' }; null or false removes one. */
proto.rootAttrs = function () { return {}; };

/** Create child instances here and attach them with add(). May return a promise. */
proto.makeControls = function () {};

/** Arrange the children. May return a promise. */
proto.makeLayout = function () {};

/** Load data and set state. May return a promise; ready waits for it. */
proto.refreshControls = function () {};

/** The instance is in the page (after its children's onMount). */
proto.onMount = function () {};

/** After every draw. */
proto.onUpdate = function () {};

/** In destroy(), after the owned children are destroyed, while the root is still in the page. */
proto.onDestroy = function () {};

/** A hook threw. The default reports it on the console; `ready` rejects as well. */
proto.onError = function (err) {
  if (typeof console !== 'undefined' && console.error) console.error('[vfunc-class] ' + ((this.constructor.meta && this.constructor.meta.name) || 'VClass') + ':', err);
};

proto._fail = function (err) {
  try { this.onError(err); } catch (inner) { /* an onError that throws must not break the engine */ }
};

// --- wiring to the engine ----------------------------------------------------------------------

/** Root-level events: delegates() keys with an event type only. */
proto._events = function () {
  const out = [];
  const map = this.delegates() || {};
  for (const key in map) {
    if (!hasOwn.call(map, key) || key.indexOf(' ') >= 0) continue;
    out.push({ eventType: key, onEvent: this._handler(map[key], key) });
  }
  return out;
};

/** Delegated events: delegates() keys '<event> <data-action>'. */
proto._delegates = function () {
  const out = [];
  const map = this.delegates() || {};
  for (const key in map) {
    if (!hasOwn.call(map, key)) continue;
    const at = key.indexOf(' ');
    if (at < 0) continue;
    const type = key.slice(0, at);
    const action = key.slice(at + 1).trim();
    if (!type || !ACTION.test(action)) { badAction(this, key); continue; }
    out.push({ eventType: type, selector: '[data-action="' + action + '"]', onEvent: this._handler(map[key], action) });
  }
  return out;
};

proto._handler = function (method, label) {
  const self = this;
  return function (e) {
    const fn = typeof method === 'function' ? method : self[method];
    if (typeof fn !== 'function') { missingMethod(self, method, label); return; }
    e.sender = self;
    fn.call(self, e);
  };
};

proto._applyRoot = function () {
  const root = this.$node;
  const attrs = this.rootAttrs(this.state) || {};
  root.setAttribute('data-vf-class', (this.constructor.meta && this.constructor.meta.name) || 'VClass');
  for (const name in attrs) {
    // Never an event attribute or a document in an attribute; an address goes through vf.safeUrl (rule 20).
    if (!hasOwn.call(attrs, name) || /^on|^srcdoc$/i.test(name)) continue;
    const value = attrs[name];
    if (value === null || value === undefined || value === false) root.removeAttribute(name);
    else root.setAttribute(name, value === true ? '' : (/^(href|src|action|formaction|poster|xlink:href)$/i.test(name) ? vf.safeUrl(value) : String(value)));
  }
};

proto._engineMounted = function () {
  this._live = true;
  for (let i = 0; i < this._kids.length; i++) {
    const kid = this._kids[i];
    if (kid.pending) {
      kid.pending = false;
      mountKid(kid, kid.node.parentNode);
    }
  }
  this.onMount();
};

/** Puts a child where the slot is and gives it its onMount: out of the page and back in, so the hook runs. */
function mountKid(kid, slot) {
  const child = kid.child;
  if (!child || !child.$node || !slot) return;
  const next = child.$node.parentNode === slot ? child.$node.nextSibling : null;
  if (child.$node.parentNode === slot) slot.removeChild(child.$node);
  if (typeof child._mountInto === 'function') child._mountInto(slot);
  else if (child.isvfunc) child.mount(slot);
  else slot.appendChild(child.$node);
  // mount() appended it at the end: put it back where it was, among the other children.
  if (next && next.parentNode === slot) slot.insertBefore(child.$node, next);
}

/** Used by the parent: appends the root to `parent` and runs onMount, without waiting for `ready`. */
proto._mountInto = function (parent) { this.vfunc.mount(parent); };

// --- lifecycle ---------------------------------------------------------------------------------

/**
 * Appends the root to a parent (an element or a selector) once `ready` has settled, and runs onMount.
 * @returns {Promise<VClass>}
 */
proto.mount = function (parent) {
  const self = this;
  return this.ready.then(function () {
    if (!self._gone) self.vfunc.mount(parent);
    return self;
  });
};

/**
 * Destroys the owned children, then calls onDestroy, releases the listeners and removes the root.
 * A borrowed child (add(…, { keep: true })) is only taken out of the page. Safe to call twice.
 */
proto.destroy = function () {
  if (this._gone) return;
  this._gone = true;
  const kids = this._kids;
  this._kids = [];
  for (let i = 0; i < kids.length; i++) release(this, kids[i]);
  this.vfunc.destroy();
  const listeners = this._outside;
  this._outside = [];
  for (let j = 0; j < listeners.length; j++) {
    listeners[j].target.removeEventListener(listeners[j].type, listeners[j].fn, listeners[j].options);
  }
};

function release(owner, kid) {
  const child = kid.child;
  try {
    if (kid.keep || !child || typeof child.destroy !== 'function') {
      const node = kid.node;
      if (node && node.parentNode) node.parentNode.removeChild(node);
    } else {
      child.destroy();
    }
  } catch (err) {
    owner._fail(err);
  }
}

// --- children ----------------------------------------------------------------------------------

/**
 * The placeholder element of a place for children (class `className` when given); put it in
 * template(). It is kept as it is, with what was added to it, when the template is drawn again.
 */
proto.slot = function (ref, className) {
  return className
    ? vf.html`<div class="${className}" data-ref="${ref}" data-vf-keep="${ref}"></div>`
    : vf.html`<div data-ref="${ref}" data-vf-keep="${ref}"></div>`;
};

/** The element of the place called `ref` (a region of meta.regions): the one with data-ref="ref" by default. */
proto.place = function (ref) {
  return this.refs[ref] || null;
};

/**
 * Puts a child (a VClass or vfunc instance, or a DOM node) into the place `ref` (the root when
 * `ref` is left out).
 * - Owned (the default): destroyed with this instance, or by remove().
 * - Borrowed (`{ keep: true }`): only taken out of the page. Use it for an instance made elsewhere
 *   that you want to use again; mount it again where you like.
 * A plain DOM node is always borrowed. `{ internal: true }` marks a part of the class itself (a
 * tab bar): toJSON() leaves it out.
 * @returns the child
 */
proto.add = function (child, ref, options) {
  if (this._gone) { addAfterDestroy(this); return child; }
  const node = child && (child.$node || (child.nodeType ? child : null));
  if (!node) throw new TypeError('add(child): expected an instance with a $node or a DOM node.');
  let slot = ref ? this.place(ref) : this.$node;
  if (!slot) { noSlot(this, ref); slot = this.$node; }
  const kid = {
    child: child, node: node, ref: ref || '',
    keep: !!(options && options.keep) || !child.$node,
    internal: !!(options && options.internal),
    pending: false
  };
  slot.appendChild(node);
  this._kids.push(kid);
  if (child.$node) {
    if (this._live) mountKid(kid, slot);
    else kid.pending = true;
  }
  return child;
};

/** Takes a child out: an owned child is destroyed, a borrowed one is only removed from the page. */
proto.remove = function (child) {
  for (let i = 0; i < this._kids.length; i++) {
    if (this._kids[i].child === child) {
      const kid = this._kids.splice(i, 1)[0];
      release(this, kid);
      return true;
    }
  }
  return false;
};

/** The children added so far, in order. */
proto.children = function () {
  const out = [];
  for (let i = 0; i < this._kids.length; i++) out.push(this._kids[i].child);
  return out;
};

// --- outside listeners -------------------------------------------------------------------------

/** Adds a listener to a target outside the root (document, window); destroy() removes it. Returns a function that removes it now. */
proto.listen = function (target, type, fn, options) {
  const entry = { target: target, type: type, fn: fn, options: options };
  target.addEventListener(type, fn, options);
  this._outside.push(entry);
  const self = this;
  return function () {
    const at = self._outside.indexOf(entry);
    if (at >= 0) {
      self._outside.splice(at, 1);
      target.removeEventListener(type, fn, options);
    }
  };
};

// --- description -------------------------------------------------------------------------------

/**
 * The instance as data, for an editor or a screen definition: `{ name, props, regions }`. `props`
 * holds the state keys the class lists in meta.props; `regions` maps each place to its children's
 * descriptions.
 */
proto.toJSON = function () {
  const meta = this.constructor.meta || {};
  const props = {};
  const state = this.state;
  const known = meta.props || null;
  for (const key in state) {
    if (hasOwn.call(state, key) && (!known || hasOwn.call(known, key))) props[key] = state[key];
  }
  const regions = {};
  for (let i = 0; i < this._kids.length; i++) {
    const kid = this._kids[i];
    if (kid.internal || typeof kid.child.toJSON !== 'function') continue;
    const region = kid.ref || 'items';
    (regions[region] = regions[region] || []).push(kid.child.toJSON());
  }
  return { name: meta.name || 'VClass', props: props, regions: regions };
};

// --- static members ----------------------------------------------------------------------------

/** A subclass written without the class keyword: `Parent.extend({ template() {…} }, { meta: {…} })`. */
VClass.extend = function (members, statics) { return extendClass(this, members, statics); };
VClass.register = registry.register;
VClass.get = registry.get;
VClass.list = registry.list;
VClass.create = registry.create;
VClass.meta = metaOf('VClass');

registry.register(VClass);
