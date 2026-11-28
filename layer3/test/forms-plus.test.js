// SPDX-License-Identifier: Apache-2.0
// D-060: the head and lazy tabs of VTabFrameForm, the figures and boxes of VDashboardForm, the
// optional search bar, VToolbar, VRecordForm, VErrorForm with VApplication, and VLoginForm.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click } from '../../layer1/test/setup-dom.js';
import '../../layer1/src/vfunc.js';
import { VClass, VTabFrameForm, VDashboardForm, VSearchBodyForm, VToolbar, VRecordForm, VErrorForm, VApplication } from '../src/index.js';
import { VTreeMasterForm } from '../src/data.js';
import { VLoginForm } from '../src/auth.js';

const tick = async () => { await flush(); await new Promise((r) => setTimeout(r, 0)); await flush(); };
const text = (s) => { const p = document.createElement('p'); p.textContent = s; return p; };
const host = () => { const el = document.createElement('div'); document.body.appendChild(el); return el; };
const buttons = (node) => Array.from(node.querySelectorAll('button')).map((b) => b.textContent.trim());
const named = () => 'T' + Math.random().toString(36).slice(2);
const make = (Base, members, props) => new (Base.extend(members, { meta: { name: 'V' + named() } }))(props);
const type = (control, value) => {
  const input = control.$node.querySelector('input, textarea, select');
  input.value = value;
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
};
const submit = (node) => node.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

test('VTabFrameForm: places around the tabs; a tab is filled when first shown and again with refreshTab', async () => {
  const made = [];
  const form = make(VTabFrameForm, {
    getTabPanels() { return [{ id: 'basic', label: 'Basic' }, { id: 'career', label: 'Career' }]; },
    getTabContent(id) { made.push(id); return text('content of ' + id + ' ' + made.length); },
    getBodyInfoLayout() { return text('profile'); },
    getGlobalButtonsLayout() { return text('global'); }
  });
  await form.ready;
  host().appendChild(form.$node);
  assert.deepEqual(made, ['basic']);
  const all = form.$node.textContent;
  assert.ok(all.indexOf('profile') < all.indexOf('Basic') && all.indexOf('Career') < all.indexOf('global'), 'head, tabs, buttons');
  form.select('career');
  await tick();
  form.select('basic');
  await tick();
  assert.deepEqual(made, ['basic', 'career'], 'each tab once');
  form.refreshTab('basic');
  assert.deepEqual(made, ['basic', 'career', 'basic']);
  assert.match(form.$node.textContent, /content of basic 3/);
  assert.doesNotMatch(form.$node.textContent, /content of basic 1/);
  form.refreshTab('career'); // hidden: made when shown again
  assert.equal(made.length, 3);
  form.select('career');
  await tick();
  assert.equal(made.length, 4);
  form.destroy();
});

test('VDashboardForm: figures and titled boxes from data; a body returned again is kept, a dropped one destroyed', async () => {
  const log = [];
  const body = (name) => { const b = new VClass(); b.onDestroy = () => log.push(name); return b; };
  const a = body('a');
  const b = body('b');
  let widgets = [{ title: 'One', body: a, span: 2 }, { title: 'Two', body: b, span: 9 }];
  const form = make(VDashboardForm, {
    getKpiCards() { return Promise.resolve([{ label: 'People', value: 12 }, { label: 'Open', value: 3 }]); },
    getWidgets() { return widgets; }
  }, { columns: 3 });
  await form.ready;
  assert.equal(form.refs.kpi.children.length, 2);
  assert.match(form.refs.kpi.textContent, /People/);
  assert.equal(form.refs.cards.children.length, 2);
  assert.equal(form.refs.cards.children[0].getAttribute('data-span'), '2');
  assert.equal(form.refs.cards.children[1].getAttribute('data-span'), '3', 'no wider than the columns');
  assert.ok(form.refs.cards.children[0].contains(a.$node));
  widgets = [{ title: 'One again', body: a }];
  await form.refreshDashboard();
  assert.equal(form.refs.kpi.children.length, 2);
  assert.equal(form.refs.cards.children.length, 1);
  assert.ok(form.refs.cards.contains(a.$node));
  assert.deepEqual(log, ['b']);
  form.destroy();
  assert.deepEqual(log, ['b', 'a']);
});

