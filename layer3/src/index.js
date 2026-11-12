// SPDX-License-Identifier: Apache-2.0
//
// vfunc-app — layer 3 of vfunc.js: PascalCase classes on top of the engine and layer 2 (rule 17).
// Phase 0 (D-049) holds only the foundation: the engine check, the metadata format and the class
// registry. Phase 1 adds VClass and mounts the registry on it (vf.VClass.register / get / list /
// create); the classes follow layer3/catalog.json.

import vf from './_internal/vf.js';
import { registry } from './_internal/registry.js';

if (!vf || typeof vf.vfunc !== 'function') throw new Error('[vfunc-app] the engine is missing.');

export { registry };
export default { registry };
