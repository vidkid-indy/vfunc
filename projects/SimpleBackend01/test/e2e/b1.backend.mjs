// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01 against the real SimpleBackend01 (stage B1: sign in and out, lock, register, the
// one-time code and the lost-password flow, my page, the session cookie). It starts the server from
// the built jar (profiles demo + e2e, a free port, in-memory H2), opens the page with ?mode=http in
// a real browser (VF_BROWSER, default Chromium) and reads the one-time codes from the "sent mail
// box" of the e2e profile. Run with `npm run test:backend` (needs a JDK 17+ and `./gradlew bootJar`
// done once; the script does it when the jar is missing).

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startBackend } from './backend.mjs';

let browser;
let backend;
let origin;
let context;
let page;
const problems = [];

before(async () => {
  backend = await startBackend();
  origin = backend.origin;
  browser = await launchBrowser();
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (backend) await backend.close();
});

beforeEach(async () => {
  await backend.reset();
  if (context) await context.close();
  problems.length = 0;
  context = await browser.newContext({ locale: 'en-US' });
  page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text());
  });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('request', (req) => { if (!/^(data|blob):/.test(req.url()) && new URL(req.url()).origin !== origin) problems.push('external request: ' + req.url()); });
  // "Not signed in yet" is a normal answer (401) of auth.me on a fresh page; the browser logs it as an error.
  page.on('response', (res) => {
    if (res.status() >= 400 && !(res.status() === 401 && /\/api\/auth\/me$/.test(res.url()))) problems.push('HTTP ' + res.status() + ': ' + res.url());
  });
  await page.goto(origin + '/projects/SimpleFrontend01/?mode=http', { waitUntil: 'load' });
  await page.waitForSelector('form[data-action="v-login"]', { timeout: 60000 });
  // Chromium prints the 401 of auth.me as a console error.
  problems.length = 0;
});

const dialog = () => page.locator('[role="dialog"]').last();
const known = (list) => list.filter((p) => !/401 \(Unauthorized\)/.test(p));

async function signIn(userId, password) {
  await page.getByLabel('User id').fill(userId);
  await page.locator('input[name="password"]').first().fill(password);
  await clickSignIn();
}

/** Clicks "Sign in" and waits for the answer (a real server hashes passwords slowly: do not click again before it answers). */
async function clickSignIn() {
  const answered = page.waitForResponse((res) => res.url().endsWith('/api/auth/login'));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await answered;
}

const mailedCode = (email) => backend.mailedCode(email);

async function closeWelcome() {
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
}

test('the login page reads the public calls: notices, questions, the licenses notice, the terms', async () => {
  assert.equal(await page.isVisible('[data-ref="notices"] li:has-text("Welcome to SimpleFrontend01")'), true);
  assert.equal(await page.isVisible('[data-ref="faq"] li:has-text("How do I sign in?")'), true);
  assert.equal(await page.locator('[data-ref="notices"] li:has-text("A private")').count(), 0);
  await page.getByRole('button', { name: 'Open source licenses' }).click();
  await dialog().locator('button[aria-expanded]').first().waitFor();
  assert.equal(await dialog().locator('button[aria-expanded]').count(), 4);
  await dialog().getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.getByRole('button', { name: 'Terms of use' }).click();
  await dialog().locator('.sf-message').waitFor();
  assert.match(await dialog().innerText(), /sample terms/);
  assert.deepEqual(known(problems), []);
});

test('a wrong password is refused with the same words, five of them lock the account, the right one does not unlock it', async () => {
  await signIn('user', 'nope');
  await page.waitForSelector('[data-ref="error"]:has-text("The user id or the password is wrong.")');
  // VLoginForm clears the password after a refusal, so each try types it again.
  for (let i = 0; i < 5; i += 1) {
    await page.locator('input[name="password"]').first().fill('nope');
    await clickSignIn();
  }
  await page.waitForSelector('[data-ref="error"]:has-text("locked")');
  await page.locator('input[name="password"]').first().fill('User!2345');
  await clickSignIn();
  await page.waitForSelector('[data-ref="error"]:has-text("locked")');
  assert.equal(await page.locator('.v-app').count(), 0);
});

