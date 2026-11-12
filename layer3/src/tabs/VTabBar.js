// SPDX-License-Identifier: Apache-2.0
//
// VTabBar, VHTabBar, VVTabBar — the row or column of tabs without panels (D-049 13): a control that
// owns a layer 2 vfTabs with panels: false. VTabBar is the base (a row); VHTabBar and VVTabBar set
// the direction, which also decides the arrow keys (left and right, or up and down). The panels
// are the business of the container that uses the bar (VTab, VSideTab).

import { defineControl } from '../defineControl.js';

const BAR = { name: 'VTabBar', tier: 'P', valueProp: 'active', callbacks: { change: 'onChange' }, force: { panels: false } };

export const VTabBar = defineControl(BAR);

export const VHTabBar = defineControl({
  name: 'VHTabBar',
  parent: VTabBar,
  tier: 'P',
  valueProp: 'active',
  callbacks: { change: 'onChange' },
  force: { panels: false, orientation: 'horizontal' }
});

export const VVTabBar = defineControl({
  name: 'VVTabBar',
  parent: VTabBar,
  tier: 'P',
  valueProp: 'active',
  callbacks: { change: 'onChange' },
  force: { panels: false, orientation: 'vertical' }
});
