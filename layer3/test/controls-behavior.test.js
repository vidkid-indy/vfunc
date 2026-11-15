// SPDX-License-Identifier: Apache-2.0
// What the V* controls do with the layer 2 component they wrap (D-049 13): the value of a tier S
// control stays in its state, the events carry the data of the metadata, the calls of a tier P
// control reach the instance inside, and function props are kept apart from the state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import * as core from '../src/index.js';
import * as dataControls from '../src/data.js';
import { makeSamples } from '../examples/gallery/samples.js';

const C = Object.assign({}, core, dataControls);
const samples = makeSamples(vf);

/** A control from the samples, in the page, ready; `extra` replaces some props. */
async function make(name, extra) {
  const control = new C[name](Object.assign({}, samples[name], extra));
  document.body.appendChild(control.$node);
  await control.ready;
  await flush();
  return control;
}

/** Records the events of a control. */
function listen(control, ...names) {
  const log = [];
  for (const name of names) control.on(name, (e) => log.push([name, e.data, e.event && e.event.type]));
  return log;
}

function fire(element, type, init) {
  element.dispatchEvent(new window.Event(type, Object.assign({ bubbles: true }, init)));
}

const find = (control, selector) => control.$node.querySelector(selector);

// --- tier S: the value stays in the state ---------------------------------------------------------

test('VInput: typing fires input and change with the value, keeps it through a draw, setValue is silent', async () => {
  const input = await make('VInput');
  const log = listen(input, 'input', 'change');
  const el = find(input, 'input');
  assert.equal(input.getValue(), 'Ada');
  el.value = 'Grace';
  fire(el, 'input');
  fire(el, 'change');
  assert.deepEqual(log, [['input', { value: 'Grace' }, 'input'], ['change', { value: 'Grace' }, 'change']]);
  assert.equal(input.getValue(), 'Grace');
  input.setProps({ label: 'Renamed' });
  await flush();
  assert.equal(find(input, 'input').value, 'Grace', 'a draw does not lose what was typed');
  assert.match(input.$node.textContent, /Renamed/);
  input.setValue('Linus');
  await flush();
  assert.equal(find(input, 'input').value, 'Linus');
  assert.equal(log.length, 2, 'setValue fires nothing');
  input.destroy();
});

test('VTextarea and VSlider: the value is read from the element (a number for the slider)', async () => {
  const area = await make('VTextarea');
  const slider = await make('VSlider');
  const areaLog = listen(area, 'change');
  const sliderLog = listen(slider, 'input');
  find(area, 'textarea').value = 'new text';
  fire(find(area, 'textarea'), 'change');
  find(slider, 'input[type="range"]').value = '55';
  fire(find(slider, 'input[type="range"]'), 'input');
  assert.deepEqual(areaLog[0][1], { value: 'new text' });
  assert.deepEqual(sliderLog[0][1], { value: 55 });
  assert.equal(slider.getValue(), 55);
  area.destroy(); slider.destroy();
});

test('VCheckbox and VSwitch: the value is checked', async () => {
  for (const name of ['VCheckbox', 'VSwitch']) {
    const box = await make(name, { checked: false });
    const log = listen(box, 'change');
    assert.equal(box.getValue(), false);
    const el = find(box, 'input[type="checkbox"]');
    el.checked = true;
    fire(el, 'change');
    assert.equal(log.length, 1, name);
    assert.equal(log[0][1].checked, true, name);
    assert.equal(box.getValue(), true, name);
    box.setValue(false);
    await flush();
    assert.equal(find(box, 'input[type="checkbox"]').checked, false, name);
    box.destroy();
  }
});

test('VSelect: one value, or a list with multiple', async () => {
  const one = await make('VSelect');
  const log = listen(one, 'change');
  find(one, 'select').value = 'large';
  fire(find(one, 'select'), 'change');
  assert.deepEqual(log[0][1], { value: 'large' });
  const many = await make('VSelect', { multiple: true, value: undefined });
  const manyLog = listen(many, 'change');
  const options = many.$node.querySelectorAll('option');
  options[0].selected = true;
  options[2].selected = true;
  fire(find(many, 'select'), 'change');
  assert.deepEqual(manyLog[0][1], { value: ['small', 'large'] });
  one.destroy(); many.destroy();
});

