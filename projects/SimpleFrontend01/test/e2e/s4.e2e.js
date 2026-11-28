// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, step S4 in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples`: the system and operations screens (settings, system messages, the
// dictionary, licenses, the API list, batch jobs, database migration, access log, menu log) with the
// real SheetJS for the Excel files, and the calls behind them. The first tests are the server: who
// may do what and what it refuses; the rest drive the screens. Each test starts from a fresh page
// (a new mock database, nobody signed in). Selectors use roles, labels and visible text (rule 21).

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
  context = await browser.newContext({ locale: 'en-US', acceptDownloads: true });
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
const rowCount = (n) => page.waitForFunction((count) => document.querySelectorAll('main [data-action="row"]').length === count, n);

/** Signs in as the administrator, closes the popup and opens a screen from the menu. */
async function admin(screen) {
  await page.locator('input[name="userId"]').fill('admin');
  await page.locator('input[name="password"]').first().fill('Admin!2345');
  await page.getByRole('button', { name: 'Sign in' }).click();
  const popup = page.locator('[role="dialog"]:has-text("Welcome to SimpleFrontend01")');
  await popup.waitFor();
  await popup.getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.locator('.v-app nav').getByText(screen, { exact: true }).click();
  await page.waitForSelector('main h2:has-text("' + screen + '")');
}

/** Goes to another screen of the menu. */
async function open(screen) {
  await page.locator('.v-app nav').getByText(screen, { exact: true }).click();
  await page.waitForSelector('main h2:has-text("' + screen + '")');
}

// --- the server ------------------------------------------------------------------------------

test('who may do what: nobody anonymous; a user or a developer none of the system and operations screens (the API list is for the developer too); every signed-in user may tell which menu was opened', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    const admin = [['config.save', { key: 'MAX_TABS', value: '6' }], ['sysmessages.list', {}], ['dictionary.list', {}], ['licenses.save', { libraryName: 'x', licenseType: 'MIT' }],
      ['batch.jobs', {}], ['batch.run', { jobKey: 'LOG_CLEANUP' }], ['privacy.logs', {}], ['migration.tables', {}], ['accesslogs.search', {}], ['menulogs.summary', {}]];
    const out = { anonymous: [], user: [], dev: [] };
    for (const [name, body] of admin) out.anonymous.push(await code(name, body));
    out.anonymousVisit = await code('logs.visit', { menuId: 'dashboard' });
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    for (const [name, body] of admin) out.user.push(await code(name, body));
    out.userApis = await code('apis.search', {});
    out.userVisit = await code('logs.visit', { menuId: 'dashboard' });
    out.userVisitUnknown = await code('logs.visit', { menuId: 'nope' });
    out.userLicenses = await code('licenses.list', {});
    await call('auth.logout');
    await call('auth.login', { userId: 'dev', password: 'Dev!23456' });
    for (const [name, body] of admin) out.dev.push(await code(name, body));
    out.devApis = await code('apis.search', {});
    out.devApiDelete = await code('apis.delete', { apiIds: ['API_AUTH_LOGIN'] });
    return out;
  });
  assert.deepEqual(result.anonymous, Array(10).fill('UNAUTHENTICATED'));
  assert.equal(result.anonymousVisit, 'UNAUTHENTICATED');
  assert.deepEqual(result.user, Array(10).fill('FORBIDDEN'));
  assert.deepEqual(result.dev, Array(10).fill('FORBIDDEN'));
  assert.equal(result.userApis, 'FORBIDDEN');
  assert.equal(result.userVisit, 'ok');
  assert.equal(result.userVisitUnknown, 'NOT_FOUND');
  assert.equal(result.userLicenses, 'ok', 'the licenses are for reading');
  assert.equal(result.devApis, 'ok');
  assert.equal(result.devApiDelete, 'FORBIDDEN', 'deleting an API is for the administrator');
});

