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
  assert.deepEqual(en, ['classes.md', 'prompt-build-app.md']);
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

test('the prompt names the files it needs and the rules that matter for an app', () => {
  for (const lang of ['en', 'ko']) {
    const text = read(AI + lang + '/prompt-build-app.md');
    for (const word of ['classes.md', 'components.md', 'makeLayout', 'canEnter', 'HttpOnly', 'localStorage', 'refreshControls']) {
      assert.ok(text.indexOf(word) >= 0, lang + ' mentions ' + word);
    }
  }
});
