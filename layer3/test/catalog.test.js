// SPDX-License-Identifier: Apache-2.0
// catalog.json, the exports of layer3/src/index.js and layer3/types/vfunc-app.d.ts stay 1:1 (D-049 9).
// Phase 0 holds the format and an empty class list; the checks below already cover what Phase 1 fills in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../../layer1/test/setup-dom.js';
import app, * as named from '../src/index.js';
import { checkMeta } from '../src/_internal/meta-check.js';

const catalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
const layer2 = JSON.parse(readFileSync(new URL('../../layer2/catalog.json', import.meta.url), 'utf8'));
const dts = readFileSync(new URL('../types/vfunc-app.d.ts', import.meta.url), 'utf8');

const layer2Names = layer2.components.reduce((all, c) => all.concat(c.names), []);

test('the categories are unique names and the list of classes is an array', () => {
  assert.ok(Array.isArray(catalog.categories) && catalog.categories.length > 0);
  assert.equal(new Set(catalog.categories).size, catalog.categories.length);
  assert.ok(Array.isArray(catalog.components));
});

test('every entry has a unique id and name, a known category, and metadata that is well formed', () => {
  const ids = [];
  const names = [];
  for (const c of catalog.components) {
    assert.ok(catalog.categories.indexOf(c.category) >= 0, c.id + ' category');
    assert.deepEqual(checkMeta(c.meta), [], c.id + ' meta');
    assert.equal(c.meta.name, c.name, c.id + ' meta.name');
    ids.push(c.id);
    names.push(c.name);
  }
  assert.equal(new Set(ids).size, ids.length, 'ids');
  assert.equal(new Set(names).size, names.length, 'names');
});

test('a class that wraps layer 2 names a function of the layer 2 catalog', () => {
  for (const c of catalog.components) {
    if (c.meta.layer2) assert.ok(layer2Names.indexOf(c.meta.layer2) >= 0, c.id + ' wraps ' + c.meta.layer2);
  }
});

test('every class of the catalog is exported and declared; nothing else is exported but the registry', () => {
  const exported = Object.keys(named).filter((key) => key !== 'default').sort();
  const expected = catalog.components.map((c) => c.name).concat('registry').sort();
  assert.deepEqual(exported, expected);
  assert.deepEqual(Object.keys(app).sort(), exported.filter((key) => key !== 'default'));
  for (const c of catalog.components) {
    assert.match(dts, new RegExp('export (?:declare )?class ' + c.name + '\\b'), c.name + ' is declared in vfunc-app.d.ts');
  }
});

test('the declaration file has the metadata types and the registry', () => {
  for (const name of ['VClassMeta', 'VPropSpec', 'VMethodSpec', 'VEventSpec', 'VHookSpec', 'VRegionSpec', 'VClassRegistry', 'VClassWithMeta']) {
    assert.match(dts, new RegExp('export interface ' + name + '\\b'), name);
  }
  assert.match(dts, /export declare const registry: VClassRegistry/);
});

test('the types of the declaration file list the same values as the code', async () => {
  const { PROP_TYPES, EDITORS, HOOK_KINDS } = await import('../src/_internal/meta.js');
  const union = (name) => new RegExp('export type ' + name + ' = ([^;]+);').exec(dts)[1].split('|').map((s) => s.trim().replace(/'/g, ''));
  assert.deepEqual(union('VPropType'), PROP_TYPES);
  assert.deepEqual(union('VPropEditor'), EDITORS);
  assert.deepEqual(union('VHookKind'), HOOK_KINDS);
});
