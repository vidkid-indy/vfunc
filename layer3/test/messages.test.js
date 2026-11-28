// SPDX-License-Identifier: Apache-2.0
// The messages of layer 3 (rule 22): en and ko have the same keys, the classes use them, and the
// Korean bundle changes the visible text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flush } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VSearchBodyForm, VSplitter } from '../src/index.js';
import en from '../src/locales/en.js';
import ko from '../src/locales/ko.js';
import koRegistered from '../src/locale.ko.js';
import authEn from '../src/locales/auth.en.js';
import authKo from '../src/locales/auth.ko.js';

function flatKeys(table, prefix) {
  const keys = [];
  for (const key of Object.keys(table)) {
    const value = table[key];
    const path = prefix ? prefix + '.' + key : key;
    if (value && typeof value === 'object') keys.push(...flatKeys(value, path));
    else keys.push(path);
  }
  return keys.sort();
}

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
function sources(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sources(full));
    else if (name.endsWith('.js') && !/locales/.test(full)) out.push(readFileSync(full, 'utf8'));
  }
  return out;
}

test('en and ko have the same message keys', () => {
  assert.deepEqual(flatKeys(ko), flatKeys(en));
  assert.deepEqual(flatKeys(authKo), flatKeys(authEn));
  assert.equal(koRegistered, ko);
});

test('every key the classes use is in the bundles, and every key is used', () => {
  const code = sources(SRC).join('\n');
  const used = Array.from(code.matchAll(/msg\('([\w.]+)'/g)).map((m) => m[1]).sort();
  assert.deepEqual(Array.from(new Set(used)), flatKeys(en).concat(flatKeys(authEn)).sort());
});

test('the English messages are there when the classes are loaded', () => {
  assert.equal(vf.t('layoutForm.search'), 'Search');
  assert.equal(vf.t('splitter.label'), 'Resize');
});

test('the Korean bundle changes the text; an app message wins over both; a prop wins over all', async () => {
  await vf.i18n.set('ko');
  assert.equal(vf.t('layoutForm.search'), '검색');
  const form = new VSearchBodyForm();
  await form.ready;
  assert.deepEqual(Array.from(form.$node.querySelectorAll('button')).map((b) => b.textContent.trim()), ['검색', '초기화']);
  form.destroy();
  vf.i18n.add('ko', { splitter: { label: 'App text' } });
  assert.equal(new VSplitter().$node.querySelector('[role="separator"]').getAttribute('aria-label'), 'App text');
  assert.equal(new VSplitter({ label: 'Prop text' }).$node.querySelector('[role="separator"]').getAttribute('aria-label'), 'Prop text');
  await vf.i18n.set('en');
  await flush();
});
