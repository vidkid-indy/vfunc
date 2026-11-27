// SPDX-License-Identifier: Apache-2.0
//
// The names a class of the user must not use for its own methods. This is a check of the program, not a
// development message: it stays in the minified files too (a class that defines one of these breaks
// quietly otherwise: an empty layout, a child that is never placed).

/** The methods that the engine of VClass (and its templates) call themselves. */
const RESERVED = ['add', 'remove', 'slot', 'area', 'children', 'place', 'listen', 'mount', 'destroy', 'setState', 'refresh', 'search', 'rootTag', 'rootAttrs'];
const checked = [];

/**
 * Throws, when a class of the user defines a method with one of the reserved names. The classes of the
 * library have their own `meta` without the `ext.` prefix and are left alone. A class that passed is not checked again.
 * @param {Object} owner - the new instance @param {Object} base - VClass.prototype, where the walk stops
 */
export function reservedNames(owner, base) {
  const own = Object.prototype.hasOwnProperty;
  for (let p = Object.getPrototypeOf(owner); p && p !== base && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    const ctor = p.constructor;
    if (!ctor || checked.indexOf(ctor) >= 0) continue;
    if (own.call(ctor, 'meta') && ctor.meta && String(ctor.meta.name || '').indexOf('ext.') !== 0) continue;
    for (let i = 0; i < RESERVED.length; i += 1) {
      if (own.call(p, RESERVED[i]) && typeof p[RESERVED[i]] === 'function') {
        throw new TypeError('[vfunc-class] ' + (ctor.name || 'VClass') + ': "' + RESERVED[i] + '()" is a method of the engine; use another name (addPost, removeRows …).');
      }
    }
    checked.push(ctor);
  }
}
