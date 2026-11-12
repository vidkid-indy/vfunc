// SPDX-License-Identifier: Apache-2.0
// catalog.json, the classes of layer3/src and layer3/types/vfunc-app.d.ts stay 1:1 (D-049 9), and
// each class does what its metadata says: its parent, its methods, its hooks, its regions, its props.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../../layer1/test/setup-dom.js';
import { captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import app, * as named from '../src/index.js';
import { VClass } from '../src/index.js';
import { checkMeta } from '../src/_internal/meta-check.js';

const catalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
const layer2 = JSON.parse(readFileSync(new URL('../../layer2/catalog.json', import.meta.url), 'utf8'));
const dts = readFileSync(new URL('../types/vfunc-app.d.ts', import.meta.url), 'utf8');

const layer2Names = layer2.components.reduce((all, c) => all.concat(c.names), []);
const names = catalog.components.map((c) => c.name);

test('the categories are unique names and the list of classes is an array', () => {
  assert.ok(Array.isArray(catalog.categories) && catalog.categories.length > 0);
  assert.equal(new Set(catalog.categories).size, catalog.categories.length);
  assert.ok(Array.isArray(catalog.components) && catalog.components.length > 0);
});

test('every entry has a unique id and name, a known kind and category, and metadata that is well formed', () => {
  const ids = [];
  for (const c of catalog.components) {
    assert.ok(['base', 'control', 'container', 'tab', 'template', 'shell'].indexOf(c.kind) >= 0, c.id + ' kind');
    assert.ok(catalog.categories.indexOf(c.category) >= 0, c.id + ' category');
    assert.deepEqual(checkMeta(c.meta), [], c.id + ' meta');
    assert.equal(c.meta.name, c.name, c.id + ' meta.name');
    assert.equal(c.meta.category, c.category, c.id + ' meta.category');
    ids.push(c.id);
  }
  assert.equal(new Set(ids).size, ids.length, 'ids');
  assert.equal(new Set(names).size, names.length, 'names');
});

test('a class that wraps layer 2 names a function of the layer 2 catalog, and V* is that name without vs/vf', () => {
  for (const c of catalog.components) {
    if (!c.meta.layer2) continue;
    assert.ok(layer2Names.indexOf(c.meta.layer2) >= 0, c.id + ' wraps ' + c.meta.layer2);
    assert.equal(c.name, 'V' + c.meta.layer2.slice(2), c.id + ' is named after what it wraps');
  }
});

test('every class of the catalog is exported, on vf, registered, and has the catalog entry as its meta', () => {
  assert.deepEqual(Object.keys(named).filter((key) => key !== 'default').sort(), names.slice().sort());
  assert.deepEqual(Object.keys(app).sort(), names.slice().sort());
  assert.deepEqual(VClass.list().map((m) => m.name).sort(), names.slice().sort(), 'nothing else is registered');
  for (const c of catalog.components) {
    const Class = named[c.name];
    assert.equal(typeof Class, 'function', c.name);
    assert.equal(vf[c.name], Class, c.name + ' on vf');
    assert.equal(VClass.get(c.name), Class, c.name + ' registered');
    assert.deepEqual(JSON.parse(JSON.stringify(Class.meta)), c.meta, c.name + ' meta = catalog');
    assert.ok(Object.isFrozen(Class.meta), c.name + ' meta is frozen');
  }
});

test('meta.extends is the real parent class', () => {
  for (const c of catalog.components) {
    const Class = named[c.name];
    const parent = Object.getPrototypeOf(Class.prototype).constructor;
    if (c.meta.extends === null) assert.equal(parent, Object, c.name + ' has no parent');
    else assert.equal(parent.meta.name, c.meta.extends, c.name + ' extends ' + c.meta.extends);
  }
});

test('the methods and hooks of the metadata exist', () => {
  for (const c of catalog.components) {
    const proto = named[c.name].prototype;
    for (const m of c.meta.methods || []) assert.equal(typeof proto[m.name], 'function', c.name + '.' + m.name);
    for (const h of c.meta.hooks || []) assert.equal(typeof proto[h.name], 'function', c.name + ' hook ' + h.name);
  }
});

test('the regions of the metadata are places a child can be added to', async () => {
  for (const c of catalog.components) {
    if (!c.meta.regions || c.kind === 'control') continue;
    for (const region of c.meta.regions) {
      const instance = new named[c.name]();
      const node = document.createElement('i');
      const warnings = captureWarnings(() => instance.add(node, region.name));
      assert.deepEqual(warnings, [], c.name + ' region ' + region.name);
      assert.ok(instance.$node.contains(node), c.name + ' region ' + region.name + ' is inside');
      assert.deepEqual(Object.keys(instance.toJSON().regions), [], 'a plain node is not described');
      instance.destroy();
    }
  }
});

test('the props of the metadata are accepted by the class without a warning, and the defaults are of their type', () => {
  for (const c of catalog.components) {
    const props = c.meta.props || {};
    const given = {};
    for (const key of Object.keys(props)) {
      const spec = props[key];
      if (spec.default !== undefined) given[key] = spec.default;
      if (spec.type === 'enum') assert.ok(spec.options.indexOf(spec.default === undefined ? spec.options[0] : spec.default) >= 0, c.name + '.' + key + ' default is an option');
      if (spec.default !== undefined && spec.type !== 'enum') assert.equal(typeof spec.default, spec.type, c.name + '.' + key + ' default type');
    }
    if (c.kind === 'base') continue;
    const warnings = captureWarnings(() => { new named[c.name](given).destroy(); });
    assert.deepEqual(warnings, [], c.name + ': ' + warnings.join('|'));
  }
});

test('the declaration file declares each class and lists it on the package object and on Vf', () => {
  for (const name of names) {
    assert.match(dts, new RegExp('export declare class ' + name + '\\b'), name + ' is declared');
    assert.equal((dts.match(new RegExp('readonly ' + name + ': typeof ' + name + ';', 'g')) || []).length, 2, name + ' on app and on Vf');
  }
});

test('the declaration file has the metadata types and the registry statics', () => {
  for (const name of ['VClassMeta', 'VPropSpec', 'VMethodSpec', 'VEventSpec', 'VHookSpec', 'VRegionSpec', 'VClassWithMeta']) {
    assert.match(dts, new RegExp('export interface ' + name + '\\b'), name);
  }
  for (const member of ['static register', 'static get', 'static list', 'static create', 'static extend']) {
    assert.ok(dts.indexOf(member) >= 0, member);
  }
});

test('the types of the declaration file list the same values as the code', async () => {
  const { PROP_TYPES, EDITORS, HOOK_KINDS } = await import('../src/_internal/meta.js');
  const union = (name) => new RegExp('export type ' + name + ' = ([^;]+);').exec(dts)[1].split('|').map((s) => s.trim().replace(/'/g, ''));
  assert.deepEqual(union('VPropType'), PROP_TYPES);
  assert.deepEqual(union('VPropEditor'), EDITORS);
  assert.deepEqual(union('VHookKind'), HOOK_KINDS);
});
