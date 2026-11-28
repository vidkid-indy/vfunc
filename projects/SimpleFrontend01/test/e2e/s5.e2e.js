// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, step S5 in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples`: the parts that close the sample: the terms and the privacy policy that
// follow the settings, the open source licenses notice, and "My page" (name, e-mail, a new password
// proved by a one-time code). The first tests are the server; the others drive the screens. Each test
// starts from a fresh page (a new mock database, nobody signed in). Selectors use roles, labels and
// visible text (rule 21).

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

const dialog = () => page.locator('[role="dialog"], [role="alertdialog"]').last();
const toast = (text) => page.getByText(text);

/** Signs in and closes the welcome popup. */
async function signIn(userId, password) {
  await page.locator('input[name="userId"]').fill(userId);
  await page.locator('input[name="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.waitForSelector('.v-app');
}

// --- the server ------------------------------------------------------------------------------

test('my account: the name and the e-mail are checked; a new password needs the current one, the rules, and the ticket of a one-time code; the license list is public', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    const out = {};
    out.anonymous = await code('me.save', { name: 'x' });
    out.licensesPublic = (await call('licenses.public')).length;
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.noName = await code('me.save', { name: ' ' });
    out.badEmail = await code('me.save', { name: 'Una', email: 'not-an-address' });
    out.renamed = (await call('me.save', { name: 'Una U.', email: 'una@example.test' })).name;
    out.me = (await call('auth.me')).name + '|' + (await call('auth.me')).email;
    const next = { currentPassword: 'User!2345', newPassword: 'Brand!2345a', passwordConfirm: 'Brand!2345a' };
    out.wrongCurrent = await code('me.save', { name: 'Una U.', currentPassword: 'nope', newPassword: 'Brand!2345a', passwordConfirm: 'Brand!2345a' });
    out.weak = await code('me.save', { name: 'Una U.', currentPassword: 'User!2345', newPassword: 'short', passwordConfirm: 'short' });
    out.same = await code('me.save', { name: 'Una U.', currentPassword: 'User!2345', newPassword: 'User!2345', passwordConfirm: 'User!2345' });
    out.noTicket = await code('me.save', Object.assign({ name: 'Una U.' }, next));
    out.badTicket = await code('me.save', Object.assign({ name: 'Una U.', ticket: 'forged' }, next));
    const sent = await call('otp.send', { target: 'user' });
    const ticket = (await call('otp.verify', { target: 'user', code: sent.mockCode || await window.__mailedCode('una@example.test') })).ticket;
    out.changed = await code('me.save', Object.assign({ name: 'Una U.', ticket }, next));
    out.ticketOnce = await code('me.save', Object.assign({ name: 'Una U.', ticket }, { currentPassword: 'Brand!2345a', newPassword: 'Other!23456b', passwordConfirm: 'Other!23456b' }));
    await call('auth.logout');
    out.oldPassword = await code('auth.login', { userId: 'user', password: 'User!2345' });
    out.newPassword = await code('auth.login', { userId: 'user', password: 'Brand!2345a' });
    // A license that is not in use leaves the public list.
    await call('auth.logout');
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const lib = (await call('licenses.list', { q: 'xlsx' }))[0];
    await call('licenses.save', { id: lib.license_id, libraryName: lib.library_name, licenseType: lib.license_type, isActive: false });
    out.afterOff = (await call('licenses.public')).length;
    return out;
  });
  assert.deepEqual(result, {
    anonymous: 'UNAUTHENTICATED', licensesPublic: 4, noName: 'NAME_REQUIRED', badEmail: 'BAD_VALUE', renamed: 'Una U.', me: 'Una U.|una@example.test',
    wrongCurrent: 'WRONG_PASSWORD', weak: 'BAD_PASSWORD', same: 'SAME_PASSWORD', noTicket: 'BAD_TICKET', badTicket: 'BAD_TICKET', changed: 'ok', ticketOnce: 'BAD_TICKET',
    oldPassword: 'BAD_LOGIN', newPassword: 'ok', afterOff: 3
  });
});

// --- the screens -----------------------------------------------------------------------------

test('the login page: the licenses notice lists the libraries, and the terms and the privacy policy are the messages the settings name', async () => {
  await page.getByRole('button', { name: 'Open source licenses' }).click();
  await dialog().locator('button[aria-expanded]').first().waitFor();
  assert.equal(await dialog().locator('button[aria-expanded]').count(), 4);
  const first = dialog().locator('button[aria-expanded]').filter({ hasText: 'xlsx' });
  assert.match(await first.innerText(), /xlsx 0\.20\.3 — Apache-2\.0/);
  await first.click();
  assert.match(await dialog().innerText(), /SheetJS/);
  await dialog().getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  // The privacy policy names who answers questions.
  await page.getByRole('button', { name: 'Privacy policy' }).click();
  await dialog().locator('[data-ref="officer"]').waitFor();
  assert.match(await dialog().innerText(), /Privacy questions: privacy@example\.test/);
  await dialog().getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  // The terms follow the setting: the administrator points TERMS_MSG_KEY at the privacy message.
  await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    await call('config.save', { key: 'TERMS_MSG_KEY', value: 'MSG_PRIVACY' });
    await call('auth.logout');
  });
  await page.getByRole('button', { name: 'Terms of use' }).click();
  await dialog().locator('.sf-message').waitFor();
  assert.match(await dialog().innerText(), /sample privacy policy/);
  assert.deepEqual(problems, []);
});

test('my page: the name changes in the header, a mismatch and a wrong current password are refused, a new password is proved by a one-time code and signs in', async () => {
  await signIn('user', 'User!2345');
  await page.getByRole('button', { name: 'My page' }).click();
  assert.equal(await dialog().locator('input[name="userId"]').inputValue(), 'user');
  assert.equal(await dialog().locator('input[name="userId"]').isDisabled() || await dialog().locator('input[name="userId"]').getAttribute('readonly') !== null, true, 'the id is not theirs to change');
  await dialog().locator('input[name="name"]').fill('Una Changed');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.waitForSelector('.v-app:has-text("Una Changed (User)")');
  // The new passwords must be the same.
  await page.getByRole('button', { name: 'My page' }).click();
  await dialog().locator('input[name="currentPassword"]').fill('User!2345');
  await dialog().locator('input[name="newPassword"]').fill('Brand!2345a');
  await dialog().locator('input[name="passwordConfirm"]').fill('Brand!2345b');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await dialog().locator('[data-ref="error"]:has-text("not the same")').waitFor();
  // A wrong current password is refused after the one-time code.
  await dialog().locator('input[name="passwordConfirm"]').fill('Brand!2345a');
  await dialog().locator('input[name="currentPassword"]').fill('wrong');
  await dialog().getByRole('button', { name: 'Save' }).click();
  const digits = await otpCode(page, server, 'user@example.test');
  await page.getByLabel('Code').fill(digits);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.locator('[data-ref="error"]:has-text("current password is wrong")').waitFor();
  // The right one, and a new code.
  await dialog().locator('input[name="currentPassword"]').fill('User!2345');
  await dialog().getByRole('button', { name: 'Save' }).click();
  const digits2 = await otpCode(page, server, 'user@example.test');
  await page.getByLabel('Code').fill(digits2);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForSelector('form[data-action="v-login"]');
  await signIn('user', 'Brand!2345a');
  assert.deepEqual(problems, []);
});
