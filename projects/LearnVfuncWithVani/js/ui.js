// SPDX-License-Identifier: Apache-2.0
// Page-wide pieces from vfunc-ui: one toast region, a confirm helper, copying to the clipboard.
import vf from './vf.js';

let toast = null;
export function notify(message, variant) {
  if (!toast) toast = vf.vfToast({ position: 'bottom-center' });
  toast.show({ message: message, variant: variant || 'info' });
}

/** Ask a yes/no question; the dialog is made for the question and cleaned up after the answer. */
export async function ask(props) {
  const dialog = vf.vfConfirm(props);
  const ok = await dialog.open();
  dialog.destroy();
  return ok;
}

export function copyText(text) {
  const fail = () => notify(vf.t('card.copyFail'), 'warning');
  try {
    navigator.clipboard.writeText(text).then(() => notify(vf.t('card.copied'), 'success'), fail);
  } catch (e) {
    fail();
  }
}
