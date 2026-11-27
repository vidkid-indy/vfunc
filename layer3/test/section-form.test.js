// SPDX-License-Identifier: Apache-2.0
// VSectionForm (D-058): sections one under the other, each loaded on its own, a late answer ignored,
// the bodies and buttons owned by the form.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass, VSectionForm, VDescriptions, VTable, VButton } from '../src/index.js';

const text = (s) => { const p = document.createElement('p'); p.textContent = s; return p; };
const sections = (form) => Array.from(form.$node.querySelectorAll('[data-section]'));
const sectionOf = (form, id) => form.$node.querySelector('[data-section="' + id + '"]');
const tick = async () => { await flush(); await new Promise((r) => setTimeout(r, 0)); await flush(); };
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
function formOf(specs, members) {
  const Form = VSectionForm.extend(Object.assign({ getSections() { return specs.call(this); } }, members),
    { meta: { name: 'VSectionTest' + Math.random().toString(36).slice(2) } });
  const form = new Form({ title: 'Member' });
  document.body.appendChild(form.$node);
  return form;
}

test('the sections are drawn in order with a heading, the buttons and the body', async () => {
  const table = new VTable({ columns: [{ key: 'name', label: 'Name' }], data: [{ name: 'Ada' }] });
  const add = new VButton({ label: 'Add' });
  const form = formOf(() => [
    { id: 'basic', title: 'Basic <b>', body: text('about') },
    { id: 'career', title: 'Career', buttons: add, body: table },
    { id: 'secret', title: 'Secret', body: text('hidden'), visible: false }
  ]);
  await form.ready;
  await tick();
  assert.equal(form.$node.getAttribute('class'), 'v-layout-form v-section-form');
  assert.deepEqual(sections(form).map((el) => el.getAttribute('data-section')), ['basic', 'career', 'secret']);
  const career = sectionOf(form, 'career');
  assert.equal(career.tagName, 'SECTION');
  assert.equal(career.querySelector('h3').textContent, 'Career');
  assert.equal(document.getElementById(career.getAttribute('aria-labelledby')).textContent, 'Career');
  assert.equal(sectionOf(form, 'basic').querySelector('h3').textContent, 'Basic <b>', 'the title is text');
  assert.ok(career.querySelector('[data-ref="sectionButtons"]').contains(add.$node));
  assert.ok(career.querySelector('[data-ref="sectionBody"]').contains(table.$node));
  assert.equal(sectionOf(form, 'secret').hidden, true);
  form.showSection('secret');
  assert.equal(sectionOf(form, 'secret').hidden, false);
  form.showSection('career', false);
  assert.equal(career.hidden, true);
  assert.equal(form.section('career'), table);
  assert.equal(form.section('nothing'), null);
  assert.deepEqual(Object.keys(form.toJSON().regions), ['career'], 'the bodies that are classes, under their section ids');
  form.destroy();
});

test('every section loads on its own; show gets the data; ready does not wait', async () => {
  const slow = deferred();
  const view = new VDescriptions({ columns: 1, items: [] });
  const got = [];
  const form = formOf(function () {
    return [
      { id: 'basic', title: 'Basic', body: view, load: () => Promise.resolve([{ label: 'Name', value: 'Ada' }]), show: (body, items) => body.setProps({ items }) },
      { id: 'slow', title: 'Slow', body: text('wait'), load: () => slow.promise, show: (body, data) => got.push(data) }
    ];
  });
  await form.ready; // resolves although the slow section has not
  await tick();
  assert.match(view.$node.textContent, /Ada/);
  assert.equal(sectionOf(form, 'basic').hasAttribute('aria-busy'), false);
  assert.equal(sectionOf(form, 'slow').getAttribute('aria-busy'), 'true');
  assert.ok(sectionOf(form, 'slow').querySelector('.v-section-form__status'));
  slow.resolve('done');
  await tick();
  assert.deepEqual(got, ['done']);
  assert.equal(sectionOf(form, 'slow').querySelector('.v-section-form__status'), null);
  assert.equal(sectionOf(form, 'slow').textContent.indexOf('wait') >= 0, true, 'the body stays');
  form.destroy();
});

