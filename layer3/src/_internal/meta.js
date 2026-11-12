// SPDX-License-Identifier: Apache-2.0
//
// The shape of a class's metadata (D-049 9, plan section 6): what a form editor reads to show a
// component's name, properties, methods, events, hooks and regions. The check that a metadata
// object is well formed is development-only and lives in meta-check.js. Descriptions are not here:
// they are messages (rule 22), so the keys stay small.

/** Types a property can have; the editor checks a value against its type. */
export const PROP_TYPES = ['string', 'number', 'boolean', 'enum', 'array', 'object', 'function'];

/** Property-panel widgets. */
export const EDITORS = ['text', 'number', 'boolean', 'select', 'date', 'color', 'json', 'code'];

/** What a hook is for (pilot decision #87): only 'event' hooks react to the user. */
export const HOOK_KINDS = ['lifecycle', 'render', 'data', 'event'];

/** Freezes a metadata object and everything inside it, so an editor cannot change what the class says. */
export function freezeMeta(meta) {
  Object.keys(meta).forEach((key) => {
    const value = meta[key];
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) freezeMeta(value);
  });
  return Object.freeze(meta);
}
