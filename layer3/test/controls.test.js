// SPDX-License-Identifier: Apache-2.0
// VControl and the V* controls (D-049 13): one shape for every control, whether layer 2 gives
// markup (VButton, tier S) or an instance (VRating, tier P).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click, captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass, VControl, VButton, VRating, VTable, VCard, VApplication } from '../src/index.js';

function host() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

test('the classes are on vf, read-only, and registered', () => {
  for (const [name, Class] of [['VClass', VClass], ['VControl', VControl], ['VButton', VButton], ['VRating', VRating]]) {
    assert.equal(vf[name], Class, name);
    assert.equal(VClass.get(name), Class, name);
    assert.equal(Object.getOwnPropertyDescriptor(vf, name).writable, false, name);
  }
  assert.ok(new VButton() instanceof VControl);
  assert.ok(new VRating() instanceof VClass);
});

test('VControl: on and off, emit with { sender, event, data }, a handler that throws goes to onError', async () => {
  const C = VControl.extend({}, { meta: { name: 'VCtlA', events: [{ name: 'ping' }] } });
  const errors = [];
  const c = new C();
  c.onError = (err) => errors.push(err.message);
  const got = [];
  const fn = (e) => got.push(e);
  assert.equal(c.on('ping', fn), c, 'chainable');
  c.on('ping', () => { throw new Error('bad handler'); });
  const ev = new window.Event('x');
  c.emit('ping', ev, { n: 1 });
  assert.equal(got.length, 1);
  assert.equal(got[0].sender, c);
  assert.equal(got[0].event, ev);
  assert.deepEqual(got[0].data, { n: 1 });
  assert.deepEqual(errors, ['bad handler']);
  c.emit('ping');
  assert.equal(got[1].event, null);
  assert.deepEqual(got[1].data, {});
  c.off('ping', fn);
  c.emit('ping');
  assert.equal(got.length, 2);
  c.off('ping');
  errors.length = 0;
  c.emit('ping');
  assert.deepEqual(errors, [], 'off without fn removed them all');
  c.emit('never-registered');
  await c.ready;
});

test('VControl: on warns about an event that is not in meta.events; setProps about a prop that is not in meta.props', () => {
  const C = VControl.extend({}, { meta: { name: 'VCtlB', props: { a: { type: 'string' } }, events: [{ name: 'go' }] } });
  const c = new C({ a: 'x' });
  assert.deepEqual(captureWarnings(() => c.on('go', () => {})), []);
  assert.match(captureWarnings(() => c.on('stop', () => {}))[0], /"stop" is not in meta\.events/);
  assert.deepEqual(captureWarnings(() => c.setProps({ a: 'y' })), []);
  assert.match(captureWarnings(() => c.setProps({ b: 1 }))[0], /"b" is not in meta\.props/);
});

test('VControl: the constructor reports a prop that is not in meta.props, as setProps does, once per prop', () => {
  const C = VControl.extend({}, { meta: { name: 'VCtlP', props: { a: { type: 'string' }, b: { type: 'number' } }, events: [{ name: 'go' }] } });
  assert.deepEqual(captureWarnings(() => new C({ a: 'x', b: 1 })), []);
  const said = captureWarnings(() => new C({ a: 'x', rows: [], tone: 'red' }));
  assert.equal(said.length, 2);
  assert.match(said[0], /VCtlP: "rows" is not in meta\.props/);
  assert.match(said[1], /VCtlP: "tone" is not in meta\.props/);
  // a class without props in its metadata (a plain control of the app) is not checked
  const Bare = VControl.extend({}, { meta: { name: 'VCtlBare' } });
  assert.deepEqual(captureWarnings(() => new Bare({ anything: 1 })), []);
  // a wrapper made to take a vendor library accepts `lib`, which is code and not in its metadata
  const Wrapped = VControl.define({ meta: { name: 'VCtlLib', layer2: 'vfRating', props: { label: { type: 'string' } } }, tier: 'P', lib: true });
  assert.deepEqual(captureWarnings(() => new Wrapped({ label: 'x', lib: {} })), []);
  const Plain = VControl.define({ meta: { name: 'VCtlNoLib', layer2: 'vfRating', props: { label: { type: 'string' } } }, tier: 'P' });
  assert.match(captureWarnings(() => new Plain({ label: 'x', lib: {} })).join('\n'), /"lib" is not in meta\.props/);
  // the real case: VTable takes data, not the rows of vsTable
  assert.match(captureWarnings(() => new VTable({ columns: [], rows: [] })).join('\n'), /VTable: "rows" is not in meta\.props/);
  assert.deepEqual(captureWarnings(() => new VTable({ columns: [], data: [] })), []);
});

