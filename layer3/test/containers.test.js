// SPDX-License-Identifier: Apache-2.0
// The containers (D-049 13): VBox and its subclasses, VFrame, VSplitter, VContainer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click, captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass, VBox, VVBox, VHBox, VFrame, VSplitter, VContainer } from '../src/index.js';

function host() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

function key(target, name) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

test('VVBox and VHBox come from VBox; their meta says so', () => {
  assert.ok(new VVBox() instanceof VBox);
  assert.ok(new VHBox() instanceof VBox);
  assert.ok(new VBox() instanceof VClass);
  assert.equal(VVBox.meta.extends, 'VBox');
  assert.equal(VHBox.meta.extends, 'VBox');
  assert.equal(VBox.meta.extends, 'VClass');
  assert.equal(VVBox.direction, 'column');
  assert.equal(VHBox.direction, 'row');
  assert.equal(VBox.direction, 'column', 'a bare VBox is a column');
});

test('a box sets data-* on its root from the props and ignores values it does not know', async () => {
  const box = new VHBox({ gap: 'lg', align: 'center', justify: 'between', wrap: true, fill: true });
  const root = box.$node;
  assert.equal(root.getAttribute('class'), 'v-box');
  assert.equal(root.getAttribute('data-direction'), 'row');
  assert.equal(root.getAttribute('data-gap'), 'lg');
  assert.equal(root.getAttribute('data-align'), 'center');
  assert.equal(root.getAttribute('data-justify'), 'between');
  assert.equal(root.hasAttribute('data-wrap'), true);
  assert.equal(root.hasAttribute('data-fill'), true);
  const plain = new VVBox();
  assert.equal(plain.$node.getAttribute('data-direction'), 'column');
  assert.equal(plain.$node.hasAttribute('data-gap'), false, 'the CSS default applies');
  const warnings = captureWarnings(() => { new VVBox({ gap: 'huge' }); });
  assert.match(warnings[0], /gap "huge" is not one of none, sm, md, lg/);
  box.setState({ gap: 'sm', wrap: false });
  await flush();
  assert.equal(root.getAttribute('data-gap'), 'sm');
  assert.equal(root.hasAttribute('data-wrap'), false);
});

test('a box holds its children in the root, in order, and destroys the owned ones', async () => {
  const box = new VVBox();
  const a = new VHBox();
  const b = document.createElement('p');
  box.add(a);
  box.add(b);
  assert.deepEqual(Array.from(box.$node.children), [a.$node, b]);
  box.destroy();
  assert.equal(a.$node.parentNode, null);
});

test('VFrame: a title and a body place; no title, no header', async () => {
  const frame = new VFrame({ title: 'Orders <1>' });
  assert.equal(frame.$node.querySelector('.v-frame__title').textContent, 'Orders <1>');
  const child = document.createElement('p');
  frame.add(child, 'body');
  assert.ok(frame.$node.querySelector('.v-frame__body').contains(child));
  assert.equal(frame.$node.hasAttribute('data-scroll'), true);
  frame.setState({ title: '', scroll: false });
  await flush();
  assert.equal(frame.$node.querySelector('.v-frame__title'), null);
  assert.ok(frame.$node.querySelector('.v-frame__body').contains(child), 'the body kept its child');
  assert.equal(frame.$node.hasAttribute('data-scroll'), false);
});

test('VSplitter: two places, a separator with aria, the share as the first area flex-basis', async () => {
  const split = new VSplitter({ ratio: 0.3, label: 'Resize' });
  await split.ready;
  const bar = split.$node.querySelector('[role="separator"]');
  assert.equal(bar.getAttribute('aria-orientation'), 'vertical', 'side by side: a vertical bar');
  assert.equal(bar.getAttribute('aria-valuenow'), '30');
  assert.equal(bar.getAttribute('aria-label'), 'Resize');
  assert.equal(bar.getAttribute('tabindex'), '0');
  assert.equal(split.refs.first.style.getPropertyValue('flex-basis'), '30%');
  const left = document.createElement('p');
  const right = document.createElement('p');
  split.add(left, 'first');
  split.add(right, 'second');
  assert.ok(split.refs.first.contains(left));
  assert.ok(split.refs.second.contains(right));
  const vertical = new VSplitter({ orientation: 'vertical' });
  assert.equal(vertical.$node.querySelector('[role="separator"]').getAttribute('aria-orientation'), 'horizontal');
  assert.equal(vertical.$node.querySelector('[role="separator"]').getAttribute('aria-label'), 'Resize', 'the message layer 3 brings (splitter.label)');
});