test('a late answer of an earlier load is dropped', async () => {
  const calls = [];
  const shown = [];
  const form = formOf(() => [{ id: 'a', title: 'A', body: text('a'), load: () => { const d = deferred(); calls.push(d); return d.promise; }, show: (body, v) => shown.push(v) }]);
  await form.ready;
  await tick();
  const second = form.reload('a');
  await tick();
  assert.equal(calls.length, 2);
  calls[1].resolve('new');
  await second;
  calls[0].resolve('old');
  await tick();
  assert.deepEqual(shown, ['new']);
  form.destroy();
});

test('a failure stays in its section, with a retry; onSectionError hears it', async () => {
  const errors = [];
  let fail = true;
  const body = text('body');
  const form = formOf(() => [
    { id: 'a', title: 'A', body, load: () => (fail ? Promise.reject(new Error('down')) : Promise.resolve()) },
    { id: 'b', title: 'B', body: text('fine'), load: () => { throw new Error('sync'); } }
  ], { onSectionError(id, err) { errors.push(id + ':' + err.message); } });
  await form.ready;
  await tick();
  assert.deepEqual(errors.sort(), ['a:down', 'b:sync']);
  const alert = sectionOf(form, 'a').querySelector('[role="alert"]');
  assert.ok(alert);
  fail = false;
  click(alert.querySelector('[data-action="v-section-retry"]'));
  await tick();
  assert.equal(sectionOf(form, 'a').querySelector('[role="alert"]'), null);
  assert.ok(sectionOf(form, 'b').querySelector('[role="alert"]'), 'the other section is untouched');
  await form.reload(); // never rejects
  form.destroy();
});

test('sections added and removed while running; the form destroys what is in them', async () => {
  const log = [];
  const body = new VClass();
  body.onDestroy = () => log.push('body');
  const form = formOf(() => [{ id: 'a', title: 'A', body }]);
  await form.ready;
  let loads = 0;
  form.addSection({ id: 'b', title: 'B', body: text('b'), load: () => { loads += 1; } });
  await tick();
  assert.equal(loads, 1, 'added after the first load: loaded at once');
  assert.deepEqual(sections(form).map((el) => el.getAttribute('data-section')), ['a', 'b']);
  assert.throws(() => form.addSection({ id: 'a' }), /already used/);
  assert.throws(() => form.addSection({ id: 'footer' }), /already used/);
  assert.throws(() => form.addSection({ id: 'has space' }), /needs an id/);
  assert.throws(() => form.addSection({}), /needs an id/);
  assert.equal(form.removeSection('a'), true);
  assert.deepEqual(log, ['body']);
  assert.equal(form.removeSection('a'), false);
  assert.deepEqual(sections(form).map((el) => el.getAttribute('data-section')), ['b']);
  form.destroy();
  assert.equal(document.body.contains(form.$node), false);
});

test('answers after destroy do nothing; a form without sections is fine and quiet', async () => {
  const problems = [];
  const warn = console.warn;
  const error = console.error;
  console.warn = console.error = (...args) => { problems.push(args.join(' ')); };
  const late = deferred();
  const shown = [];
  const form = formOf(() => [{ id: 'a', title: 'A', body: text('a'), load: () => late.promise, show: () => shown.push(1) }]);
  await form.ready;
  await tick();
  form.destroy();
  late.resolve('x');
  await tick();
  assert.deepEqual(shown, []);
  const empty = new VSectionForm({ title: 'Nothing' });
  await empty.ready;
  await empty.reload();
  assert.equal(sections(empty).length, 0);
  empty.destroy();
  console.warn = warn;
  console.error = error;
  assert.deepEqual(problems, []);
});

test('the busy and failed texts follow the locale', async () => {
  const form = formOf(() => [{ id: 'a', title: 'A', body: text('a'), load: () => Promise.reject(new Error('x')) }], { onSectionError() {} });
  await form.ready;
  await tick();
  assert.match(sectionOf(form, 'a').textContent, /This section could not be loaded\./);
  assert.match(sectionOf(form, 'a').textContent, /Try again/);
  assert.equal(typeof vf.t('sectionForm.loading'), 'string');
  form.destroy();
});
