// SPDX-License-Identifier: Apache-2.0
//
// The metadata of the classes of this package comes from layer3/catalog.json, the single source
// (D-049 9): a class asks for its entry by name, so the file and the class cannot say different
// things. The JSON is bundled into the build.

import catalog from '../../catalog.json' with { type: 'json' };

/** The `meta` of the catalog entry called `name`. */
export function metaOf(name) {
  const list = catalog.components;
  for (let i = 0; i < list.length; i++) {
    if (list[i].name === name) return list[i].meta;
  }
  throw new Error('layer3/catalog.json has no class "' + name + '".');
}
