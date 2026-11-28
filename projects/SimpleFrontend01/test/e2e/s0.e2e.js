// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, the mock server (S0, S1) in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples`: the page starts under its strict CSP with the mock server (sql.js from
// vendor/; a request to another host fails every test) and the calls of the mock server behave like a server: sessions, locks, roles,
// registration, one-time codes. The screens are in s1.e2e.js.
// The calls run in the page with the app's own api client (a dynamic import, never a string of code:
// the CSP has no unsafe-eval).

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startTarget, expectedHttpNoise, expectedHttpConsole, installHelpers } from './target.mjs';

let browser;
let server; // the target: the mock page server, or the real back end
let page;
let context;
const problems = [];

before(async () => {
  server = await startTarget();
  await server.reset();
  browser = await launchBrowser();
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
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

/** A new page: the mock database starts again from its seed (an earlier test may have changed accounts). */
async function fresh() {
  await server.reset(); // (the real back end: empty tables filled again, every session ended)
  await context.clearCookies();
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('form[data-action="v-login"]', { timeout: 60000 });
}

test('the page starts under its CSP with the mock database: the visitor sees the login page, nothing is logged', async () => {
  assert.equal(await page.title(), 'SimpleFrontend01');
  assert.equal(await page.isVisible('form[data-action="v-login"]'), true);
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
    try { await call('codes.groups'); out.groups = 'no error'; } catch (e) { out.groups = e.code; }
    return out;
  });
  assert.equal(result.ko, '홈');
  assert.equal(result.size, 43);
  assert.equal(result.unknown, 'UNKNOWN_CALL');
  assert.equal(result.groups, 'UNAUTHENTICATED', 'the codes are for a signed-in user');
  assert.deepEqual(problems, []);
});

test('register: the server checks the id, the password and the agreements again; a taken id is refused; the account waits for approval', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = {};
    const good = { userId: 'fresh1', password: 'Abcd!2345', passwordConfirm: 'Abcd!2345', name: 'Fresh', agreeTerms: true, agreePrivacy: true };
    const code = async (body) => { try { await call('auth.register', body); return 'ok'; } catch (e) { return e.code; } };
    out.badId = await code({ ...good, userId: 'a b' });
    out.shortPw = await code({ ...good, password: 'Ab!1', passwordConfirm: 'Ab!1' });
    out.noUpper = await code({ ...good, password: 'abcd!2345', passwordConfirm: 'abcd!2345' });
    out.mismatch = await code({ ...good, passwordConfirm: 'Different!2345' });
    out.noName = await code({ ...good, name: ' ' });
    out.noAgree = await code({ ...good, agreePrivacy: false });
    out.taken = await code({ ...good, userId: 'admin' });
    out.created = await call('auth.register', good);
    try { await call('auth.login', { userId: 'fresh1', password: 'Abcd!2345' }); out.login = 'signed in'; } catch (e) { out.login = e.code; }
    return out;
  });
  assert.deepEqual(result, {
    badId: 'BAD_USER_ID', shortPw: 'BAD_PASSWORD', noUpper: 'BAD_PASSWORD', mismatch: 'BAD_PASSWORD', noName: 'NAME_REQUIRED',
    noAgree: 'AGREE_REQUIRED', taken: 'DUPLICATE_ID', created: { userId: 'fresh1', status: 'PENDING' }, login: 'PENDING'
  });
});

