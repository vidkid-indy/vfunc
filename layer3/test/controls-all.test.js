// SPDX-License-Identifier: Apache-2.0
// Every V* control of the catalog (D-049 13): it starts from sample props without a warning, draws
// something, takes its props back, describes itself, has the methods its metadata lists, and is
// removed by destroy. The behavior of single controls is in controls.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flush, captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import * as core from '../src/index.js';
import * as dataControls from '../src/data.js';
import { makeSamples } from '../examples/gallery/samples.js';

const catalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
// The controls on third-party adapters need a vendor library: thirdparty.test.js tries them with mocks.
const controls = catalog.components.filter((c) => c.kind === 'control' && c.file !== 'thirdparty');
const classes = Object.assign({}, core, dataControls);
const samples = makeSamples(vf);
const DETACHED = ['VModal', 'VDrawer', 'VConfirm', 'VToast'];

test('there is a control for every entry of the layer 2 catalog, named after it', () => {
  const all = JSON.parse(readFileSync(new URL('../../layer2/catalog.json', import.meta.url), 'utf8'));
  // The vfunc mark vsMark has no control: it is the prop `mark` of VApplication (D-062). (VFileInput is the one control of
  // layer 3 alone, D-054: it wraps nothing.)
  const layer2 = { components: all.components.filter((c) => c.id !== 'mark') };
  assert.equal(controls.filter((c) => c.meta.layer2).length, layer2.components.length);
  for (const c of layer2.components) {
    const entry = controls.find((x) => x.id === c.id && x.meta.layer2);
    assert.ok(entry, c.id);
    assert.equal(entry.category, c.category, c.id + ' category');
    assert.equal(entry.file, c.file, c.id + ' file');
    assert.equal(entry.meta.layer2, c.names[c.names.length - 1], c.id + ' wraps the instance function when there is one');
  }
});

test('every control and every tab bar has sample props in the gallery', () => {
  for (const c of catalog.components.filter((x) => x.meta.layer2 && x.file !== 'thirdparty')) assert.ok(samples[c.name], c.name);
});

for (const c of controls) {
  test(c.name + ': samples, props, description, methods and destroy', async () => {
    const Class = classes[c.name];
    const given = samples[c.name];
    let control;
    const warnings = captureWarnings(() => { control = new Class(given); });
    assert.deepEqual(warnings, [], 'no warning: ' + warnings.join('|'));
    document.body.appendChild(control.$node);
    await control.ready;
    await flush();
    assert.equal(control.$node.getAttribute('data-vf-class'), c.name);
    // A detached control (dialogs, the toast region) draws in document.body when it opens.
    if (DETACHED.indexOf(c.name) < 0) assert.ok(control.$node.innerHTML.length > 0, 'draws something');

    // The props come back; changing one to the same value does not warn.
    for (const key of Object.keys(given)) {
      if (typeof given[key] === 'function') continue;
      if (c.meta.props[key] === undefined) assert.fail(key + ' is not in meta.props');
    }
    const key = Object.keys(c.meta.props).find((k) => given[k] !== undefined && typeof given[k] !== 'function' && typeof given[k] !== 'object');
    if (key) {
      const again = captureWarnings(() => control.setProp(key, given[key]));
      assert.deepEqual(again, []);
      assert.equal(control.getProp(key), given[key]);
    }

    // It describes itself with the names and props of its metadata.
    const json = control.toJSON();
    assert.equal(json.name, c.name);
    for (const k of Object.keys(json.props)) assert.ok(c.meta.props[k] !== undefined, k + ' is listed in meta.props');

    for (const method of c.meta.methods || []) assert.equal(typeof control[method.name], 'function', method.name);
    assert.equal(typeof control.on, 'function');
    if (c.meta.value) {
      assert.equal(typeof control.getValue, 'function');
      assert.equal(typeof control.setValue, 'function');
    }

    const node = control.$node;
    control.destroy();
    assert.equal(node.parentNode, null);
    control.destroy();
    await flush();
  });
}

test('every event of the metadata can be listened to without a warning', () => {
  for (const c of controls) {
    const control = new classes[c.name](samples[c.name]);
    for (const event of c.meta.events || []) {
      const warnings = captureWarnings(() => control.on(event.name, () => {}));
      assert.deepEqual(warnings, [], c.name + ' ' + event.name);
    }
    control.destroy();
  }
});

test('a prop or event that the metadata does not list is reported', () => {
  const control = new classes.VBadge(samples.VBadge);
  assert.match(captureWarnings(() => control.setProps({ nothing: 1 }))[0], /"nothing" is not in meta\.props/);
  assert.match(captureWarnings(() => control.on('nothing', () => {}))[0], /"nothing" is not in meta\.events/);
  control.destroy();
});
