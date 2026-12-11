// SPDX-License-Identifier: Apache-2.0
// The greeter from the "Reuse a vfunc" node: wrap the making code in a function and make as many
// as you like. Each instance keeps its own state. The card shows two of them live.
import vf from '../vf.js';

export function greeter(name) {
  return vf.vfunc({
    state: { name: name, count: 0 },
    render: (s) => vf.html`
      <label class="greeter__label">${vf.t('demo.name')}
        <input class="greeter__input" name="name" value="${s.name}" data-action="name">
      </label>
      <p class="greeter__hello">${vf.t('demo.hello')} <strong>${s.name}</strong>!</p>
      <button type="button" class="greeter__add" data-action="add">+1</button> ${s.count} ${vf.t('demo.clicks')}`,
    delegates: [
      { selector: '[data-action="name"]', eventType: 'input',
        onEvent: (e) => { e.sender.name = e.target.value; } },
      { selector: '[data-action="add"]', eventType: 'click',
        onEvent: (e) => { e.sender.count++; } }
    ]
  });
}