test('settings, system messages and the dictionary: the values are checked, a new version is the one the login page shows, a key in use stays', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    out.badNumber = await code('config.save', { key: 'PW_MIN_LENGTH', value: 'abc' });
    out.outOfRange = await code('config.save', { key: 'PW_MIN_LENGTH', value: '100' });
    out.badBool = await code('config.save', { key: 'AUTO_APPROVE_USER', value: 'maybe' });
    out.badMessage = await code('config.save', { key: 'TERMS_MSG_KEY', value: 'NO_SUCH' });
    out.badEmail = await code('config.save', { key: 'PRIVACY_OFFICER_EMAIL', value: 'not-an-address' });
    out.unknownKey = await code('config.save', { key: 'NOPE', value: '1' });
    out.saved = await code('config.save', { key: 'PW_MIN_LENGTH', value: '12' });
    out.policy = (await call('config.public')).passwordPolicy.minLength;
    // System messages.
    out.badVersion = await code('sysmessages.save', { key: 'MSG_TERMS', version: 'two', lang: 'en', title: 't', content: 'c', isNew: true });
    out.badLang = await code('sysmessages.save', { key: 'MSG_TERMS', version: '1.1', lang: 'fr', title: 't', content: 'c', isNew: true });
    out.taken = await code('sysmessages.save', { key: 'MSG_TERMS', version: '1.0', lang: 'en', title: 't', content: 'c', isNew: true });
    out.added = await code('sysmessages.save', { key: 'MSG_TERMS', version: '1.1', lang: 'en', title: 'Terms v1.1', content: 'New terms.', isNew: true });
    out.active = (await call('sysmessages.active', { key: 'MSG_TERMS', lang: 'en' })).version;
    out.removedNew = await code('sysmessages.delete', { key: 'MSG_TERMS', version: '1.1', lang: 'en' });
    out.activeAgain = (await call('sysmessages.active', { key: 'MSG_TERMS', lang: 'en' })).version;
    out.lastOne = await code('sysmessages.delete', { key: 'MSG_TERMS', version: '1.0', lang: 'en' });
    // The dictionary.
    out.badKey = await code('dictionary.save', { key: 'Bad Key', en: 'a', ko: 'b', isNew: true });
    out.noKo = await code('dictionary.save', { key: 'app.hello', en: 'Hello', ko: ' ', isNew: true });
    out.made = await code('dictionary.save', { key: 'app.hello', en: 'Hello', ko: '안녕', isNew: true });
    out.dup = await code('dictionary.save', { key: 'app.hello', en: 'Hello', ko: '안녕', isNew: true });
    out.found = (await call('dictionary.list', { q: 'hello' })).map((r) => r.key + ':' + r.en + ':' + r.ko).join('|');
    out.byLang = (await call('dictionary.byLang', { lang: 'ko' }))['app.hello'];
    out.inUse = await code('dictionary.delete', { keys: ['menu.home'] });
    out.removed = await code('dictionary.delete', { keys: ['app.hello'] });
    out.gone = (await call('dictionary.list', { q: 'app.hello' })).length;
    return out;
  });
  assert.deepEqual(result, {
    badNumber: 'BAD_VALUE', outOfRange: 'BAD_VALUE', badBool: 'BAD_VALUE', badMessage: 'BAD_VALUE', badEmail: 'BAD_VALUE', unknownKey: 'NOT_FOUND', saved: 'ok', policy: 12,
    badVersion: 'BAD_VALUE', badLang: 'BAD_VALUE', taken: 'DUPLICATE', added: 'ok', active: '1.1', removedNew: 'ok', activeAgain: '1.0', lastOne: 'IN_USE',
    badKey: 'BAD_ID', noKo: 'REQUIRED', made: 'ok', dup: 'DUPLICATE', found: 'app.hello:Hello:안녕', byLang: '안녕', inUse: 'IN_USE', removed: 'ok', gone: 0
  });
});

