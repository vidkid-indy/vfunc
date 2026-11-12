// SPDX-License-Identifier: Apache-2.0
// The metadata format a form editor reads (D-049 9): what counts as well formed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freezeMeta, PROP_TYPES, EDITORS, HOOK_KINDS } from '../src/_internal/meta.js';
import { checkMeta } from '../src/_internal/meta-check.js';

const valid = () => ({
  name: 'VDatePicker', extends: 'VControl', category: 'input', layer2: 'vfDatePicker', value: true,
  props: {
    value: { type: 'string', editor: 'date', default: '' },
    disabled: { type: 'boolean', editor: 'boolean', default: false },
    size: { type: 'enum', editor: 'select', options: ['sm', 'md', 'lg'], default: 'md' }
  },
  methods: [{ name: 'open', signature: 'open(): void' }, { name: 'close' }],
  events: [{ name: 'change', data: '{ value: string }' }],
  hooks: [{ name: 'refreshControls', kind: 'data' }],
  regions: []
});

test('the example of the plan (section 6) is well formed', () => {
  assert.deepEqual(checkMeta(valid()), []);
});

test('only a name is required; every other part may be missing', () => {
  assert.deepEqual(checkMeta({ name: 'VBox' }), []);
  assert.deepEqual(checkMeta({ name: 'ext.OrderForm', extends: 'VLayoutForm' }), []);
  assert.deepEqual(checkMeta({ name: 'VClass', extends: null }), []);
});

test('the name must be PascalCase; ext. is the only prefix', () => {
  for (const name of ['vbox', 'V Box', 'my.Form', 'Ext.Form', '', undefined, 3]) {
    assert.ok(checkMeta({ name }).some((p) => /^name /.test(p)), String(name));
  }
  assert.ok(checkMeta({ name: 'VBox', extends: 'vclass' }).some((p) => /extends/.test(p)));
});

test('a property needs a known type; enum needs options and only enum has them', () => {
  const bad = (props) => checkMeta({ name: 'VX', props });
  assert.ok(bad({ a: { type: 'int' } }).some((p) => /props\.a\.type/.test(p)));
  assert.ok(bad({ a: { editor: 'text' } }).some((p) => /props\.a\.type/.test(p)));
  assert.ok(bad({ a: { type: 'string', editor: 'slider' } }).some((p) => /props\.a\.editor/.test(p)));
  assert.ok(bad({ a: { type: 'enum' } }).some((p) => /needs a non-empty options/.test(p)));
  assert.ok(bad({ a: { type: 'enum', options: [] } }).some((p) => /needs a non-empty options/.test(p)));
  assert.ok(bad({ a: { type: 'string', options: ['x'] } }).some((p) => /only for enum/.test(p)));
  assert.ok(bad({ a: { type: 'string', editor: 'select' } }).some((p) => /must be an enum/.test(p)));
  assert.ok(bad({ Wrong: { type: 'string' } }).some((p) => /lowerCamelCase/.test(p)));
  assert.ok(bad([]).some((p) => /props must be an object/.test(p)));
});

test('methods, events, hooks and regions: names, kinds and duplicates', () => {
  const bad = (part) => checkMeta(Object.assign({ name: 'VX' }, part));
  assert.ok(bad({ methods: [{ name: 'Open' }] }).some((p) => /methods\[0\] name/.test(p)));
  assert.ok(bad({ methods: [{ name: 'open' }, { name: 'open' }] }).some((p) => /"open" twice/.test(p)));
  assert.ok(bad({ methods: [{}] }).some((p) => /needs a name/.test(p)));
  assert.ok(bad({ methods: 'open' }).some((p) => /must be a list/.test(p)));
  assert.ok(bad({ events: [{ name: 'on-change' }] }).some((p) => /events\[0\] name/.test(p)));
  assert.ok(bad({ hooks: [{ name: 'onInit', kind: 'other' }] }).some((p) => /hooks\[0\]\.kind/.test(p)));
  assert.ok(bad({ regions: [{ name: 'Body' }] }).some((p) => /regions\[0\] name/.test(p)));
  assert.ok(bad({ layer2: 'tabs' }).some((p) => /layer2/.test(p)));
  assert.ok(bad({ value: 'yes' }).some((p) => /value must be/.test(p)));
});

test('a value that is not an object is one problem', () => {
  for (const meta of [null, undefined, 'VBox', [], 3]) assert.deepEqual(checkMeta(meta), ['meta must be an object']);
});

test('the lists of types, editors and hook kinds are the ones of the plan', () => {
  assert.deepEqual(PROP_TYPES, ['string', 'number', 'boolean', 'enum', 'array', 'object', 'function']);
  assert.deepEqual(EDITORS, ['text', 'number', 'boolean', 'select', 'date', 'color', 'json', 'code']);
  assert.deepEqual(HOOK_KINDS, ['lifecycle', 'render', 'data', 'event']);
});

test('freezeMeta freezes the object and everything inside it', () => {
  const meta = freezeMeta(valid());
  assert.ok(Object.isFrozen(meta));
  assert.ok(Object.isFrozen(meta.props));
  assert.ok(Object.isFrozen(meta.props.size.options));
  assert.ok(Object.isFrozen(meta.methods[0]));
  assert.throws(() => { 'use strict'; meta.props.size.options.push('xl'); }, TypeError);
});
