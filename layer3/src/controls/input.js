// SPDX-License-Identifier: Apache-2.0
//
// The input controls (D-049 13). Tier S ones draw layer 2 markup and keep the value in their state:
// every `input` / `change` writes the value back, so a later draw does not lose what was typed.
// Tier P ones (the vf* functions with a value) own a layer 2 instance.

import { defineControl } from '../defineControl.js';

const target = (e) => e.event.target;

/** { value } of a text-like control. */
const textValue = (e) => ({ value: target(e).value });

/** { checked, value } of a checkbox or a switch. */
const checkedValue = (e) => ({ checked: !!target(e).checked, value: target(e).value });

const NATIVE_TEXT = [
  { event: 'input', dom: 'input', read: textValue, sync: ['value'] },
  { event: 'change', dom: 'change', read: textValue, sync: ['value'] }
];

export const VField = defineControl({ name: 'VField', tier: 'S' });

export const VInput = defineControl({ name: 'VInput', tier: 'S', events: NATIVE_TEXT });

export const VTextarea = defineControl({ name: 'VTextarea', tier: 'S', events: NATIVE_TEXT });

export const VSelect = defineControl({
  name: 'VSelect',
  tier: 'S',
  events: [{
    event: 'change',
    dom: 'change',
    sync: ['value'],
    read(e) {
      const select = target(e);
      if (!select.multiple) return { value: select.value };
      return { value: Array.prototype.filter.call(select.options, (o) => o.selected).map((o) => o.value) };
    }
  }]
});

export const VCheckbox = defineControl({
  name: 'VCheckbox',
  tier: 'S',
  valueProp: 'checked',
  events: [{ event: 'change', dom: 'change', read: checkedValue, sync: ['checked'] }]
});

export const VRadioGroup = defineControl({
  name: 'VRadioGroup',
  tier: 'S',
  events: [{ event: 'change', dom: 'change', read: (e) => (target(e).type === 'radio' ? { value: target(e).value } : null), sync: ['value'] }]
});

export const VSwitch = defineControl({
  name: 'VSwitch',
  tier: 'S',
  valueProp: 'checked',
  events: [{ event: 'change', dom: 'change', read: checkedValue, sync: ['checked'] }]
});

export const VSlider = defineControl({
  name: 'VSlider',
  tier: 'S',
  events: [
    { event: 'input', dom: 'input', read: (e) => ({ value: Number(target(e).value) }), sync: ['value'] },
    { event: 'change', dom: 'change', read: (e) => ({ value: Number(target(e).value) }), sync: ['value'] }
  ]
});

export const VProgress = defineControl({ name: 'VProgress', tier: 'S' });

export const VNumberInput = defineControl({ name: 'VNumberInput', tier: 'P', callbacks: { change: 'onChange' } });

export const VSearchInput = defineControl({ name: 'VSearchInput', tier: 'P', callbacks: { search: 'onSearch', clear: 'onClear' } });

export const VPasswordInput = defineControl({ name: 'VPasswordInput', tier: 'P', callbacks: { input: 'onInput', change: 'onChange', toggle: 'onToggle' } });

// The instance has add(text) and remove(text); VClass already has add(child) and remove(child), so the control names them addChip and removeChip.
export const VChipsInput = defineControl({ name: 'VChipsInput', tier: 'P', callbacks: { change: 'onChange' }, alias: { addChip: 'add', removeChip: 'remove' } });

export const VSelectButton = defineControl({ name: 'VSelectButton', tier: 'P', callbacks: { change: 'onChange' } });

export const VMaskedInput = defineControl({ name: 'VMaskedInput', tier: 'P', callbacks: { input: 'onInput', change: 'onChange' } });

export const VDatePicker = defineControl({ name: 'VDatePicker', tier: 'P', callbacks: { change: 'onChange' } });

export const VTimePicker = defineControl({ name: 'VTimePicker', tier: 'P', callbacks: { change: 'onChange' } });

export const VDateRangePicker = defineControl({ name: 'VDateRangePicker', tier: 'P', callbacks: { change: 'onChange' } });
