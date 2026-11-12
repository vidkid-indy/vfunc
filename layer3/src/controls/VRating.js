// SPDX-License-Identifier: Apache-2.0
//
// VRating — vfRating as a control (D-049 13, tier P): the control owns a vfRating, passes prop
// changes and getValue/setValue to it, and turns its onChange into the event "change".

import { defineControl } from '../defineControl.js';

export const VRating = defineControl({
  name: 'VRating',
  tier: 'P',
  callbacks: { change: 'onChange' }
});