test('VSplitter: arrow keys, Home and End move the bar within the limits; other keys do nothing', async () => {
  const split = new VSplitter({ min: 0.2 });
  host().appendChild(split.$node);
  await split.ready;
  const bar = () => split.$node.querySelector('[role="separator"]');
  key(bar(), 'ArrowRight');
  await flush();
  assert.equal(split.state.ratio, 0.55);
  assert.equal(bar().getAttribute('aria-valuenow'), '55');
  assert.equal(split.refs.first.style.getPropertyValue('flex-basis'), '55%', 'kept up to date');
  key(bar(), 'ArrowLeft'); key(bar(), 'ArrowLeft');
  await flush();
  assert.equal(Math.round(split.state.ratio * 100), 45);
  key(bar(), 'Home');
  await flush();
  assert.equal(split.state.ratio, 0.2);
  key(bar(), 'End');
  await flush();
  assert.equal(split.state.ratio, 0.8);
  key(bar(), 'a');
  await flush();
  assert.equal(split.state.ratio, 0.8);
  split.destroy();
});

test('VSplitter: a vertical splitter uses the up and down arrows; setRatio clamps', async () => {
  const split = new VSplitter({ orientation: 'vertical' });
  host().appendChild(split.$node);
  await split.ready;
  key(split.$node.querySelector('[role="separator"]'), 'ArrowDown');
  await flush();
  assert.equal(split.state.ratio, 0.55);
  key(split.$node.querySelector('[role="separator"]'), 'ArrowRight');
  await flush();
  assert.equal(split.state.ratio, 0.55, 'left and right do not move a vertical split');
  split.setRatio(5);
  assert.equal(split.state.ratio, 0.9);
  split.setRatio(-1);
  assert.equal(split.state.ratio, 0.1);
  split.setRatio('x');
  assert.equal(split.state.ratio, 0.5);
  split.destroy();
});

test('VSplitter: dragging follows the pointer on the document and stops on pointerup', async () => {
  const split = new VSplitter();
  host().appendChild(split.$node);
  await split.ready;
  split.$node.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100 });
  const bar = split.$node.querySelector('[role="separator"]');
  bar.dispatchEvent(new window.Event('pointerdown', { bubbles: true, cancelable: true }));
  const move = (x) => {
    const e = new window.Event('pointermove', { bubbles: true });
    e.clientX = x; e.clientY = 0;
    document.dispatchEvent(e);
  };
  move(50);
  await flush();
  assert.equal(split.state.ratio, 0.25);
  document.dispatchEvent(new window.Event('pointerup'));
  move(150);
  await flush();
  assert.equal(split.state.ratio, 0.25, 'no longer following');
  split.destroy();
});

test('VContainer.load: makes the form, puts it in, destroys the one before; accepts a name', async () => {
  const log = [];
  const Form = (name) => VClass.extend({
    template: () => vf.html`<p>${name}</p>`,
    onDestroy() { log.push(name + ' destroy'); }
  }, { meta: { name } });
  const A = Form('VFormA');
  const B = Form('VFormB');
  VClass.register(B);
  const c = new VContainer();
  await c.ready;
  assert.equal(c.current(), null);
  const a = await c.load(A, { x: 1 });
  assert.ok(a instanceof A);
  assert.equal(a.state.x, 1);
  assert.equal(c.current(), a);
  assert.ok(c.refs.main.contains(a.$node));
  const b = await c.load('VFormB');
  assert.ok(b instanceof B);
  assert.equal(c.current(), b);
  assert.deepEqual(log, ['VFormA destroy']);
  assert.equal(c.refs.main.querySelectorAll('p').length, 1);
  c.clear();
  assert.deepEqual(log, ['VFormA destroy', 'VFormB destroy']);
  assert.equal(c.current(), null);
  c.destroy();
});

test('VContainer.load: an unknown name rejects; a form that fails rejects but stays in; a newer load wins', async () => {
  const c = new VContainer();
  await assert.rejects(c.load('VNoSuchForm'), /no class "VNoSuchForm"/);
  const Bad = VClass.extend({ makeControls() { throw new Error('form failed'); }, onError() {} }, { meta: { name: 'VFormBad' } });
  await assert.rejects(c.load(Bad), /form failed/);
  assert.ok(c.current() instanceof Bad);
  const log = [];
  const Slow = VClass.extend({
    makeControls: () => new Promise((resolve) => setTimeout(resolve, 10)),
    onDestroy() { log.push('slow destroy'); }
  }, { meta: { name: 'VFormSlow' } });
  const Quick = VClass.extend({}, { meta: { name: 'VFormQuick' } });
  const first = c.load(Slow);
  const second = await c.load(Quick);
  await first;
  assert.deepEqual(log, ['slow destroy']);
  assert.equal(c.current(), second);
  c.destroy();
});

test('a form in a VContainer can be made to leave its place to a route change: destroy removes the node', async () => {
  const c = new VContainer();
  host().appendChild(c.$node);
  const F = VClass.extend({ template: () => vf.html`<i>f</i>` }, { meta: { name: 'VFormI' } });
  const f = await c.load(F);
  const node = f.$node;
  c.clear();
  assert.equal(node.parentNode, null);
  c.destroy();
});
