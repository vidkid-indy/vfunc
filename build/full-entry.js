// SPDX-License-Identifier: Apache-2.0
//
// Entry of dist/vfunc-full.js and vfunc-full.min.js (layers 1 + 2 + 3 in one <script> file): the
// engine joins window.vf first, then layer 2 and layer 3 add their members to the same object.

import './iife-entry.js';
import '../layer2/src/index.js';
import '../layer3/src/index.js';
