// SPDX-License-Identifier: Apache-2.0
//
// A short message that goes away by itself: VToast.notify of layer 3 (one region for the whole app).

/**
 * @param {string} message - plain text
 * @param {'info'|'success'|'warning'|'danger'} [variant]
 */
export function notify(message, variant) {
  return vf.VToast.notify(message, variant);
}
