// SPDX-License-Identifier: Apache-2.0
// The layer 3 AI kit (layer3/ai, D-049): both languages have the same files and each pair has the
// same sections, as in the kits of layers 1 and 2. The npm package and the site put these files in
// the same ai/<lang>/ folder, so no name may repeat one of theirs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const AI = fileURLToPath(new URL('../ai/', import.meta.url));
const OTHER = [fileURLToPath(new URL('../../layer1/ai/', import.meta.url)), fileURLToPath(new URL('../../layer2/ai/', import.meta.url))];
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const en = readdirSync(AI + 'en').sort();

test('English and Korean layer 3 kits have the same files, none named like a layer 1 or 2 file', () => {
  assert.deepEqual(readdirSync(AI + 'ko').sort(), en);
  assert.deepEqual(en, ['classes.md', 'prompt-build-app.md', 'prompt-build-screen.md', 'prompt-port-screen.md']);
  for (const base of OTHER) assert.deepEqual(en.filter((name) => readdirSync(base + 'en').indexOf(name) >= 0), []);
});

test('each layer 3 pair has the same sections', () => {
  const count = (text) => ({
    h2: (text.match(/^## /gm) || []).length,
    h3: (text.match(/^### /gm) || []).length,
    separators: (text.match(/^---$/gm) || []).length,
    checkboxes: (text.match(/^- \[ \]/gm) || []).length
  });
  for (const name of en) assert.deepEqual(count(read(AI + 'ko/' + name)), count(read(AI + 'en/' + name)), name);
});

test('the screen prompts (one screen, an old screen) name the templates, the files and the rules that matter', () => {
  const catalog = JSON.parse(read(fileURLToPath(new URL('../catalog.json', import.meta.url)))).components.map((c) => c.name);
  for (const lang of ['en', 'ko']) {
    const build = read(AI + lang + '/prompt-build-screen.md');
    for (const word of ['classes.md', 'components.md', 'makeLayout', 'makeControls', 'refreshControls', 'localStorage', 'vf.html', 'data-action', 'TypeError', 'VSearchGridForm', 'VSearchGridGridForm', 'VTreeMasterForm', 'VSectionForm', 'VRecordForm', 'VToolbar', 'VErrorForm', 'vfunc-class-data.js']) {
      assert.ok(build.indexOf(word) >= 0, lang + ' build-screen mentions ' + word);
    }
    const port = read(AI + lang + '/prompt-port-screen.md');
    for (const word of ['classes.md', 'components.md', 'makeLayout', 'localStorage', 'onclick', 'innerHTML', 'delegates', 'data-action', 'VERIFY:', 'VSectionForm', 'VRecordForm', 'VToolbar', 'VGrid', 'VConfirm']) {
      assert.ok(port.indexOf(word) >= 0, lang + ' port-screen mentions ' + word);
    }
    // every class either prompt names is a class of the catalog (a prompt must not invent one)
    for (const text of [build, port]) {
      for (const name of new Set(text.match(/\bV[A-Z][A-Za-z]+\b/g))) {
        // VERIFY is the marker of the kits; VDataTable and VConfirmDialog are the pilot's names the port prompt maps from.
        if (['VERIFY', 'VDataTable', 'VConfirmDialog'].indexOf(name) >= 0) continue;
        assert.ok(catalog.indexOf(name) >= 0, lang + ' names ' + name + ', which is not in the catalog');
      }
    }
  }
});

test('the prompt names the files it needs and the rules that matter for an app', () => {
  for (const lang of ['en', 'ko']) {
    const text = read(AI + lang + '/prompt-build-app.md');
    for (const word of ['classes.md', 'components.md', 'makeLayout', 'canEnter', 'HttpOnly', 'localStorage', 'refreshControls']) {
      assert.ok(text.indexOf(word) >= 0, lang + ' mentions ' + word);
    }
  }
});
