// SPDX-License-Identifier: Apache-2.0
//
// A dialog whose content is a class of its own: the content (a VClass) builds its controls, the modal
// (layer 3 VModal) frames it, closes on Escape and the backdrop, keeps the focus inside and gives it
// back. The content gets `finish(value)` in its props to close the dialog with a result. This is
// VModal.open of layer 3; the sample keeps the name its screens already use.

/**
 * @param {Function} Content - a VClass subclass
 * @param {Object} props - its props (plus `finish`)
 * @param {{ title: string, size?: 'sm'|'md'|'lg' }} options
 * @returns {Promise<*>} what the content gave to finish(), or undefined when the dialog was dismissed
 */
export function openDialog(Content, props, options) {
  return vf.VModal.open(Content, props, options);
}
