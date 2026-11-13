// SPDX-License-Identifier: Apache-2.0
// vsTree / vfTree and vsTransfer / vfTransfer (data file, D-051).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { window, flush, click } from '../../layer1/test/setup-dom.js';
import { vsTree, vfTree, vsTransfer, vfTransfer } from '../src/data.js';

function parse(markup) {
  const holder = document.createElement('div');
  holder.innerHTML = String(markup);
  assert.equal(holder.children.length, 1, 'one root element');
  return holder.firstElementChild;
}

function mounted(instance) {
  document.body.appendChild(instance.$node);
  return instance;
}

function key(element, name) {
  element.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

function change(element, checked) {
  element.checked = checked;
  element.dispatchEvent(new window.Event('change', { bubbles: true }));
}

function recorder() {
  const calls = [];
  const fn = (e) => calls.push(e);
  fn.calls = calls;
  return fn;
}

const EVIL = '"><img src=x onerror=alert(1)>';
const ITEMS = [
  { id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'Alpha one' }, { id: 'a2', label: 'Alpha two', disabled: true }] },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma', children: [{ id: 'c1', label: 'Gamma one' }] }
];
const item = (tree, id) => tree.$node.querySelector('[role="treeitem"][data-value="' + id + '"]');

test('vsTree: tree roles, levels, expanded only on parents, one tab stop, escaped labels', () => {
  const root = parse(vsTree({ items: ITEMS, expanded: ['a'], selected: 'a1', label: 'Menu' }));
  assert.equal(root.getAttribute('role'), 'tree');
  assert.equal(root.getAttribute('aria-label'), 'Menu');
  const items = root.querySelectorAll('[role="treeitem"]');
  assert.deepEqual(Array.from(items).map((n) => n.getAttribute('data-value')), ['a', 'a1', 'a2', 'b', 'c']);
  assert.equal(root.querySelector('[data-value="a"]').getAttribute('aria-expanded'), 'true');
  assert.equal(root.querySelector('[data-value="c"]').getAttribute('aria-expanded'), 'false');
  assert.equal(root.querySelector('[data-value="b"]').hasAttribute('aria-expanded'), false);
  assert.equal(root.querySelector('[data-value="a1"]').getAttribute('aria-level'), '2');
  assert.equal(root.querySelector('[data-value="a1"]').getAttribute('aria-selected'), 'true');
  assert.equal(root.querySelector('[data-value="a2"]').getAttribute('aria-disabled'), 'true');
  assert.equal(root.querySelectorAll('[tabindex="0"]').length, 1);
  assert.equal(root.querySelector('[data-value="a1"]').getAttribute('tabindex'), '0', 'the selected item holds the tab stop');
  assert.equal(root.querySelector('ul[role="group"]').children.length, 2);
  const evil = parse(vsTree({ items: [{ id: 'x', label: EVIL }] }));
  assert.equal(evil.querySelector('img'), null);
  assert.equal(evil.getAttribute('aria-label'), 'Tree', 'the default name is the tree.label message');
});

test("vsTree: expanded 'all' opens every parent", () => {
  const root = parse(vsTree({ items: ITEMS, expanded: 'all' }));
  assert.equal(root.querySelectorAll('[role="treeitem"]').length, 6);
});

test('vfTree: click selects and reports once; the arrow opens and closes', async () => {
  const onSelect = recorder();
  const onToggle = recorder();
  const tree = mounted(vfTree({ items: ITEMS, onSelect, onToggle }));
  click(tree.$node.querySelector('[data-action="toggle"][data-value="a"]'));
  await flush();
  assert.equal(item(tree, 'a').getAttribute('aria-expanded'), 'true');
  assert.deepEqual(onToggle.calls[0].data, { id: 'a', open: true, expanded: ['a'] });
  click(tree.$node.querySelector('[data-action="select"][data-value="a1"]'));
  await flush();
  assert.equal(tree.getValue(), 'a1');
  assert.equal(onSelect.calls.length, 1);
  assert.equal(onSelect.calls[0].data.id, 'a1');
  assert.equal(onSelect.calls[0].data.item.label, 'Alpha one');
  click(tree.$node.querySelector('[data-action="select"][data-value="a1"]'));
  await flush();
  assert.equal(onSelect.calls.length, 1, 'selecting the selected item again is not a change');
  click(tree.$node.querySelector('[data-action="select"][data-value="a2"]'));
  await flush();
  assert.equal(tree.getValue(), 'a1', 'a disabled item cannot be selected');
  tree.destroy();
});

