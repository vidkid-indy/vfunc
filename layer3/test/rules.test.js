// SPDX-License-Identifier: Apache-2.0
// Static checks of the layer 3 sources (rules 16, 19, 20, 21; D-049).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAYER3 = fileURLToPath(new URL('..', import.meta.url));

function files(dir, ext) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...files(full, ext));
    else if (name.endsWith(ext)) out.push(full);
  }
  return out;
}

const js = files(join(LAYER3, 'src'), '.js').map((path) => ({
  path: relative(LAYER3, path).split('\\').join('/'),
  // Comments are not code: drop them before looking for patterns.
  code: readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}));
const css = files(join(LAYER3, 'css'), '.css').map((path) => ({
  path: relative(LAYER3, path).split('\\').join('/'),
  code: readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
}));

function offenders(list, pattern) {
  return list.filter((f) => pattern.test(f.code)).map((f) => f.path);
}

test('only _internal/vf.js imports layer 1, and layer 3 never touches internal engine members (rule 16)', () => {
  const importsLayer1 = js.filter((f) => /from\s+['"][^'"]*layer1\//.test(f.code)).map((f) => f.path).sort();
  assert.deepEqual(importsLayer1, ['src/_internal/vf.js']);
  assert.deepEqual(offenders(js, /\bvf\._|\$node\._|\.\s*_(?:cfg|hook|listeners|mounted|destroyed|adopted|accessors)\b/), []);
});

test('layer 3 imports layer 2 only through _internal/ui.js and ui-data.js (rule 16)', () => {
  const importsLayer2 = js.filter((f) => /(?:from\s+|import\s+)['"][^'"]*layer2\//.test(f.code)).map((f) => f.path).sort();
  assert.deepEqual(importsLayer2, ['src/_internal/ui-data.js', 'src/_internal/ui.js']);
});

test('layer 3 calls layer 2 as vf.vsX / vf.vfX through ui, never by importing its modules', () => {
  assert.deepEqual(offenders(js.filter((f) => !/_internal\/ui(-data)?\.js$/.test(f.path)), /layer2\//), []);
});

test('no syntax that has no polyfill for the legacy file (rule 19)', () => {
  assert.deepEqual(offenders(js, /\basync\s+(?:function|\(|[A-Za-z_$])|\bawait\s/), [], 'async/await');
  assert.deepEqual(offenders(js, /\bAbortController\b|\bProxy\b|\bWeakRef\b|\(\?<[=!]/), []);
  assert.deepEqual(offenders(js, /\{\s*\.\.\.|,\s*\.\.\.\w|\(\s*\.\.\.\w|\[\s*\.\.\.\w/), [], 'spread');
  assert.deepEqual(offenders(js, /\bObject\.(?:assign|entries|values|fromEntries)\b|\bArray\.from\b|\.includes\(|\.startsWith\(|\.endsWith\(|\.padStart\(/), []);
});

test('constructor functions, not the class keyword: the legacy build puts class helpers outside its IIFE (rule 19)', () => {
  assert.deepEqual(offenders(js, /^\s*(?:export\s+(?:default\s+)?)?class\s+[A-Za-z_$][\w$]*(?:\s+extends\s+[\w$.]+)?\s*\{|\bsuper\s*[.(]/m), []);
});

test('no way around the safe markup rules, no eval, no stored login (rule 20)', () => {
  assert.deepEqual(offenders(js, /\beval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"`]/), []);
  assert.deepEqual(offenders(js, /\blocalStorage\b|\bsessionStorage\b|document\.cookie/), []);
  assert.deepEqual(offenders(js, /\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write/), []);
});

test('no class selectors for behaviour: hooks are data-action, data-ref and id (rule 21)', () => {
  assert.deepEqual(offenders(js, /selector\s*:\s*['"`]\s*\./), []);
  assert.deepEqual(offenders(js, /querySelector(All)?\(\s*['"`]\s*\./), []);
  assert.deepEqual(offenders(js, /closest\(\s*['"`]\s*\./), []);
});

test('no design values in JS: colors, px sizes, inline styles (rule 21)', () => {
  assert.deepEqual(offenders(js, /#[0-9a-fA-F]{3,8}\b(?![\w-])|\brgba?\(|\bhsla?\(/), [], 'colors');
  assert.deepEqual(offenders(js, /\b\d+(?:\.\d+)?px\b/), [], 'px sizes');
  assert.deepEqual(offenders(js, /\.style\.\w+\s*=|setStyle\(|\bstyle\s*=\s*['"`]/), [], 'inline styles');
});

test('CSS uses tokens only and logical properties (rule 21, RTL)', () => {
  assert.deepEqual(offenders(css, /#[0-9a-fA-F]{3,8}\b(?![\w-])|\brgba?\(|\bhsla?\(/), [], 'colors');
  assert.deepEqual(offenders(css, /(?:^|[;{\s])(?:margin|padding)-(?:left|right)\s*:|(?:^|[;{\s])(?:left|right)\s*:|text-align\s*:\s*(?:left|right)\b/m), [], 'physical directions');
});

test('every source file carries the license header', () => {
  const all = files(join(LAYER3, 'src'), '.js');
  for (const path of all) {
    assert.match(readFileSync(path, 'utf8'), /^\/\/ SPDX-License-Identifier: Apache-2\.0/, relative(LAYER3, path));
  }
});
