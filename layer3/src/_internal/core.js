// SPDX-License-Identifier: Apache-2.0
//
// The engine with layers 2 and 3 on it, as the data file of layer 3 sees it (the same idea as
// layer 2's _internal/ui.js for its own data file). The build swaps this module so the data file
// never bundles the core again:
//   <script> files      window.vf, which vfunc.js, vfunc-ui.js, vfunc-ui-data.js and vfunc-class.js
//                       filled first (else a clear error)
//   ES modules          import "./vfunc-class.esm.js" and the layer 2 data file next to it
//   in the repository   this source
// The data file calls the core as vf.VControl.define(…), never by importing its modules.

import vf from './ui-data.js';
import '../index.js';

export default vf;
