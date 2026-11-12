// SPDX-License-Identifier: Apache-2.0
//
// vfunc-app — layer 3 of vfunc.js: PascalCase classes on top of the engine and layer 2 (rule 17).
// Importing this module adds every class to the engine's `vf` object, read-only and without
// replacing existing members, so `vf.VClass` works in <script> pages and in ES modules alike
// (D-049). The list follows layer3/catalog.json.

import vf from './_internal/ui.js';
import { VClass } from './VClass.js';
import { VControl } from './VControl.js';
import { VBox, VVBox, VHBox } from './containers/VBox.js';
import { VFrame } from './containers/VFrame.js';
import { VSplitter } from './containers/VSplitter.js';
import { VContainer } from './containers/VContainer.js';
import { VButton } from './controls/VButton.js';
import { VRating } from './controls/VRating.js';

const members = { VClass, VControl, VBox, VVBox, VHBox, VFrame, VSplitter, VContainer, VButton, VRating };

const hasOwn = Object.prototype.hasOwnProperty;
for (const key in members) {
  if (!hasOwn.call(members, key) || hasOwn.call(vf, key)) continue; // an existing member is kept
  Object.defineProperty(vf, key, { value: members[key], enumerable: true, writable: false, configurable: false });
}

export { VClass, VControl, VBox, VVBox, VHBox, VFrame, VSplitter, VContainer, VButton, VRating };
export default members;
