// SPDX-License-Identifier: Apache-2.0
//
// The layer 3 admin app (layer3/examples/admin-app) in a real browser (VF_BROWSER, default Chromium),
// run by `npm run test:examples`: no console error or warning under the page's strict CSP, and
// every screen works the way a user uses it: the menu, the search form, the master-detail screen,
// the tabs with a toast, the refused route and the help dialog. Selectors use roles and visible
// text (rule 21).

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
  await page.goto(server.origin + '/layer3/examples/admin-app/', { waitUntil: 'load' });
  await page.waitForSelector('h2:has-text("Dashboard")');
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const rows = () => page.locator('main tbody tr');
const menu = (text) => page.locator('nav').getByText(text, { exact: true });

test('the dashboard shows the cards of the grid without console problems', async () => {
  assert.equal(await page.locator('main .vf-stat-card').count(), 3);
  assert.equal(await page.isVisible('main >> text=Notes'), true);
  assert.deepEqual(problems, []);
});

test('the search form: all customers first, the name filter with the button and with Enter, Reset', async () => {
  await menu('Customers').click();
  await menu('Search').click();
  await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length === 5);
  await page.fill('main input[type="text"]', 'grace');
  await page.click('main button:has-text("Search")');
  await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length === 1);
  assert.equal(await page.isVisible('main >> text=1 found'), true);
  await page.fill('main input[type="text"]', 'a');
  await page.press('main input[type="text"]', 'Enter');
  await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length === 4);
  await page.selectOption('main select', 'paused');
  await page.click('main button:has-text("Search")');
  await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length === 1);
  await page.click('main button:has-text("Reset")');
  await page.waitForFunction(() => document.querySelectorAll('main tbody tr').length === 5);
});

test('master and detail: choosing a customer shows its details beside the list', async () => {
  await menu('Browse').click();
  await page.waitForSelector('main [role="option"]');
  assert.equal(await page.isVisible('main >> text=Select a customer'), true);
  await page.click('main [role="option"]:has-text("Margaret Hamilton")');
  await page.waitForSelector('main dl >> text=margaret@example.test');
  const list = await page.locator('main [role="listbox"]').boundingBox();
  const detail = await page.locator('main dl').boundingBox();
  assert.ok(detail.x > list.x + list.width - 1, 'the detail is to the right of the list');
});

test('tabs: the Alerts tab shows its switches, Save shows a toast', async () => {
  await menu('Settings').click();
  await page.waitForSelector('main [role="tab"]:has-text("Alerts")');
  assert.equal(await page.isVisible('main >> text=Display name'), true);
  await page.click('main [role="tab"]:has-text("Alerts")');
  await page.waitForSelector('main >> text=Weekly summary', { state: 'visible' });
  assert.equal(await page.isVisible('main >> text=Display name'), false);
  await page.click('main [role="tab"]:has-text("Profile")');
  await page.click('main button:has-text("Save")');
  await page.waitForSelector('text=Settings saved', { state: 'visible' });
});

test('a route canEnter refuses goes to the denied screen', async () => {
  await menu('Admin only').click();
  await page.waitForSelector('h2:has-text("Access denied")');
  assert.ok(page.url().endsWith('#/denied'));
});

test('the Help button opens a dialog that Escape closes', async () => {
  await page.click('button:has-text("Help")');
  await page.waitForSelector('[role="dialog"]', { state: 'visible' });
  assert.equal(await page.isVisible('text=A shell, a menu, routes and one class per screen.'), true);
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
});

test('an unknown address shows the not-found screen, and the menu button closes the sidebar', async () => {
  await page.evaluate(() => { window.location.hash = '#/nowhere'; });
  await page.waitForSelector('h2:has-text("Page not found")');
  await page.click('button[aria-label="Toggle menu"]');
  await page.waitForFunction(() => document.querySelector('.v-app').getAttribute('data-state') === 'collapsed');
  assert.equal(await page.isVisible('nav'), false);
  assert.deepEqual(problems, []);
});
