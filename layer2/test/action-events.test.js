// SPDX-License-Identifier: Apache-2.0
// One rule for the methods of the vf* components: setValue and the other set… methods change
// quietly; a method that does what the user can do on screen (select, open, toggle, next …) calls
// the same callback as the user's action, with event null, only when something changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { window } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { vfTabs, vfAccordion, vfCarousel, vfStepper } from '../src/index.js';
import { vfGrid, vfTree, vfTransfer } from '../src/data.js';

const document = window.document;

/** A mounted instance whose callback is recorded as its data. */
function make(factory, props, callback) {
  const calls = [];
  const inst = factory(Object.assign({}, props, {
    [callback]: (e) => {
      assert.equal(e.sender, inst);
      assert.equal(e.event, null, 'a call from code has no DOM event');
      calls.push(e.data);
    }
  }));
  document.body.appendChild(inst.$node);
  return { inst, calls };
}

const TABS = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C', disabled: true }];

test('vfTabs: select() reports a change, setValue() does not', () => {
  const { inst, calls } = make(vfTabs, { tabs: TABS }, 'onChange');
  inst.setValue('b');
  assert.equal(inst.getValue(), 'b');
  assert.deepEqual(calls, []);
  inst.select('a');
  inst.select('a');
  inst.select('c');
  inst.select('nope');
  assert.deepEqual(calls, [{ id: 'a', index: 0 }]);
  inst.destroy();
});

test('vfTabs: a handler that selects the same tab again does not loop', () => {
  let count = 0;
  const inst = vfTabs({ tabs: TABS, onChange: (e) => { count++; e.sender.select(e.data.id); } });
  inst.select('b');
  assert.equal(count, 1);
  inst.destroy();
});

test('vfAccordion: open, close and toggle report; setValue does not', () => {
  const { inst, calls } = make(vfAccordion, { items: [{ id: 'x', title: 'X' }, { id: 'y', title: 'Y' }] }, 'onToggle');
  inst.setValue(['x']);
  assert.deepEqual(calls, []);
  inst.open('x');
  inst.open('y');
  inst.close('y');
  inst.toggle('x');
  assert.deepEqual(calls.map((d) => [d.id, d.open, d.openIds]), [['y', true, ['y']], ['y', false, []], ['x', true, ['x']]]);
  inst.destroy();
});

test('vfCarousel: next, prev and goTo report; setValue and staying put do not', () => {
  const { inst, calls } = make(vfCarousel, { items: [{ content: '1' }, { content: '2' }, { content: '3' }], loop: false }, 'onChange');
  inst.setValue(1);
  assert.deepEqual(calls, []);
  inst.next();
  inst.next();
  inst.prev();
  inst.goTo(0);
  inst.goTo(0);
  assert.deepEqual(calls, [{ index: 2 }, { index: 1 }, { index: 0 }]);
  inst.destroy();
});

test('vfCarousel: the autoplay timer is not reported', async () => {
  const { inst, calls } = make(vfCarousel, { items: [{ content: '1' }, { content: '2' }], autoplay: 5 }, 'onChange');
  inst.play();
  await new Promise((resolve) => setTimeout(resolve, 40));
  inst.pause();
  assert.deepEqual(calls, []);
  inst.destroy();
});

test('vfStepper: next, prev and goTo report; setValue and the ends do not', () => {
  const { inst, calls } = make(vfStepper, { steps: [{ label: '1' }, { label: '2' }, { label: '3' }] }, 'onChange');
  inst.setValue(1);
  assert.deepEqual(calls, []);
  inst.next();
  inst.next();
  inst.prev();
  inst.goTo(0);
  inst.prev();
  assert.deepEqual(calls, [{ index: 2 }, { index: 1 }, { index: 0 }]);
  inst.destroy();
});

test('vfTree: expand, collapse and toggle report; the methods for every item do not', () => {
  const items = [{ id: 'p', label: 'P', children: [{ id: 'c', label: 'C' }] }];
  const { inst, calls } = make(vfTree, { items }, 'onToggle');
  inst.expandAll();
  inst.collapseAll();
  inst.setValue('p');
  assert.deepEqual(calls, []);
  inst.expand('p');
  inst.expand('p');
  inst.collapse('p');
  inst.toggle('p');
  assert.deepEqual(calls.map((d) => [d.id, d.open, d.expanded]), [['p', true, ['p']], ['p', false, []], ['p', true, ['p']]]);
  inst.destroy();
});

test('vfTransfer: moveAll reports what moved; setValue does not', () => {
  const { inst, calls } = make(vfTransfer, { items: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }] }, 'onChange');
  inst.setValue(['a']);
  assert.deepEqual(calls, []);
  inst.moveAll();
  inst.moveAll();
  inst.moveAll('source');
  assert.deepEqual(calls.map((d) => [d.value, d.moved, d.to]), [[['a', 'b'], ['b'], 'target'], [[], ['a', 'b'], 'source']]);
  inst.destroy();
});

test('vfGrid: clearSelection reports an empty selection once; setValue does not', () => {
  const { inst, calls } = make(vfGrid, { columns: [{ key: 'n', label: 'N' }], data: [{ id: 'a', n: 1 }], selectable: true }, 'onSelect');
  inst.clearSelection();
  inst.setValue(['a']);
  assert.deepEqual(calls, []);
  inst.clearSelection();
  inst.clearSelection();
  assert.deepEqual(calls, [{ keys: [], rows: [] }]);
  inst.destroy();
});
