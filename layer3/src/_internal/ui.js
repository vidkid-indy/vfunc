// SPDX-License-Identifier: Apache-2.0
//
// The engine with the layer 2 members on it, as layer 3 sees them: the only place that imports
// layer 2 (rule 16). The build swaps this module the way layer 2 swaps its own (D-033):
//   <script> files      window.vf, which vfunc.js and vfunc-ui.js filled first (else a clear error)
//   ES modules          import "./vfunc-ui.esm.js" next to the layer 3 file, then the engine
//   vfunc-full files    this source: layers 1, 2 and 3 are bundled once
// Layer 3 calls layer 2 as vf.vsButton(…), never by importing its modules.

import vf from './vf.js';
import '../../../layer2/src/index.js';

export default vf;