test('vfTree: arrow keys, Home, End, Enter and Space', async () => {
  const onSelect = recorder();
  const tree = mounted(vfTree({ items: ITEMS, onSelect }));
  key(item(tree, 'a'), 'ArrowRight');
  await flush();
  assert.equal(item(tree, 'a').getAttribute('aria-expanded'), 'true');
  key(item(tree, 'a'), 'ArrowRight');
  await flush();
  assert.equal(document.activeElement.getAttribute('data-value'), 'a1', 'Right on an open parent goes to its first child');
  key(item(tree, 'a1'), 'ArrowDown');
  await flush();
  assert.equal(document.activeElement.getAttribute('data-value'), 'a2');
  key(item(tree, 'a2'), 'End');
  await flush();
  assert.equal(document.activeElement.getAttribute('data-value'), 'c');
  key(item(tree, 'c'), 'Home');
  await flush();
  assert.equal(document.activeElement.getAttribute('data-value'), 'a');
  assert.equal(tree.$node.querySelectorAll('[tabindex="0"]').length, 1);
  key(item(tree, 'a'), 'ArrowDown');
  await flush();
  key(item(tree, 'a1'), 'ArrowLeft');
  await flush();
  assert.equal(document.activeElement.getAttribute('data-value'), 'a', 'Left on a leaf goes to its parent');
  key(item(tree, 'a'), 'ArrowLeft');
  await flush();
  assert.equal(item(tree, 'a').getAttribute('aria-expanded'), 'false');
  key(item(tree, 'b'), 'Enter');
  await flush();
  assert.equal(tree.getValue(), 'b');
  key(item(tree, 'c'), ' ');
  await flush();
  assert.equal(tree.getValue(), 'c');
  assert.deepEqual(onSelect.calls.map((c) => c.data.id), ['b', 'c']);
  tree.destroy();
});

test('vfTree: methods expand, collapse, toggle, expandAll, collapseAll, setValue, setItems', async () => {
  const tree = mounted(vfTree({ items: ITEMS }));
  tree.expand('c');
  await flush();
  assert.equal(item(tree, 'c').getAttribute('aria-expanded'), 'true');
  tree.expandAll();
  await flush();
  assert.equal(tree.$node.querySelectorAll('[role="treeitem"]').length, 6);
  tree.collapseAll();
  await flush();
  assert.equal(tree.$node.querySelectorAll('[role="treeitem"]').length, 3);
  tree.toggle('a');
  await flush();
  assert.equal(item(tree, 'a').getAttribute('aria-expanded'), 'true');
  tree.collapse('a');
  tree.setValue('b');
  await flush();
  assert.equal(tree.getValue(), 'b');
  tree.setValue('nope');
  assert.equal(tree.getValue(), null);
  tree.setItems([{ id: 'z', label: 'Zed' }]);
  await flush();
  assert.equal(tree.$node.querySelectorAll('[role="treeitem"]').length, 1);
  tree.destroy();
});

test('vsTransfer: two lists of checkboxes, buttons off until something is checked, escaped labels', () => {
  const items = [{ key: 'r1', label: 'Admin' }, { key: 'r2', label: EVIL }, { key: 'r3', label: 'Guest', disabled: true }];
  const root = parse(vsTransfer({ items, value: ['r2'], checked: ['r1'], label: 'Roles' }));
  assert.equal(root.getAttribute('role'), 'group');
  assert.equal(root.querySelector('img'), null);
  const panels = root.querySelectorAll('.vf-transfer__panel');
  assert.deepEqual(Array.from(panels[0].querySelectorAll('input')).map((i) => i.getAttribute('data-value')), ['r1', 'r3']);
  assert.deepEqual(Array.from(panels[1].querySelectorAll('input')).map((i) => i.getAttribute('data-value')), ['r2']);
  assert.equal(root.querySelector('[data-value="r1"]').checked, true);
  assert.equal(root.querySelector('[data-value="r3"]').disabled, true);
  assert.equal(root.querySelector('[data-action="to-target"]').disabled, false);
  assert.equal(root.querySelector('[data-action="to-source"]').disabled, true);
  assert.equal(root.querySelector('[data-action="to-target"]').getAttribute('aria-label'), 'Move the checked items to the selected list');
  assert.equal(parse(vsTransfer({ items: [] })).querySelectorAll('.vf-transfer__empty').length, 2);
});

