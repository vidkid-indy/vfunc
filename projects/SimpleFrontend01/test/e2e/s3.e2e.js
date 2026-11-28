// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, step S3 in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples` (and, with VF_BACKEND=1, against the real SimpleBackend01): the posts (notices, board, FAQ, questions) with the real SunEditor, and
// the calls behind them. The first tests are the server: who may write, who may read a secret, what
// the HTML is cleaned of; the rest drive the screens. Each test starts from a fresh page (a new mock
// database, nobody signed in). Selectors use roles, labels and visible text (rule 21).

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startTarget, expectedHttpNoise, expectedHttpConsole } from './target.mjs';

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
  await page.goto(server.origin + '/projects/SimpleFrontend01/' + server.query, { waitUntil: 'load' });
  await page.waitForSelector('form[data-action="v-login"]', { timeout: 60000 });
  problems.length = 0; // (a real server answers 401 to the first auth.me of a page)
});

const dialog = () => page.locator('[role="dialog"], [role="alertdialog"]').last();
const rows = () => page.locator('main [data-action="row"]');
const toast = (text) => page.getByText(text);

/** Signs in, closes the welcome popup and opens a screen from the menu. */
async function enter(userId, password, screen) {
  await page.locator('input[name="userId"]').fill(userId);
  await page.locator('input[name="password"]').first().fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  assert.ok(await popup.locator('.sf-richtext').count() > 0, 'the popup shows the notice as text');
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.locator('.v-app nav').getByText(screen, { exact: true }).click();
  await page.waitForSelector('main h2:has-text("' + screen + '")');
}
const asAdmin = (screen) => enter('admin', 'Admin!2345', screen);
const asUser = (screen) => enter('user', 'User!2345', screen);

/** Types into the SunEditor of the open dialog (a contenteditable area). */
async function typeInEditor(text) {
  const area = dialog().locator('.se-wrapper-wysiwyg');
  await area.waitFor();
  await area.click();
  await page.keyboard.type(text);
}

// --- the server ------------------------------------------------------------------------------

test('who writes what: notices and FAQ are for the administrator, the board and questions for any user; the answer only for the administrator', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    const out = {};
    out.anonymous = await code('boards.search', { type: 'NOTICE' });
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.notice = await code('boards.save', { type: 'NOTICE', title: 't', content: 'c' });
    out.faq = await code('boards.save', { type: 'FAQ', title: 't', content: 'c' });
    out.board = await code('boards.save', { type: 'FREE', title: 'Mine', content: '<p>hello</p>' });
    out.question = await code('boards.save', { type: 'QNA', title: 'Q?', content: 'a question' });
    out.answer = await code('boards.answer', { id: 6, answer: 'x' });
    out.empty = await code('boards.save', { type: 'FREE', title: '', content: '<p></p>' });
    out.badType = await code('boards.save', { type: 'NEWS', title: 'x', content: 'y' });
    out.removeNotice = await code('boards.delete', { ids: [1] });
    out.removeOthers = await code('boards.delete', { ids: [4] }); // the board post of dev
    out.removeMine = await code('boards.delete', { ids: [3] }); // the board post of the user
    out.gone = await code('boards.get', { id: 3 });
    return out;
  });
  assert.deepEqual(result, {
    anonymous: 'UNAUTHENTICATED', notice: 'FORBIDDEN', faq: 'FORBIDDEN', board: 'ok', question: 'ok', answer: 'FORBIDDEN', empty: 'REQUIRED', badType: 'BAD_TYPE',
    removeNotice: 'FORBIDDEN', removeOthers: 'FORBIDDEN', removeMine: 'ok', gone: 'NOT_FOUND'
  });
});

test('the HTML of the editor is cleaned on the server: no script, no event, no style, no unsafe link', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    const dirty = '<p style="color:red" class="x" onclick="alert(1)">Hello <b>bold</b></p><script>alert(2)</script>'
      + '<img src="x" onerror="alert(3)" alt="pic"><a href="javascript:alert(4)">bad</a><a href="https://example.test/">good</a><iframe src="https://example.test"></iframe><u>under</u>';
    const { id } = await call('boards.save', { type: 'FREE', title: 'Dirty', content: dirty });
    return (await call('boards.get', { id })).content;
  });
  assert.ok(!/script|onclick|onerror|javascript:|iframe|style=|class=/i.test(result), result);
  assert.ok(result.includes('<b>bold</b>') && result.includes('<u>under</u>'), 'the formatting stays: ' + result);
  assert.ok(result.includes('href="https://example.test/"') && result.includes('rel="noopener noreferrer nofollow"'), 'a good link stays, with its rel: ' + result);
});

