// SPDX-License-Identifier: Apache-2.0
//
// Inheritance between the constructor functions of layer 3. The sources are written without the
// `class` keyword (rule 19): the legacy build turns classes into helper functions that end up
// outside its one IIFE. A constructor function works with `class Foo extends VClass` too, so users
// can use classes, and with VClass.extend({...}) in ES5.

const hasOwn = Object.prototype.hasOwnProperty;

/** Copies the own enumerable properties of `source` into `target`; `skip` lists names to leave. */
export function copy(target, source, skip) {
  for (const key in source) {
    if (hasOwn.call(source, key) && (!skip || skip.indexOf(key) < 0)) target[key] = source[key];
  }
  return target;
}

/**
 * Makes `Child` inherit from `Parent`: the prototype chain, and the static members (extend,
 * register, … by copy, because IE11 has no Object.setPrototypeOf). `meta` is never inherited: each
 * class says what it is.
 */
export function inherit(Child, Parent) {
  copy(Child, Parent, ['meta', 'prototype']);
  Child.prototype = Object.create(Parent.prototype, {
    constructor: { value: Child, writable: true, configurable: true }
  });
  return Child;
}

/**
 * The body of `Parent.extend(members, statics)`: a new constructor that calls the parent's, with
 * `members` on its prototype and `statics` (for example `meta`) on itself. A `constructor`
 * member replaces the default one; it must call the parent's constructor itself.
 */
export function extendClass(Parent, members, statics) {
  const m = members || {};
  const Child = hasOwn.call(m, 'constructor') && typeof m.constructor === 'function'
    ? m.constructor
    : function () { return Parent.apply(this, arguments); };
  inherit(Child, Parent);
  copy(Child.prototype, m, ['constructor']);
  copy(Child, statics);
  return Child;
}
