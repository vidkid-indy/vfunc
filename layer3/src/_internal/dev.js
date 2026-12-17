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
  if (typeof console !== 'undefined' && console.warn) console.warn('[vfunc-class] ' + message);
}

/** vfunc-class asks for a vfunc of at least `needs`, in the same major version (D-055). */
export function oldEngine(have, needs) {
  if (!needs || !have || have === '0.0.0-dev') return;
  const a = String(have).split(/[.-]/).map(Number);
  const b = String(needs).split(/[.-]/).map(Number);
  const older = a[0] !== b[0] || a[1] < b[1] || (a[1] === b[1] && a[2] < b[2]);
  if (older) warn('vfunc ' + have + ' is loaded; this vfunc-class needs vfunc ' + needs + ' or newer (same major version).');
}

/** VLoginForm got a second step it cannot take (D-060): the sign-in was refused, not taken as done. */
export function stepRefused(next) {
  warn('VLoginForm: the sign-in needs the step "' + next + '", which needs auth.verifyCode; it was refused.');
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

/**
 * A control got `onRowClick` in its props, as in layer 2, but its events are listened to with on(). Only
 * names that match an event of the class are reported, and only for a class with metadata of its own:
 * a subclass of the app may take such a prop itself.
 */
export function eventProps(owner, props) {
  const own = Object.prototype.hasOwnProperty;
  const meta = own.call(owner.constructor, 'meta') && owner.constructor.meta;
  const events = (meta && meta.events) || [];
  for (let i = 0; i < events.length; i++) {
    const name = events[i].name;
    const key = 'on' + name.charAt(0).toUpperCase() + name.slice(1);
    if (!props || !own.call(props, key) || typeof props[key] !== 'function' || (meta.props && own.call(meta.props, key))) continue;
    warn(nameOf(owner) + ': "' + key + '" is not a prop and is ignored; use on(\'' + name + '\', fn).');
  }
}

export function badValue(owner, name, value, allowed) {
  warn(nameOf(owner) + ': ' + name + ' "' + value + '" is not one of ' + allowed.join(', ') + '.');
}

export function layoutOverridden(owner) {
  warn(nameOf(owner) + ': makeLayout() is sealed (D-049) in this class; fill the place hooks or use makeControls() instead.');
}
