// SPDX-License-Identifier: Apache-2.0
//
// The navigation controls (D-049 13). VTabs is the simple tabs control (content as text or markup);
// the tab containers that hold other components come with the layout templates.

import { defineControl } from '../defineControl.js';

export const VBreadcrumb = defineControl({ name: 'VBreadcrumb', tier: 'S' });

export const VPagination = defineControl({ name: 'VPagination', tier: 'P', valueProp: 'page', callbacks: { change: 'onChange' } });

export const VTabs = defineControl({ name: 'VTabs', tier: 'P', valueProp: 'active', callbacks: { change: 'onChange' } });

export const VAccordion = defineControl({ name: 'VAccordion', tier: 'P', valueProp: 'open', callbacks: { toggle: 'onToggle' } });

export const VStepper = defineControl({ name: 'VStepper', tier: 'P', valueProp: 'active', callbacks: { change: 'onChange' } });

export const VSplitButton = defineControl({ name: 'VSplitButton', tier: 'P', callbacks: { click: 'onClick', select: 'onSelect' } });
