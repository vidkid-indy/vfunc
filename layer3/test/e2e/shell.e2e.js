// SPDX-License-Identifier: Apache-2.0
//
// The layer 3 shell in a real browser (VF_BROWSER, default Chromium), run by `npm run test:examples`:
// no console error or warning, the sidebar stands left of the main area, a menu link goes to its
// route with the hash router, the current item is marked, the main area gets the focus after a
// navigation, canEnter refuses a route, the menu button closes the sidebar and the arrow keys walk
// the menu. The app is a `class Demo extends vf.VApplication`. Selectors use id, roles and text.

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
  await page.goto(server.origin + '/layer3/test/e2e/shell.html', { waitUntil: 'load' });
  await page.waitForSelector('text=Home page');
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const waitLog = (text) => page.waitForFunction((t) => document.getElementById('log').textContent === t, text);
const box = (selector) => page.locator(selector).first().boundingBox();

test('the shell renders the header, the menu and the first route without console problems', async () => {
  assert.equal(await page.textContent('.v-app__title'), 'Demo app');
  assert.equal(await page.locator('nav[aria-label="Main menu"]').count(), 1);
  assert.equal(await page.getAttribute('a:has-text("Home")', 'aria-current'), 'page');
  assert.deepEqual(problems, []);
});

test('the sidebar is left of the main area and the header is above both', async () => {
  const header = await box('.v-app__header');
  const side = await box('.v-app__sidebar');
  const main = await box('main');
  assert.ok(main.x >= side.x + side.width - 1, 'main is to the right of the sidebar');
  assert.ok(side.y >= header.y + header.height - 1, 'the sidebar is below the header');
  assert.ok(Math.abs(side.y - main.y) < 4, 'side by side');
});

test('a group opens, a menu link goes to its route, the current item moves, the main area gets the focus', async () => {
  assert.equal(await page.isVisible('a:has-text("User 7")'), false, 'the group is closed');
  await page.click('button:has-text("People")');
  await page.click('a:has-text("User 7")');
  await page.waitForSelector('#who:has-text("user 7")');
  await waitLog('route /users/7');
  assert.ok(page.url().endsWith('#/users/7'));
  assert.equal(await page.getAttribute('a:has-text("User 7")', 'aria-current'), 'page');
  assert.equal(await page.getAttribute('a:has-text("Home")', 'aria-current'), null);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.tagName), 'MAIN', 'a screen reader lands on the new page');
  await page.click('a:has-text("User 8")');
  await page.waitForSelector('#who:has-text("user 8")');
  assert.equal(await page.locator('#who').count(), 1, 'the first user page is gone');
});

test('the browser back button follows the router', async () => {
  await page.goBack();
  await page.waitForSelector('#who:has-text("user 7")');
  await page.goBack();
  await page.waitForSelector('text=Home page');
});

test('a path no route matches shows the not-found form', async () => {
  await page.evaluate(() => { window.location.hash = '#/nowhere'; });
  await page.waitForSelector('h2:has-text("No page")');
  assert.equal(await page.textContent('main p'), '/nowhere');
});

test('canEnter refuses a route: the main area is empty and onDenied ran', async () => {
  await page.click('a:has-text("Secret")');
  await waitLog('denied /secret');
  assert.equal(await page.locator('main h2').count(), 0);
});

test('the menu button closes and opens the sidebar', async () => {
  await page.click('button[aria-label="Toggle menu"]');
  await page.waitForFunction(() => document.querySelector('.v-app').getAttribute('data-state') === 'collapsed');
  assert.equal(await page.isVisible('nav'), false);
  assert.equal(await page.getAttribute('button[aria-label="Toggle menu"]', 'aria-expanded'), 'false');
  await page.click('button[aria-label="Toggle menu"]');
  await page.waitForSelector('nav', { state: 'visible' });
});

test('the arrow keys walk the menu: down, right into a group, left back, Home', async () => {
  await page.focus('a:has-text("Home")');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'People');
  // The group was opened by the click in an earlier test: right goes into it; left from there comes
  // back, and a second left closes it; right opens it again.
  assert.equal(await page.getAttribute('button:has-text("People")', 'aria-expanded'), 'true');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'User 7');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'People');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('nav button[aria-expanded]').getAttribute('aria-expanded') === 'false');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('nav button[aria-expanded]').getAttribute('aria-expanded') === 'true');
  await page.keyboard.press('Home');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Home');
  assert.deepEqual(problems, []);
});