test('licenses and the API list: the address is checked, a new version needs a note that goes to the history, the import adds what is new and names what it refuses', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    out.badUrl = await code('licenses.save', { libraryName: 'lib', licenseType: 'MIT', homepageUrl: 'javascript:alert(1)' });
    out.license = await code('licenses.save', { libraryName: 'lib', version: '1.0', licenseType: 'MIT', homepageUrl: 'https://example.test/lib' });
    const lib = (await call('licenses.list', { q: 'lib' })).filter((l) => l.library_name === 'lib')[0];
    out.deleted = await code('licenses.delete', { ids: [lib.license_id] });
    out.count = (await call('licenses.list', {})).length;
    // The API list.
    const base = { apiId: 'API_TEST_ONE', group: 'test', name: 'Test one', method: 'GET', url: '/test/one', version: 'v1.0', status: 'ACTIVE', devStatus: 'READY' };
    out.badId = await code('apis.save', Object.assign({}, base, { apiId: 'lower', isNew: true }));
    out.badMethod = await code('apis.save', Object.assign({}, base, { method: 'FETCH', isNew: true }));
    out.badUrl2 = await code('apis.save', Object.assign({}, base, { url: 'test', isNew: true }));
    out.made = await code('apis.save', Object.assign({}, base, { isNew: true }));
    out.taken = await code('apis.save', Object.assign({}, base, { isNew: true }));
    out.noNote = await code('apis.save', Object.assign({}, base, { version: 'v1.1', isNew: false }));
    out.changed = await code('apis.save', Object.assign({}, base, { version: 'v1.1', changeType: 'PARAM_CHANGED', changeLog: 'Added a parameter.', isNew: false }));
    out.history = (await call('apis.history', { apiId: 'API_TEST_ONE' })).map((h) => h.api_version + ':' + h.change_type).join(',');
    out.imported = await call('apis.import', { rows: [
      { apiId: 'API_TEST_ONE', group: 'test', name: 'again', url: '/x' }, // known: left as it is
      { apiId: 'API_TEST_TWO', group: 'test', name: 'Test two', method: 'POST', url: '/test/two' },
      { apiId: 'bad id', group: 'test', name: 'Bad', url: '/x' },
      { apiId: 'API_TEST_THREE', group: '', name: 'No group', url: '/x' }
    ] });
    out.after = (await call('apis.search', { q: 'API_TEST' })).map((a) => a.api_id).join(',');
    out.removed = await code('apis.delete', { apiIds: ['API_TEST_ONE'] });
    out.historyGone = (await call('apis.history', { apiId: 'API_TEST_ONE' })).length;
    return out;
  });
  assert.deepEqual(result, {
    badUrl: 'BAD_VALUE', license: 'ok', deleted: 'ok', count: 4,
    badId: 'BAD_ID', badMethod: 'BAD_VALUE', badUrl2: 'BAD_VALUE', made: 'ok', taken: 'DUPLICATE', noNote: 'REQUIRED', changed: 'ok', history: 'v1.1:PARAM_CHANGED,v1.0:INITIAL',
    imported: { created: 1, skipped: 1, errors: [{ row: 3, code: 'BAD_ID' }, { row: 4, code: 'REQUIRED' }] }, after: 'API_TEST_ONE,API_TEST_TWO', removed: 'ok', historyGone: 0
  });
});

