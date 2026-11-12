// SPDX-License-Identifier: Apache-2.0
//
// The editor contract (G-3, D-051): props value (HTML), height, readonly, placeholder, label,
// onChange, options, lib; methods getValue, setValue, focus, setReadonly, destroy; `.instance`.
// setValue from code never calls onChange; a change by the user does, with { value }.
// The caller gives `actions.type(instance, html)` (what the user typing does to the vendor) and
// `isReadonly(instance)`, so the same suite runs for every editor adapter (vfEditorSun …).

import { baseContract, assertEvent } from './base.contract.js';

export const EDITOR_METHODS = ['getValue', 'setValue', 'focus', 'setReadonly', 'destroy'];

/**
 * @param {Object} o - baseContract options (props default to a small document), plus:
 * @param {{type: function(Object, string): (void|Promise)}} o.actions
 * @param {function(Object): boolean} o.isReadonly
 * @param {number} [o.wait=0] - ms to wait after updates
 */
export function editorContract(o) {
  const props = o.props || { value: '<p>Hello</p>', height: 200, label: 'Sample' };
  const { name, factory, test, assert, window } = o;
  const settle = (value) => Promise.resolve(value).then(() => new Promise((resolve) => setTimeout(resolve, o.wait || 0)));
  baseContract(Object.assign({}, o, { props: props }));

  test(name + ' · editor: every contract method is there', () => {
    const inst = factory(props);
    for (const m of EDITOR_METHODS) assert.equal(typeof inst[m], 'function', m);
    inst.destroy();
  });

  test(name + ' · editor: the value goes in and comes back; setValue fires no onChange', async () => {
    const calls = [];
    const inst = factory(Object.assign({}, props, { onChange: (e) => calls.push(e) }));
    await inst.mount(window.document.body);
    await settle();
    assert.ok(inst.instance, 'the vendor object after mount');
    assert.match(inst.getValue(), /Hello/);
    inst.setValue('<p>Changed</p>');
    await settle();
    assert.match(inst.getValue(), /Changed/);
    assert.deepEqual(calls, [], 'no onChange for a change made from code');
    inst.destroy();
    assert.equal(inst.instance, null, '.instance is released on destroy');
  });

  test(name + ' · editor: the user changes the content: onChange gets { sender, event, data: { value } }', async () => {
    const calls = [];
    const inst = factory(Object.assign({}, props, { onChange: (e) => calls.push(e) }));
    await inst.mount(window.document.body);
    await settle();
    await settle(o.actions.type(inst, '<p>Typed</p>'));
    assert.equal(calls.length, 1);
    assertEvent(assert, calls[0], inst, ['value']);
    assert.match(calls[0].data.value, /Typed/);
    assert.match(inst.getValue(), /Typed/);
    inst.destroy();
  });

  test(name + ' · editor: readonly at the start and by setReadonly', async () => {
    const inst = factory(Object.assign({}, props, { readonly: true }));
    await inst.mount(window.document.body);
    await settle();
    assert.equal(o.isReadonly(inst), true);
    inst.setReadonly(false);
    await settle();
    assert.equal(o.isReadonly(inst), false);
    inst.setReadonly(true);
    await settle();
    assert.equal(o.isReadonly(inst), true);
    inst.destroy();
  });

  test(name + ' · editor: the editor has an accessible name', async () => {
    const inst = factory(Object.assign({}, props, { label: 'Notes' }));
    await inst.mount(window.document.body);
    await settle();
    assert.equal(inst.$node.querySelector('[role="group"]').getAttribute('aria-label'), 'Notes');
    inst.destroy();
  });
}
