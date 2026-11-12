// SPDX-License-Identifier: Apache-2.0
//
// The overlay controls (D-049 13): each owns a layer 2 instance. Call open() / show() when you need
// them; before `ready` such a call waits for the instance and returns a promise. The dialogs and
// the toast region are detached: layer 2 puts them in document.body when they open.

import { defineControl } from '../defineControl.js';

const MODAL = { open: 'onOpen', close: 'onClose', action: 'onAction' };

export const VModal = defineControl({ name: 'VModal', tier: 'P', detached: true, callbacks: MODAL });

export const VDrawer = defineControl({ name: 'VDrawer', tier: 'P', detached: true, callbacks: MODAL });

export const VConfirm = defineControl({ name: 'VConfirm', tier: 'P', detached: true });

export const VToast = defineControl({ name: 'VToast', tier: 'P', detached: true });

// The trigger of these two is in the page, next to the control: they are not detached.
export const VDropdown = defineControl({ name: 'VDropdown', tier: 'P', callbacks: { select: 'onSelect' } });

export const VPopover = defineControl({ name: 'VPopover', tier: 'P', callbacks: { open: 'onOpen', close: 'onClose' } });
