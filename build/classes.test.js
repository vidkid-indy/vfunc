// SPDX-License-Identifier: Apache-2.0
// The generated layer 3 class list and the editor data (build/classes.mjs), and the places that
// have to name every class: llms.txt in both languages, the website page "app" (D-049).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { classesMarkdown, classList, metaJson, CLASSES_MD, META_JSON } from './classes.mjs';
import { classesBlock } from './site.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(ROOT + path, 'utf8').replace(/\r\n/g, '\n');
const catalog = JSON.parse(read('layer3/catalog.json'));
const version = JSON.parse(read('package.json')).version;
const names = catalog.components.map((c) => c.name);

test('classes.md and vfunc-app.meta.json are generated and up to date (run npm run build)', () => {
  for (const lang of ['en', 'ko']) assert.equal(read(CLASSES_MD[lang]), classesMarkdown(lang), lang);
  assert.equal(read(META_JSON), metaJson(version));
});

test('every class has a summary in both languages, and the Markdown has a section for each', () => {
  const list = classList();
  assert.equal(list.length, names.length);
  for (const c of list) {
    assert.ok(c.summary.en.length > 10 && c.summary.ko.length > 5, c.name);
    for (const lang of ['en', 'ko']) assert.ok(read(CLASSES_MD[lang]).indexOf('### `' + c.name + '`') >= 0, lang + ' ' + c.name);
  }
  for (const c of catalog.components.filter((x) => x.kind !== 'control')) assert.ok(c.summary && c.summary.en && c.summary.ko, c.name + ' has its own summary');
});

test('the editor data has every class with its props, methods, events, hooks and places', () => {
  const data = JSON.parse(read(META_JSON));
  assert.equal(data.version, version);
  assert.deepEqual(data.classes.map((c) => c.name), names);
  const input = data.classes.find((c) => c.name === 'VInput');
  assert.equal(input.meta.layer2, 'vsInput');
  assert.equal(input.meta.props.type.editor, 'select');
  assert.ok(input.meta.events.some((e) => e.name === 'change'));
  assert.ok(input.summary.ko.length > 0 && input.summary.en.length > 0);
  const tab = data.classes.find((c) => c.name === 'VTab');
  assert.equal(tab.meta.regionsFrom, 'tabs');
  const app = data.classes.find((c) => c.name === 'VApplication');
  assert.deepEqual(app.meta.regions.map((r) => r.name), ['header', 'sidebar', 'main', 'footer']);
  assert.equal(data.classes.find((c) => c.name === 'VGrid').file, 'data');
});

test('llms.txt and llms.ko.txt name every class of the catalog', () => {
  for (const file of ['layer1/ai/llms.txt', 'layer1/ai/llms.ko.txt']) {
    const text = read(file);
    assert.ok(/^## (Classes|클래스) \(layer ?3: vfunc-app\)/m.test(text), file + ' has the layer 3 section');
    for (const c of catalog.components) {
      if (c.kind === 'control') continue; // the controls are one rule: a V* for each layer 2 component
      assert.ok(text.indexOf(c.name) >= 0, file + ' names ' + c.name);
    }
  }
});

test('the website page "app" exists in both languages with the class list block and the pilot table', () => {
  for (const lang of ['ko', 'en']) {
    const page = read('site/content/' + lang + '/app.md');
    assert.ok(page.indexOf('{{classes}}') >= 0, lang);
    assert.ok(/^\| [^|]*VClass[^|]*\|/m.test(page), lang + ' has the table of the pilot');
    const html = classesBlock(lang);
    for (const name of names) assert.ok(html.indexOf('<code>' + name + '</code>') >= 0, lang + ' lists ' + name);
  }
  assert.ok(JSON.parse(read('site/pages.json')).pages.some((p) => p.slug === 'app'));
});

test('the kit files are in the npm package list and the example READMEs have both languages', () => {
  for (const path of ['layer3/ai/en/classes.md', 'layer3/ai/ko/classes.md', 'layer3/ai/en/prompt-build-app.md', 'layer3/ai/ko/prompt-build-app.md']) assert.ok(existsSync(ROOT + path), path);
  for (const name of ['admin-app', 'gallery', 'playground']) {
    const readme = read('layer3/examples/' + name + '/README.md');
    const lead = (readme.split('\n').find((line, i) => i > 0 && line.trim() && !/^[#|`-]/.test(line)) || '');
    assert.ok(lead.indexOf(' / ') > 0, name + ' README lead: "English / 한국어"');
  }
});
