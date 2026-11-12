// SPDX-License-Identifier: Apache-2.0
// The layout templates (D-049 8): places, hooks that fill them, the sealed layout, the search bar,
// master-detail, the dashboard grid and the tab frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click, captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import {
  VClass, VBox, VLayoutForm, VSingleBodyForm, VSearchBodyForm, VMultiBodyForm, VDashboardForm, VTabFrameForm, VSideTab, VTab
} from '../src/index.js';
import { AREAS, kebab, hookName } from '../src/templates/VLayoutForm.js';

function host() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

const place = (form, area) => form.$node.querySelector('[data-ref="' + area + '"]');
const text = (s) => { const p = document.createElement('p'); p.textContent = s; return p; };

test('VLayoutForm draws a place for every area, in order, with the class of the place', async () => {
  const form = new VLayoutForm({ title: 'Orders' });
  await form.ready;
  assert.deepEqual(Array.from(form.$node.querySelectorAll('[data-ref]')).map((el) => el.getAttribute('data-ref')), AREAS);
  assert.ok(place(form, 'body2Info').classList.contains('v-layout-form__body2-info'));
  assert.equal(form.$node.querySelector('.v-layout-form__heading').textContent, 'Orders');
  assert.equal(form.$node.getAttribute('class'), 'v-layout-form');
  assert.equal(kebab('body2InfoButtons'), 'body2-info-buttons');
  assert.equal(hookName('bodyInfo'), 'getBodyInfoLayout');
  form.destroy();
});

test('the hooks of the places fill them; what a hook returns is owned by the form', async () => {
  const log = [];
  const Form = VLayoutForm.extend({
    makeControls() { this.grid = new VBox(); this.grid.onDestroy = () => log.push('grid destroyed'); },
    getTitleLayout() { return text('the title'); },
    getBodyLayout() { return this.grid; },
    getFooterLayout() { return text('footer'); }
  }, { meta: { name: 'VFormFill' } });
  const form = new Form();
  await form.mount(host());
  assert.equal(place(form, 'title').textContent, 'the title');
  assert.ok(place(form, 'body').contains(form.grid.$node));
  assert.equal(place(form, 'footer').textContent, 'footer');
  assert.equal(place(form, 'search').children.length, 0, 'a place without a hook stays empty');
  form.destroy();
  assert.deepEqual(log, ['grid destroyed']);
});

test('makeLayout of a layout form is sealed: overriding it is reported', () => {
  const Bad = VLayoutForm.extend({ makeLayout() {} }, { meta: { name: 'VFormBad' } });
  const warnings = captureWarnings(() => { new Bad(); });
  assert.match(warnings[0], /makeLayout\(\) of a layout form is sealed/);
  const Good = VLayoutForm.extend({}, { meta: { name: 'VFormGood' } });
  assert.deepEqual(captureWarnings(() => { new Good(); }), []);
});

test('VSingleBodyForm has only the places of its class', async () => {
  const form = new VSingleBodyForm();
  await form.ready;
  const refs = Array.from(form.$node.querySelectorAll('[data-ref]')).map((el) => el.getAttribute('data-ref'));
  assert.deepEqual(refs, ['title', 'bodyInfo', 'bodyInfoButtons', 'body', 'bodyButtons', 'globalButtons', 'footer']);
  const warnings = captureWarnings(() => form.add(text('x'), 'search'));
  assert.equal(warnings.length, 1, 'a place the class does not have');
  form.destroy();
});

test('the regions of the metadata are the places of the class', () => {
  for (const [Class, name] of [[VLayoutForm, 'VLayoutForm'], [VSingleBodyForm, 'VSingleBodyForm'], [VSearchBodyForm, 'VSearchBodyForm'],
    [VMultiBodyForm, 'VMultiBodyForm'], [VDashboardForm, 'VDashboardForm'], [VTabFrameForm, 'VTabFrameForm']]) {
    assert.deepEqual(VClass.get(name).meta.regions.map((r) => r.name), Class.areas, name);
  }
  assert.equal(VTabFrameForm.meta.regionsFrom, 'tabs');
  assert.equal(VTab.meta.regionsFrom, 'tabs');
});

test('VSearchBodyForm: a search bar with the fields, Search and Reset (messages); Search calls onSearch and shows busy', async () => {
  const log = [];
  let release;
  const Form = VSearchBodyForm.extend({
    getSearchFields() { return text('fields'); },
    onSearch() { log.push('search'); return new Promise((resolve) => { release = resolve; }); },
    onReset() { log.push('reset'); },
    refreshControls() { log.push('load'); }
  }, { meta: { name: 'VFormSearch' } });
  const form = new Form();
  await form.mount(host());
  await flush();
  assert.deepEqual(log, ['load'], 'the first load is refreshControls');
  const bar = place(form, 'search');
  assert.equal(bar.querySelector('p').textContent, 'fields');
  const buttons = bar.querySelectorAll('button');
  assert.deepEqual(Array.from(buttons).map((b) => b.textContent.trim()), ['Search', 'Reset']);
  click(buttons[0]);
  await flush();
  assert.deepEqual(log, ['load', 'search']);
  assert.equal(bar.querySelectorAll('button')[0].disabled, true, 'busy while onSearch is not done');
  release();
  await flush();
  await flush();
  assert.equal(bar.querySelectorAll('button')[0].disabled, false);
  click(bar.querySelectorAll('button')[1]);
  assert.deepEqual(log, ['load', 'search', 'reset']);
  form.destroy();
});

