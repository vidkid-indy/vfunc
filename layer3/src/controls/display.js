// SPDX-License-Identifier: Apache-2.0
//
// The display controls (D-049 13): markup (tier S) with the events that matter, and the two that own
// a layer 2 instance (the list view and the carousel).

import { defineControl } from '../defineControl.js';

const none = () => ({});

/** The element with a data-action that a click came from, inside the control. */
function actionOf(e) {
  const origin = e.event.target;
  const el = origin && origin.closest ? origin.closest('[data-action]') : null;
  return el && e.sender.$node.contains(el) ? el : null;
}

export const VButtonGroup = defineControl({
  name: 'VButtonGroup',
  tier: 'S',
  events: [{
    event: 'click',
    dom: 'click',
    read(e) {
      const el = actionOf(e);
      return el ? { action: el.getAttribute('data-action') } : null;
    }
  }]
});

export const VBadge = defineControl({ name: 'VBadge', tier: 'S' });

export const VTag = defineControl({
  name: 'VTag',
  tier: 'S',
  events: [{ event: 'remove', dom: 'click', action: 'remove', read: (e) => ({ value: e.target.getAttribute('data-value') }) }]
});

export const VAvatar = defineControl({ name: 'VAvatar', tier: 'S' });

export const VAlert = defineControl({
  name: 'VAlert',
  tier: 'S',
  events: [{ event: 'dismiss', dom: 'click', action: 'dismiss', read: none }]
});

export const VCard = defineControl({ name: 'VCard', tier: 'S' });

export const VDescriptions = defineControl({ name: 'VDescriptions', tier: 'S' });

export const VStatCard = defineControl({ name: 'VStatCard', tier: 'S' });

export const VTimeline = defineControl({ name: 'VTimeline', tier: 'S' });

export const VEmptyState = defineControl({ name: 'VEmptyState', tier: 'S' });

export const VSkeleton = defineControl({ name: 'VSkeleton', tier: 'S' });

export const VSpinner = defineControl({ name: 'VSpinner', tier: 'S' });

export const VTooltip = defineControl({ name: 'VTooltip', tier: 'S' });

export const VListView = defineControl({ name: 'VListView', tier: 'P', valueProp: 'selected', callbacks: { select: 'onSelect' } });

export const VCarousel = defineControl({ name: 'VCarousel', tier: 'P', valueProp: 'index', callbacks: { change: 'onChange' } });

export const VTable = defineControl({
  name: 'VTable',
  tier: 'S',
  force: { rowAction: 'row' },
  events: [
    { event: 'sort', dom: 'click', action: 'sort', read: (e) => ({ key: e.target.getAttribute('data-value') }) },
    { event: 'rowClick', dom: 'click', action: 'row', read: (e) => ({ key: e.target.getAttribute('data-value') }) }
  ]
});

export const VSparkline = defineControl({ name: 'VSparkline', tier: 'S' });
