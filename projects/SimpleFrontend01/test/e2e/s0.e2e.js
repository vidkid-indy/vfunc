// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, step S0 (projects/SimpleFrontend01) in a real browser (VF_BROWSER, default
// Chromium), run by `npm run test:examples`: the page starts under its strict CSP with the mock
// server (sql.js from the CDN, with SRI), the first screen is a layer 3 form fed by the API and the
// dictionary, the language switches, and the calls of the mock server behave like a server.
// The calls run in the page with the app's own api client (a dynamic import, never a string of code:
// the CSP has no unsafe-eval).

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startServer } from '../../../../layer1/test/e2e/serve.mjs';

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
  await page.goto(server.origin + '/projects/SimpleFrontend01/', { waitUntil: 'load' });
  await page.waitForSelector('main [data-action="row"]', { timeout: 60000 });
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

test('the page starts under its CSP: the mock database is made, the first screen has its rows', async () => {
  assert.equal(await page.title(), 'SimpleFrontend01');
  assert.equal(await page.locator('main [data-action="row"]').count(), 6, 'the first page of the 12 codes');
  assert.equal(await page.isVisible('main h2:has-text("Common codes")'), true);
  assert.deepEqual(problems, []);
});

test('names come from the dictionary in the language in use; the search by group narrows the grid', async () => {
  assert.equal(await page.isVisible('main td:has-text("Free board")'), true, 'a code name of the first page, from the dictionary');
  await page.selectOption('main select', 'FAQ_CAT');
  await page.click('main button:has-text("Search")');
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 4);
  assert.equal(await page.isVisible('main td:has-text("Account and access")'), true);
  assert.equal(await page.isVisible('main td:has-text("FAQ category")'), true, 'the group name is a dictionary text too');
});

test('the language switches: fixed texts and dictionary texts follow', async () => {
  await page.click('header [data-value="ko"]');
  await page.waitForSelector('main h2:has-text("공통 코드")');
  await page.waitForSelector('main td:has-text("계정과 권한")');
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  await page.click('header [data-value="en"]');
  await page.waitForSelector('main h2:has-text("Common codes")');
  assert.deepEqual(problems, []);
});

test('auth: a wrong password and an unknown account get the same answer; the right one starts the session', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = {};
    for (const [key, body] of [['unknown', { userId: 'nobody', password: 'x' }], ['wrong', { userId: 'user', password: 'x' }]]) {
      try { await call('auth.login', body); out[key] = 'no error'; } catch (e) { out[key] = e.code + ' ' + e.status + ' ' + e.message; }
    }
    try { await call('auth.me'); out.beforeLogin = 'no error'; } catch (e) { out.beforeLogin = e.code + ' ' + e.status; }
    out.user = await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.me = await call('auth.me');
    await call('auth.logout');
    try { await call('auth.me'); out.afterLogout = 'no error'; } catch (e) { out.afterLogout = e.code; }
    return out;
  });
  assert.equal(result.unknown, result.wrong);
  assert.match(result.wrong, /^BAD_LOGIN 401/);
  assert.equal(result.beforeLogin, 'UNAUTHENTICATED 401');
  assert.deepEqual(result.user, { id: 'user', name: 'Una User', email: 'user@example.test', roles: ['R_USER'] });
  assert.deepEqual(result.me, result.user);
  assert.equal(result.afterLogout, 'UNAUTHENTICATED');
});

test('auth: five wrong passwords lock the account for a while, even for the right password', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = { codes: [] };
    for (let i = 0; i < 5; i += 1) {
      try { await call('auth.login', { userId: 'dev', password: 'wrong' + i }); } catch (e) { out.codes.push(e.code); }
    }
    try { await call('auth.login', { userId: 'dev', password: 'Dev!23456' }); out.right = 'signed in'; } catch (e) { out.right = e.code; }
    return out;
  });
  assert.deepEqual(result.codes, ['BAD_LOGIN', 'BAD_LOGIN', 'BAD_LOGIN', 'BAD_LOGIN', 'BAD_LOGIN']);
  assert.equal(result.right, 'LOCKED');
});

test('menus: each role gets its own tree, groups only when a screen inside is allowed; config needs a session', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = {};
    const count = (tree) => tree.reduce((n, item) => n + 1 + count(item.children), 0);
    try { await call('config.all'); out.anonymous = 'no error'; } catch (e) { out.anonymous = e.code; }
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const admin = await call('menus.mine');
    out.admin = { roots: admin.map((m) => m.id), total: count(admin) };
    out.config = (await call('config.all')).length;
    await call('auth.logout');
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    const user = await call('menus.mine');
    out.user = { roots: user.map((m) => m.id), total: count(user) };
    await call('auth.logout');
    return out;
  });
  assert.equal(result.anonymous, 'UNAUTHENTICATED');
  assert.deepEqual(result.admin.roots, ['home', 'admin', 'content', 'system', 'ops']);
  assert.equal(result.admin.total, 24);
  assert.equal(result.config, 12);
  assert.deepEqual(result.user.roots, ['home', 'content']);
  assert.equal(result.user.total, 7);
});

test('the dictionary of a language is a flat list of texts; an unknown call is refused', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = {};
    const ko = await call('dictionary.byLang', { lang: 'ko' });
    out.ko = ko['menu.home'];
    out.size = Object.keys(ko).length;
    try { await call('no.such'); out.unknown = 'no error'; } catch (e) { out.unknown = e.code; }
    out.groups = (await call('codes.groups')).length;
    return out;
  });
  assert.equal(result.ko, '홈');
  assert.equal(result.size, 39);
  assert.equal(result.unknown, 'UNKNOWN_CALL');
  assert.equal(result.groups, 3);
  assert.deepEqual(problems, []);
});
