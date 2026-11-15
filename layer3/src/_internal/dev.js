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