test('batch jobs, the privacy audit, the move of the tables, the access log and the menu log: what each does and counts', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    out.jobs = (await call('batch.jobs')).map((j) => j.jobKey).join(',');
    out.unknownJob = await code('batch.run', { jobKey: 'NOPE' });
    const clean = await call('batch.run', { jobKey: 'LOG_CLEANUP' });
    out.cleanup = clean.status + ':' + clean.count;
    out.cleanupAgain = (await call('batch.run', { jobKey: 'LOG_CLEANUP' })).count;
    const dormant = await call('batch.run', { jobKey: 'DORMANT_CHECK' });
    out.dormant = dormant.status + ':' + dormant.count;
    const backup = await call('batch.run', { jobKey: 'BACKUP' });
    out.backup = backup.status;
    out.logs = (await call('batch.logs', {})).slice(0, 4).map((l) => l.job_key + ':' + l.status).join(',');
    out.logsFiltered = (await call('batch.logs', { jobKey: 'BACKUP' })).length;
    // The privacy audit: what the user screens did.
    await call('users.setStatus', { userIds: ['user'], status: 'DORMANT' });
    const privacy = await call('privacy.logs', { userId: 'user' });
    out.privacy = privacy[0].operator_id + '>' + privacy[0].target_user_id + ':' + privacy[0].action_type + ':' + privacy[0].action_reason;
    // The move.
    const tables = await call('migration.tables');
    out.firstTable = tables[0].table;
    out.hasUsers = tables.some((t) => t.table === 'tb_users' && t.rows === 3);
    const run = await call('migration.run', { table: 'tb_users' });
    out.run = run.processed + ':' + run.dryRun;
    out.badTable = await code('migration.run', { table: 'tb_users; DROP TABLE tb_users' });
    out.stillThere = (await call('migration.tables')).some((t) => t.table === 'tb_users');
    // The access log.
    out.badDate = await code('accesslogs.search', { from: 'yesterday' });
    out.backwards = await code('accesslogs.search', { from: '2026-12-01', to: '2026-01-01' });
    const logins = await call('accesslogs.search', { action: 'LOGIN' });
    out.loginsOnly = logins.items.every((l) => l.action_type === 'LOGIN') && logins.actions.indexOf('BATCH_RUN') >= 0;
    out.byUser = (await call('accesslogs.search', { userId: 'dev' })).items.every((l) => l.user_id === 'dev');
    out.byDate = (await call('accesslogs.search', { from: '2030-01-01' })).items.length;
    // The menu log: what the shell tells it.
    await call('logs.visit', { menuId: 'notice' });
    await call('logs.visit', { menuId: 'notice' });
    await call('logs.visit', { menuId: 'board' });
    const summary = await call('menulogs.summary', {});
    out.menus = summary.filter((m) => m.menu_id === 'notice' || m.menu_id === 'board').map((m) => m.menu_id + ':' + m.views + ':' + m.visitors).join(',');
    out.topFirst = summary[0].menu_id;
    return out;
  });
  assert.equal(result.jobs, 'DORMANT_CHECK,LOG_CLEANUP,BACKUP');
  assert.equal(result.unknownJob, 'NOT_FOUND');
  assert.equal(result.cleanup, 'SUCCESS:1', 'the old log of the seed goes');
  assert.equal(result.cleanupAgain, 0);
  assert.equal(result.dormant, 'SUCCESS:0');
  assert.equal(result.backup, 'FAIL', 'the mock database is not backed up, and says so');
  assert.match(result.logs, /^BACKUP:FAIL,DORMANT_CHECK:SUCCESS,LOG_CLEANUP:SUCCESS,LOG_CLEANUP:SUCCESS/);
  assert.equal(result.logsFiltered, 2, 'the seeded failure and this run');
  assert.equal(result.privacy, 'admin>user:STATUS:DORMANT');
  assert.equal(result.firstTable, 'tb_roles');
  assert.equal(result.hasUsers, true);
  assert.equal(result.run, '3:true');
  assert.equal(result.badTable, 'NOT_FOUND');
  assert.equal(result.stillThere, true);
  assert.equal(result.badDate, 'BAD_DATE');
  assert.equal(result.backwards, 'BAD_DATE');
  assert.equal(result.loginsOnly, true);
  assert.equal(result.byUser, true);
  assert.equal(result.byDate, 0);
  assert.equal(result.menus, 'notice:2:1,board:1:1');
  assert.ok(result.topFirst, 'the most opened menu comes first');
});

// --- the screens -----------------------------------------------------------------------------