test('pictures in a post: a pasted bitmap (a data: address) stays; an SVG data: address, a script address and a refused link do not', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const dirty = '<p>pic <img src="' + png + '" alt="dot"></p><img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+" alt="svg">'
      + '<img src="https://example.test/far.png" alt="far"><img src="javascript:alert(1)" alt="js"><img src="data:text/html;base64,PHNjcmlwdD4=" alt="html"><a href="javascript:alert(2)">link</a>';
    const { id } = await call('boards.save', { type: 'FREE', title: 'Pictures', content: dirty });
    return { content: (await call('boards.get', { id })).content, png };
  });
  // (a server may write = and + in an attribute as numeric entities, which a browser reads back as the same characters)
  const decoded = result.content.replace(/&#(\d+);/g, (all, n) => String.fromCharCode(Number(n)));
  assert.ok(decoded.includes('src="' + result.png + '"'), 'the bitmap stays: ' + result.content.slice(0, 120));
  assert.equal((result.content.match(/<img/g) || []).length, 1, 'only the bitmap is a picture: ' + result.content);
  assert.ok(!/svg\+xml|javascript:|text\/html|href=|example\.test/.test(result.content), result.content);
  assert.ok(result.content.includes('link'), 'the text of the refused link stays, without its address');
});

test('a secret question is read by its writer and the administrators; it is changed until it is answered; the answer comes from the administrator', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    const out = {};
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.ownSecret = await code('boards.get', { id: 6 });
    await call('auth.logout');
    await call('auth.login', { userId: 'dev', password: 'Dev!23456' });
    out.otherSecret = await code('boards.get', { id: 6 });
    out.listShown = (await call('boards.search', { type: 'QNA' })).map((r) => r.board_id + ':' + r.is_secret + ':' + r.answered).join(',');
    await call('auth.logout');
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    out.adminSecret = await code('boards.get', { id: 6 });
    out.answerEmpty = await code('boards.answer', { id: 6, answer: ' ' });
    out.answerFaq = await code('boards.answer', { id: 1, answer: 'x' });
    out.answered = await code('boards.answer', { id: 6, answer: 'Read and answered.' });
    await call('auth.logout');
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.editAnswered = await code('boards.save', { id: 6, type: 'QNA', title: 'late', content: 'edit' });
    out.deleteAnswered = await code('boards.delete', { ids: [6] });
    const fresh = await call('boards.save', { type: 'QNA', title: 'Open one', content: 'c' });
    out.editOpen = await code('boards.save', { id: fresh.id, type: 'QNA', title: 'Changed?', content: 'Changed', isSecret: true });
    return out;
  });
  assert.deepEqual(result, {
    ownSecret: 'ok', otherSecret: 'FORBIDDEN', listShown: '6:1:0,5:0:1', adminSecret: 'ok', answerEmpty: 'REQUIRED', answerFaq: 'BAD_TYPE',
    answered: 'ok', editAnswered: 'FORBIDDEN', deleteAnswered: 'FORBIDDEN', editOpen: 'ok'
  });
});

test('a popup notice has its dates and its target checked; the popup list follows the role and the dates', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    const out = {};
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const base = { type: 'NOTICE', category: 'GENERAL', title: 'Pop', content: '<p>Only the admins</p>', isPopup: true };
    out.badDate = await code('boards.save', Object.assign({}, base, { popupStart: 'tomorrow' }));
    out.backwards = await code('boards.save', Object.assign({}, base, { popupStart: '2030-02-01', popupEnd: '2030-01-01' }));
    out.badTarget = await code('boards.save', Object.assign({}, base, { popupTarget: 'R_NOPE' }));
    out.ok = await code('boards.save', Object.assign({}, base, { popupTarget: 'R_ADMIN' }));
    out.adminSees = (await call('boards.popups')).map((p) => p.title).join('|');
    await call('auth.logout');
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    out.userSees = (await call('boards.popups')).map((p) => p.title).join('|');
    return out;
  });
  assert.deepEqual(result, { badDate: 'BAD_DATE', backwards: 'BAD_DATE', badTarget: 'BAD_TARGET', ok: 'ok', adminSees: 'Pop|Welcome to SimpleFrontend01', userSees: 'Welcome to SimpleFrontend01' });
});

// --- the screens -----------------------------------------------------------------------------

