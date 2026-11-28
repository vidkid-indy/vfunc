// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, step S1 in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples`: the login page, the register, the one-time code and the forgotten
// password dialogs, the shell with the menu of the role, the dashboard, the popup notice, the
// language and the way out. Selectors use roles, labels and visible text (rule 21). Each test starts
// from a fresh page (a new mock database, nobody signed in).

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startTarget, expectedHttpNoise, expectedHttpConsole, installHelpers, otpCode, pressAndSettle } from './target.mjs';

let browser;
let server; // the target: the mock page server, or the real back end
let context;
let page;
const problems = [];

before(async () => {
  server = await startTarget();
  browser = await launchBrowser();
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

beforeEach(async () => {
  if (context) await context.close();
  await server.reset();
  problems.length = 0;
  context = await browser.newContext({ locale: 'en-US' });
  page = await context.newPage();
  page.on('console', (msg) => {
    if ((msg.type() === 'error' || msg.type() === 'warning') && !expectedHttpConsole(msg.text())) problems.push('console.' + msg.type() + ': ' + msg.text());
  });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('requestfailed', (req) => problems.push('request failed: ' + req.url() + ' ' + (req.failure() ? req.failure().errorText : '')));
  page.on('request', (req) => { if (!/^(data|blob):/.test(req.url()) && new URL(req.url()).origin !== server.origin) problems.push('external request: ' + req.url()); });
  page.on('response', (res) => { if (res.status() >= 400 && !expectedHttpNoise(res.url(), res.status())) problems.push('HTTP ' + res.status() + ': ' + res.url()); });
  await installHelpers(page);
  await page.goto(server.origin + '/projects/SimpleFrontend01/' + server.query, { waitUntil: 'load' });
  await page.waitForSelector('form[data-action="v-login"]', { timeout: 60000 });
  problems.length = 0; // (a real server answers 401 to the first auth.me of a page)
});

const dialog = () => page.locator('[role="dialog"]');

async function signIn(userId, password) {
  await page.getByLabel('User id').fill(userId);
  await page.locator('input[name="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** Signs in and closes the popup notice, if the day shows one. */
async function enter(userId, password) {
  await signIn(userId, password);
  await page.waitForSelector('.v-app');
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
}

test('the login page: the form, the latest notices and questions, the demo accounts that fill the form', async () => {
  assert.equal(await page.isVisible('h2:has-text("Sign in")'), true);
  assert.equal(await page.isVisible('[data-ref="notices"] li:has-text("Welcome to SimpleFrontend01")'), true);
  assert.equal(await page.isVisible('[data-ref="faq"] li:has-text("How do I sign in?")'), true);
  assert.equal(await page.locator('[data-ref="notices"] li:has-text("A private")').count(), 0);
  if (!server.http) { // (the demo accounts are offered by the mock page only; a real server has its own accounts)
    await page.getByRole('button', { name: /^user · User$/ }).click();
    assert.equal(await page.getByLabel('User id').inputValue(), 'user');
    assert.equal(await page.locator('input[name="password"]').first().inputValue(), 'User!2345');
  }
  assert.deepEqual(problems, []);
});

test('a wrong password shows the message and signs nobody in; five of them lock the account', async () => {
  await signIn('user', 'nope');
  await page.waitForSelector('[data-ref="error"]:has-text("The user id or the password is wrong.")');
  // The form clears the password after a refusal, so each try types it again.
  for (let i = 0; i < 5; i += 1) {
    await page.locator('input[name="password"]').first().fill('wrong');
    await pressAndSettle(page, page.getByRole('button', { name: 'Sign in' }));
  }
  await page.waitForSelector('[data-ref="error"]:has-text("locked")');
  assert.equal(await page.locator('.v-app').count(), 0);
});

test('the user signs in: the shell shows who, the menu of the role and a dashboard of their own; the popup notice can be hidden for the day', async () => {
  await signIn('user', 'User!2345');
  await page.waitForSelector('.v-app');
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  assert.equal(await popup.getByText('This is a sample site built on vfunc.js layer 3.').isVisible(), true);
  await popup.getByLabel('Do not show again today').check();
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  assert.equal(await page.isVisible('.v-app__header >> text=Una User (User)'), true);
  const menu = await page.locator('.v-app nav').innerText();
  assert.match(menu, /Notices/);
  assert.doesNotMatch(menu, /Users and access|System|Operations/);
  await page.waitForSelector('main h2:has-text("Dashboard")');
  assert.equal(await page.locator('main .vf-stat-card').count(), 2, 'a user sees the notices and their own questions only');
  // Sign out and in again: the notice is hidden for today.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForSelector('form[data-action="v-login"]');
  await signIn('user', 'User!2345');
  await page.waitForSelector('.v-app');
  await page.waitForTimeout(300);
  assert.equal(await dialog().count(), 0);
  assert.deepEqual(problems, []);
});

test('the administrator has more: every menu group, more cards, the codes screen of S0 and the screens that come later', async () => {
  await enter('admin', 'Admin!2345');
  const menu = await page.locator('.v-app nav').innerText();
  for (const name of ['Users and access', 'Content', 'System', 'Operations']) assert.match(menu, new RegExp(name));
  await page.waitForSelector('main .vf-stat-card');
  assert.ok(await page.locator('main .vf-stat-card').count() >= 5, 'the cards of the administrator');
  assert.equal(await page.isVisible('main >> text=Questions without an answer'), true);
  await page.locator('.v-app nav').getByText('Common codes', { exact: true }).click();
  await page.waitForSelector('main h2:has-text("Common codes")');
  await page.waitForSelector('main [data-action="row"]');
  assert.equal(await page.locator('main [data-action="row"]').count(), 4, 'the four groups of codes');
  await page.locator('.v-app nav').getByText('Notices', { exact: true }).click();
  await page.waitForSelector('main >> text=Planned maintenance');
  assert.deepEqual(problems, []);
});

test('a path the menu of the role does not have is a path the page does not know: the not-found screen (the server refuses the data anyway)', async () => {
  await enter('user', 'User!2345');
  await page.evaluate(() => { location.hash = '#/user'; });
  await page.waitForSelector('main >> text=There is no such screen.');
  await page.evaluate(() => { location.hash = '#/nowhere'; });
  await page.waitForSelector('main >> text=There is no such screen.');
});

test('the language switches in the shell: the menu and the header follow, and signing out leaves the page in Korean', async () => {
  await enter('user', 'User!2345');
  await page.locator('.v-app__header [data-value="ko"]').click();
  await page.waitForSelector('.v-app nav >> text=공지사항');
  await page.waitForSelector('.v-app__header >> text=Una User (일반 사용자)');
  await page.getByRole('button', { name: '로그아웃' }).click();
  await page.waitForSelector('h2:has-text("로그인")');
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
});

test('register: the rules follow the typing, the terms can be read, errors come from the server, a new account waits for approval', async () => {
  await page.getByRole('button', { name: 'Create an account' }).click();
  await dialog().waitFor();
  const rule = (name) => page.locator('[data-rule="' + name + '"]');
  await page.waitForSelector('[data-rule="match"]');
  assert.equal(await rule('length').getAttribute('data-state'), 'todo');
  await dialog().locator('input[name="password"]').fill('Abcd!2345');
  await page.waitForFunction(() => document.querySelector('[data-rule="length"]').getAttribute('data-state') === 'ok');
  for (const name of ['lower', 'upper', 'number', 'special']) assert.equal(await rule(name).getAttribute('data-state'), 'ok', name);
  assert.equal(await rule('match').getAttribute('data-state'), 'todo');
  await dialog().locator('input[name="confirm"]').fill('Abcd!2345');
  await page.waitForFunction(() => document.querySelector('[data-rule="match"]').getAttribute('data-state') === 'ok');
  // The terms open on top of the dialog.
  await page.getByRole('button', { name: 'Read' }).first().click();
  await page.waitForSelector('.sf-message:has-text("sample terms")');
  await page.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('.sf-message:has-text("sample terms")', { state: 'detached' });
  // The server checks the rest: the id, the name and the agreements.
  await dialog().getByLabel('User id').fill('admin');
  await dialog().getByLabel('Name').fill('Newcomer');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("Accept the terms of use")');
  await dialog().getByLabel(/I accept the terms of use/).check();
  await dialog().getByLabel(/I accept the privacy policy/).check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("That user id is taken.")');
  await dialog().getByLabel('User id').fill('newcomer');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForSelector('text=waits for an administrator to approve it');
  await dialog().waitFor({ state: 'detached' });
  await signIn('newcomer', 'Abcd!2345');
  await page.waitForSelector('[data-ref="error"]:has-text("waiting for approval")');
  assert.deepEqual(problems, []);
});

test('forgot password: the user id, a one-time code (a wrong one is refused), then a new password the user types (the rules follow the typing) that signs in', async () => {
  await page.getByRole('button', { name: 'Forgot your password?' }).click();
  await dialog().waitFor();
  await page.getByLabel('User id').last().fill('user');
  await page.getByRole('button', { name: 'Send a code' }).click();
  const digits = await otpCode(page, server, 'user@example.test');
  assert.match(await page.locator('[data-ref="timer"]').innerText(), /Valid for 2:5\d|Valid for 3:00/);
  await page.getByLabel('Code').fill(digits === '000000' ? '111111' : '000000');
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("The code is wrong.")');
  await page.getByLabel('Code').fill(digits);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.waitForSelector('form[data-action="forgot-set"]');
  // A weak password is refused (and the code is not used up); the rules follow the typing.
  await page.locator('input[name="newPassword"]').fill('weak');
  await page.locator('input[name="newConfirm"]').fill('weak');
  await page.waitForFunction(() => document.querySelector('[data-rule="upper"]').getAttribute('data-state') === 'todo');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("does not follow the rules")');
  await page.locator('input[name="newPassword"]').fill('Fresh!23456');
  await page.locator('input[name="newConfirm"]').fill('Fresh!23456');
  await page.waitForFunction(() => document.querySelector('[data-rule="match"]').getAttribute('data-state') === 'ok');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await page.waitForSelector('[data-ref="done"]');
  await page.getByRole('button', { name: 'Close', exact: true }).last().click();
  await dialog().waitFor({ state: 'detached' });
  await signIn('user', 'User!2345');
  await page.waitForSelector('[data-ref="error"]:has-text("The user id or the password is wrong.")');
  await signIn('user', 'Fresh!23456');
  await page.waitForSelector('.v-app');
  assert.deepEqual(problems, []);
});

// A review found a menu entry that opened an empty screen (a role was given a menu its server calls refuse).
// This walks every menu entry of every role: each one must open a screen, without a refused call.
for (const [userId, password] of [['admin', 'Admin!2345'], ['user', 'User!2345'], ['dev', 'Dev!23456']]) {
  test('every menu entry of ' + userId + ' opens a screen with content and no refused call', async () => {
    await enter(userId, password);
    const links = await page.locator('.v-app nav a[data-link]').evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')));
    assert.ok(links.length >= 5, 'the menu has screens: ' + links.length);
    for (const href of links) {
      problems.length = 0;
      await page.evaluate((h) => { location.hash = h; }, href);
      await page.waitForSelector('main h2');
      await page.waitForTimeout(150);
      assert.equal(await page.locator('main .v-app__error').count(), 0, userId + ' ' + href + ' shows the load error');
      assert.ok((await page.locator('main').innerText()).trim().length > 10, userId + ' ' + href + ' is empty');
      assert.deepEqual(problems.filter((p) => !/401 \(Unauthorized\)/.test(p)), [], userId + ' ' + href);
    }
  });
}

test('a phone-sized screen: the shell has no sideways scroll, the menu starts closed', async () => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('form[data-action="v-login"]');
  await signIn('user', 'User!2345');
  await page.waitForSelector('.v-app');
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  assert.equal(await page.getAttribute('.v-app', 'data-state'), 'collapsed', 'the menu starts closed on a phone');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'no sideways scroll: ' + await page.evaluate(() => document.documentElement.scrollWidth));
});