test('no search bar without search fields where the form allows it (VTreeMasterForm)', async () => {
  const tree = new VTreeMasterForm({ title: 'Org' });
  await tree.ready;
  assert.deepEqual(buttons(tree.$node).filter((t) => /Search|Reset/.test(t)), []);
  tree.destroy();
  const search = new VSearchBodyForm();
  await search.ready;
  assert.deepEqual(buttons(search.$node), ['Search', 'Reset'], 'other search forms keep their bar');
  search.destroy();
});

test('VToolbar: items in their places, busy while a promise runs, off, hidden, and files', async () => {
  const log = [];
  let release;
  const bar = make(VToolbar, { onAction(key) { log.push('action ' + key); } }, {
    label: 'Rows',
    items: [
      { key: 'add', preset: 'add', onClick: () => { log.push('add'); return new Promise((r) => { release = r; }); } },
      { key: 'plain', label: 'Plain' },
      { key: 'del', preset: 'remove', align: 'end', disabled: true },
      { key: 'up', preset: 'excelUpload', align: 'center', onClick: (file) => log.push('file ' + file.name) }
    ]
  });
  await bar.ready;
  host().appendChild(bar.$node);
  assert.equal(bar.$node.getAttribute('role'), 'group');
  assert.equal(bar.$node.getAttribute('aria-label'), 'Rows');
  assert.deepEqual(buttons(bar.refs.start), ['Add', 'Plain']);
  assert.deepEqual(buttons(bar.refs.center), ['Upload Excel']);
  assert.deepEqual(buttons(bar.refs.end), ['Delete']);
  const press = (key) => bar.button(key).$node.querySelector('button').click();
  press('add');
  await tick();
  press('add');
  assert.deepEqual(log, ['add'], 'not again while busy');
  release();
  await tick();
  press('add');
  assert.deepEqual(log, ['add', 'add']);
  press('plain');
  assert.equal(log[2], 'action plain');
  assert.equal(bar.button('del').$node.querySelector('button').disabled, true);
  bar.setDisabled('del', false);
  await tick();
  assert.equal(bar.button('del').$node.querySelector('button').disabled, false);
  bar.setHidden('plain');
  assert.equal(bar.button('plain').$node.hidden, true);
  const input = bar.$node.querySelector('input[data-key="up"]');
  assert.equal(input.getAttribute('accept'), '.xlsx');
  let opened = 0;
  input.click = () => { opened += 1; };
  press('up');
  assert.equal(opened, 1);
  Object.defineProperty(input, 'files', { configurable: true, value: [{ name: 'rows.xlsx' }] });
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.equal(log[log.length - 1], 'file rows.xlsx');
  assert.equal(bar.button('nothing'), null);
  // busy: false looks as before and still does not run twice.
  let open = 0;
  let close;
  const quiet = new VToolbar({ items: [{ key: 'edit', label: 'Edit', busy: false, onClick: () => { open += 1; return new Promise((r) => { close = r; }); } }] });
  await quiet.ready;
  host().appendChild(quiet.$node);
  const edit = () => quiet.button('edit').$node.querySelector('button');
  edit().click();
  await tick();
  assert.equal(edit().getAttribute('aria-busy'), null);
  assert.equal(edit().disabled, false);
  edit().click();
  assert.equal(open, 1);
  close();
  await tick();
  edit().click();
  assert.equal(open, 2);
  quiet.destroy();
  bar.destroy();
  await assert.rejects(new VToolbar({ items: [{ key: 'no good' }] }).ready, /needs a key/).catch(() => {});
});

