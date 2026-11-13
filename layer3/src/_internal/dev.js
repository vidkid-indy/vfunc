// SPDX-License-Identifier: Apache-2.0
//
// Development-only warnings. Every message lives in a function here, and the build replaces this
// whole module with empty functions for minified and legacy files (build/build.mjs, appNoDev):
// `keepNames` keeps unused functions and a folded `if (DEV)` leaves its message in the file, so
// only a module the build swaps leaves no message behind. Callers call these functions without a
// guard and never use what they return.

/* global __VFUNC_DEV__ */
export const DEV = typeof __VFUNC_DEV__ === 'undefined' ? true : __VFUNC_DEV__;

export function warn(message) {
  if (typeof console !== 'undefined' && console.warn) console.warn('[vfunc-app] ' + message);
}

function nameOf(owner) {
  const meta = owner && owner.constructor && owner.constructor.meta;
  return (meta && meta.name) || (owner && owner.constructor && owner.constructor.name) || 'VClass';
}

export function missingMethod(owner, method, action) {
  warn(nameOf(owner) + ': delegates() maps "' + action + '" to "' + method + '", which is not a method.');
}

export function badAction(owner, key) {
  warn(nameOf(owner) + ': delegates() key "' + key + '" must be "<event>" or "<event> <data-action>" with a plain action name.');
}

export function noSlot(owner, ref) {
  warn(nameOf(owner) + ': no element with data-ref="' + ref + '" (put this.slot("' + ref + '") in template()); the child went into the root.');
}

export function addAfterDestroy(owner) {
  warn(nameOf(owner) + ': add() after destroy() does nothing.');
}

export function unknownProp(owner, name) {
  warn(nameOf(owner) + ': "' + name + '" is not in meta.props.');
}

export function unknownEvent(owner, name) {
  warn(nameOf(owner) + ': "' + name + '" is not in meta.events.');
}

export function badValue(owner, name, value, allowed) {
  warn(nameOf(owner) + ': ' + name + ' "' + value + '" is not one of ' + allowed.join(', ') + '.');
}

export function layoutOverridden(owner) {
  warn(nameOf(owner) + ': makeLayout() is sealed (D-049) in this class; fill the place hooks or use makeControls() instead.');
}

/** The methods that the engine of VClass (and its templates) call themselves: a class that defines one breaks. */
const RESERVED = ['add', 'remove', 'slot', 'area', 'children', 'place', 'listen', 'mount', 'destroy', 'setState', 'refresh', 'search', 'rootTag', 'rootAttrs'];
const checked = [];

/**
 * Warns, once per class, when a class of the user defines a method with one of the reserved names.
 * Without this the mistake shows far from its cause (an empty layout, a child that is never placed).
 * The classes of the library have their own `meta` without the `ext.` prefix and are left alone.
 * @param {Object} owner - the new instance @param {Object} base - VClass.prototype, where the walk stops
 */
export function reservedNames(owner, base) {
  const own = Object.prototype.hasOwnProperty;
  for (let p = Object.getPrototypeOf(owner); p && p !== base && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    const ctor = p.constructor;
    if (!ctor || checked.indexOf(ctor) >= 0) continue;
    checked.push(ctor);
    if (own.call(ctor, 'meta') && ctor.meta && String(ctor.meta.name || '').indexOf('ext.') !== 0) continue;
    RESERVED.forEach(function (name) {
      if (own.call(p, name) && typeof p[name] === 'function') {
        warn(nameOf(owner) + ': "' + name + '()" is a method of the engine (VClass and its templates call it); defining it in your class breaks the class. Use another name (addPost, removeRows …).');
      }
    });
  }
}