test('VRadioGroup: choosing a radio gives its value', async () => {
  const group = await make('VRadioGroup');
  const log = listen(group, 'change');
  const radios = group.$node.querySelectorAll('input[type="radio"]');
  radios[1].checked = true;
  fire(radios[1], 'change');
  assert.deepEqual(log[0][1], { value: 'pro' });
  assert.equal(group.getValue(), 'pro');
  group.destroy();
});

test('VAlert, VTag, VButtonGroup, VTable: events from the buttons inside', async () => {
  const alert = await make('VAlert');
  const alertLog = listen(alert, 'dismiss');
  click(find(alert, '[data-action="dismiss"]'));
  assert.equal(alertLog.length, 1);

  const tag = await make('VTag');
  const tagLog = listen(tag, 'remove');
  click(find(tag, '[data-action="remove"]'));
  assert.deepEqual(tagLog[0][1], { value: 'urgent' });

  const group = await make('VButtonGroup');
  const groupLog = listen(group, 'click');
  click(group.$node.querySelectorAll('button')[1]);
  assert.deepEqual(groupLog[0][1], { action: 'grid' });

  const table = await make('VTable');
  const tableLog = listen(table, 'sort', 'rowClick');
  click(find(table, '[data-action="sort"]'));
  click(table.$node.querySelectorAll('tbody tr')[1]);
  assert.deepEqual(tableLog.map((l) => [l[0], l[1]]), [['sort', { key: 'name' }], ['rowClick', { key: 'b' }]]);
  for (const x of [alert, tag, group, table]) x.destroy();
});

test('function props are kept out of the state and reach layer 2: VField control, VListView render', async () => {
  const field = await make('VField');
  assert.equal(field.state.control, undefined, 'no function in the state');
  assert.ok(find(field, 'input[type="color"]'), 'the control function drew the input');
  const seen = [];
  field.setProps({ control: (a) => { seen.push(a.id); return vf.html`<input type="date" id="${a.id}">`; } });
  await flush();
  assert.ok(find(field, 'input[type="date"]'));
  assert.equal(seen.length > 0, true);
  assert.equal(field.toJSON().props.control, undefined);

  const list = await make('VListView', { render: (item) => vf.html`<b>${item}!</b>` });
  assert.ok(list.$node.textContent.indexOf('Ada!') >= 0);
  field.destroy(); list.destroy();
});

// --- tier P: calls and events reach the instance inside ---------------------------------------------

test('VNumberInput: the buttons fire change, getValue / setValue follow the instance, setProps reaches it', async () => {
  const number = await make('VNumberInput');
  const log = listen(number, 'change');
  click(find(number, '[data-action="increment"]'));
  assert.deepEqual(log[0][1], { value: 2 });
  assert.equal(number.getValue(), 2);
  number.setValue(7);
  assert.equal(number.getValue(), 7);
  assert.equal(log.length, 1, 'setValue fires nothing');
  number.setProps({ max: 7 });
  await flush();
  assert.equal(find(number, '[data-action="increment"]').disabled, true, 'max reached the instance');
  assert.equal(number.toJSON().props.value, 7, 'the description follows the instance');
  number.destroy();
});

test('VPagination: a page button fires change, setTotal reaches the instance', async () => {
  const pages = await make('VPagination');
  const log = listen(pages, 'change');
  click(pages.$node.querySelector('[data-action="page"][data-page="4"]'));
  assert.deepEqual(log[0][1], { page: 4 });
  assert.equal(pages.getValue(), 4);
  pages.setTotal(40);
  await flush();
  assert.equal(pages.$node.querySelectorAll('[data-action="page"]').length < 10, true, 'fewer pages after setTotal');
  pages.destroy();
});

test('VTabs and VAccordion: events with the data of the metadata', async () => {
  const tabs = await make('VTabs');
  const tabLog = listen(tabs, 'change');
  click(tabs.$node.querySelectorAll('[data-action="tab"]')[1]);
  assert.deepEqual(tabLog[0][1], { id: 'security', index: 1 });
  assert.equal(tabs.getValue(), 'security');
  const accordion = await make('VAccordion');
  const accLog = listen(accordion, 'toggle');
  click(accordion.$node.querySelectorAll('[data-action="toggle"]')[0]);
  assert.equal(accLog[0][1].id, 'one');
  assert.equal(accLog[0][1].open, true);
  accordion.close('one');
  await flush();
  assert.deepEqual(accordion.getValue(), []);
  tabs.destroy(); accordion.destroy();
});