test('VSearchBodyForm: the default onSearch loads again; Enter in a field searches; an error goes to onError', async () => {
  const loads = [];
  const errors = [];
  const Form = VSearchBodyForm.extend({
    getSearchFields() { const input = document.createElement('input'); input.id = 'q'; return input; },
    refreshControls() { loads.push(1); if (loads.length === 3) throw new Error('load failed'); },
    onError(err) { errors.push(err.message); }
  }, { meta: { name: 'VFormSearch2' } });
  const form = new Form();
  await form.mount(host());
  await flush();
  assert.equal(loads.length, 1);
  const input = place(form, 'search').querySelector('input');
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await flush();
  assert.equal(loads.length, 2, 'Enter searched');
  await form.search();
  assert.equal(loads.length, 3);
  assert.deepEqual(errors, ['load failed']);
  form.destroy();
});

test('VMultiBodyForm: master and detail, the split, and masterSelected', async () => {
  const picked = [];
  const Form = VMultiBodyForm.extend({ onMasterSelect(item) { picked.push(item); } }, { meta: { name: 'VFormMulti' } });
  const form = new Form({ split: 'horizontal' });
  await form.mount(host());
  assert.equal(form.$node.getAttribute('data-split'), 'horizontal');
  assert.ok(form.$node.querySelector('.v-layout-form__split'), 'the two bodies share a row or a column');
  assert.equal(form.$node.querySelectorAll('.v-layout-form__section').length, 2);
  assert.ok(place(form, 'body2'));
  form.masterSelected({ id: 7 });
  assert.deepEqual(picked, [{ id: 7 }]);
  assert.deepEqual(form.master, { id: 7 });
  const stacked = new VMultiBodyForm({ split: 'diagonal' });
  assert.equal(stacked.$node.getAttribute('data-split'), 'horizontal', 'an unknown split falls back');
  assert.equal(new VMultiBodyForm({ split: 'vertical' }).$node.getAttribute('data-split'), 'vertical');
  form.destroy();
});

test('VDashboardForm: a title, a grid of cards, the number of columns', async () => {
  const board = new VDashboardForm({ title: 'Sales', columns: 4 });
  await board.ready;
  assert.equal(board.$node.getAttribute('data-columns'), '4');
  assert.deepEqual(Array.from(board.$node.querySelectorAll('[data-ref]')).map((el) => el.getAttribute('data-ref')), ['title', 'cards', 'footer']);
  const a = text('a');
  const b = text('b');
  board.add(a, 'cards');
  board.add(b, 'cards');
  assert.deepEqual(Array.from(place(board, 'cards').children), [a, b]);
  assert.equal(new VDashboardForm({ columns: 9 }).$node.hasAttribute('data-columns'), false);
  board.destroy();
});

test('VDashboardForm: getCardsLayout fills the grid', async () => {
  const Board = VDashboardForm.extend({ getCardsLayout() { return text('card'); } }, { meta: { name: 'VBoardCards' } });
  const board = new Board();
  await board.ready;
  assert.equal(place(board, 'cards').textContent, 'card');
  board.destroy();
});

test('VTabFrameForm: tabs, the places of the tabs by id, select and onTabSelect', async () => {
  const seen = [];
  const Form = VTabFrameForm.extend({
    makeControls() { this.add(text('profile body'), 'profile'); },
    onTabSelect(id, index) { seen.push([id, index]); }
  }, { meta: { name: 'VFormTabs' } });
  const form = new Form({ title: 'User', tabs: [{ id: 'profile', label: 'Profile' }, { id: 'security', label: 'Security' }] });
  await form.mount(host());
  await flush();
  const panels = form.$node.querySelectorAll('[role="tabpanel"]');
  assert.equal(panels.length, 2);
  assert.equal(panels[0].textContent, 'profile body');
  const later = text('security body');
  form.add(later, 'security');
  assert.ok(panels[1].contains(later));
  form.select('security');
  await flush();
  assert.deepEqual(seen, [['security', 1]]);
  assert.equal(panels[1].hasAttribute('hidden'), false);
  click(form.$node.querySelectorAll('[role="tab"]')[0]);
  await flush();
  assert.deepEqual(seen[1], ['profile', 0]);
  const json = form.toJSON();
  assert.deepEqual(Object.keys(json.regions), ['tabs']);
  assert.equal(json.regions.tabs[0].name, 'VTab');
  assert.equal(json.regions.tabs[0].props.active, 'profile');
  form.destroy();
});

test('VTabFrameForm: a side tab bar through static Tab', async () => {
  const Form = VTabFrameForm.extend({}, { meta: { name: 'VFormSide' }, Tab: VSideTab });
  const form = new Form({ tabs: [{ id: 'a', label: 'A' }] });
  await form.mount(host());
  await flush();
  assert.equal(form.$node.querySelector('[data-direction="row"]') !== null, true);
  assert.equal(form.$node.querySelector('[role="tablist"]').getAttribute('aria-orientation'), 'vertical');
  form.destroy();
});

test('templates also work with instances that are not VClass: a vfunc instance in a place', async () => {
  const form = new VSingleBodyForm();
  const inst = vf.vfunc({ render: () => vf.html`<b>v</b>` });
  form.add(inst, 'body');
  await form.mount(host());
  assert.ok(place(form, 'body').contains(inst.$node));
  form.destroy();
});