test('VControl: a control as a route of VApplication takes the props of the router without a warning; others are still reported', async () => {
  const el = host();
  let app;
  let form;
  const loaded = new Promise((resolve) => {
    const App = VApplication.extend({ onRoute(ctx, made) { form = made; resolve(); } });
    app = new App({ title: 'T', routes: { '/': VCard } });
  });
  const warnings = [];
  const warn = console.warn;
  console.warn = (text) => warnings.push(String(text));
  try {
    await app.mount(el);
    await loaded;
  } finally {
    console.warn = warn;
  }
  assert.ok(form instanceof VCard);
  assert.deepEqual(warnings, []);
  app.destroy();
  const route = { params: {}, query: {}, path: '/', route: '/' };
  const said = captureWarnings(() => new VCard(Object.assign({ tone: 'red' }, route)));
  assert.equal(said.length, 1);
  assert.match(said[0], /"tone" is not in meta\.props/);
  // one of the names alone does not come from the router
  assert.match(captureWarnings(() => new VCard({ path: '/' })).join('\n'), /"path" is not in meta\.props/);
});

test('VControl: a callback prop named after an event (onGo) is reported when the control is made, and nothing else is', () => {
  const C = VControl.extend({}, { meta: { name: 'VCtlEv', props: { onKeep: { type: 'function' } }, events: [{ name: 'go' }, { name: 'rowClick' }, { name: 'keep' }] } });
  const warned = captureWarnings(() => new C({ onRowClick: () => {} }));
  assert.equal(warned.length, 1);
  assert.match(warned[0], /VCtlEv: "onRowClick" is not a prop.*on\('rowClick', fn\)/);
  assert.equal(captureWarnings(() => new C({ onGo: () => {}, onRowClick: () => {} })).length, 2);
  // a prop of the class itself and no props say nothing; a callback that is no event and a value that is
  // no function are unknown props, as setProps would say
  for (const props of [{ onKeep: () => {} }, undefined]) assert.deepEqual(captureWarnings(() => new C(props)), []);
  for (const props of [{ onSaved: () => {} }, { onGo: true }]) {
    const said = captureWarnings(() => new C(props));
    assert.equal(said.length, 1);
    assert.match(said[0], /is not in meta\.props/);
  }
  // a class of the app that takes such a prop itself has no metadata of its own: not our business
  const Own = C.extend({});
  assert.deepEqual(captureWarnings(() => new Own({ onGo: () => {} })), []);
  class Es extends C {}
  assert.deepEqual(captureWarnings(() => new Es({ onGo: () => {} })), [], 'class … extends inherits the static meta');
});

test('VControl: getProp, setProp, setProps, disabled and readonly', async () => {
  const C = VControl.extend({}, { meta: { name: 'VCtlC', props: { a: { type: 'string' }, disabled: { type: 'boolean' }, readonly: { type: 'boolean' } } } });
  const c = new C({ a: '1' });
  assert.equal(c.getProp('a'), '1');
  c.setProp('a', '2');
  c.setProps({ a: '3', disabled: true });
  assert.equal(c.getProp('a'), '3');
  assert.equal(c.isDisabled(), true);
  c.setDisabled(false);
  c.setReadonly(true);
  assert.equal(c.isDisabled(), false);
  assert.equal(c.isReadonly(), true);
  assert.equal(c.getValue(), undefined);
  c.setValue('v');
  assert.equal(c.getValue(), 'v');
  await flush();
});

