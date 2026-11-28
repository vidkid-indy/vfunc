// SPDX-License-Identifier: Apache-2.0
// Smoke tests of the built layer 3 files in layer3/dist (run `npm run build` first; dist is committed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { Window } from 'happy-dom';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const app3 = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const catalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url), 'utf8'));
const file = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const NAMES = catalog.components.filter((c) => (c.file || 'core') === 'core').map((c) => c.name);
const DATA_NAMES = catalog.components.filter((c) => c.file === 'data').map((c) => c.name);

/** Runs <script> files in a fresh page; returns its window and the console calls. */
function loadScripts(paths) {
  const page = new Window({ url: 'https://example.test/' });
  const logs = { warn: [], error: [] };
  const sandbox = {
    window: page, self: page, document: page.document, navigator: page.navigator, setTimeout: setTimeout,
    console: { warn: (...a) => logs.warn.push(a.join(' ')), error: (...a) => logs.error.push(a.join(' ')), log: () => {} }
  };
  for (const path of paths) runInNewContext(file(path), sandbox, { filename: path });
  return { vf: page.vf, page: page, logs: logs };
}

const L1 = 'layer1/dist/';
const L2 = 'layer2/dist/';
const L3 = 'layer3/dist/';
const SCRIPTS = [
  ['vfunc.js', 'vfunc-ui.js', 'vfunc-class.js'],
  ['vfunc.min.js', 'vfunc-ui.min.js', 'vfunc-class.min.js'],
  ['vfunc.legacy.min.js', 'vfunc-ui.legacy.min.js', 'vfunc-class.legacy.min.js']
];

test('layer 3 files carry the vfunc-class version in their banner; vfunc-full also names the vfunc inside (D-055)', () => {
  for (const name of ['vfunc-class.js', 'vfunc-class.min.js', 'vfunc-class.esm.js', 'vfunc-class.esm.min.js', 'vfunc-class.legacy.min.js',
    'vfunc-class-data.js', 'vfunc-class-data.min.js', 'vfunc-class-data.esm.js', 'vfunc-class-data.esm.min.js', 'vfunc-class-data.legacy.min.js',
    'vfunc-class-thirdparty.js', 'vfunc-class-thirdparty.min.js', 'vfunc-class-thirdparty.esm.js', 'vfunc-class-thirdparty.esm.min.js',
    'vfunc-class-auth.js', 'vfunc-class-auth.min.js', 'vfunc-class-auth.esm.js', 'vfunc-class-auth.esm.min.js', 'vfunc-class-auth.legacy.min.js',
    'vfunc-class.locale.ko.js', 'vfunc-class.locale.ko.esm.js', 'vfunc-class.locale.ko.esm.min.js',
    'vfunc-full.js', 'vfunc-full.min.js', 'vfunc-full.legacy.min.js', 'vfunc-class.css', 'vfunc-class.legacy.css']) {
    const inside = name.indexOf('vfunc-full') === 0 ? ', with vfunc v' + pkg.version : '';
    assert.ok(file(L3 + name).startsWith('/*! vfunc-class (vfunc.js layer 3) v' + app3.version + inside + ' | Apache-2.0'), name);
  }
});

test('vfunc-class.js joins the window.vf that vfunc.js and vfunc-ui.js made, without errors or warnings', () => {
  for (const [engine, ui, app] of SCRIPTS) {
    const { vf, logs } = loadScripts([L1 + engine, L2 + ui, L3 + app]);
    for (const name of NAMES) assert.equal(typeof vf[name], 'function', app + ' ' + name);
    assert.equal(vf.VClass.get('VButton'), vf.VButton, app);
    assert.equal(vf.version, pkg.version, app);
    assert.equal(vf.VClass.version, app3.version, app);
    assert.deepEqual(logs.warn.concat(logs.error), [], app);
  }
});

test('the classes work in the built files: a button, a rating, a box with children, a container', async () => {
  for (const [engine, ui, app] of SCRIPTS) {
    const { vf, page } = loadScripts([L1 + engine, L2 + ui, L3 + app]);
    const doc = page.document;
    const button = new vf.VButton({ label: 'Go' });
    let clicks = 0;
    button.on('click', () => { clicks++; });
    doc.body.appendChild(button.$node);
    button.$node.querySelector('button').dispatchEvent(new page.MouseEvent('click', { bubbles: true }));
    assert.equal(clicks, 1, app);
    const box = new vf.VHBox({ gap: 'sm' });
    box.add(new vf.VRating({ value: 2 }));
    box.add(button);
    await box.mount(doc.body);
    assert.equal(box.$node.getAttribute('data-direction'), 'row', app);
    assert.equal(box.$node.querySelectorAll('input[type="radio"]').length, 5, app);
    const container = new vf.VContainer();
    const form = await container.load(vf.VFrame, { title: 'T' });
    assert.equal(form.$node.querySelector('.v-frame__title').textContent, 'T', app);
    box.destroy();
    container.destroy();
  }
});

