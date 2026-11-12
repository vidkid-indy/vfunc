// SPDX-License-Identifier: Apache-2.0
//
// A short message that goes away by itself (layer 3 VToast), one region for the whole app.

let toast = null;

/**
 * @param {string} message - plain text
 * @param {'info'|'success'|'warning'|'danger'} [variant]
 */
export async function notify(message, variant) {
  if (!toast) {
    toast = new vf.VToast({ position: 'bottom-end', duration: 5000 });
    await toast.mount(document.body);
  }
  toast.show({ message, variant: variant || 'info' });
}
