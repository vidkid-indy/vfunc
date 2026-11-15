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

/**
 * Opens a VClass in a modal and resolves with what the class gives to `finish(value)` (its props get
 * `finish`), or undefined when the dialog was dismissed. The modal and the class are destroyed after it
 * closed. options: { title, size: 'sm'|'md'|'lg', dismissible }.
 */
VModal.open = function (Content, props, options) {
  const opts = options || {};
  const given = props || {};
  let result;
  let modal = null;
  const own = { finish: function (value) { result = value; if (modal) modal.close('finish'); } };
  for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) own[key] = given[key];
  own.finish = function (value) { result = value; if (modal) modal.close('finish'); };
  const content = new Content(own);
  return content.ready.then(function () {
    modal = new VModal({ title: opts.title, size: opts.size || 'md', dismissible: opts.dismissible, content: content.vfunc });
    return modal.mount(document.body);
  }).then(function () {
    return new Promise(function (resolve) {
      modal.on('close', function () {
        // After the closing is finished: the modal and its content go with it.
        setTimeout(function () { content.destroy(); modal.destroy(); }, 0);
        resolve(result);
      });
      modal.open();
    });
  }, function (err) {
    content.destroy();
    throw err;
  });
};

let toast = null;
let toastReady = null;

/**
 * A short message that goes away by itself, in one region for the whole app (created on the first call).
 * variant: 'info' (default), 'success', 'warning', 'danger'. Plain text only. options: { duration, position }.
 */
VToast.notify = function (message, variant, options) {
  const opts = options || {};
  if (!toast) {
    toast = new VToast({ position: opts.position || 'bottom-end', duration: opts.duration || 5000 });
    toastReady = toast.mount(document.body);
  }
  return toastReady.then(function () { return toast.show({ message: message, variant: variant || 'info' }); });
};

// The trigger of these two is in the page, next to the control: they are not detached.
export const VDropdown = defineControl({ name: 'VDropdown', tier: 'P', callbacks: { select: 'onSelect' } });

export const VPopover = defineControl({ name: 'VPopover', tier: 'P', callbacks: { open: 'onOpen', close: 'onClose' } });