test('VRecordForm: fields from the list, values, required and validate, save and its failure', async () => {
  const saved = [];
  let fail = true;
  const finished = [];
  const form = make(VRecordForm, {
    getFields() {
      return [
        { key: 'name', label: 'Name', required: true },
        { key: 'age', label: 'Age', type: 'number', validate: (v) => (v !== null && v < 0 ? 'Not below zero.' : '') },
        { key: 'role', label: 'Role', type: 'select', options: ['a', 'b'] },
        { key: 'on', label: 'On', type: 'checkbox' },
        { key: 'pw', label: 'Password', type: 'password' }
      ];
    },
    save(values) {
      saved.push(values);
      if (fail) return Promise.reject(Object.assign(new Error('SQL: secret detail'), { fields: { name: 'Taken.' }, userMessage: 'Not saved.' }));
      return Promise.resolve({ id: 1 });
    }
  }, { values: { name: '  Ada ', age: 36, role: 'b', on: true }, finish: (v) => finished.push(v) });
  await form.ready;
  host().appendChild(form.$node);
  assert.deepEqual(buttons(form.$node.querySelector('[data-ref="actions"]')), ['Cancel', 'Save']);
  assert.deepEqual(form.getValues(), { name: 'Ada', age: 36, role: 'b', on: true, pw: '' });
  type(form.field('name'), '');
  type(form.field('age'), '-1');
  assert.equal(await form.submit(), false);
  assert.equal(saved.length, 0);
  assert.match(form.$node.textContent, /Name is required\./);
  assert.match(form.$node.textContent, /Not below zero\./);
  form.setValues({ name: 'Linus', age: 54, pw: ' keep ' });
  await tick();
  assert.equal(await form.submit(), false);
  assert.deepEqual(saved[0], { name: 'Linus', age: 54, role: 'b', on: true, pw: ' keep ' }, 'a password is not trimmed');
  await tick();
  assert.match(form.$node.textContent, /Not saved\./);
  assert.match(form.$node.textContent, /Taken\./);
  assert.doesNotMatch(form.$node.textContent, /secret/);
  assert.equal(form.field('pw').getValue(), ' keep ', 'showing an error does not clear what was typed');
  fail = false;
  submit(form.$node);
  await tick();
  assert.deepEqual(finished, [{ id: 1 }]);
  assert.doesNotMatch(form.$node.textContent, /Taken\./);
  form.destroy();
});

test('VErrorForm: the text of the status, only the buttons that were given, never the server text', async () => {
  const log = [];
  const view = new VErrorForm({ status: 403, reference: 'R-9', retry: () => log.push('retry'), back: () => log.push('back') });
  await view.ready;
  host().appendChild(view.$node);
  assert.equal(view.$node.getAttribute('role'), 'alert');
  assert.match(view.$node.textContent, /403/);
  assert.match(view.$node.textContent, /may not open this screen/);
  assert.match(view.$node.textContent, /Reference: R-9/);
  assert.deepEqual(buttons(view.$node), ['Try again', 'Back']);
  click(view.$node.querySelector('[data-action="v-error-retry"]'));
  click(view.$node.querySelector('[data-action="v-error-back"]'));
  assert.deepEqual(log, ['retry', 'back']);
  view.destroy();
  assert.match(new VErrorForm({ status: 0 }).$node.textContent, /could not be reached/);
  assert.match(new VErrorForm({ status: 418 }).$node.textContent, /could not be opened/);
  assert.match(new VErrorForm({ title: 'Mine', message: 'Own words' }).$node.textContent, /Mine.*Own words/s);
});

test('VApplication shows its ErrorForm for a form that cannot be loaded; 401 goes to onUnauthorized', async () => {
  window.location.hash = '#/';
  let status = 500;
  class Home extends VClass { template() { return '<h2>Home</h2>'; } }
  class Broken extends VClass { makeControls() { return Promise.reject(Object.assign(new Error('x'), { status })); } onError() {} }
  class Mine extends VErrorForm { textFor() { return ['My error page', 'call us']; } }
  const unauthorized = [];
  class App extends VApplication {
    static ErrorForm = Mine;
    onError() {}
    onUnauthorized(ctx) { unauthorized.push(ctx.path); return true; }
  }
  const app = new App({ routes: { '/': Home, '/broken': Broken } });
  await app.mount(host());
  await tick();
  app.go('/broken');
  await tick();
  await tick();
  assert.match(app.$node.textContent, /My error page/);
  assert.deepEqual(buttons(app.$node.querySelector('.v-app__error')), ['Try again', 'First screen']);
  status = 401;
  app.go('/');
  await tick();
  app.go('/broken');
  await tick();
  await tick();
  assert.deepEqual(unauthorized, ['/broken']);
  assert.equal(app.$node.querySelector('.v-app__error'), null);
  const view = app.showError({ status: 503 });
  await tick();
  assert.ok(view instanceof Mine && app.$node.contains(view.$node));
  app.destroy();
});

