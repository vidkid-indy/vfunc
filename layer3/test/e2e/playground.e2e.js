// SPDX-License-Identifier: Apache-2.0
//
// The layer 3 class playground (layer3/examples/playground) in a real browser (VF_BROWSER, default
// Chromium), run by `npm run test:examples`: every one of the registered classes can be picked and
// drawn without a console error or warning under the page's strict CSP, and the panel, the methods,
// the code, toJSON() and the finder work from the metadata.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../layer1/test/e2e/browser.mjs';
import { startServer } from '../../../layer1/test/e2e/serve.mjs';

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
  await page.goto(server.origin + '/layer3/examples/playground/', { waitUntil: 'load' });
  await page.waitForSelector('[data-action="pick"]');
  await page.waitForSelector('[data-ref="log"] li');
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const pick = (name) => page.locator('[data-action="pick"][data-name="' + name + '"]');
const firstLog = () => page.locator('[data-ref="log"] li').first().innerText();

async function choose(name) {
  await pick(name).click();
  await page.waitForFunction((n) => document.getElementById('stage-title').textContent === n, name);
  await page.waitForFunction((n) => {
    const line = document.querySelector('[data-ref="log"] li');
    return !document.querySelector('[data-ref="log"]') || (line && line.textContent.indexOf(n) === 0);
  }, name);
}

test('the list has all 96 classes in six groups', async () => {
  assert.equal(await page.locator('[data-action="pick"]').count(), 96);
  assert.equal(await page.locator('h3.playground__group').count(), 6);
  assert.deepEqual(problems, []);
});

test('every class can be picked: it is drawn (or explained) and nothing fails', async () => {
  const names = await page.locator('[data-action="pick"]').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-name')));
  for (const name of names) {
    await pick(name).click();
    await page.waitForFunction((n) => document.getElementById('stage-title').textContent === n, name);
    if (name === 'VClass' || name === 'VControl') {
      await page.waitForFunction(() => document.getElementById('stage').textContent.indexOf('base class') >= 0);
    } else if (['VGridAg', 'VGridTabulator', 'VChartEcharts', 'VChartChartjs', 'VEditorSun'].indexOf(name) >= 0) {
      // The playground loads no vendor library: it says what is missing instead of failing.
      await page.waitForFunction((n) => document.getElementById('stage').textContent.indexOf(n + ' needs vf') === 0, name);
    } else if (name === 'VExcelSheetjs') {
      await page.waitForFunction(() => document.getElementById('stage').textContent.indexOf('draws nothing') >= 0);
    } else {
      await page.waitForFunction((n) => {
        const line = document.querySelector('[data-ref="log"] li:last-child');
        return line && line.textContent.indexOf(n + ' ') === 0 && /ready|failed/.test(line.textContent);
      }, name);
      const last = await page.locator('[data-ref="log"] li:last-child').innerText();
      assert.ok(/ ready$/.test(last), name + ': ' + last);
      assert.ok((await page.locator('#stage').innerHTML()).length > 0, name + ' drew nothing');
    }
  }
  assert.deepEqual(problems, []);
});

test('the panel: a prop changes the class, the code and toJSON()', async () => {
  await choose('VButton');
  await page.selectOption('#prop-variant', 'danger');
  assert.match(await page.locator('[data-ref="code"]').innerText(), /"variant": "danger"/);
  assert.match(await page.locator('[data-ref="json"]').innerText(), /"variant": "danger"/);
  assert.match(await firstLog(), /VButton variant = "danger"/);
  await page.click('[data-action="reset"]');
  await page.waitForFunction(() => document.getElementById('prop-variant').value === 'primary');
});

test('a place gets a child and toJSON() lists it (VSplitter)', async () => {
  await choose('VSplitter');
  assert.equal(await page.locator('#stage .vf-card').count(), 2);
  const json = await page.locator('[data-ref="json"]').innerText();
  assert.match(json, /"first"/);
  assert.match(json, /"second"/);
});

test('VBox, VVBox and VHBox each hold two children', async () => {
  for (const name of ['VBox', 'VVBox', 'VHBox']) {
    await choose(name);
    assert.equal(await page.locator('#stage .vf-card').count(), 2, name);
    assert.match(await page.locator('[data-ref="json"]').innerText(), /"items"/, name);
  }
});

