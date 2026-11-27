// SPDX-License-Identifier: Apache-2.0
// The class registry (D-049 10): a name is registered once, never replaced; editors list and create by name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, registry } from '../src/_internal/registry.js';

/** A class with static metadata, the way Phase 1 classes will have it. */
function make(meta) {
  return class {
    static meta = meta;
    constructor(props) { this.props = props; }
  };
}

test('register returns the class; get finds it by name', () => {
  const r = createRegistry();
  const A = make({ name: 'VAlpha', category: 'input' });
  assert.equal(r.register(A), A);
  assert.equal(r.get('VAlpha'), A);
  assert.equal(r.get('VNone'), undefined);
  assert.equal(r.get('toString'), undefined, 'object keys are not class names');
});

test('a registered name is never replaced', () => {
  const r = createRegistry();
  const first = r.register(make({ name: 'VAlpha' }));
  assert.throws(() => r.register(make({ name: 'VAlpha' })), /already registered/);
  assert.equal(r.get('VAlpha'), first);
});

test('register needs a class with a named static meta', () => {
  const r = createRegistry();
  assert.throws(() => r.register({ meta: { name: 'VAlpha' } }), TypeError);
  assert.throws(() => r.register(class {}), TypeError);
  assert.throws(() => r.register(make({ nameless: true })), TypeError);
  class Parent { static meta = { name: 'VParentOnly' }; }
  class Child extends Parent {}
  assert.throws(() => r.register(Child), TypeError, 'meta of the parent is not its own');
  assert.throws(() => r.register(undefined), TypeError);
});

test('register freezes the metadata', () => {
  const r = createRegistry();
  const A = r.register(make({ name: 'VAlpha', props: { a: { type: 'string' } } }));
  assert.ok(Object.isFrozen(A.meta));
  assert.ok(Object.isFrozen(A.meta.props.a));
});

test('list gives the metadata in registration order and can keep one category', () => {
  const r = createRegistry();
  r.register(make({ name: 'VOne', category: 'input' }));
  r.register(make({ name: 'VTwo', category: 'layout' }));
  r.register(make({ name: 'VThree', category: 'input' }));
  assert.deepEqual(r.list().map((m) => m.name), ['VOne', 'VTwo', 'VThree']);
  assert.deepEqual(r.list({ category: 'input' }).map((m) => m.name), ['VOne', 'VThree']);
  assert.deepEqual(r.list({ category: 'none' }), []);
  assert.deepEqual(createRegistry().list(), []);
});

test('create makes an instance by name with the given props; an unknown name throws', () => {
  const r = createRegistry();
  r.register(make({ name: 'VAlpha' }));
  const a = r.create('VAlpha', { label: 'Go' });
  assert.deepEqual(a.props, { label: 'Go' });
  assert.throws(() => r.create('VNone'), /No class is registered as "VNone"/);
});

test('malformed metadata is registered with a development warning, not refused', () => {
  const r = createRegistry();
  const warnings = [];
  const original = console.warn;
  console.warn = (message) => warnings.push(message);
  try {
    r.register(make({ name: 'VBad', props: { a: { type: 'int' } } }));
  } finally {
    console.warn = original;
  }
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /^\[vfunc-class\] VBad metadata: .*props\.a\.type/);
  assert.ok(r.get('VBad'));
});

test('each registry is separate; the package registry holds nothing until a class is defined', () => {
  const a = createRegistry();
  const b = createRegistry();
  a.register(make({ name: 'VAlpha' }));
  assert.equal(b.get('VAlpha'), undefined);
  assert.deepEqual(registry.list(), []);
});