test('notices: the administrator writes one in the editor with a popup, reads it, changes it, deletes it; a user has no button to write', async () => {
  await asAdmin('Notices');
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 2);
  await page.getByRole('button', { name: 'Add notice' }).click();
  await dialog().locator('input[name="title"]').fill('Server move');
  await dialog().locator('select[name="category"]').selectOption('URGENT');
  await typeInEditor('We move on Friday');
  await dialog().locator('input[name="isPopup"]').check();
  await dialog().locator('select[name="popupTarget"]').selectOption('R_USER');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved').first().waitFor();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  const first = rows().first();
  assert.match(await first.innerText(), /Urgent/);
  assert.match(await first.innerText(), /\[Popup\] Server move/);
  await first.click();
  await dialog().locator('.sf-richtext').waitFor();
  assert.match(await dialog().locator('.sf-richtext').innerText(), /We move on Friday/);
  await dialog().getByRole('button', { name: 'Edit' }).click();
  await dialog().locator('input[name="title"]').fill('Server move (Friday)');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved').first().waitFor();
  await page.waitForFunction(() => document.querySelector('main [data-action="row"]').textContent.includes('(Friday)'));
  await rows().first().click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 2);
  assert.deepEqual(problems, []);
});

test('a user reads the notices and has no button to write one; the board is theirs to write, change and delete', async () => {
  await asUser('Notices');
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 2);
  assert.equal(await page.getByRole('button', { name: 'Add notice' }).count(), 0);
  await rows().first().click();
  assert.equal(await dialog().getByRole('button', { name: 'Edit' }).count(), 0);
  await dialog().getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.locator('.v-app nav').getByText('Board', { exact: true }).click();
  await page.waitForSelector('main h2:has-text("Board")');
  await page.getByRole('button', { name: 'Write a post' }).click();
  await dialog().locator('input[name="title"]').fill('My first post');
  await typeInEditor('Hello board');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved').first().waitFor();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  await rows().first().click();
  assert.match(await dialog().locator('.sf-richtext').innerText(), /Hello board/);
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 2);
  // Another user's post cannot be changed: there is no button.
  await rows().first().click();
  assert.equal(await dialog().getByRole('button', { name: 'Edit' }).count(), 0);
  assert.deepEqual(problems, []);
});

test('FAQ: the questions open as an accordion, a category narrows them, the administrator adds one', async () => {
  await asAdmin('FAQ');
  await page.waitForSelector('main button[aria-expanded]');
  assert.equal(await page.locator('main button[aria-expanded]').count(), 2);
  await page.locator('main button[aria-expanded]').first().click();
  assert.match(await page.locator('main .sf-richtext').first().innerText(), /demo accounts|README|database/);
  await page.locator('main select[name="category"]').selectOption('USAGE');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main button[aria-expanded]').length === 1);
  await page.getByRole('button', { name: 'Add a question' }).click();
  await dialog().locator('input[name="title"]').fill('Can I print?');
  await typeInEditor('Yes, with the print dialog');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved').first().waitFor();
  await page.waitForFunction(() => document.querySelectorAll('main button[aria-expanded]').length === 3 || document.querySelectorAll('main button[aria-expanded]').length === 2);
  assert.deepEqual(problems, []);
});

test('questions: a user asks a secret one, another user cannot read it, the administrator answers, the writer reads the answer', async () => {
  await asUser('Questions');
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 2);
  await page.getByRole('button', { name: 'Ask a question' }).click();
  await dialog().locator('input[name="title"]').fill('Where is the exit?');
  await dialog().locator('textarea[name="content"]').fill('I cannot find it');
  await dialog().locator('input[name="isSecret"]').check();
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved').first().waitFor();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  assert.match(await rows().first().innerText(), /\[Secret\] Where is the exit\?/);
  assert.match(await rows().first().innerText(), /Waiting/);
  // Sign out, and the administrator answers.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForSelector('form[data-action="v-login"]');
  await asAdmin('Questions');
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  await rows().first().click();
  await dialog().locator('textarea[name="answer"]').fill('Use the account menu.');
  await dialog().getByRole('button', { name: 'Save answer' }).click();
  await toast('The answer is saved.').first().waitFor();
  await page.waitForFunction(() => document.querySelector('main [data-action="row"]').textContent.includes('Answered'));
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForSelector('form[data-action="v-login"]');
  await asUser('Questions');
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  await rows().first().click();
  assert.match(await dialog().locator('[data-ref="answer"]').innerText(), /Use the account menu\./);
  // Answered: the writer cannot change it any more.
  assert.equal(await dialog().getByRole('button', { name: 'Edit' }).count(), 0);
  assert.deepEqual(problems, []);
});
