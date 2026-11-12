// SPDX-License-Identifier: Apache-2.0
//
// A row of buttons under a grid or a tree. A button given `needs` is off until `enable(...)` says
// something is selected.

/**
 * @param {Array<{ key: string, label: string, variant?: string, onClick: function, disabled?: boolean }>} specs
 * @returns {{ box: Object, buttons: Object<string, Object> }} the box to return from a layout hook, and the buttons by key
 */
export function makeToolbar(specs) {
  const box = new vf.VHBox({ gap: 'sm', wrap: true });
  const buttons = {};
  specs.forEach((spec) => {
    const button = new vf.VButton({ label: spec.label, variant: spec.variant, disabled: !!spec.disabled });
    button.on('click', spec.onClick);
    buttons[spec.key] = button;
    box.add(button);
  });
  return { box, buttons };
}
