// SPDX-License-Identifier: Apache-2.0
//
// The versions of the two npm packages (D-055), each with one source:
//   vfunc      layers 1 and 2   the root package.json
//   vfunc-class  layer 3        layer3/package.json (its peerDependencies say the oldest vfunc it runs on)
// A change of layer 3 alone moves only layer3/package.json, so layer1/dist, layer2/dist and their
// SRI values stay as they are.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const json = (path) => JSON.parse(readFileSync(fileURLToPath(new URL('../' + path, import.meta.url)), 'utf8'));

export const VERSION = json('package.json').version;

const app = json('layer3/package.json');
export const CLASS_VERSION = app.version;
/** The range of vfunc that vfunc-class asks for, e.g. "^1.3.0". */
export const CLASS_PEER = app.peerDependencies.vfunc;
/** The oldest vfunc of that range, e.g. "1.3.0". */
export const CLASS_NEEDS = CLASS_PEER.replace(/^[^\d]*/, '');
