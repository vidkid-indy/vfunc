// SPDX-License-Identifier: Apache-2.0
// VClass (D-049 2, 3): the lifecycle, delegates, the root, children that are owned or borrowed, mount
// and destroy, and the statics (extend, register, get, list, create).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click, captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass } from '../src/index.js';

let seq = 0;
/** A subclass of VClass with its own, unique registered name. */
function sub(members, name) {
  const unique = name || 'VT' + (++seq);
  const C = VClass.extend(members, { meta: { name: unique } });
  return C;
}

function holder() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

test('the constructor draws at once: $node, template, props as state without functions', () => {
  const C = sub({ template: (s) => vf.html`<p data-ref="msg">${s.text}</p>` });
  const inst = new C({ text: 'Hi <b>', cb: () => {} });
  assert.equal(inst.$node.querySelector('p').textContent, 'Hi <b>', 'escaped');
  assert.equal(inst.state.text, 'Hi <b>');
  assert.equal('cb' in inst.state, false, 'functions stay out of the state');
  assert.ok(inst.refs.msg, 'refs come from the engine');
  assert.equal(inst.$node.getAttribute('data-vf-class'), inst.constructor.meta.name);
});

test('props that could reach the prototype are not copied', () => {
  const C = sub({});
  const inst = new C(JSON.parse('{"__proto__": {"x": 1}, "ok": 2, "constructor": 3}'));
  assert.equal(inst.state.ok, 2);
  assert.equal(inst.state.x, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(inst.state, 'constructor'), false);
});

test('hooks run in order: onInit, template, makeControls, makeLayout, refreshControls; then ready', async () => {
  const log = [];
  const C = sub({
    onInit() { log.push('onInit'); },
    template() { log.push('template'); return vf.html`<i></i>`; },
    makeControls() { log.push('makeControls'); },
    makeLayout() { log.push('makeLayout'); },
    refreshControls() { log.push('refreshControls'); }
  });
  const inst = new C();
  assert.deepEqual(log, ['onInit', 'template'], 'the first draw does not wait');
  const result = await inst.ready;
  assert.equal(result, inst);
  assert.deepEqual(log, ['onInit', 'template', 'makeControls', 'makeLayout', 'refreshControls']);
});

test('onInit may return state, or a promise of it that ready waits for', async () => {
  const seen = [];
  const A = sub({ onInit: () => ({ extra: 1 }), makeControls() { seen.push(this.state.extra); } });
  const a = new A({ own: 2 });
  assert.equal(a.state.extra, 1, 'used for the first draw');
  assert.equal(a.state.own, 2);
  await a.ready;
  const B = sub({
    onInit: () => new Promise((resolve) => setTimeout(() => resolve({ late: 'yes' }), 5)),
    makeControls() { seen.push(this.state.late); }
  });
  const b = new B();
  assert.equal(b.state.late, undefined);
  await b.ready;
  assert.deepEqual(seen, [1, 'yes']);
});

test('hooks that return promises are awaited one after the other', async () => {
  const log = [];
  const slow = (name) => new Promise((resolve) => setTimeout(() => { log.push(name); resolve(); }, 3));
  const C = sub({ makeControls: () => slow('a'), makeLayout: () => slow('b'), refreshControls: () => { log.push('c'); } });
  await new C().ready;
  assert.deepEqual(log, ['a', 'b', 'c']);
});

test('a hook that throws goes to onError once, ready rejects and the later hooks are skipped', async () => {
  const errors = [];
  const log = [];
  const boom = new Error('boom');
  const C = sub({
    makeControls() { throw boom; },
    makeLayout() { log.push('makeLayout'); },
    onError(err) { errors.push(err); }
  });
  const inst = new C();
  await assert.rejects(inst.ready, (err) => err === boom);
  assert.deepEqual(errors, [boom]);
  assert.deepEqual(log, []);
});

test('the default onError writes to the console and an onError that throws breaks nothing', async () => {
  const original = console.error;
  const lines = [];
  console.error = (...a) => lines.push(a.join(' '));
  try {
    const C = sub({ makeControls() { throw new Error('x'); } }, 'VBoom');
    await assert.rejects(new C().ready);
    const D = sub({ makeControls() { throw new Error('y'); }, onError() { throw new Error('inside'); } });
    await assert.rejects(new D().ready);
  } finally {
    console.error = original;
  }
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^\[vfunc-class\] VBoom:/);
});