test('vfTransfer: check, move to the chosen list and back, report the change', async () => {
  const onChange = recorder();
  const items = [{ key: 'r1', label: 'Admin' }, { key: 'r2', label: 'Editor' }, { key: 'r3', label: 'Guest' }];
  const t = mounted(vfTransfer({ items, value: ['r3'], onChange }));
  assert.deepEqual(t.getValue(), ['r3']);
  change(t.$node.querySelector('[data-value="r1"]'), true);
  change(t.$node.querySelector('[data-value="r2"]'), true);
  await flush();
  assert.deepEqual(t.getChecked(), ['r1', 'r2']);
  click(t.$node.querySelector('[data-action="to-target"]'));
  await flush();
  assert.deepEqual(t.getValue(), ['r1', 'r2', 'r3'], 'the value keeps the order of items');
  assert.deepEqual(t.getChecked(), []);
  assert.deepEqual(onChange.calls[0].data, { value: ['r1', 'r2', 'r3'], moved: ['r1', 'r2'], to: 'target' });
  change(t.$node.querySelector('[data-value="r2"]'), true);
  await flush();
  click(t.$node.querySelector('[data-action="to-source"]'));
  await flush();
  assert.deepEqual(t.getValue(), ['r1', 'r3']);
  assert.equal(onChange.calls[1].data.to, 'source');
  assert.equal(t.$node.querySelectorAll('.vf-transfer__panel')[0].querySelectorAll('input').length, 1);
  t.destroy();
});

test('vfTransfer moveAll: two more buttons (only on request) move every item that can move, the method does it from code', async () => {
  const items = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B', disabled: true }, { key: 'c', label: 'C' }];
  assert.equal(parse(vsTransfer({ items })).querySelector('[data-action="all-to-target"]'), null, 'off by default');
  const onChange = recorder();
  const t = mounted(vfTransfer({ items, allButtons: true, onChange }));
  assert.equal(t.$node.querySelector('[data-action="all-to-source"]').disabled, true, 'nothing to move back');
  click(t.$node.querySelector('[data-action="all-to-target"]'));
  await flush();
  assert.deepEqual(t.getValue(), ['a', 'c'], 'the disabled item stays');
  assert.deepEqual(onChange.calls[0].data, { value: ['a', 'c'], moved: ['a', 'c'], to: 'target' });
  assert.equal(t.$node.querySelector('[data-action="all-to-target"]').disabled, true, 'nothing left to move');
  click(t.$node.querySelector('[data-action="all-to-source"]'));
  await flush();
  assert.deepEqual(t.getValue(), []);
  t.moveAll();
  assert.deepEqual(t.getValue(), ['a', 'c'], 'from code, without a change event');
  assert.equal(onChange.calls.length, 2);
  t.moveAll('source');
  assert.deepEqual(t.getValue(), []);
  t.destroy();
});

test('vfTransfer: setValue, setItems; a disabled item is not moved', async () => {
  const items = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B', disabled: true }];
  const t = mounted(vfTransfer({ items, checked: ['b'] }));
  click(t.$node.querySelector('[data-action="to-target"]'));
  await flush();
  assert.deepEqual(t.getValue(), []);
  t.setValue(['b', 'a']);
  await flush();
  assert.deepEqual(t.getValue(), ['a', 'b']);
  t.setItems([{ key: 'a', label: 'A' }]);
  await flush();
  assert.deepEqual(t.getValue(), ['a']);
  t.destroy();
});
