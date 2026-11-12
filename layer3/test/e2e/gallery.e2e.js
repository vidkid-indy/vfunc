// SPDX-License-Identifier: Apache-2.0
//
// The layer 3 control gallery (layer3/examples/gallery) in a real browser (VF_BROWSER, default
// Chromium), run by `npm run test:examples`: every V* control can be picked and drawn without a
// console error or warning, the property panel drawn from the metadata changes the control, and
// the events and methods work. Selectors use id, data-action and roles (rule 21).

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchBrowser } from '../../../layer1/test/e2e/browser.mjs';
import { startServer } from '../../../layer1/test/e2e/serve.mjs';

const catalog = JSON.parse(readFileSync(new URL('../../catalog.json', import.meta.url), 'utf8'));
// The gallery lists what wraps a layer 2 function: the controls and the three tab bars. The wrappers
// of third-party adapters need a vendor library: the playground names them, the gallery does not load them.
const CONTROLS = catalog.components.filter((c) => c.meta.layer2 && c.file !== 'thirdparty').map((c) => c.name);

let browser;
let server;
let page;
let context;
const problems = [];

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
  context = await browser.newContext({ locale: 'en-US' });
  page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text());
  });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('requestfailed', (req) => problems.push('request failed: ' + req.url()));
  page.on('response', (res) => { if (res.status() >= 400) problems.push('HTTP ' + res.status() + ': ' + res.url()); });
  await page.goto(server.origin + '/layer3/examples/gallery/', { waitUntil: 'load' });
  await page.waitForSelector('#stage [data-vf-class]', { state: 'attached' });
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const pick = async (name) => {
  await page.click('[data-action="pick"][data-name="' + name + '"]');
  // The wrapper has no box of its own (display: contents), so wait for it to exist, not to be visible.
  await page.waitForSelector('#stage [data-vf-class="' + name + '"]', { state: 'attached' });
  await page.waitForFunction((n) => document.getElementById('stage-title').textContent === n, name);
};
const log = () => page.textContent('#log');
const waitLog = (text) => page.waitForFunction((t) => document.getElementById('log').textContent.indexOf(t) >= 0, text);

test('the list has every control of the catalog and the first one is drawn without console problems', async () => {
  const names = await page.$$eval('[data-action="pick"]', (list) => list.map((b) => b.getAttribute('data-name')));
  assert.deepEqual(names.slice().sort(), CONTROLS.slice().sort());
  assert.deepEqual(problems, []);
});

test('every control can be picked and is drawn from its sample props', async () => {
  for (const name of CONTROLS) {
    await pick(name);
    assert.equal(await page.getAttribute('[data-action="pick"][data-name="' + name + '"]', 'aria-pressed'), 'true', name);
    assert.equal(await page.locator('#stage [data-vf-class]').count() >= 1, true, name);
    assert.deepEqual(problems, [], name + ': ' + problems.join('|'));
  }
});

test('the property panel changes the control: a text prop and a boolean prop of VButton', async () => {
  await pick('VButton');
  await page.fill('#prop-label', 'Send it');
  await page.dispatchEvent('#prop-label', 'change');
  await page.waitForFunction(() => document.querySelector('#stage button').textContent === 'Send it');
  await page.check('#prop-disabled');
  await page.waitForFunction(() => document.querySelector('#stage button').disabled === true);
  await page.selectOption('#prop-variant', 'danger');
  await page.waitForFunction(() => document.querySelector('#stage button').getAttribute('data-variant') === 'danger');
  assert.match(await log(), /VButton variant = "danger"/);
});

test('events are logged: a click on VButton, typing in VInput, toggling VCheckbox', async () => {
  await pick('VButton');
  await page.click('#stage button');
  await waitLog('VButton click');
  await pick('VInput');
  await page.fill('#stage input', 'Grace');
  await waitLog('VInput input {"value":"Grace"}');
  await pick('VCheckbox');
  await page.click('#stage input[type="checkbox"]');
  await waitLog('VCheckbox change {"checked":false');
});

test('a json prop is parsed, and invalid json is marked and not applied', async () => {
  await pick('VSelect');
  await page.fill('#prop-options', '["red","green"]');
  await page.dispatchEvent('#prop-options', 'change');
  await page.waitForFunction(() => document.querySelectorAll('#stage select option').length === 2);
  await page.fill('#prop-options', '["red",');
  await page.dispatchEvent('#prop-options', 'change');
  assert.equal(await page.getAttribute('#prop-options', 'aria-invalid'), 'true');
  assert.equal(await page.locator('#stage select option').count(), 2, 'the control kept the last good value');
});

test('methods and overlays: VModal opens from its method button and closes with Escape', async () => {
  await pick('VModal');
  await page.click('[data-action="call"][data-name="open"]');
  await page.waitForSelector('[role="dialog"]', { state: 'visible' });
  assert.equal(await page.isVisible('[role="dialog"]'), true);
  await page.keyboard.press('Escape');
  await waitLog('VModal close');
  assert.equal(await page.isVisible('[role="dialog"]'), false);
});

test('tier P controls: VTabs changes tab by click and logs it; VGrid draws rows', async () => {
  await pick('VTabs');
  await page.click('#stage [role="tab"]:nth-of-type(2)');
  await waitLog('VTabs change {"id":"security","index":1}');
  await pick('VGrid');
  await page.waitForSelector('#stage table tbody tr');
  assert.equal(await page.locator('#stage table tbody tr').count(), 2);
  assert.deepEqual(problems, []);
});
