// SPDX-License-Identifier: Apache-2.0
//
// The layer 3 core in a real browser (VF_BROWSER, default Chromium), run by `npm run test:examples`:
// no console error or warning, the boxes lay out in a row and a column, the V* wrapper takes no
// box, and the splitter moves by keyboard and by pointer. Selectors use id, data-action and role
// (rule 21).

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
  await page.goto(server.origin + '/layer3/test/e2e/core.html', { waitUntil: 'load' });
  await page.waitForSelector('#form-text');
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const box = (selector) => page.locator(selector).first().boundingBox();

test('the page renders without console problems', async () => {
  assert.equal(await page.locator('#stage [data-vf-class="VVBox"]').count(), 1);
  assert.equal(await page.locator('#stage [data-vf-class="VSplitter"]').count(), 1);
  assert.equal(await page.textContent('#form-text'), 'form one');
  assert.deepEqual(problems, []);
});

test('the toolbar is a row and the stage a column; the control wrapper takes no box', async () => {
  const button = await box('#stage button');
  const star = await box('#stage input[type="radio"]');
  const splitter = await box('#stage [data-vf-class="VSplitter"]');
  assert.ok(star.x > button.x + button.width - 1, 'the rating is to the right of the button');
  assert.ok(Math.abs(star.y - button.y) < 40, 'on the same line');
  assert.ok(splitter.y > button.y + button.height - 1, 'the splitter is below the toolbar');
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#stage .v-control')).display), 'contents');
});

test('the V* controls fire their events', async () => {
  await page.click('#stage button');
  assert.equal(await page.textContent('#log'), 'click');
  // The way a user does it: click the star that is drawn, not the hidden radio behind it.
  await page.locator('#stage label:has(input[value="4"]) [aria-hidden="true"]').click();
  await page.waitForFunction(() => document.getElementById('log').textContent === 'rating 4');
  assert.equal(await page.evaluate(() => window.demo.rating.getValue()), 4);
});

const firstWidth = () => page.evaluate(() => document.querySelector('#stage .v-splitter__first').getBoundingClientRect().width);
const total = () => page.evaluate(() => document.querySelector('#stage .v-splitter').getBoundingClientRect().width);

test('the splitter: the first area has the share the control writes', async () => {
  const w = await firstWidth();
  const t = await total();
  assert.ok(Math.abs(w - t * 0.5) <= 2, 'about half: ' + w + ' of ' + t);
  assert.equal(await page.getAttribute('#stage [role="separator"]', 'aria-valuenow'), '50');
});

test('the splitter: arrow keys, Home and End move the bar', async () => {
  await page.focus('#stage [role="separator"]');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('#stage [role="separator"]').getAttribute('aria-valuenow') === '55');
  const t = await total();
  assert.ok(Math.abs((await firstWidth()) - t * 0.55) <= 2);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'separator', 'the bar keeps the focus through the draw');
  await page.keyboard.press('Home');
  await page.waitForFunction(() => document.querySelector('#stage [role="separator"]').getAttribute('aria-valuenow') === '10');
  await page.keyboard.press('End');
  await page.waitForFunction(() => document.querySelector('#stage [role="separator"]').getAttribute('aria-valuenow') === '90');
});

test('the splitter: dragging the bar with the pointer', async () => {
  const bar = await box('#stage [role="separator"]');
  const stage = await box('#stage .v-splitter');
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width * 0.3, bar.y + bar.height / 2, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(() => {
    const n = Number(document.querySelector('#stage [role="separator"]').getAttribute('aria-valuenow'));
    return n >= 28 && n <= 32;
  });
  const after = await box('#stage [role="separator"]');
  await page.mouse.move(stage.x + stage.width * 0.8, bar.y + 5);
  assert.deepEqual({ x: Math.round((await box('#stage [role="separator"]')).x) }, { x: Math.round(after.x) }, 'it no longer follows the pointer');
});

test('VContainer loads a form and replaces it', async () => {
  await page.evaluate(() => window.demo.container.load(window.demo.Form, { text: 'form two' }));
  await page.waitForFunction(() => document.getElementById('form-text').textContent === 'form two');
  assert.equal(await page.locator('#form-text').count(), 1, 'the first form is gone');
  assert.deepEqual(problems, []);
});