test('settings: every setting is listed, a row opens its dialog, a value out of range is refused and kept in the dialog, a good one is saved', async () => {
  await admin('Settings');
  await rowCount(12);
  await rows().filter({ hasText: 'PW_MIN_LENGTH' }).click();
  await dialog().locator('input[name="value"]').fill('100');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await dialog().locator('[data-ref="error"]:has-text("not allowed")').waitFor();
  assert.equal(await dialog().locator('input[name="value"]').inputValue(), '100', 'the dialog keeps what was typed');
  await dialog().locator('input[name="value"]').fill('10');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.waitForFunction(() => [...document.querySelectorAll('main [data-action="row"]')].some((r) => /PW_MIN_LENGTH\s+10\b/.test(r.innerText)));
  // A yes/no setting offers yes and no, a message setting offers the messages there are.
  await rows().filter({ hasText: 'AUTO_APPROVE_USER' }).click();
  assert.deepEqual(await dialog().locator('select[name="value"] option').allInnerTexts(), ['Yes', 'No']);
  await dialog().getByRole('button', { name: 'Cancel' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await rows().filter({ hasText: 'TERMS_MSG_KEY' }).click();
  await dialog().locator('select[name="value"]').waitFor();
  assert.deepEqual(await dialog().locator('select[name="value"] option').allInnerTexts(), ['MSG_PRIVACY', 'MSG_TERMS']);
  assert.deepEqual(problems, []);
});

test('system messages and the dictionary: a version is added, the dictionary takes a text in two languages and refuses to lose a key a menu uses', async () => {
  await admin('System messages');
  await rowCount(4);
  await page.getByRole('button', { name: 'Add a version' }).click();
  await dialog().locator('input[name="key"]').fill('MSG_TERMS');
  await dialog().locator('input[name="version"]').fill('1.1');
  await dialog().locator('input[name="title"]').fill('Terms of use 1.1');
  await dialog().locator('textarea[name="content"]').fill('The new terms.');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  await rowCount(5);
  // A taken version is refused in the dialog.
  await page.getByRole('button', { name: 'Add a version' }).click();
  await dialog().locator('input[name="key"]').fill('MSG_TERMS');
  await dialog().locator('input[name="version"]').fill('1.1');
  await dialog().locator('input[name="title"]').fill('Again');
  await dialog().locator('textarea[name="content"]').fill('Again');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await dialog().locator('[data-ref="error"]').waitFor();
  await dialog().getByRole('button', { name: 'Cancel' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  // The dictionary.
  await open('Dictionary');
  await rowCount(12);
  await page.getByRole('button', { name: 'Add a text' }).click();
  await dialog().locator('input[name="key"]').fill('app.hello');
  await dialog().locator('input[name="en"]').fill('Hello there');
  await dialog().locator('input[name="ko"]').fill('안녕하세요');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  await page.locator('main input[name="q"]').fill('hello');
  await page.getByRole('button', { name: 'Search' }).click();
  await rowCount(1);
  await page.locator('main [data-action="select-row"]').first().check();
  await page.getByRole('button', { name: 'Delete' }).last().click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 0);
  // A key the menu uses stays.
  await page.locator('main input[name="q"]').fill('menu.home');
  await page.getByRole('button', { name: 'Search' }).click();
  await rowCount(1);
  await page.locator('main [data-action="select-row"]').first().check();
  await page.getByRole('button', { name: 'Delete' }).last().click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await toast('It is still in use.').first().waitFor();
  await rowCount(1);
  assert.deepEqual(problems, []);
});

test('licenses: one is added, and the list goes to a real .xlsx file that SheetJS can read back', async () => {
  await admin('Licenses');
  await rowCount(4);
  await page.getByRole('button', { name: 'Add a library' }).click();
  await dialog().locator('input[name="libraryName"]').fill('left-pad');
  await dialog().locator('input[name="licenseType"]').fill('WTFPL');
  await dialog().locator('input[name="homepageUrl"]').fill('javascript:alert(1)');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await dialog().locator('[data-ref="error"]').waitFor();
  await dialog().locator('input[name="homepageUrl"]').fill('https://example.test/left-pad');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  await rowCount(5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export to Excel' }).click()
  ]);
  assert.equal(download.suggestedFilename(), 'licenses.xlsx');
  const path = await download.path();
  const { readFileSync } = await import('node:fs');
  const bytes = Array.from(readFileSync(path));
  const sheet = await page.evaluate(async (data) => {
    const { loadSheetJs } = await import('./js/common/excel.js');
    const X = await loadSheetJs();
    const book = X.read(new Uint8Array(data), { type: 'array' });
    return X.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]);
  }, bytes);
  assert.equal(sheet.length, 5);
  assert.deepEqual(Object.keys(sheet[0]).slice(0, 3), ['Library', 'Version', 'License']);
  assert.ok(sheet.some((r) => r.Library === 'left-pad' && r.License === 'WTFPL'));
  assert.deepEqual(problems, []);
});