test('one-time codes: no code, a wrong one, too many tries; a ticket is used once and only for its user id; the new password signs in', async () => {
  await fresh();
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = {};
    const code = async (name, body) => { try { return await call(name, body); } catch (e) { return e.code; } };
    const fresh = { newPassword: 'Fresh!23456', passwordConfirm: 'Fresh!23456' };
    out.none = await code('otp.verify', { target: 'user', code: '123456' });
    out.noTicket = await code('auth.resetPassword', Object.assign({ userId: 'user', ticket: 'nope' }, fresh));
    let sent = await call('otp.send', { target: 'user' });
    sent.mockCode = sent.mockCode || await window.__mailedCode('user@example.test');
    out.digits = /^\d{6}$/.test(sent.mockCode);
    out.wrong = await code('otp.verify', { target: 'user', code: sent.mockCode === '111111' ? '222222' : '111111' });
    const verified = await call('otp.verify', { target: 'user', code: sent.mockCode });
    out.again = await code('otp.verify', { target: 'user', code: sent.mockCode });
    out.otherUser = await code('auth.resetPassword', Object.assign({ userId: 'dev', ticket: verified.ticket }, fresh));
    out.weak = await code('auth.resetPassword', { userId: 'user', ticket: verified.ticket, newPassword: 'weak', passwordConfirm: 'weak' });
    out.reset = await call('auth.resetPassword', Object.assign({ userId: 'user', ticket: verified.ticket }, fresh));
    out.reuse = await code('auth.resetPassword', Object.assign({ userId: 'user', ticket: verified.ticket }, fresh));
    out.loginNew = (await call('auth.login', { userId: 'user', password: 'Fresh!23456' })).id;
    await call('auth.logout');
    sent = await call('otp.send', { target: 'dev' });
    sent.mockCode = sent.mockCode || await window.__mailedCode('dev@example.test');
    const tries = [];
    for (let i = 0; i < 6; i += 1) tries.push(await code('otp.verify', { target: 'dev', code: sent.mockCode === '111111' ? '222222' : '111111' }));
    out.tries = tries;
    return out;
  });
  assert.equal(result.none, 'OTP_EXPIRED');
  assert.equal(result.noTicket, 'BAD_TICKET');
  assert.equal(result.digits, true);
  assert.equal(result.wrong, 'OTP_WRONG');
  assert.equal(result.again, 'OTP_EXPIRED', 'a code is checked once');
  assert.equal(result.otherUser, 'BAD_TICKET', 'a ticket belongs to the user id it was made for');
  assert.equal(result.weak, 'BAD_PASSWORD', 'a weak password is refused before the ticket is used up');
  assert.deepEqual(result.reset, { ok: true }, 'and nothing secret comes back');
  assert.equal(result.reuse, 'BAD_TICKET', 'and is used once');
  assert.equal(result.loginNew, 'user');
  assert.deepEqual(result.tries, ['OTP_WRONG', 'OTP_WRONG', 'OTP_WRONG', 'OTP_WRONG', 'OTP_WRONG', 'OTP_TOO_MANY']);
});

test('the dashboard numbers depend on the role; the latest posts leave out the secret ones; popups need a session', async () => {
  await fresh();
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const out = {};
    try { await call('boards.latest', { type: 'FREE', limit: 5 }); out.freeAnon = 'no error'; } catch (e) { out.freeAnon = e.code; }
    out.noticesAnon = (await call('boards.latest', { type: 'NOTICE', limit: 5 })).length;
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.latest = (await call('boards.latest', { type: 'FREE', limit: 5 })).length;
    await call('auth.logout');
    out.qnaPublic = (await call('boards.latest', { type: 'QNA' })).length;
    try { await call('boards.popups'); out.popupsAnon = 'no error'; } catch (e) { out.popupsAnon = e.code; }
    try { await call('dashboard.stats'); out.statsAnon = 'no error'; } catch (e) { out.statsAnon = e.code; }
    const shape = async (userId, password) => {
      await call('auth.login', { userId, password });
      const s = await call('dashboard.stats');
      const popups = await call('boards.popups');
      await call('auth.logout');
      return { users: !!s.users, qnaWaiting: s.qnaWaiting !== null, apis: s.apis ? s.apis.total : null, notices: s.notices.length, popups: popups.map((p) => p.title) };
    };
    out.user = await shape('user', 'User!2345');
    out.admin = await shape('admin', 'Admin!2345');
    out.dev = await shape('dev', 'Dev!23456');
    return out;
  });
  assert.equal(result.freeAnon, 'UNAUTHENTICATED', 'the titles of the free board are for the members');
  assert.ok(result.noticesAnon > 0, 'the notices are public');
  assert.equal(result.latest, 2);
  assert.equal(result.qnaPublic, 0, 'the questions are not on the public page');
  assert.equal(result.popupsAnon, 'UNAUTHENTICATED');
  assert.equal(result.statsAnon, 'UNAUTHENTICATED');
  assert.deepEqual(result.user, { users: false, qnaWaiting: false, apis: null, notices: 2, popups: ['Welcome to SimpleFrontend01'] });
  assert.deepEqual(result.admin, { users: true, qnaWaiting: true, apis: 5, notices: 2, popups: ['Welcome to SimpleFrontend01'] });
  assert.deepEqual(result.dev, { users: false, qnaWaiting: false, apis: 5, notices: 2, popups: ['Welcome to SimpleFrontend01'] });
  assert.deepEqual(problems, []);
});