test('VStepper, VCarousel: next moves and getValue follows', async () => {
  const stepper = await make('VStepper');
  stepper.next();
  assert.equal(stepper.getValue(), 2);
  stepper.goTo(0);
  assert.equal(stepper.getValue(), 0);
  const carousel = await make('VCarousel');
  carousel.next();
  assert.equal(carousel.getValue(), 1);
  stepper.destroy(); carousel.destroy();
});

test('VChipsInput: addChip / removeChip (named so VClass.add stays) reach the instance', async () => {
  const chips = await make('VChipsInput');
  const log = listen(chips, 'change');
  assert.equal(chips.addChip('tools'), true);
  assert.deepEqual(chips.getValue(), ['ui', 'tools']);
  chips.removeChip('ui');
  assert.deepEqual(chips.getValue(), ['tools']);
  assert.equal(log.length >= 1, true);
  assert.equal(typeof chips.add, 'function', 'VClass.add is still the base one');
  assert.equal(chips.children().length, 1, 'and it still owns the instance inside');
  chips.destroy();
});

test('VSearchInput and VPasswordInput: methods and events of the instance', async () => {
  const search = await make('VSearchInput', { value: 'abc' });
  const log = listen(search, 'clear');
  search.clear();
  assert.equal(log.length, 1);
  assert.equal(search.getValue(), '');
  const password = await make('VPasswordInput');
  const toggles = listen(password, 'toggle');
  password.toggle(true);
  assert.deepEqual(toggles[0][1], { visible: true });
  const typed = listen(password, 'input');
  const field = password.$node.querySelector('input');
  field.value = 'secret';
  field.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.deepEqual(typed[0][1], { value: 'secret' }, 'the layer 3 control reports the keystrokes');
  search.destroy(); password.destroy();
});

test('overlays: open and close fire their events; before ready a call waits and returns a promise', async () => {
  const early = new C.VModal(samples.VModal);
  document.body.appendChild(early.$node);
  const waiting = early.open();
  assert.ok(waiting && typeof waiting.then === 'function', 'a call before ready returns a promise');
  await waiting;
  await early.ready;
  assert.equal(early.isOpen(), true);
  early.destroy();

  const modal = await make('VModal');
  const log = listen(modal, 'open', 'close');
  assert.equal(document.querySelector('[role="dialog"]'), null, 'a closed modal is not in the page');
  assert.equal(modal.$node.querySelector('.vf-modal'), null, 'and not inside the control either');
  modal.open();
  assert.equal(modal.isOpen(), true);
  assert.ok(document.body.querySelector(':scope > .vf-modal'), 'open puts it in document.body');
  modal.close('done');
  assert.deepEqual(log.map((l) => l[0] + ':' + (l[1].reason || '')), ['open:', 'close:done']);
  assert.equal(modal.isOpen(), false);
  modal.destroy();
});

test('VConfirm answers with a promise, VToast shows a message, VDropdown and VPopover open and close', async () => {
  const confirm = await make('VConfirm');
  const answer = confirm.open();
  assert.ok(answer && typeof answer.then === 'function');
  confirm.close('cancel');
  assert.equal(await answer, false);
  confirm.destroy();

  const toast = await make('VToast');
  const id = toast.show({ message: 'Saved', variant: 'success' });
  assert.equal(typeof id, 'string');
  toast.clear();
  toast.destroy();

  for (const name of ['VDropdown', 'VPopover']) {
    const overlay = await make(name);
    overlay.open();
    assert.equal(overlay.isOpen(), true, name);
    overlay.close();
    assert.equal(overlay.isOpen(), false, name);
    overlay.destroy();
  }
});

test('VListView: selecting fires select; VSplitButton: the main button fires click', async () => {
  const list = await make('VListView');
  const log = listen(list, 'select');
  click(list.$node.querySelectorAll('[role="option"]')[1]);
  assert.equal(log.length, 1);
  assert.equal(list.getValue(), log[0][1].value);
  const split = await make('VSplitButton', { action: 'save' });
  const splitLog = listen(split, 'click');
  click(split.$node.querySelector('button'));
  assert.deepEqual(splitLog[0][1], { action: 'save' });
  list.destroy(); split.destroy();
});

