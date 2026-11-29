// SPDX-License-Identifier: Apache-2.0
// The generated layer 3 class list and the editor data (build/classes.mjs), and the places that
// have to name every class: llms.txt in both languages, the website page "class" (D-049).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { classesMarkdown, classList, metaJson, CLASSES_MD, META_JSON } from './classes.mjs';
import { classesBlock } from './site.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(ROOT + path, 'utf8').replace(/\r\n/g, '\n');
const catalog = JSON.parse(read('layer3/catalog.json'));
const version = JSON.parse(read('layer3/package.json')).version;
const names = catalog.components.map((c) => c.name);

test('classes.md and vfunc-class.meta.json are generated and up to date (run npm run build)', () => {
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

test('llms-class.txt and llms-class.ko.txt name every class of the catalog', () => {
  for (const file of ['layer3/ai/llms-class.txt', 'layer3/ai/llms-class.ko.txt']) {
    const text = read(file);
    assert.ok(/^## (Classes|클래스) \(layer ?3: vfunc-class\)/m.test(text), file + ' has the layer 3 section');
    for (const c of catalog.components) {
      if (c.kind === 'control') continue; // the controls are one rule: a V* for each layer 2 component
      assert.ok(text.indexOf(c.name) >= 0, file + ' names ' + c.name);
    }
  }
});

test('the files of the vfunc package describe no class, so a change of layer 3 leaves them alone (D-055)', () => {
  const own = names.filter((name) => !/^(VClass|VControl)$/.test(name));
  for (const file of ['layer1/ai/llms.txt', 'layer1/ai/llms.ko.txt', 'layer1/ai/llms-full.txt', 'layer1/starter/docs/llms.txt', 'layer1/starter/docs/llms-full.txt']) {
    const text = read(file);
    for (const name of ['VSearchBodyForm', 'VApplication', 'VFileInput']) assert.ok(own.indexOf(name) >= 0 && text.indexOf(name) < 0, file + ' does not name ' + name);
  }
});

// The guide to class apps is four pages (D-061); the class list block and the table of the pilot are on "class-app".
const CLASS_PAGES = ['class', 'class-controls', 'class-forms', 'class-app'];

test('the website pages of layer 3 exist in both languages: the class list block and the pilot table are on class-app', () => {
  for (const lang of ['ko', 'en']) {
    const page = read('site/content/' + lang + '/class-app.md');
    assert.ok(page.indexOf('{{classes}}') >= 0, lang);
    assert.ok(/^\| [^|]*VClass[^|]*\|/m.test(page), lang + ' has the table of the pilot');
    for (const slug of CLASS_PAGES.filter((s) => s !== 'class-app')) assert.ok(read('site/content/' + lang + '/' + slug + '.md').indexOf('{{classes}}') < 0, lang + ' ' + slug);
    const html = classesBlock(lang);
    for (const name of names) assert.ok(html.indexOf('<code>' + name + '</code>') >= 0, lang + ' lists ' + name);
  }
  const pages = JSON.parse(read('site/pages.json')).pages;
  assert.deepEqual(pages.filter((p) => p.group === 'vfunc-class').map((p) => p.slug), CLASS_PAGES);
});

test('llms-class-full.txt holds all four pages of the guide, in order', () => {
  const text = read('layer3/ai/llms-class-full.txt');
  let at = -1;
  for (const title of ['## Class apps (layer 3)', '## V* controls and containers', '## Form templates', '## App shell and metadata']) {
    const next = text.indexOf(title);
    assert.ok(next > at, title + ' follows the one before');
    at = next;
  }
});

test('the kit files are in the npm package list and the example READMEs have both languages', () => {
  for (const path of ['layer3/ai/en/classes.md', 'layer3/ai/ko/classes.md'].concat(['build-app', 'build-screen', 'port-screen'].flatMap((n) => ['en', 'ko'].map((l) => 'layer3/ai/' + l + '/prompt-' + n + '.md')))) assert.ok(existsSync(ROOT + path), path);
  for (const name of ['admin-app', 'gallery', 'playground']) {
    const readme = read('layer3/examples/' + name + '/README.md');
    const lead = (readme.split('\n').find((line, i) => i > 0 && line.trim() && !/^[#|`-]/.test(line)) || '');
    assert.ok(lead.indexOf(' / ') > 0, name + ' README lead: "English / 한국어"');
  }
});