test('the user signs in: the shell shows who, the menu of the role; the cookie is HttpOnly and SameSite=Strict; signing out ends the session', async () => {
  await signIn('user', 'User!2345');
  await page.waitForSelector('.v-app');
  await closeWelcome();
  assert.equal(await page.isVisible('.v-app__header >> text=Una User (User)'), true);
  // (the groups stay folded until the dashboard of B2 loads, so read the text, not what is visible)
  const menu = await page.locator('.v-app nav').textContent();
  assert.match(menu, /Notices/);
  assert.doesNotMatch(menu, /Users and access|System|Operations/);
  const cookies = (await context.cookies()).filter((c) => c.name === 'SBSESSION');
  assert.equal(cookies.length, 1);
  assert.equal(cookies[0].httpOnly, true);
  // (WebKit reports SameSite wrongly through Playwright, so the attribute is read from the header the server sends)
  const answer = await fetch(origin + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'vfunc' }, body: JSON.stringify({ userId: 'dev', password: 'Dev!23456' }) });
  const header = answer.headers.get('set-cookie') || '';
  assert.match(header, /SBSESSION=/);
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=Strict/i);
  assert.equal(await page.evaluate(() => document.cookie.indexOf('SBSESSION')), -1, 'script cannot read the session cookie');
  // A reload keeps the session (auth.me knows the cookie) ...
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.v-app');
  // ... and signing out ends it on the server too.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForSelector('form[data-action="v-login"]');
  const me = await page.evaluate(async () => (await fetch('/api/auth/me', { credentials: 'same-origin' })).status);
  assert.equal(me, 401);
});

test('the server refuses a change that does not look like our page, whoever sends it', async () => {
  const send = (headers, body, type) => fetch(origin + '/api/auth/login', { method: 'POST', headers: Object.assign({ 'Content-Type': type || 'application/json' }, headers), body: body || '{"userId":"user","password":"User!2345"}' });
  assert.equal((await send({})).status, 403, 'no X-Requested-With');
  assert.equal((await send({ 'X-Requested-With': 'vfunc' }, 'userId=user&password=x', 'application/x-www-form-urlencoded')).status, 403, 'a form post');
  assert.equal((await send({ 'X-Requested-With': 'vfunc', Origin: 'https://evil.example' })).status, 403, 'another origin');
  assert.equal((await send({ 'X-Requested-With': 'vfunc', Origin: origin })).status, 200);
  assert.equal((await fetch(origin + '/api/users')).status, 401, 'a call that needs a sign-in');
  assert.equal((await fetch(origin + '/api/nothing')).status, 404);
  assert.equal((await fetch(origin + '/internal/CLAUDE.md')).status, 404);
});

test('a body of unknown length (chunked) is refused for a change, and the logs give their times the way the mock server does', async () => {
  const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"userId":"user","password":"User!2345"}')); c.close(); } });
  const chunked = await fetch(origin + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'vfunc' }, body: stream, duplex: 'half' });
  assert.equal(chunked.status, 411, 'a chunked change');
  const signedIn = await fetch(origin + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'vfunc' }, body: JSON.stringify({ userId: 'admin', password: 'Admin!2345' }) });
  assert.equal(signedIn.status, 200);
  const cookie = (signedIn.headers.get('set-cookie') || '').split(';')[0];
  const logs = await (await fetch(origin + '/api/accesslogs', { headers: { Cookie: cookie } })).json();
  assert.ok(logs.items.length > 0);
  for (const row of logs.items) assert.match(row.created_at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});

test('every error code the screens know has words in both languages, and the server\'s codes are among them', async () => {
  const { readFileSync } = await import('node:fs');
  const root = new URL('../../../', import.meta.url);
  const source = readFileSync(new URL('SimpleFrontend01/js/common/errors.js', root), 'utf8');
  const known = [...source.match(/KNOWN = \[([\s\S]*?)\];/)[1].matchAll(/'([A-Z_]+)'/g)].map((m) => m[1]);
  for (const lang of ['en', 'ko']) {
    const words = JSON.parse(readFileSync(new URL(`SimpleFrontend01/locales/${lang}.json`, root), 'utf8')).error;
    for (const code of known) assert.ok(words[code], `${lang}: error.${code}`);
  }
  // the codes of the answers the page can meet that are about the person's input or the server's state
  for (const code of ['TOO_LONG', 'BAD_REQUEST', 'LAST_ADMIN', 'TARGET_REQUIRED', 'TOO_MANY_REQUESTS', 'INTERNAL_ERROR']) assert.ok(known.includes(code), code);
});

