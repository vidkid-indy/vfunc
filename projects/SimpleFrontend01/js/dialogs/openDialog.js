// SPDX-License-Identifier: Apache-2.0
//
// A dialog whose content is a class of its own: the content (a VClass) builds its controls, the modal
// (layer 3 VModal) frames it, closes on Escape and the backdrop, keeps the focus inside and gives it
// back. The content gets `finish(value)` in its props to close the dialog with a result.

/**
 * @param {Function} Content - a VClass subclass
 * @param {Object} props - its props (plus `finish`)
 * @param {{ title: string, size?: 'sm'|'md'|'lg' }} options
 * @returns {Promise<*>} what the content gave to finish(), or undefined when the dialog was dismissed
 */
export async function openDialog(Content, props, options) {
  let result;
  let modal = null;
  const content = new Content(Object.assign({}, props, { finish: (value) => { result = value; modal.close('finish'); } }));
  await content.ready;
  modal = new vf.VModal({ title: options.title, size: options.size || 'md', content: content.vfunc });
  await modal.mount(document.body);
  return new Promise((resolve) => {
    modal.on('close', () => {
      // After the closing is finished: the modal and its content go with it.
      setTimeout(() => { content.destroy(); modal.destroy(); }, 0);
      resolve(result);
    });
    modal.open();
  });
}