test('the API list: the history follows the chosen API, a new API is added and changed, the routes of the front end are added, and an Excel file is exported and imported', async () => {
  await admin('APIs');
  await rowCount(5);
  await page.locator('main [data-action="select-row"][data-value="API_AUTH_LOGIN"]').check();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 6);
  assert.equal(await page.isVisible('main td:has-text("First version")'), true, 'the history of the chosen API');
  // Add one; a version change without a note is refused.
  await page.getByRole('button', { name: 'Add an API' }).click();
  await dialog().locator('input[name="apiId"]').fill('API_REPORT_LIST');
  await dialog().locator('input[name="group"]').fill('report');
  await dialog().locator('input[name="name"]').fill('List reports');
  await dialog().locator('input[name="url"]').fill('/reports');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  await page.locator('main [data-action="select-row"][data-value="API_REPORT_LIST"]').check();
  await page.getByRole('button', { name: 'Edit' }).first().click();
  await dialog().locator('input[name="version"]').fill('v1.1');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await dialog().locator('[data-ref="error"]').waitFor();
  await dialog().locator('textarea[name="changeLog"]').fill('Added a filter.');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  // The routes of the front end become APIs (the five known ones are left as they are).
  await page.getByRole('button', { name: 'Add the routes of the front end' }).click();
  await toast('already there').first().waitFor();
  const total = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const { routes } = await import('./js/api/routes.js');
    return { apis: (await call('apis.search', {})).length, routes: Object.keys(routes).length };
  });
  assert.equal(total.apis, total.routes + 1, 'one per route, and the one added by hand');
  // Export and import.
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export to Excel' }).click()]);
  assert.equal(download.suggestedFilename(), 'apis.xlsx');
  const bytes = await page.evaluate(async () => {
    const { loadSheetJs } = await import('./js/common/excel.js');
    const X = await loadSheetJs();
    const sheet = X.utils.json_to_sheet([
      { Id: 'API_FROM_EXCEL', Group: 'excel', Name: 'From Excel', Method: 'GET', Path: '/excel', Version: 'v1.0', Status: 'ACTIVE', Work: 'READY' },
      { Id: 'API_AUTH_LOGIN', Group: 'auth', Name: 'Known', Path: '/auth/login' },
      { Id: 'bad id', Group: 'excel', Name: 'Bad', Path: '/bad' }
    ]);
    const book = X.utils.book_new();
    X.utils.book_append_sheet(book, sheet, 'APIs');
    return Array.from(new Uint8Array(X.write(book, { type: 'array', bookType: 'xlsx' })));
  });
  await page.getByRole('button', { name: 'Import from Excel' }).click();
  await dialog().locator('input[type="file"]').setInputFiles({ name: 'apis.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(bytes) });
  await dialog().locator('[data-ref="result"]').waitFor();
  assert.match(await dialog().locator('[data-ref="result"]').innerText(), /1 added, 1 already there, 1 refused/);
  assert.match(await dialog().locator('[data-ref="result"]').innerText(), /Row 3/);
  await dialog().getByRole('button', { name: 'Close', exact: true }).last().click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  await page.locator('main input[name="q"]').fill('FROM_EXCEL');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 1);
  assert.deepEqual(problems, []);
});

test('batch jobs: a job runs after a question and shows in the log; the privacy audit lists what the user screen did', async () => {
  await admin('Batch jobs');
  await rowCount(3);
  await page.getByRole('button', { name: /Run Log cleanup/ }).click();
  await dialog().getByRole('button', { name: 'Run now' }).click();
  await toast('Log cleanup: done (1).').first().waitFor();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 4);
  assert.match(await rows().first().innerText(), /Log cleanup/);
  await page.getByRole('button', { name: /Run Database backup/ }).click();
  await dialog().getByRole('button', { name: 'Run now' }).click();
  await toast('Database backup: failed.').first().waitFor();
  // A change to a user is in the privacy audit.
  await open('Users');
  await page.locator('main [data-action="select-row"][data-value="dev"]').check();
  await page.getByRole('button', { name: 'Delete' }).last().click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await toast('Deleted.').first().waitFor();
  await open('Batch jobs');
  await page.waitForFunction(() => /dev/.test(document.querySelector('main').innerText) && /Deleted/.test(document.querySelector('main').innerText));
  assert.deepEqual(problems, []);
});

test('database migration: every table goes one after the other and ends done, and says that the mock server only counts', async () => {
  await admin('Database migration');
  await page.waitForSelector('main [data-action="row"]');
  const count = await rows().count();
  assert.ok(count >= 16, 'the tables');
  assert.match(await rows().first().innerText(), /tb_roles[\s\S]*Waiting/);
  await page.getByRole('button', { name: 'Move all tables' }).click();
  await dialog().getByRole('button', { name: 'Move all tables' }).click();
  await toast(/Done: \d+ tables, 0 failed/).first().waitFor();
  assert.equal(await page.locator('main [data-action="row"]:has-text("Done")').count(), count);
  assert.match(await rows().first().innerText(), /counted \(the mock server writes nothing\)/);
  assert.deepEqual(problems, []);
});

test('the access log and the menu log: the log is searched and exported, the menus that were opened are counted', async () => {
  await admin('Access log');
  await page.waitForSelector('main [data-action="row"]');
  await page.locator('main select[name="action"]').selectOption('LOGIN');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('main [data-action="row"]')].every((r) => /LOGIN/.test(r.innerText)) && document.querySelectorAll('main [data-action="row"]').length > 0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export to Excel' }).click()]);
  assert.equal(download.suggestedFilename(), 'access-log.xlsx');
  // The menus opened so far: the Access log itself, and the menu log after it.
  await open('Menu log');
  await page.waitForSelector('main [data-action="row"]');
  assert.match(await page.locator('main').innerText(), /Access log/);
  assert.ok(await page.locator('main canvas, main svg').count() > 0, 'the chart is drawn');
  assert.deepEqual(problems, []);
});