test('register: errors come from the server, a new account waits for approval and is told so only with the right password', async () => {
  await page.getByRole('button', { name: 'Create an account' }).click();
  await dialog().waitFor();
  await page.waitForSelector('[data-rule="match"]');
  await dialog().locator('input[name="password"]').fill('Abcd!2345');
  await dialog().locator('input[name="confirm"]').fill('Abcd!2345');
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
  await signIn('newcomer', 'wrongOne!1');
  await page.waitForSelector('[data-ref="error"]:has-text("The user id or the password is wrong.")');
  await page.locator('input[name="password"]').first().fill('Abcd!2345');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("waiting for approval")');
});

test('forgot password: a code by mail (a wrong one is refused), a new password the user types, the old one stops working', async () => {
  await page.getByRole('button', { name: 'Forgot your password?' }).click();
  await dialog().waitFor();
  await page.getByLabel('User id').last().fill('user');
  await page.getByRole('button', { name: 'Send a code' }).click();
  await page.getByLabel('Code').waitFor();
  assert.equal(await page.locator('[data-ref="mock"]').count(), 0, 'a real server never shows the code');
  const code = await mailedCode('user@example.test');
  await page.getByLabel('Code').fill(code === '000000' ? '111111' : '000000');
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("The code is wrong.")');
  await page.getByLabel('Code').fill(code);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.waitForSelector('form[data-action="forgot-set"]');
  await page.locator('input[name="newPassword"]').fill('weak');
  await page.locator('input[name="newConfirm"]').fill('weak');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await page.waitForSelector('[data-ref="error"]:has-text("does not follow the rules")');
  await page.locator('input[name="newPassword"]').fill('Fresh!23456');
  await page.locator('input[name="newConfirm"]').fill('Fresh!23456');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await page.waitForSelector('[data-ref="done"]');
  await page.getByRole('button', { name: 'Close', exact: true }).last().click();
  await dialog().waitFor({ state: 'detached' });
  await signIn('user', 'User!2345');
  await page.waitForSelector('[data-ref="error"]:has-text("The user id or the password is wrong.")');
  await signIn('user', 'Fresh!23456');
  await page.waitForSelector('.v-app');
});

test('my page: the name changes in the header; a new password is proved by a code, ends the other session, and signs in', async () => {
  await signIn('user', 'User!2345');
  await page.waitForSelector('.v-app');
  await closeWelcome();
  // A second session of the same account (another browser).
  const other = await browser.newContext({ locale: 'en-US' });
  const otherPage = await other.newPage();
  await otherPage.goto(origin + '/projects/SimpleFrontend01/?mode=http', { waitUntil: 'load' });
  await otherPage.waitForSelector('form[data-action="v-login"]');
  await otherPage.getByLabel('User id').fill('user');
  await otherPage.locator('input[name="password"]').first().fill('User!2345');
  await otherPage.getByRole('button', { name: 'Sign in' }).click();
  await otherPage.waitForSelector('.v-app');

  await page.getByRole('button', { name: 'My page' }).click();
  await dialog().locator('input[name="name"]').fill('Una Changed');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.waitForSelector('.v-app:has-text("Una Changed (User)")');

  await page.getByRole('button', { name: 'My page' }).click();
  await dialog().locator('input[name="currentPassword"]').fill('User!2345');
  await dialog().locator('input[name="newPassword"]').fill('Brand!2345a');
  await dialog().locator('input[name="passwordConfirm"]').fill('Brand!2345a');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await page.getByLabel('Code').waitFor();
  await page.getByLabel('Code').fill(await mailedCode('user@example.test'));
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });

  // The session that changed the password stays; the other one ended.
  const here = await page.evaluate(async () => (await fetch('/api/auth/me', { credentials: 'same-origin' })).status);
  const there = await otherPage.evaluate(async () => (await fetch('/api/auth/me', { credentials: 'same-origin' })).status);
  assert.equal(here, 200);
  assert.equal(there, 401);
  await other.close();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForSelector('form[data-action="v-login"]');
  await signIn('user', 'Brand!2345a');
  await page.waitForSelector('.v-app');
});