test('a <script> file without the files before it stops with a clear error', () => {
  for (const [, , app] of SCRIPTS) {
    assert.throws(() => loadScripts([L3 + app]), /\[vfunc-class\] load vfunc\.js before this file/, app);
  }
  for (const [engine, , app] of SCRIPTS) {
    assert.throws(() => loadScripts([L1 + engine, L3 + app]), /\[vfunc-class\] load vfunc-ui\.js before this file/, app);
  }
});

const DATA_SCRIPTS = [
  ['vfunc.js', 'vfunc-ui.js', 'vfunc-ui-data.js', 'vfunc-class.js', 'vfunc-class-data.js'],
  ['vfunc.min.js', 'vfunc-ui.min.js', 'vfunc-ui-data.min.js', 'vfunc-class.min.js', 'vfunc-class-data.min.js'],
  ['vfunc.legacy.min.js', 'vfunc-ui.legacy.min.js', 'vfunc-ui-data.legacy.min.js', 'vfunc-class.legacy.min.js', 'vfunc-class-data.legacy.min.js']
];

test('vfunc-class-data.js adds VGrid and VChart after the files before it, and says what is missing', async () => {
  for (const [engine, ui, uiData, app, appData] of DATA_SCRIPTS) {
    const { vf, page, logs } = loadScripts([L1 + engine, L2 + ui, L2 + uiData, L3 + app, L3 + appData]);
    for (const name of DATA_NAMES) assert.equal(typeof vf[name], 'function', appData + ' ' + name);
    assert.equal(vf.VClass.get('VGrid'), vf.VGrid, appData);
    const grid = new vf.VGrid({ columns: [{ key: 'n', label: 'N' }], data: [{ id: 'a', n: 'x' }] });
    page.document.body.appendChild(grid.$node);
    await grid.ready;
    assert.ok(grid.$node.querySelector('table'), appData + ' draws a table');
    grid.destroy();
    assert.deepEqual(logs.warn.concat(logs.error), [], appData);
    assert.throws(() => loadScripts([L1 + engine, L2 + ui, L3 + app, L3 + appData]), /\[vfunc-class-data\] load vfunc-ui-data\.js before this file/, appData);
    assert.throws(() => loadScripts([L1 + engine, L2 + ui, L2 + uiData, L3 + appData]), /\[vfunc-class-data\] load vfunc-class\.js before this file/, appData);
    assert.throws(() => loadScripts([L3 + appData]), /\[vfunc-class-data\] load vfunc\.js before this file/, appData);
  }
});

const THIRD_NAMES = catalog.components.filter((c) => c.file === 'thirdparty').map((c) => c.name);
const THIRD_SCRIPTS = [
  ['vfunc.js', 'vfunc-ui.js', 'vfunc-class.js', 'vfunc-class-thirdparty.js'],
  ['vfunc.min.js', 'vfunc-ui.min.js', 'vfunc-class.min.js', 'vfunc-class-thirdparty.min.js']
];

test('vfunc-class-thirdparty.js adds its classes after vfunc-class.js, needs no data file and says what is missing', async () => {
  for (const [engine, ui, app, third] of THIRD_SCRIPTS) {
    const { vf, logs } = loadScripts([L1 + engine, L2 + ui, L3 + app, L3 + third]);
    for (const name of THIRD_NAMES) assert.equal(typeof vf[name], 'function', third + ' ' + name);
    assert.equal(vf.VClass.get('VEditorSun'), vf.VEditorSun, third);
    assert.deepEqual(logs.warn.concat(logs.error), [], third);
    // The adapter of layer 2 is not loaded: making the control says what to load.
    const editor = new vf.VEditorSun({ value: '<p>x</p>' });
    await assert.rejects(editor.ready, /\[vfunc-class-thirdparty\] VEditorSun needs vfEditorSun/, third);
    assert.throws(() => loadScripts([L1 + engine, L2 + ui, L3 + third]), /\[vfunc-class-thirdparty\] load vfunc-class\.js before this file/, third);
    assert.throws(() => loadScripts([L3 + third]), /\[vfunc-class-thirdparty\] load vfunc\.js before this file/, third);
  }
});