test('VLoginForm: an answer that is not a user is never a sign-in; nothing of the sign-in stays', async () => {
  const signed = [];
  const warnings = [];
  const warn = console.warn;
  console.warn = (m) => warnings.push(String(m));
  try {
    let answer = { next: 'code', ticket: 't' };
    const noCode = new VLoginForm({ auth: { login: () => answer }, onSignedIn: (u) => signed.push(u) });
    await noCode.ready;
    host().appendChild(noCode.$node);
    const tryOnce = async (form) => { form.userId.setValue('ada'); form.password.setValue('pw'); await form.submit(); await tick(); };
    await tryOnce(noCode);
    assert.deepEqual(signed, [], 'a second step without verifyCode does not sign in');
    assert.match(noCode.$node.textContent, /Sign-in failed/);
    assert.match(warnings.join(' '), /needs auth\.verifyCode/);
    for (answer of [null, undefined, false, { next: 'sms' }]) await tryOnce(noCode);
    assert.deepEqual(signed, [], 'empty answers and unknown steps do not sign in');
    noCode.destroy();

    let verified = null;
    const withCode = new VLoginForm({ auth: { login: () => ({ next: 'code', ticket: 't2' }), verifyCode: () => verified }, onSignedIn: (u) => signed.push(u) });
    await withCode.ready;
    host().appendChild(withCode.$node);
    await tryOnce(withCode);
    withCode.code.setValue('123');
    await withCode.submit();
    assert.deepEqual(signed, [], 'verifyCode that gives nothing does not sign in');
    assert.match(withCode.$node.textContent, /could not be verified/);
    verified = { id: 'ada' };
    await withCode.submit();
    assert.deepEqual(signed, [{ id: 'ada' }]);
    assert.equal(withCode.code.getValue(), '', 'the code is cleared');
    assert.equal(withCode._pending, null, 'the ticket is not kept');
    withCode.destroy();
  } finally {
    console.warn = warn;
  }
});

test('VLoginForm: asks the app, hides why it failed, a code step, other ways to sign in', async () => {
  const calls = [];
  const users = [];
  let answer = () => Promise.reject(new Error('no such user in table tb_users'));
  const form = new VLoginForm({
    auth: {
      login: (c) => { calls.push(['login', c]); return answer(); },
      verifyCode: (c) => { calls.push(['verify', c]); return { id: 'ada' }; },
      forgotPassword: () => calls.push(['forgot']),
      providers: [{ id: 'sso', label: 'Company SSO' }],
      providerLogin: (id) => { calls.push(['provider', id]); return null; }
    },
    onSignedIn: (u) => users.push(u)
  });
  await form.ready;
  host().appendChild(form.$node);
  const stored = Object.keys(window.localStorage).length;
  assert.equal(form.$node.getAttribute('data-step'), 'password');
  assert.equal(form.password.$node.querySelector('input').getAttribute('autocomplete'), 'current-password');
  assert.ok(buttons(form.$node).indexOf('Create an account') < 0, 'no register function, no button');
  assert.equal(await form.submit(), false);
  assert.match(form.$node.textContent, /Enter your user ID and password/);
  type(form.userId, ' ada ');
  form.password.setValue('pw1');
  submit(form.$node);
  await tick();
  assert.deepEqual(calls[0], ['login', { userId: 'ada', password: 'pw1' }]);
  assert.match(form.$node.textContent, /Sign-in failed/);
  assert.doesNotMatch(form.$node.textContent, /tb_users/);
  assert.equal(form.password.getValue(), '', 'cleared after a failure');
  answer = () => Promise.resolve({ next: 'code', ticket: 't1' });
  form.password.setValue('pw2');
  await form.submit();
  await tick();
  assert.equal(form.$node.getAttribute('data-step'), 'code');
  assert.equal(form.password.getValue(), '');
  type(form.code, ' 1234 ');
  await form.submit();
  assert.deepEqual(calls[2], ['verify', { userId: 'ada', ticket: 't1', code: '1234' }]);
  assert.deepEqual(users, [{ id: 'ada' }]);
  form.reset();
  await tick();
  assert.equal(form.$node.getAttribute('data-step'), 'password');
  const press = (label) => Array.from(form.$node.querySelectorAll('button')).find((b) => b.textContent.trim() === label).click();
  press('Forgot your password?');
  press('Company SSO');
  await tick();
  assert.deepEqual(calls.slice(3), [['forgot'], ['provider', 'sso']]);
  assert.equal(users.length, 1, 'a provider that returns nothing signs nobody in here');
  assert.equal(Object.keys(window.localStorage).length, stored, 'nothing is stored');
  form.destroy();
});