test('delegates: "click save" is a click on [data-action="save"], a bare "click" is on the root', async () => {
  const log = [];
  const C = sub({
    template: () => vf.html`<button data-action="save"><span id="inner">Save</span></button><button data-action="other">x</button>`,
    delegates: () => ({ 'click save': 'onSave', click: 'onRoot' }),
    onSave(e) { log.push(['save', e.sender === this, e.target.getAttribute('data-action'), e.eventType]); },
    onRoot(e) { log.push(['root', e.target === this.$node]); }
  });
  const inst = new C();
  document.body.appendChild(inst.$node);
  click(inst.$node.querySelector('#inner'));
  click(inst.$node.querySelector('[data-action="other"]'));
  assert.deepEqual(log.find((l) => l[0] === 'save'), ['save', true, 'save', 'click']);
  assert.equal(log.filter((l) => l[0] === 'save').length, 1, 'other actions do not match');
  assert.equal(log.filter((l) => l[0] === 'root').length, 2, 'the root hears every click');
  inst.destroy();
});

test('delegates survive a draw; a missing method and a bad action key are reported', async () => {
  const log = [];
  const C = sub({
    template: (s) => vf.html`<button data-action="go">${s.n}</button>`,
    delegates: () => ({ 'click go': 'onGo', 'click nowhere': 'missing', 'click bad"] x': 'onGo', 'click': 'also' }),
    onGo() { log.push('go'); },
    also() { log.push('also'); }
  });
  let inst;
  const warnings = captureWarnings(() => { inst = new C({ n: 1 }); });
  assert.ok(warnings.some((w) => /bad"\] x/.test(w)), 'bad key: ' + warnings.join('|'));
  document.body.appendChild(inst.$node);
  inst.setState({ n: 2 });
  await flush();
  click(inst.$node.querySelector('button'));
  assert.deepEqual(log.sort(), ['also', 'go']);
  const more = captureWarnings(() => click(inst.$node));
  assert.equal(more.length, 0);
  inst.destroy();
});

test('rootAttrs sets attributes now and after every draw; null and false remove one', async () => {
  const C = sub({ rootAttrs: (s) => ({ class: 'x', 'data-a': s.a, 'data-on': !!s.on, onclick: 'evil()' }) });
  const inst = new C({ a: '1', on: true });
  const root = inst.$node;
  assert.equal(root.getAttribute('class'), 'x');
  assert.equal(root.getAttribute('data-a'), '1');
  assert.equal(root.getAttribute('data-on'), '');
  assert.equal(root.hasAttribute('onclick'), false, 'on* names are never set');
  inst.setState({ a: null, on: false });
  await flush();
  assert.equal(root.hasAttribute('data-a'), false);
  assert.equal(root.hasAttribute('data-on'), false);
});

test('rootAttrs: an address goes through vf.safeUrl and srcdoc is never set (rule 20)', () => {
  const C = sub({ rootTag: () => 'a', rootAttrs: (s) => ({ href: s.to, srcdoc: '<script>x()</script>', title: s.to }) });
  const bad = new C({ to: 'javascript:alert(1)' });
  assert.equal(bad.$node.getAttribute('href'), '#', 'a script address is refused');
  assert.equal(bad.$node.hasAttribute('srcdoc'), false);
  assert.equal(bad.$node.getAttribute('title'), 'javascript:alert(1)', 'only address attributes are changed');
  const good = new C({ to: 'https://example.test/a?b=1' });
  assert.equal(good.$node.getAttribute('href'), 'https://example.test/a?b=1');
});

test('a class without template keeps the DOM built by hand through a draw', async () => {
  const C = sub({ makeLayout() { this.$node.appendChild(document.createElement('hr')); } });
  const inst = new C();
  await inst.ready;
  inst.setState({ x: 1 });
  await flush();
  assert.ok(inst.$node.querySelector('hr'));
});

// --- children ---------------------------------------------------------------------------------

/** A child that records its lifecycle. */
function Child(log, name) {
  const C = sub({
    template: () => vf.html`<em>${name}</em>`,
    onMount() { log.push(name + ' mount'); },
    onDestroy() { log.push(name + ' destroy'); }
  });
  return new C();
}

const Parent = () => sub({ template() { return vf.html`<section>${this.slot('body')}</section>`; } });

test('add puts an owned child in the place; destroying the parent destroys it, before onDestroy', async () => {
  const log = [];
  const P = sub({
    template() { return vf.html`${this.slot('body')}`; },
    onDestroy() { log.push('parent destroy'); }
  });
  const parent = new P();
  const child = Child(log, 'c1');
  assert.equal(parent.add(child, 'body'), child);
  assert.ok(parent.refs.body.contains(child.$node));
  assert.deepEqual(parent.children(), [child]);
  parent.destroy();
  assert.deepEqual(log, ['c1 destroy', 'parent destroy']);
  assert.equal(child.$node.parentNode, null);
});

test('a borrowed child (keep) is only taken out; it can be mounted elsewhere with its onMount', async () => {
  const log = [];
  const parent = new (Parent())();
  const child = Child(log, 'b');
  await child.ready;
  parent.add(child, 'body', { keep: true });
  await parent.mount(holder());
  assert.deepEqual(log, ['b mount']);
  parent.destroy();
  assert.deepEqual(log, ['b mount'], 'not destroyed');
  assert.equal(child.$node.parentNode, null, 'out of the page');
  const elsewhere = holder();
  await child.mount(elsewhere);
  assert.ok(elsewhere.contains(child.$node));
  assert.deepEqual(log, ['b mount', 'b mount']);
  child.destroy();
});

test('onMount: the children added before mount get it before the parent; later ones at once', async () => {
  const log = [];
  const P = sub({
    template() { return vf.html`${this.slot('body')}`; },
    onMount() { log.push('parent mount'); }
  });
  const parent = new P();
  parent.add(Child(log, 'early'), 'body');
  assert.deepEqual(log, [], 'nothing before the parent is in the page');
  await parent.mount(holder());
  assert.deepEqual(log, ['early mount', 'parent mount']);
  parent.add(Child(log, 'late'), 'body');
  assert.deepEqual(log, ['early mount', 'parent mount', 'late mount']);
  parent.destroy();
});

test('children keep their order when the parent is mounted: instances and plain nodes mixed', async () => {
  const P = sub({ template() { return vf.html`${this.slot('body')}`; } });
  const parent = new P();
  const log = [];
  const first = Child(log, 'one');
  const second = document.createElement('hr');
  const third = Child(log, 'three');
  const fourth = document.createElement('i');
  parent.add(first, 'body');
  parent.add(second, 'body');
  parent.add(third, 'body');
  parent.add(fourth, 'body');
  await parent.mount(holder());
  assert.deepEqual(Array.from(parent.refs.body.children), [first.$node, second, third.$node, fourth]);
  parent.destroy();
});

test('a vfunc instance and a DOM node can be children; a node is never destroyed', async () => {
  const log = [];
  const P = sub({ template() { return vf.html`${this.slot('body')}`; } });
  const parent = new P();
  const inst = vf.vfunc({ render: () => vf.html`<b>v</b>`, onMount: () => log.push('mount'), onDestroy: () => log.push('destroy') });
  const node = document.createElement('i');
  parent.add(inst, 'body');
  parent.add(node, 'body');
  await parent.mount(holder());
  assert.deepEqual(log, ['mount']);
  parent.destroy();
  assert.deepEqual(log, ['mount', 'destroy']);
  assert.equal(node.parentNode, null, 'taken out, not destroyed');
});

test('a child added without a place goes into the root; an unknown place warns and does the same', () => {
  const C = sub({ template() { return vf.html`<p></p>`; } });
  const parent = new C();
  const a = document.createElement('i');
  const b = document.createElement('u');
  parent.add(a);
  const warnings = captureWarnings(() => parent.add(b, 'nowhere'));
  assert.equal(a.parentNode, parent.$node);
  assert.equal(b.parentNode, parent.$node);
  assert.ok(warnings.some((w) => /data-ref="nowhere"/.test(w)), warnings.join('|'));
  assert.throws(() => parent.add({}), TypeError);
  assert.throws(() => parent.add(null), TypeError);
});

test('remove destroys an owned child and only detaches a borrowed one', async () => {
  const log = [];
  const parent = new (Parent())();
  const owned = Child(log, 'o');
  const borrowed = Child(log, 'k');
  parent.add(owned, 'body');
  parent.add(borrowed, 'body', { keep: true });
  assert.equal(parent.remove(owned), true);
  assert.equal(parent.remove(borrowed), true);
  assert.equal(parent.remove(owned), false, 'not a child any more');
  assert.deepEqual(log, ['o destroy']);
  assert.equal(borrowed.$node.parentNode, null);
  assert.deepEqual(parent.children(), []);
});

test('the places and what is in them survive a draw', async () => {
  const parent = new (Parent())({ n: 1 });
  const child = Child([], 'stay');
  parent.add(child, 'body');
  const node = child.$node;
  parent.setState({ n: 2 });
  await flush();
  assert.ok(parent.refs.body.contains(node), 'the same node, still in the place');
  assert.equal(parent.refs.body.parentNode.tagName, 'SECTION');
});

test('add after destroy does nothing (and says so)', () => {
  const parent = new (Parent())();
  parent.destroy();
  const warnings = captureWarnings(() => parent.add(document.createElement('i'), 'body'));
  assert.equal(warnings.length, 1);
  assert.equal(parent.children().length, 0);
});

// --- mount, destroy, listen ---------------------------------------------------------------------

test('mount waits for ready and takes an element or a selector', async () => {
  const log = [];
  const C = sub({ makeControls: () => new Promise((resolve) => setTimeout(() => { log.push('controls'); resolve(); }, 5)), onMount() { log.push('mount'); } });
  const host = holder();
  host.id = 'host-' + seq;
  const inst = new C();
  const done = inst.mount('#' + host.id);
  assert.equal(inst.$node.parentNode, null, 'not before ready');
  assert.equal(await done, inst);
  assert.ok(host.contains(inst.$node));
  assert.deepEqual(log, ['controls', 'mount']);
  inst.destroy();
});

test('destroy: onDestroy while the root is still in the page, then the root is removed; twice is safe', async () => {
  const states = [];
  const C = sub({ onDestroy() { states.push(!!this.$node.parentNode); } });
  const inst = new C();
  await inst.mount(holder());
  inst.destroy();
  inst.destroy();
  assert.deepEqual(states, [true]);
  assert.equal(inst.$node.parentNode, null);
});

test('destroy during ready skips the hooks that have not run', async () => {
  const log = [];
  const C = sub({ makeControls: () => { log.push('controls'); }, makeLayout: () => { log.push('layout'); } });
  const inst = new C();
  inst.destroy();
  await inst.ready;
  assert.deepEqual(log, []);
});

test('listen adds an outside listener that destroy removes; the returned function removes it now', () => {
  const C = sub({});
  const inst = new C();
  let n = 0;
  const target = document.createElement('div');
  const off = inst.listen(target, 'ping', () => { n++; });
  inst.listen(target, 'pong', () => { n += 10; });
  const fire = (type) => target.dispatchEvent(new window.Event(type));
  fire('ping'); fire('pong');
  assert.equal(n, 11);
  off();
  off();
  fire('ping');
  assert.equal(n, 11, 'removed by the function');
  inst.destroy();
  fire('pong');
  assert.equal(n, 11, 'removed by destroy');
});

test('toJSON gives the name, the props of meta.props and the children by place', () => {
  const Item = VClass.extend({}, { meta: { name: 'VItemJ', props: { label: { type: 'string' } } } });
  const Box = VClass.extend({ template() { return vf.html`${this.slot('left')}${this.slot('right')}`; } }, { meta: { name: 'VBoxJ', props: { title: { type: 'string' } } } });
  const box = new Box({ title: 'T', secret: 1 });
  box.add(new Item({ label: 'a', other: 2 }), 'left');
  box.add(new Item({ label: 'b' }), 'right');
  box.add(document.createElement('i'), 'right');
  assert.deepEqual(box.toJSON(), {
    name: 'VBoxJ',
    props: { title: 'T' },
    regions: { left: [{ name: 'VItemJ', props: { label: 'a' }, regions: {} }], right: [{ name: 'VItemJ', props: { label: 'b' }, regions: {} }] }
  });
});

// --- statics ----------------------------------------------------------------------------------

test('extend makes a subclass with members and statics; statics are inherited but meta is not', () => {
  const A = VClass.extend({ hello() { return 'a'; } }, { meta: { name: 'VExtA' }, tag: 'static' });
  const B = A.extend({ hello() { return 'b' + A.prototype.hello.call(this); } }, { meta: { name: 'VExtB' } });
  assert.equal(A.tag, 'static');
  assert.equal(B.tag, 'static');
  assert.equal(A.meta.name, 'VExtA');
  assert.equal(B.meta.name, 'VExtB');
  assert.ok(new B() instanceof A);
  assert.ok(new B() instanceof VClass);
  assert.equal(new B().hello(), 'ba');
  const C = A.extend({});
  assert.equal(C.meta, undefined, 'no meta of its own');
  assert.equal(typeof C.register, 'function');
  assert.throws(() => VClass.register(C), TypeError, 'a class without meta of its own is refused');
});

test('extend takes its own constructor, which calls the parent', () => {
  const log = [];
  const A = VClass.extend({
    constructor: function A(props) { VClass.call(this, props); log.push('ctor'); }
  }, { meta: { name: 'VExtCtor' } });
  const a = new A({ q: 1 });
  assert.deepEqual(log, ['ctor']);
  assert.equal(a.state.q, 1);
  assert.equal(a.constructor, A);
});

test('class Foo extends VClass works, hooks and statics included', async () => {
  const log = [];
  class Foo extends VClass {
    static meta = { name: 'VNativeFoo', category: 'base' };
    template(s) { return vf.html`<p>${s.t}</p>`; }
    makeControls() { log.push('controls'); }
  }
  VClass.register(Foo);
  const foo = VClass.create('VNativeFoo', { t: 'x' });
  assert.ok(foo instanceof Foo);
  assert.equal(foo.$node.textContent, 'x');
  await foo.ready;
  assert.deepEqual(log, ['controls']);
  assert.equal(VClass.get('VNativeFoo'), Foo);
  assert.ok(VClass.list({ category: 'base' }).some((m) => m.name === 'VNativeFoo'));
  class Bar extends Foo {}
  assert.throws(() => VClass.register(Bar), TypeError, 'Bar did not say what it is');
});

test('VClass registers itself, and a name is never taken twice', () => {
  assert.equal(VClass.get('VClass'), VClass);
  assert.equal(VClass.list()[0].name, 'VClass');
  assert.throws(() => VClass.register(VClass.extend({}, { meta: { name: 'VClass' } })), /already registered/);
  assert.throws(() => VClass.create('VNoSuchClass'), /No class is registered/);
});

test('a frame and a box change their props like a control (getProp, setProp, setProps)', () => {
  const frame = new vf.VFrame({ title: 'A' });
  frame.setProps({ title: 'B' });
  assert.equal(frame.getProp('title'), 'B');
  frame.setProp('title', 'C');
  assert.equal(frame.getProp('title'), 'C');
  const box = new vf.VHBox({ gap: 'sm' });
  box.setProp('gap', 'lg');
  assert.equal(box.getProp('gap'), 'lg');
});

test('a class of the user that defines a method of the engine (add, remove, slot …) fails at once, in the production file too', () => {
  class Mine extends VClass {
    add() { return 'mine'; }
    template() { return vf.html`<p>x</p>`; }
  }
  assert.throws(() => new Mine(), /"add\(\)" is a method of the engine/);
  assert.throws(() => new Mine(), /"add\(\)" is a method of the engine/, 'every time, not only the first');
  // A class of the library defines such names itself (search of the search forms): no error.
  assert.doesNotThrow(() => { new vf.VSearchBodyForm({}); });
});