test('the core and data files do not carry the third-party classes', () => {
  for (const name of ['vfunc-class.min.js', 'vfunc-class-data.min.js', 'vfunc-full.min.js']) assert.doesNotMatch(file(L3 + name), /VGridAg|VEditorSun|VExcelSheetjs/, name);
  assert.doesNotMatch(file(L3 + 'vfunc-class-thirdparty.min.js'), /VInput|VButton"|"VTabs"|VGrid"/);
});

test('the core files do not carry the data classes and the data files not the core', () => {
  for (const name of ['vfunc-class.min.js', 'vfunc-full.min.js']) assert.doesNotMatch(file(L3 + name), /"VGrid"|name:"VGrid"|layer2:"vfGrid"/, name);
  assert.doesNotMatch(file(L3 + 'vfunc-class-data.min.js'), /VInput|VButton|"VTabs"/);
});

test('vfunc-full files hold the three layers in one <script>', () => {
  for (const name of ['vfunc-full.js', 'vfunc-full.min.js', 'vfunc-full.legacy.min.js']) {
    const { vf, logs } = loadScripts([L3 + name]);
    assert.equal(typeof vf.vfunc, 'function', name);
    assert.equal(typeof vf.vsButton, 'function', name);
    for (const n of NAMES) assert.equal(typeof vf[n], 'function', name + ' ' + n);
    assert.deepEqual(logs.warn.concat(logs.error), [], name);
  }
});

test('the Korean messages file adds the ko bundle after vfunc-class.js', async () => {
  for (const [engine, ui, app] of SCRIPTS) {
    const { vf, page, logs } = loadScripts([L1 + engine, L2 + ui, L3 + app, L3 + 'vfunc-class.locale.ko.js']);
    await vf.i18n.set('ko');
    assert.equal(vf.t('layoutForm.search'), '검색', app);
    const form = new vf.VSearchBodyForm();
    await form.ready;
    assert.deepEqual(Array.from(form.$node.querySelectorAll('button')).map((b) => b.textContent.trim()), ['검색', '초기화'], app);
    assert.deepEqual(logs.warn.concat(logs.error), [], app);
    form.destroy();
    void page;
  }
  assert.throws(() => loadScripts([L3 + 'vfunc-class.locale.ko.js']), /load vfunc\.js before this file/);
});

test('the ES module files import the files next to them', () => {
  assert.match(file(L3 + 'vfunc-class.esm.js'), /from "\.\.\/\.\.\/layer1\/dist\/vfunc\.esm\.js"/);
  assert.match(file(L3 + 'vfunc-class.esm.js'), /import "\.\.\/\.\.\/layer2\/dist\/vfunc-ui\.esm\.js"/);
  assert.match(file(L3 + 'vfunc-class.esm.min.js'), /\.\.\/\.\.\/layer2\/dist\/vfunc-ui\.esm\.min\.js/);
  assert.match(file(L3 + 'vfunc-class-data.esm.js'), /"\.\/vfunc-class\.esm\.js"/);
  assert.match(file(L3 + 'vfunc-class-data.esm.js'), /"\.\.\/\.\.\/layer2\/dist\/vfunc-ui-data\.esm\.js"/);
  assert.match(file(L3 + 'vfunc-class-data.esm.min.js'), /vfunc-class\.esm\.min\.js/);
});

test('minified files carry no development messages and the legacy files are one IIFE', () => {
  for (const name of ['vfunc-class.min.js', 'vfunc-class.esm.min.js', 'vfunc-class.legacy.min.js', 'vfunc-class-data.min.js', 'vfunc-class-data.legacy.min.js', 'vfunc-full.min.js', 'vfunc-full.legacy.min.js']) {
    const text = file(L3 + name);
    assert.doesNotMatch(text, /metadata: |delegates\(\) (?:maps|key)|is not in meta\.|is sealed \(D-049\)|put this\.slot/, name);
  }
  for (const name of ['vfunc-class.legacy.min.js', 'vfunc-class-data.legacy.min.js', 'vfunc-full.legacy.min.js']) {
    const body = file(L3 + name).replace(/^\/\*![\s\S]*?\*\//, '').replace(/^\s+/, '');
    assert.match(body, /^(\(function\s*\(|!function\s*\()/, name);
  }
});