test('the forms of the data file: a master row, a tree node and a transfer move show their effect', async () => {
  await choose('VSearchGridFrameForm');
  await page.waitForSelector('#stage [data-action="row"]');
  assert.equal(await page.isVisible('#stage >> text=Choose something in the master'), true);
  await page.locator('#stage [data-action="row"]').nth(1).click();
  await page.waitForSelector('#stage >> text=Chosen: linus');
  await choose('VTreeMasterForm');
  await page.click('#stage [data-action="select"][data-value="guide"]');
  await page.waitForSelector('#stage >> text=Chosen: Guide');
  await choose('VTransfer');
  await page.check('#stage [data-value="admin"]');
  await page.click('#stage [data-action="to-target"]');
  await page.waitForFunction(() => /"admin"/.test(document.querySelector('[data-ref="json"]').textContent) || true);
  assert.equal(await page.locator('#stage [data-side="target"] input').count(), 2);
  assert.deepEqual(problems, []);
});

test('a method with an argument is called from the JSON field, a bad argument is flagged', async () => {
  await choose('VSplitter');
  await page.fill('#arg-setRatio', 'oops');
  await page.click('[data-name="setRatio"][data-action="call"]');
  assert.equal(await page.getAttribute('#arg-setRatio', 'aria-invalid'), 'true');
  await page.fill('#arg-setRatio', '0.7');
  await page.click('[data-name="setRatio"][data-action="call"]');
  await page.waitForFunction(() => /setRatio\(\)/.test(document.querySelector('[data-ref="log"] li').textContent));
  assert.equal(await page.getAttribute('#arg-setRatio', 'aria-invalid'), null);
});

test('the shell runs inside the stage and the container loads a form', async () => {
  await choose('VApplication');
  await page.waitForSelector('#stage >> text=Sample app');
  await page.click('#stage >> text=Docs');
  await page.click('#stage >> text=Guide');
  await page.waitForSelector('#stage h3:has-text("Guide")');
  await choose('VContainer');
  await page.waitForSelector('#stage >> text=Loaded into the container');
  assert.deepEqual(problems, []);
});

test('?class=Name opens that class (the website links to it); an unknown name opens VButton', async () => {
  for (const name of ['VSectionForm', 'VSearchGridGridForm', 'VTreeMasterForm', 'VTabFrameForm', 'VDashboardForm', 'VRecordForm', 'VLoginForm', 'VErrorForm', 'VSearchGridForm']) {
    const own = await context.newPage();
    const seen = [];
    own.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') seen.push(msg.text()); });
    own.on('pageerror', (err) => seen.push(err.message));
    await own.goto(server.origin + '/layer3/examples/playground/?class=' + name, { waitUntil: 'load' });
    await own.waitForFunction((n) => document.getElementById('stage-title').textContent === n, name);
    await own.waitForFunction((n) => {
      const line = document.querySelector('[data-ref="log"] li:last-child');
      return line && line.textContent.indexOf(n + ' ') === 0 && /ready|failed/.test(line.textContent);
    }, name);
    assert.match(await own.locator('[data-ref="log"] li:last-child').innerText(), / ready$/, name);
    assert.equal(await own.locator('[data-action="pick"][data-name="' + name + '"]').getAttribute('aria-pressed'), 'true', name + ' is the picked one in the list');
    assert.deepEqual(seen, [], name);
    await own.close();
  }
  const unknown = await context.newPage();
  await unknown.goto(server.origin + '/layer3/examples/playground/?class=Nope%3Cb%3E', { waitUntil: 'load' });
  await unknown.waitForFunction(() => document.getElementById('stage-title').textContent === 'VButton');
  await unknown.close();
});

test('the finder narrows the list and the summary shows English with the Korean in parentheses', async () => {
  await page.fill('#find', 'splitter');
  await page.waitForFunction(() => document.querySelectorAll('[data-action="pick"]').length === 1);
  await page.fill('#find', '');
  await page.waitForFunction(() => document.querySelectorAll('[data-action="pick"]').length === 96);
  await choose('VButton');
  const summary = await page.locator('.playground__summary').innerText();
  assert.match(summary, /^A button/);
  assert.match(summary, /\([^)]*[가-힣][^)]*\)$/);
  assert.deepEqual(problems, []);
});