test('VButton: draws vsButton from the props and fires "click"', async () => {
  const b = new VButton({ label: 'Save <b>', variant: 'primary', size: 'sm', ignored: 'x' });
  const button = b.$node.querySelector('button');
  assert.equal(b.$node.tagName, 'SPAN');
  assert.equal(b.$node.getAttribute('class'), 'v-control');
  assert.equal(button.getAttribute('data-variant'), 'primary');
  assert.equal(button.getAttribute('data-size'), 'sm');
  assert.equal(button.textContent, 'Save <b>', 'the label is escaped');
  assert.equal(button.hasAttribute('ignored'), false, 'only the props of meta.props reach vsButton');
  const clicks = [];
  b.on('click', (e) => clicks.push(e));
  click(button);
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0].sender, b);
  assert.equal(clicks[0].event.type, 'click');
  b.destroy();
});

test('VButton: setProps draws again, disabled stops the click, the listener stays', async () => {
  const b = new VButton({ label: 'Go' });
  host().appendChild(b.$node);
  let n = 0;
  b.on('click', () => { n++; });
  b.setProps({ label: 'Done', variant: 'danger' });
  await flush();
  const button = b.$node.querySelector('button');
  assert.equal(button.textContent, 'Done');
  assert.equal(button.getAttribute('data-variant'), 'danger');
  click(button);
  assert.equal(n, 1);
  b.setDisabled(true);
  await flush();
  assert.equal(b.$node.querySelector('button').disabled, true);
  assert.equal(b.isDisabled(), true);
  b.destroy();
});

test('VButton: an unknown variant is reported by layer 2 and the default is used', () => {
  const warnings = captureWarnings(() => { new VButton({ label: 'x', variant: 'huge' }); });
  assert.ok(warnings.some((w) => /variant/.test(w)), warnings.join('|'));
});

test('VRating: owns a vfRating; value, setValue (no event), change event, props passed on', async () => {
  const r = new VRating({ value: 2, max: 5, label: 'Quality' });
  await r.ready;
  host().appendChild(r.$node);
  assert.equal(r.getValue(), 2);
  assert.equal(r.$node.querySelectorAll('input[type="radio"]').length, 5);
  const changes = [];
  r.on('change', (e) => changes.push(e.data.value));
  r.setValue(4);
  assert.equal(r.getValue(), 4);
  assert.deepEqual(changes, [], 'setValue never fires an event');
  click(r.$node.querySelectorAll('input[type="radio"]')[0]);
  await flush();
  assert.deepEqual(changes, [1]);
  assert.equal(r.getValue(), 1);
  r.setProps({ max: 3 });
  await flush();
  assert.equal(r.$node.querySelectorAll('input[type="radio"]').length, 3);
  assert.equal(r.getProp('max'), 3);
  r.setReadonly(true);
  await flush();
  assert.equal(r.$node.querySelectorAll('input[type="radio"]').length === 0 || r.getProp('readonly') === true, true);
  r.destroy();
});

test('VRating: props set before ready reach the inner instance; destroy destroys it', async () => {
  const r = new VRating({ value: 1 });
  r.setProps({ value: 3 });
  await r.ready;
  await flush();
  assert.equal(r.getValue(), 3);
  const inner = r.children()[0];
  assert.ok(inner && inner.isvfunc, 'the vfRating is a child');
  r.destroy();
  assert.equal(inner.$node.parentNode, null);
});

test('VRating: toJSON lists the props of its meta', async () => {
  const r = new VRating({ value: 2, label: 'L', stray: 1 });
  await r.ready;
  const json = r.toJSON();
  assert.equal(json.name, 'VRating');
  assert.equal(json.props.value, 2);
  assert.equal(json.props.label, 'L');
  assert.equal('stray' in json.props, false);
  r.destroy();
});

test('the registry creates controls by name, the way an editor would', async () => {
  const b = VClass.create('VButton', { label: 'From a name' });
  assert.ok(b instanceof VButton);
  assert.equal(b.$node.textContent, 'From a name');
  const names = VClass.list({ category: 'input' }).map((m) => m.name);
  assert.ok(names.indexOf('VRating') >= 0 && names.indexOf('VInput') >= 0);
  assert.ok(names.indexOf('VButton') < 0, 'the button is in another category');
});
