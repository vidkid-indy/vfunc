// SPDX-License-Identifier: Apache-2.0
//
// The layer 3 tabs and templates in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples`: no console error or warning, the side tab bar stands left of its
// panels and moves by the up and down arrows, a hidden panel is not shown, a tab frame form
// changes panels, and a master-detail form puts its bodies side by side and searches on Enter.
// The forms are written with `class X extends vf.VClass...` on purpose. Selectors use id, roles
// and visible text (rule 21).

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
  await page.goto(server.origin + '/layer3/test/e2e/forms.html', { waitUntil: 'load' });
  await page.waitForSelector('#multi #query');
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const box = (selector) => page.locator(selector).first().boundingBox();
const waitLog = (text) => page.waitForFunction((t) => document.getElementById('log').textContent === t, text);

test('the page renders without console problems', async () => {
  assert.equal(await page.locator('#side [role="tab"]').count(), 3);
  assert.equal(await page.locator('#frame [role="tab"]').count(), 2);
  assert.deepEqual(problems, []);
});

test('the side tab: the bar is left of the panel, only the chosen panel shows, the disabled tab cannot be chosen', async () => {
  const bar = await box('#side [role="tablist"]');
  const panel = await box('#side [role="tabpanel"]:not([hidden])');
  assert.ok(panel.x >= bar.x + bar.width - 1, 'the panel is to the right of the bar');
  assert.ok(Math.abs(panel.y - bar.y) < 40, 'on the same level');
  assert.equal(await page.isVisible('text=first panel'), true);
  assert.equal(await page.isVisible('text=second panel'), false);
  assert.equal(await page.locator('#side [role="tab"]').nth(2).isDisabled(), true);
});

test('the side tab: the arrow keys up and down change the tab and the panel', async () => {
  await page.locator('#side [role="tab"]').first().focus();
  await page.keyboard.press('ArrowDown');
  await waitLog('side two');
  assert.equal(await page.isVisible('text=second panel'), true);
  assert.equal(await page.isVisible('text=first panel'), false);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Two', 'the focus follows');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.isVisible('text=second panel'), true, 'left and right do nothing in a column');
  await page.keyboard.press('ArrowUp');
  await waitLog('side one');
  assert.equal(await page.isVisible('text=first panel'), true);
});

test('the tab frame form: click a tab, the other panel shows, onTabSelect runs', async () => {
  assert.equal(await page.isVisible('text=profile body'), true);
  await page.click('#frame [role="tab"]:has-text("Security")');
  await waitLog('frame security');
  assert.equal(await page.isVisible('text=security body'), true);
  assert.equal(await page.isVisible('text=profile body'), false);
  assert.equal(await page.textContent('#frame h2'), 'User');
});

test('the master-detail form: a search bar with Search and Reset, the bodies side by side', async () => {
  assert.equal(await page.isVisible('#multi button:has-text("Search")'), true);
  assert.equal(await page.isVisible('#multi button:has-text("Reset")'), true);
  const master = await box('text=master list');
  const detail = await box('text=detail view');
  assert.ok(detail.x > master.x + 20, 'the detail is to the right of the master');
  assert.ok(Math.abs(detail.y - master.y) < 40, 'on the same level');
  assert.equal(await page.textContent('#multi h2'), 'Customers');
});

test('a dashboard of charts: changing the columns again and again gives no page error (ResizeObserver loop, WebKit)', async () => {
  await page.waitForSelector('#dash svg');
  assert.equal(await page.locator('#dash svg').count() >= 3, true, 'the charts are drawn');
  for (const columns of [1, 2, 3, 1, 4, 2]) {
    await page.evaluate((n) => window.demo.dash.setState({ columns: n }), columns);
    await page.waitForTimeout(150);
  }
  const widths = await page.evaluate(() => Array.from(document.querySelectorAll('#dash svg')).map((svg) => svg.getBoundingClientRect().width));
  assert.ok(widths.every((w) => w > 0), 'the charts still have a width: ' + widths.join(', '));
  assert.deepEqual(problems, []);
});

test('the master-detail form: Search and Enter in the field call onSearch', async () => {
  await page.click('#multi button:has-text("Search")');
  await waitLog('search');
  await page.evaluate(() => { document.getElementById('log').textContent = ''; });
  await page.fill('#query', 'ada');
  await page.press('#query', 'Enter');
  await waitLog('search');
  assert.deepEqual(problems, []);
});
