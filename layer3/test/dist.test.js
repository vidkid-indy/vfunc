// SPDX-License-Identifier: Apache-2.0
// Smoke tests of the built layer 3 files in layer3/dist (run `npm run build` first; dist is committed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { Window } from 'happy-dom';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const file = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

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

const LAYER1 = 'layer1/dist/';
const LAYER3 = 'layer3/dist/';
const SCRIPTS = [['vfunc.js', 'vfunc-app.js'], ['vfunc.min.js', 'vfunc-app.min.js'], ['vfunc.legacy.min.js', 'vfunc-app.legacy.min.js']];

test('layer 3 files carry the package version in their banner', () => {
  for (const name of ['vfunc-app.js', 'vfunc-app.min.js', 'vfunc-app.esm.js', 'vfunc-app.esm.min.js', 'vfunc-app.legacy.min.js']) {
    assert.ok(file(LAYER3 + name).startsWith('/*! vfunc-app (vfunc.js layer 3) v' + pkg.version + ' | Apache-2.0'), name);
  }
});

test('the <script> files load after vfunc.js without errors or warnings and leave window.vf as it was', () => {
  for (const [engine, app] of SCRIPTS) {
    const before = loadScripts([LAYER1 + engine]);
    const { vf, logs } = loadScripts([LAYER1 + engine, LAYER3 + app]);
    assert.equal(typeof vf.vfunc, 'function', app);
    assert.equal(vf.version, pkg.version, app);
    assert.deepEqual(Object.keys(vf).sort(), Object.keys(before.vf).sort(), app + ': Phase 0 adds nothing to vf');
    assert.deepEqual(logs.warn.concat(logs.error), [], app);
  }
});

test('a <script> file without vfunc.js stops with a clear error', () => {
  for (const app of ['vfunc-app.js', 'vfunc-app.min.js', 'vfunc-app.legacy.min.js']) {
    assert.throws(() => loadScripts([LAYER3 + app]), /\[vfunc-app\] load vfunc\.js before this file/, app);
  }
});

test('the ES module files import the engine file next to them', () => {
  assert.match(file(LAYER3 + 'vfunc-app.esm.js'), /from "\.\.\/\.\.\/layer1\/dist\/vfunc\.esm\.js"/);
  assert.match(file(LAYER3 + 'vfunc-app.esm.min.js'), /from"\.\.\/\.\.\/layer1\/dist\/vfunc\.esm\.min\.js"/);
});

test('minified files carry no development warnings and the legacy file is one IIFE', () => {
  assert.doesNotMatch(file(LAYER3 + 'vfunc-app.min.js'), /metadata: |\[vfunc-app\] [A-Za-z]+ metadata/);
  assert.doesNotMatch(file(LAYER3 + 'vfunc-app.legacy.min.js'), /metadata: /);
  const body = file(LAYER3 + 'vfunc-app.legacy.min.js').replace(/^\/\*![\s\S]*?\*\//, '').replace(/^\s+/, '');
  assert.match(body, /^(\(function\s*\(|!function\s*\()/);
});
