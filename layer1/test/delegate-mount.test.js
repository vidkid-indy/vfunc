// SPDX-License-Identifier: Apache-2.0
// 1.4.0: delegated blur/focus (capture phase) and mount() on a vf.attach instance.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { window, captureWarnings } from './setup-dom.js';
import vf from '../src/vfunc.js';

test('delegates hear blur and focus, which do not bubble; destroy releases them', () => {
  const log = [];
  const c = vf.vfunc({
    innerHTML: '<input data-ref="a"><input data-ref="b">',
    delegates: ['blur', 'focus'].map((eventType) => ({
      selector: '[data-ref="a"]', eventType,
      onEvent: (e) => log.push(e.eventType + ':' + e.target.getAttribute('data-ref'))
    }))
  });
  document.body.appendChild(c.$node);
  const [a, b] = c.$node.querySelectorAll('input');
  const fire = (el, type) => el.dispatchEvent(new window.Event(type)); // bubbles: false
  fire(a, 'focus');
  fire(a, 'blur');
  fire(b, 'blur');
  assert.deepEqual(log, ['focus:a', 'blur:a']);
  c.destroy();
  fire(a, 'blur');
  assert.equal(log.length, 2);
});

test('mount on a vf.attach instance warns and leaves the element where it is', () => {
  const host = document.createElement('div');
  const elsewhere = document.createElement('div');
  host.innerHTML = '<p>kept</p>';
  document.body.appendChild(host);
  let mounts = 0;
  const c = vf.attach(host.firstChild, { onMount: () => mounts++ });
  const warnings = captureWarnings(() => { c.mount(elsewhere); c.mount(); });
  assert.equal(c.$node.parentNode, host);
  assert.equal(elsewhere.childNodes.length, 0);
  assert.equal(mounts, 1);
  assert.equal(warnings.length, 1); // the same warning is reported once
  assert.match(warnings[0], /vf\.attach/);
  host.remove();
});

test('an attached element that is not in any parent can still be mounted', async () => {
  const host = document.createElement('div');
  const c = vf.attach(document.createElement('p'));
  await c.mount(host);
  assert.equal(c.$node.parentNode, host);
});
