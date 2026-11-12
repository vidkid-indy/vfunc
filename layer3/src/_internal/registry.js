// SPDX-License-Identifier: Apache-2.0
//
// The class registry (D-049 10, plan section 5): every VClass family member is listed by name, so a
// form editor or a screen definition can find a class, read its metadata and create it. A name
// that exists is never replaced (rule 17); the first registration wins and the second throws.
// Phase 1 mounts these functions on the VClass constructor (vf.VClass.register, ...).

import { freezeMeta } from './meta.js';
import { warnMeta } from './meta-check.js';

/** Creates an empty registry. The package keeps one; tests make their own. */
export function createRegistry() {
  const classes = {}; // name -> constructor
  const order = [];   // names in registration order

  function metaOf(name) {
    return classes[name].meta;
  }

  /** Adds a class under `Class.meta.name`. Returns the class so it can be used as `export const X = register(class ...)`. */
  function register(Class) {
    // Its own meta: a subclass that forgot to say what it is would otherwise register as its parent.
    const meta = typeof Class === 'function' && Object.prototype.hasOwnProperty.call(Class, 'meta') ? Class.meta : null;
    if (!meta || typeof meta.name !== 'string') {
      throw new TypeError('register(Class) needs a class with a static meta of its own that has a name.');
    }
    if (Object.prototype.hasOwnProperty.call(classes, meta.name)) {
      throw new Error('"' + meta.name + '" is already registered; a registered name is never replaced.');
    }
    warnMeta(meta); // development files only: minified files get an empty one (see build/build.mjs)
    freezeMeta(meta);
    classes[meta.name] = Class;
    order.push(meta.name);
    return Class;
  }

  /** The class registered under `name`, or undefined. */
  function get(name) {
    return Object.prototype.hasOwnProperty.call(classes, name) ? classes[name] : undefined;
  }

  /** Metadata of every registered class in registration order; `{ category }` keeps one category. */
  function list(filter) {
    const category = filter && filter.category;
    return order.map(metaOf).filter((meta) => category === undefined || meta.category === category);
  }

  /** `new Class(props)` for the class registered under `name`. */
  function create(name, props) {
    const Class = get(name);
    if (!Class) throw new Error('No class is registered as "' + name + '".');
    return new Class(props);
  }

  return { register, get, list, create };
}

/** The registry of this package. */
export const registry = createRegistry();
