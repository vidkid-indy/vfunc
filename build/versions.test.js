// SPDX-License-Identifier: Apache-2.0
// Every CDN example in the repository points at the current version of its package (D-055: vfunc and
// vfunc-class have their own), and every SRI value matches the committed dist file (rule 20, 24). Run
// after a version bump and `npm run build` to find the examples that still need updating. History
// and the changelogs are records, so skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { VERSION, CLASS_VERSION, CLASS_NEEDS } from './versions.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SKIP = /^(history\/|node_modules\/|build\/out\/)|(^|\/)CHANGELOG\.md$/;
const PACKAGES = {
  vfunc: { version: VERSION, placeholders: ['@VERSION@', '<version>', '<버전>'], dist: ['layer1/dist/', 'layer2/dist/'] },
  'vfunc-class': { version: CLASS_VERSION, placeholders: ['@CLASS_VERSION@', '<version>', '<버전>'], dist: ['layer3/dist/'] }
};

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: ROOT, encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && !SKIP.test(f) && /\.(md|txt|html|js|mjs|json)$/.test(f) && f !== 'build/versions.test.js');

const sri = (path) => 'sha384-' + createHash('sha384').update(readFileSync(ROOT + path)).digest('base64');

/** Every `npm/<package>@<version>/<path>` in the text, with the integrity that follows it (if any). */
function references(text) {
  const found = [];
  const re = /npm\/(vfunc(?:-class)?)@([^/\s"'`]+)\/([^\s"'`)]+)/g;
  let m;
  while ((m = re.exec(text))) {
    const after = text.slice(re.lastIndex, re.lastIndex + 200);
    const integrity = /^[^<>]*?integrity="(sha384-[^"]+)"/.exec(after);
    found.push({ name: m[1], version: m[2], path: m[3], integrity: integrity && integrity[1] });
  }
  return found;
}

test('CDN examples use the version of their package and the SRI of the committed dist file', () => {
  const wrong = [];
  let checked = 0;
  for (const file of files) {
    let text;
    try { text = readFileSync(ROOT + file, 'utf8'); } catch (err) { continue; }
    for (const ref of references(text)) {
      checked++;
      const pkg = PACKAGES[ref.name];
      if (ref.version !== pkg.version && pkg.placeholders.indexOf(ref.version) < 0) {
        wrong.push(file + ': ' + ref.name + '@' + ref.version + ' (package is ' + pkg.version + ')');
      }
      if (!ref.integrity) continue;
      const dist = /^dist\/(.+)$/.exec(ref.path);
      const found = dist && pkg.dist.map((dir) => dir + dist[1]).find((path) => existsSync(ROOT + path));
      if (!found) wrong.push(file + ': integrity on a path that is not a dist file of ' + ref.name + ': ' + ref.path);
      else if (ref.integrity !== sri(found)) wrong.push(file + ': integrity of ' + ref.name + ' ' + ref.path + ' does not match ' + found);
    }
  }
  assert.ok(checked > 10, 'found the examples (' + checked + ')');
  assert.deepEqual(wrong, []);
});

test('vfunc-class asks for a vfunc that is not newer than the one in this repository', () => {
  const [a, b] = [CLASS_NEEDS, VERSION].map((v) => v.split('.').map(Number));
  assert.equal(a[0], b[0], 'same major version');
  assert.ok(a[1] < b[1] || (a[1] === b[1] && a[2] <= b[2]), CLASS_NEEDS + ' <= ' + VERSION);
});