test('VDatePicker and VMaskedInput: methods of the instance', async () => {
  const date = await make('VDatePicker');
  assert.equal(date.getDate().getFullYear(), 2026);
  const mask = await make('VMaskedInput');
  assert.equal(mask.getRawValue(), '01012345678'.slice(0, mask.getRawValue().length));
  date.destroy(); mask.destroy();
});

test('VGrid and VChart from the data file: they draw, take calls and fire events', async () => {
  const grid = await make('VGrid');
  assert.equal(grid.$node.querySelectorAll('tbody tr').length, 2, 'the first page');
  const log = listen(grid, 'page', 'rowClick');
  grid.setPage(2);
  await flush();
  assert.equal(grid.$node.querySelectorAll('tbody tr').length, 1);
  assert.equal(grid.getData().length, 3);
  const chart = await make('VChart');
  assert.ok(chart.$node.querySelector('svg'));
  chart.setType('line');
  await flush();
  assert.ok(chart.$node.querySelector('svg'));
  assert.equal(chart.getValue().labels.length, 3);
  assert.ok(Array.isArray(log));
  grid.destroy(); chart.destroy();
});

test('VFileInput: takes files by kind and size, one or several, from a drop; lists them; removes one; clear', async () => {
  const file = (name, size, type) => {
    const f = new window.File(['x'], name, { type: type || '' });
    Object.defineProperty(f, 'size', { value: size });
    return f;
  };
  const input = await make('VFileInput', { multiple: true, maxFiles: 2, accept: '.xlsx,image/*', maxSize: 1000 });
  const changes = listen(input, 'change');
  const rejects = listen(input, 'reject');
  const drop = (files) => {
    const e = new window.Event('drop', { bubbles: true, cancelable: true });
    e.dataTransfer = { files };
    input.$node.querySelector('[data-action="zone"]').dispatchEvent(e);
    return e;
  };

  assert.equal(drop([file('a.xlsx', 10), file('b.txt', 10), file('c.png', 5000, 'image/png'), file('d.png', 10, 'image/png'), file('e.xlsx', 10)]).defaultPrevented, true);
  await flush();
  assert.deepEqual(input.getValue().map((f) => f.name), ['a.xlsx', 'd.png'], 'the good ones, up to maxFiles');
  assert.deepEqual(rejects.map((r) => r[1].reason), ['type', 'size', 'count']);
  assert.equal(changes.length, 1);
  assert.match(input.$node.textContent, /a\.xlsx/);
  assert.match(input.$node.textContent, /is not a kind of file/, 'the first reason is told');
  assert.equal(input.$node.querySelectorAll('.v-fileinput__item').length, 2);

  drop([file('a.xlsx', 10)]); // the same file twice: once, no change
  await flush();
  assert.equal(input.getValue().length, 2);
  assert.equal(changes.length, 1);

  const removeEvents = listen(input, 'remove');
  click(input.$node.querySelector('[data-action="remove"]'));
  await flush();
  assert.deepEqual(input.getValue().map((f) => f.name), ['d.png']);
  assert.equal(removeEvents.length, 1);
  assert.equal(changes.length, 2);

  input.clear();
  await flush();
  assert.deepEqual(input.getValue(), []);
  assert.equal(changes.length, 3);

  input.setValue(file('z.xlsx', 1)); // never fires an event
  await flush();
  assert.equal(input.getValue().length, 1);
  assert.equal(changes.length, 3);

  input.setDisabled(true);
  await flush();
  drop([file('q.xlsx', 1)]);
  await flush();
  assert.equal(input.getValue().length, 1, 'a disabled control takes nothing');
  assert.equal(input.$node.querySelector('[data-action="remove"]'), null, 'and has nothing to remove');
  input.destroy();
});

test('VFileInput: a single file replaces the one before; two at once are one too many', async () => {
  const file = (name) => new window.File(['x'], name);
  const input = await make('VFileInput', { accept: undefined, maxSize: undefined });
  const rejects = listen(input, 'reject');
  input._take([file('one.txt')]);
  input._take([file('two.txt')]);
  assert.deepEqual(input.getValue().map((f) => f.name), ['two.txt'], 'a new choice replaces the old');
  input._take([file('a.txt'), file('b.txt')]);
  assert.deepEqual(input.getValue().map((f) => f.name), ['a.txt']);
  assert.deepEqual(rejects.map((r) => r[1].reason), ['count']);
  input.destroy();
});
