// SPDX-License-Identifier: Apache-2.0
//
// "Are you sure?" before something is deleted (layer 3 VConfirm): resolves true or false.

/**
 * @param {{ title: string, message?: string, confirmLabel?: string, danger?: boolean }} options
 * @returns {Promise<boolean>}
 */
export async function confirmAction(options) {
  const dialog = new vf.VConfirm({
    title: options.title,
    message: options.message,
    confirmLabel: options.confirmLabel || vf.t('common.confirm'),
    cancelLabel: vf.t('common.cancel'),
    variant: options.danger ? 'danger' : 'primary'
  });
  await dialog.mount(document.body);
  const answer = await dialog.open();
  setTimeout(() => dialog.destroy(), 0);
  return !!answer;
}
