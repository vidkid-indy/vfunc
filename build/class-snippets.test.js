// SPDX-License-Identifier: Apache-2.0
//
// The code snippets of the vfunc-class page of the website (site/products/vfunc-class/snippets/<Class>.js, D-061):
// each one is run here against the layer 3 sources in a DOM (happy-dom), with a fetch that answers from a table,
// so that what the page shows a reader is code that works, not code that only looks right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { flush, click } from '../layer1/test/setup-dom.js';
import vf from '../layer1/src/vfunc.js';
import * as app from '../layer3/src/index.js';
import * as data from '../layer3/src/data.js';
import * as auth from '../layer3/src/auth.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SNIPPETS = 'site/products/vfunc-class/snippets/';
const vfx = Object.assign({}, vf, app, data, auth);
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const tick = async () => { for (let i = 0; i < 4; i++) { await flush(); await new Promise((r) => setTimeout(r, 0)); } };

/** Runs a snippet with the layer 3 classes as `vf` and a fetch that answers from `routes` (path → JSON or a function of the URL). */
async function run(name, routes) {
  document.body.innerHTML = '<div id="app"></div>';
  const calls = [];
  const location = { hash: '' };
  const fetchStub = (url) => {
    calls.push(url);
    const answer = routes && routes[url.split('?')[0]];
    return Promise.resolve({ ok: true, json: () => Promise.resolve(typeof answer === 'function' ? answer(url) : answer) });
  };
  const errors = [];
  // A snippet may end in an await that waits for the user (the record form in a modal): do not wait for it.
  new AsyncFunction('vf', 'fetch', 'location', readFileSync(ROOT + SNIPPETS + name + '.js', 'utf8'))(vfx, fetchStub, location).catch((error) => errors.push(error));
  await tick();
  assert.deepEqual(errors, [], name + ' threw');
  return { calls, location, app: document.getElementById('app') };
}

const rows = (el) => Array.from(el.querySelectorAll('[data-action="row"]'));

test('every template tab of the page has its snippet file, and every snippet file is used', () => {
  const files = readdirSync(ROOT + SNIPPETS).map((f) => f.replace(/\.js$/, '')).sort();
  const page = JSON.parse(readFileSync(ROOT + 'site/products/vfunc-class/ko.json', 'utf8'));
  const tabs = page.sections.find((s) => s.type === 'templates').tabs.map((t) => t.class).sort();
  assert.deepEqual(files, tabs);
});

test('VSearchGridForm: the grid loads, and the search reads the box', async () => {
  const { calls, app: root } = await run('VSearchGridForm', { '/api/customers': [{ name: 'Ada', city: 'London' }, { name: 'Linus', city: 'Helsinki' }] });
  assert.deepEqual(calls, ['/api/customers?q=']);
  assert.equal(rows(root).length, 2);
  assert.match(root.textContent, /Customers/);
  assert.match(root.textContent, /Helsinki/);
  const box = root.querySelector('input');
  assert.ok(box, 'the search field');
  box.value = 'Ada';
  box.dispatchEvent(new window.Event('input', { bubbles: true }));
  box.dispatchEvent(new window.Event('change', { bubbles: true }));
  click(root.querySelector('[data-ref="search"] button[data-variant="primary"]'));
  await tick();
  assert.deepEqual(calls, ['/api/customers?q=', '/api/customers?q=Ada'], 'the search button reads the box and loads again');
});

test('VSearchGridGridForm: choosing a master row loads the detail grid', async () => {
  const { calls, app: root } = await run('VSearchGridGridForm', { '/api/orders': [{ no: 'A1' }, { no: 'B2' }], '/api/orders/B2/lines': [{ item: 'Pen', qty: 3 }, { item: 'Ink', qty: 1 }, { item: 'Pad', qty: 2 }] });
  assert.deepEqual(calls, ['/api/orders']);
  assert.equal(rows(root).length, 2, 'the detail starts empty');
  click(rows(root)[1]);
  await tick();
  assert.deepEqual(calls, ['/api/orders', '/api/orders/B2/lines']);
  assert.equal(rows(root).length, 5);
});

test('VTreeMasterForm: the tree loads and a node changes the detail', async () => {
  const { calls, app: root } = await run('VTreeMasterForm', { '/api/menus': [{ id: 'admin', label: 'Admin', children: [{ id: 'users', label: 'Users' }] }] });
  assert.deepEqual(calls, ['/api/menus']);
  assert.equal(root.querySelectorAll('[role="treeitem"]').length, 2);
  assert.match(root.textContent, /Choose a menu/);
  click(root.querySelector('[data-action="select"][data-value="users"]'));
  await tick();
  assert.match(root.textContent, /Users/);
  assert.doesNotMatch(root.querySelector('.v-frame').textContent, /Choose a menu/);
});

test('VSectionForm: each section loads on its own and shows its data', async () => {
  const { calls, app: root } = await run('VSectionForm', { '/api/members/7': { name: 'Ada', email: 'ada@example.com' } });
  assert.deepEqual(calls, ['/api/members/7']);
  assert.deepEqual(Array.from(root.querySelectorAll('[data-section]')).map((s) => s.getAttribute('data-section')), ['basic', 'memo']);
  assert.match(root.querySelector('[data-section="basic"]').textContent, /Ada/);
  assert.match(root.querySelector('[data-section="basic"]').textContent, /ada@example\.com/);
  assert.ok(root.querySelector('[data-section="memo"] textarea'));
});

test('VTabFrameForm: the first tab is made on its own, the second when it is shown', async () => {
  const { app: root } = await run('VTabFrameForm');
  const tabs = root.querySelectorAll('[role="tab"]');
  assert.equal(tabs.length, 2);
  const panels = root.querySelectorAll('[role="tabpanel"]');
  assert.ok(panels[0].querySelector('input:not([type="password"])'));
  click(tabs[1]);
  await tick();
  assert.ok(panels[1].querySelector('input[type="password"]'));
});

test('VDashboardForm: the KPI cards and the widgets are drawn', async () => {
  const { app: root } = await run('VDashboardForm');
  assert.match(root.textContent, /Orders/);
  assert.match(root.textContent, /128/);
  assert.match(root.textContent, /Revenue/);
  assert.match(root.textContent, /Notes/);
  assert.ok(root.querySelector('textarea'));
});

test('VRecordForm: it opens in a modal with the fields, and keeps the typed value', async () => {
  const { calls } = await run('VRecordForm');
  const dialog = document.querySelector('[role="dialog"]');
  assert.ok(dialog, 'the modal is open');
  assert.match(dialog.textContent, /Edit member/);
  assert.equal(dialog.querySelectorAll('input, select').length, 3);
  assert.equal(dialog.querySelector('input').value, 'Ada');
  assert.deepEqual(calls, []);
  document.body.innerHTML = '';
});

test('VLoginForm: user id and password fields', async () => {
  const { app: root } = await run('VLoginForm');
  assert.ok(root.querySelector('input[type="password"]'));
  assert.ok(root.querySelector('input:not([type="password"])'));
});

test('VErrorForm: the message and the way home', async () => {
  const { app: root, location } = await run('VErrorForm');
  assert.match(root.textContent, /This screen does not exist\./);
  assert.match(root.textContent, /404/);
  const home = root.querySelector('[data-action="v-error-home"]');
  assert.ok(home, 'a button to the first screen');
  click(home);
  assert.equal(location.hash, '#/');
});
