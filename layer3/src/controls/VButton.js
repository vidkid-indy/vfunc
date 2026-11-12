// SPDX-License-Identifier: Apache-2.0
//
// VButton — vsButton as a control (D-049 13, tier S): the button is drawn from the props and a
// click fires the event "click".

import { defineControl } from '../defineControl.js';

export const VButton = defineControl({
  name: 'VButton',
  tier: 'S',
  events: [{ event: 'click', dom: 'click' }]
});
