// SPDX-License-Identifier: Apache-2.0
//
// SimpleFrontend01, step S2 in a real browser (VF_BROWSER, default Chromium), run by
// `npm run test:examples` (and, with VF_BACKEND=1, against the real SimpleBackend01): the administration screens (common codes, users, roles, what a role may
// open, menus) and the calls behind them. The first tests are the server: who may change what, and
// what it refuses; the rest drive the screens. Each test starts from a fresh page (a new mock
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
  problems.length = 0; // (a real server answers 401 to the first auth.me of a page: nobody is signed in yet)
});

const dialog = () => page.locator('[role="dialog"], [role="alertdialog"]').last();
const rows = () => page.locator('main [data-action="row"]');
const toast = (text) => page.getByText(text);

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

// --- the server ------------------------------------------------------------------------------

test('only the administrator changes anything; a user reads codes and roles; nobody anonymous reads', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    const out = { anonymous: [], user: [] };
    const writes = [['codes.saveGroup', { groupId: 'X1', name: 'x', isNew: true }], ['roles.save', { roleId: 'R_X', name: 'x', isNew: true }], ['users.search', {}], ['users.delete', { userIds: ['dev'] }],
      ['menus.all', {}], ['menus.save', { menuId: 'zz', type: 'folder', nameEn: 'a', nameKo: 'b', isNew: true }], ['rolemenus.save', { roleId: 'R_USER', menuIds: [] }]];
    for (const [name, body] of writes) out.anonymous.push(await code(name, body));
    await call('auth.login', { userId: 'user', password: 'User!2345' });
    for (const [name, body] of writes) out.user.push(await code(name, body));
    out.reads = [await code('codes.groups', {}), await code('roles.list', {}), await code('rolemenus.get', { roleId: 'R_USER' })];
    return out;
  });
  assert.deepEqual(result.anonymous, Array(7).fill('UNAUTHENTICATED'));
  assert.deepEqual(result.user, Array(7).fill('FORBIDDEN'));
  assert.deepEqual(result.reads, ['ok', 'ok', 'ok']);
});

test('codes: a group and a code are made, changed, refused when they are taken, and deleted with their codes', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    out.badId = await code('codes.saveGroup', { groupId: 'lower', name: 'x', isNew: true });
    out.noName = await code('codes.saveGroup', { groupId: 'COLORS', name: ' ', isNew: true });
    out.made = await code('codes.saveGroup', { groupId: 'COLORS', name: 'Colors', description: 'd', isNew: true });
    out.taken = await code('codes.saveGroup', { groupId: 'COLORS', name: 'Again', isNew: true });
    out.changed = await code('codes.saveGroup', { groupId: 'COLORS', name: 'Colours', isNew: false });
    out.unknown = await code('codes.saveGroup', { groupId: 'NOPE', name: 'x', isNew: false });
    out.code = await code('codes.saveCode', { groupId: 'COLORS', codeId: 'RED', name: 'Red', sortOrder: 2, active: true, isNew: true });
    out.codeTaken = await code('codes.saveCode', { groupId: 'COLORS', codeId: 'RED', name: 'Red', isNew: true });
    out.noGroup = await code('codes.saveCode', { groupId: 'NOPE', codeId: 'X', name: 'x', isNew: true });
    out.codes = (await call('codes.list', { groupId: 'COLORS' })).map((c) => c.code_id + ':' + c.is_active);
    await call('codes.saveCode', { groupId: 'COLORS', codeId: 'RED', name: 'Red', active: false, isNew: false });
    out.inactive = (await call('codes.list', { groupId: 'COLORS' }))[0].is_active;
    out.deleted = await code('codes.deleteGroup', { groupId: 'COLORS' });
    out.afterGroups = (await call('codes.groups', {})).map((g) => g.group_id).join(',');
    out.afterCodes = (await call('codes.list', { groupId: 'COLORS' })).length;
    out.deleteTwice = await code('codes.deleteGroup', { groupId: 'COLORS' });
    out.again = await code('codes.saveGroup', { groupId: 'COLORS', name: 'Back', isNew: true });
    return out;
  });
  assert.deepEqual(result, {
    badId: 'BAD_ID', noName: 'REQUIRED', made: 'ok', taken: 'DUPLICATE', changed: 'ok', unknown: 'NOT_FOUND', code: 'ok', codeTaken: 'DUPLICATE', noGroup: 'NOT_FOUND',
    codes: ['RED:1'], inactive: 0, deleted: 'ok', afterGroups: 'BOARD_TYPE,FAQ_CAT,NOTICE_CAT,USER_STATUS', afterCodes: 0, deleteTwice: 'NOT_FOUND', again: 'ok'
  });
});

test('roles: the built-in ones are protected, a role with users stays, the menus a role gets carry their folders, a new role changes what a user sees', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    out.badId = await code('roles.save', { roleId: 'AUDIT', name: 'x', isNew: true });
    out.made = await code('roles.save', { roleId: 'R_AUDIT', name: 'Auditor', description: 'Reads logs', menuIds: ['dashboard', 'accesslog'], isNew: true });
    out.taken = await code('roles.save', { roleId: 'R_AUDIT', name: 'Again', isNew: true });
    out.menus = (await call('rolemenus.get', { roleId: 'R_AUDIT' })).sort().join(',');
    out.adminMenus = await code('roles.save', { roleId: 'R_ADMIN', name: 'Admin', menuIds: [], isNew: false });
    out.adminMap = await code('rolemenus.save', { roleId: 'R_ADMIN', menuIds: [] });
    out.badMenu = await code('rolemenus.save', { roleId: 'R_AUDIT', menuIds: ['nope'] });
    out.builtIn = await code('roles.delete', { roleIds: ['R_DEV'] });
    // A user with the new role sees what the role has, and only that.
    await call('users.save', { userId: 'audit1', password: 'Abcd!2345', name: 'Audrey', roleIds: ['R_AUDIT'], status: 'ACTIVE', isNew: true });
    await call('auth.logout');
    await call('auth.login', { userId: 'audit1', password: 'Abcd!2345' });
    const tree = await call('menus.mine');
    out.seen = tree.map((g) => g.id + '[' + g.children.map((c) => c.id).join(',') + ']').join(' ');
    await call('auth.logout');
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    out.stillInUse = await code('roles.delete', { roleIds: ['R_AUDIT'] });
    await call('users.delete', { userIds: ['audit1'] });
    out.removed = await code('roles.delete', { roleIds: ['R_AUDIT'] });
    out.list = (await call('roles.list')).map((r) => r.role_id + ':' + r.user_count).join(',');
    return out;
  });
  assert.deepEqual(result, {
    badId: 'BAD_ID', made: 'ok', taken: 'DUPLICATE', menus: 'accesslog,dashboard,home,ops', adminMenus: 'PROTECTED', adminMap: 'PROTECTED', badMenu: 'NOT_FOUND',
    builtIn: 'PROTECTED', seen: 'home[dashboard] ops[accesslog]', stillInUse: 'IN_USE', removed: 'ok', list: 'R_ADMIN:1,R_DEV:1,R_USER:1'
  });
});

test('users: made with the password rules, searched, approved, unlocked, deleted; nobody removes their own way in', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    const good = { userId: 'nina1', password: 'Abcd!2345', name: 'Nina', email: 'nina@example.test', roleIds: ['R_USER'], status: 'PENDING', isNew: true };
    out.badId = await code('users.save', { ...good, userId: 'n!' });
    out.weak = await code('users.save', { ...good, password: 'abc' });
    out.noRole = await code('users.save', { ...good, roleIds: [] });
    out.unknownRole = await code('users.save', { ...good, roleIds: ['R_NOPE'] });
    out.badStatus = await code('users.save', { ...good, status: 'BOGUS' });
    out.made = await code('users.save', good);
    out.taken = await code('users.save', good);
    out.found = (await call('users.search', { status: 'PENDING' })).map((u) => u.user_id + ':' + u.roles.join('+'));
    out.byName = (await call('users.search', { name: 'nin' })).length;
    out.byRole = (await call('users.search', { role: 'R_USER' })).map((u) => u.user_id).join(',');
    out.approved = (await call('users.setStatus', { userIds: ['nina1'], status: 'ACTIVE' })).changed;
    out.signsIn = (await (async () => { await call('auth.logout'); const u = await call('auth.login', { userId: 'nina1', password: 'Abcd!2345' }); await call('auth.logout'); return u.id; })());
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    out.changed = await code('users.save', { userId: 'nina1', name: 'Nina N', email: '', roleIds: ['R_DEV', 'R_USER'], status: 'DORMANT', isNew: false });
    out.after = (await call('users.search', { userId: 'nina1' })).map((u) => u.user_name + '|' + u.status + '|' + u.roles.join('+'))[0];
    out.selfLock = await code('users.setStatus', { userIds: ['admin'], status: 'PENDING' });
    out.selfRole = await code('users.save', { userId: 'admin', name: 'Ada', roleIds: ['R_USER'], status: 'ACTIVE', isNew: false });
    out.selfDelete = await code('users.delete', { userIds: ['admin', 'nina1'] });
    await call('auth.logout');
    for (let i = 0; i < 5; i += 1) { try { await call('auth.login', { userId: 'dev', password: 'wrong' + i }); } catch (e) { /* counted */ } }
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    out.locked = (await call('users.search', { userId: 'dev' }))[0].locked_until !== null;
    await call('users.unlock', { userIds: ['dev'] });
    out.unlocked = (await call('users.search', { userId: 'dev' }))[0].locked_until === null;
    out.deleted = (await call('users.delete', { userIds: ['nina1'] })).deleted;
    out.left = (await call('users.search', {})).map((u) => u.user_id).join(',');
    return out;
  });
  assert.deepEqual(result, {
    badId: 'BAD_USER_ID', weak: 'BAD_PASSWORD', noRole: 'REQUIRED', unknownRole: 'NOT_FOUND', badStatus: 'BAD_STATUS', made: 'ok', taken: 'DUPLICATE',
    found: ['nina1:R_USER'], byName: 1, byRole: 'nina1,user', approved: 1, signsIn: 'nina1', changed: 'ok', after: 'Nina N|DORMANT|R_DEV+R_USER',
    selfLock: 'SELF', selfRole: 'SELF', selfDelete: 'SELF', locked: true, unlocked: true, deleted: 1, left: 'admin,dev,user'
  });
});

test('menus: a folder and a screen are made, kept out of cycles and of the wrong parent, moved, and deleted only when empty; the new screen opens for the administrator', async () => {
  const result = await page.evaluate(async () => {
    const { call } = await import('./js/api/client.js');
    const code = async (name, body) => { try { await call(name, body); return 'ok'; } catch (e) { return e.code; } };
    await call('auth.login', { userId: 'admin', password: 'Admin!2345' });
    const out = {};
    const folder = { menuId: 'reports', type: 'folder', parentId: '', nameEn: 'Reports', nameKo: '보고서', sortOrder: 50, active: true, isNew: true };
    out.badId = await code('menus.save', { ...folder, menuId: 'Reports!' });
    out.noName = await code('menus.save', { ...folder, nameKo: '' });
    out.folderWithProgram = await code('menus.save', { ...folder, programId: 'ApiManageForm' });
    out.screenWithout = await code('menus.save', { ...folder, type: 'screen' });
    out.made = await code('menus.save', folder);
    out.taken = await code('menus.save', folder);
    out.screen = await code('menus.save', { ...folder, menuId: 'apitest', type: 'screen', parentId: 'reports', programId: 'ApiManageForm', nameEn: 'API test', nameKo: 'API 시험', isNew: true });
    out.underScreen = await code('menus.save', { ...folder, menuId: 'deeper', parentId: 'apitest' });
    out.noParent = await code('menus.save', { ...folder, menuId: 'lost', parentId: 'ghost' });
    out.cycle = await code('menus.save', { ...folder, parentId: 'reports', isNew: false });
    const all = await call('menus.all');
    const reports = all.find((m) => m.menu_id === 'reports');
    out.names = reports.names;
    out.count = all.length;
    out.seesNew = JSON.stringify((await call('menus.mine')).find((m) => m.id === 'reports').children.map((c) => c.id));
    out.dictionary = (await call('dictionary.byLang', { lang: 'ko' }))['menu.apitest'];
    out.hasChildren = await code('menus.delete', { menuId: 'reports' });
    // order: the new folder goes up among the roots
    const before = (await call('menus.all')).filter((m) => !m.parent_id).map((m) => m.menu_id);
    await call('menus.move', { menuId: 'reports', direction: -1 });
    const after = (await call('menus.all')).filter((m) => !m.parent_id).map((m) => m.menu_id);
    out.moved = before.indexOf('reports') - after.indexOf('reports');
    out.top = await code('menus.move', { menuId: 'home', direction: -1 });
    out.deleteScreen = await code('menus.delete', { menuId: 'apitest' });
    out.deleteFolder = await code('menus.delete', { menuId: 'reports' });
    out.gone = (await call('menus.all')).some((m) => m.menu_id === 'reports');
    out.deleteTwice = await code('menus.delete', { menuId: 'reports' });
    return out;
  });
  assert.deepEqual(result, {
    badId: 'BAD_ID', noName: 'REQUIRED', folderWithProgram: 'BAD_TYPE', screenWithout: 'REQUIRED', made: 'ok', taken: 'DUPLICATE', screen: 'ok', underScreen: 'BAD_PARENT',
    noParent: 'NOT_FOUND', cycle: 'BAD_PARENT', names: { en: 'Reports', ko: '보고서' }, count: 26, seesNew: '["apitest"]', dictionary: 'API 시험',
    hasChildren: 'HAS_CHILDREN', moved: 1, top: 'ok', deleteScreen: 'ok', deleteFolder: 'ok', gone: false, deleteTwice: 'NOT_FOUND'
  });
});

// --- the screens -----------------------------------------------------------------------------

test('common codes: the groups, the codes of the chosen group, a new code, a taken group id is refused in the dialog, a code is deleted after a confirmation', async () => {
  await admin('Common codes');
  await page.waitForSelector('main [data-action="row"]');
  assert.equal(await rows().count(), 4);
  assert.equal(await page.getByRole('button', { name: 'New code' }).isDisabled(), true, 'a code needs a chosen group');
  await page.locator('main [data-action="select-row"][data-value="USER_STATUS"]').check();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 8);
  assert.equal(await page.isVisible('main td:has-text("Waiting for approval")'), true);
  await page.getByRole('button', { name: 'New code' }).click();
  await dialog().getByLabel('Code').fill('LOCKED');
  await dialog().getByLabel('Name').fill('Locked out');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 9);
  await toast('Saved.').first().waitFor();
  // A taken group id is refused by the server and the dialog keeps what was typed.
  await page.getByRole('button', { name: 'New group' }).click();
  await dialog().getByLabel('Group id').fill('FAQ_CAT');
  await dialog().getByLabel('Group name').fill('Again');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await dialog().locator('[data-ref="error"]:has-text("already taken")').waitFor();
  await dialog().getByRole('button', { name: 'Cancel' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  // Delete the new code after the question.
  await page.locator('main [data-action="select-row"][data-value="USER_STATUS:LOCKED"]').check();
  await page.getByRole('button', { name: 'Delete' }).last().click();
  await dialog().getByRole('button', { name: 'Cancel' }).click();
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });
  assert.equal(await rows().count(), 9, 'cancelled: nothing was deleted');
  await page.getByRole('button', { name: 'Delete' }).last().click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 8);
  assert.deepEqual(problems, []);
});

test('users: search, a new user, approve, the buttons follow the check boxes, delete after a confirmation, and your own account is refused', async () => {
  await admin('Users');
  await page.waitForSelector('main [data-action="row"]');
  assert.equal(await rows().count(), 3);
  assert.equal(await page.getByRole('button', { name: 'Change user' }).count() + await page.getByRole('button', { name: 'Edit' }).count() >= 1, true);
  await page.getByRole('button', { name: 'New user' }).click();
  await dialog().locator('input[name="userId"]').fill('newbie1');
  await dialog().locator('input[name="password"]').fill('Abcd!2345');
  await dialog().locator('input[name="name"]').fill('Newbie');
  await dialog().locator('select[name="status"]').selectOption('PENDING');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 4);
  // Search by status.
  await page.locator('main select[name="status"]').selectOption('PENDING');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 1);
  const approve = page.getByRole('button', { name: 'Approve' });
  assert.equal(await approve.isDisabled(), true);
  await page.locator('main [data-action="select-row"][data-value="newbie1"]').check();
  assert.equal(await approve.isDisabled(), false, 'something waiting is checked');
  await approve.click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 0 && document.querySelector('main td')); // the approved user leaves the list of those who wait: the grid is drawn again
  await page.locator('main select[name="status"]').selectOption('');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 4);
  assert.equal(await page.locator('main tr:has-text("newbie1") td:has-text("Active")').count(), 1, 'approved');
  // Delete it after the question; then try to delete yourself.
  await page.locator('main [data-action="select-row"][data-value="newbie1"]').check();
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  await page.locator('main [data-action="select-row"][data-value="admin"]').check();
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await toast('your own account').first().waitFor();
  assert.equal(await rows().count(), 3);
  assert.deepEqual(problems, []);
});

test('roles: a new role with menus (a tree with check boxes), a built-in role cannot be deleted, an empty one can', async () => {
  await admin('Roles');
  await page.waitForSelector('main [data-action="row"]');
  assert.equal(await rows().count(), 3);
  await page.getByRole('button', { name: 'New role' }).click();
  await dialog().locator('input[name="roleId"]').fill('R_AUDIT');
  await dialog().locator('input[name="name"]').fill('Auditor');
  await dialog().locator('[role="treeitem"][data-value="dashboard"] > .vf-tree__row .vf-tree__label').click();
  assert.equal(await dialog().locator('[role="treeitem"][data-value="dashboard"]').getAttribute('aria-checked'), 'true');
  assert.equal(await dialog().locator('[role="treeitem"][data-value="home"]').getAttribute('aria-checked'), 'true', 'its only screen is checked, so the folder is');
  assert.equal(await dialog().locator('[role="treeitem"][data-value="user"]').getAttribute('aria-checked'), 'false');
  await dialog().getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 4);
  assert.equal(await page.locator('main tr:has-text("R_AUDIT") td:has-text("2")').count() >= 1, true, 'the folder above the screen came with it: 2 menus');
  await page.locator('main [data-action="select-row"][data-value="R_USER"]').check();
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await toast('built in').first().waitFor();
  await page.locator('main [data-action="select-row"][data-value="R_USER"]').uncheck();
  await page.locator('main [data-action="select-row"][data-value="R_AUDIT"]').check();
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [data-action="row"]').length === 3);
  assert.deepEqual(problems, []);
});

test('what a role may open: a role is chosen, its menus are checked in the tree (a folder with some of its screens is mixed), a change is saved, the administrator role is read-only', async () => {
  await admin('Role and menu');
  await page.locator('main [role="option"]:has-text("User (R_USER)")').click();
  const item = (id) => page.locator('main [role="treeitem"][data-value="' + id + '"]');
  await page.waitForFunction(() => document.querySelector('main [role="treeitem"][data-value="notice"]')?.getAttribute('aria-checked') === 'true');
  assert.equal(await item('content').getAttribute('aria-checked'), 'true', 'the user has all four content screens, so the folder is checked');
  assert.equal(await item('admin').getAttribute('aria-checked'), 'false', 'nothing of the administration is checked');
  await item('notice').locator('> .vf-tree__row .vf-tree__label').click();
  assert.equal(await item('notice').getAttribute('aria-checked'), 'false');
  assert.equal(await item('content').getAttribute('aria-checked'), 'mixed', 'one screen less: the folder is mixed');
  await page.getByRole('button', { name: 'Save' }).click();
  await toast('Saved.').first().waitFor();
  const saved = await page.evaluate(async () => (await (await import('./js/api/client.js')).call('rolemenus.get', { roleId: 'R_USER' })));
  assert.ok(saved.indexOf('notice') < 0 && saved.indexOf('board') >= 0, 'Notices left, the rest stayed: ' + saved.join());
  await page.locator('main [role="option"]:has-text("Developer (R_DEV)")').click();
  await page.waitForFunction(() => document.querySelector('main [role="treeitem"][data-value="api"]')?.getAttribute('aria-checked') === 'true');
  // Allow all and Allow none work on the tree.
  await page.getByRole('button', { name: 'Allow none' }).click();
  assert.equal(await item('api').getAttribute('aria-checked'), 'false');
  await page.getByRole('button', { name: 'Allow all' }).click();
  assert.equal(await item('user').getAttribute('aria-checked'), 'true');
  await page.locator('main [role="option"]:has-text("Administrator (R_ADMIN)")').click();
  await toast('keeps every menu').first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'Save' }).isDisabled(), true);
  assert.deepEqual(problems, []);
});

test('menus: the tree, the form of a menu, a new folder and a screen in it, the order, and the delete that waits for an empty folder', async () => {
  await admin('Menus');
  await page.waitForSelector('main [role="treeitem"]');
  assert.equal(await page.locator('main [role="treeitem"]').count(), 24, 'every group is open');
  await page.locator('main [role="tree"] >> text=Dashboard').click();
  await page.waitForSelector('main input[name="menuId"][readonly]');
  assert.equal(await page.locator('main input[name="menuId"]').inputValue(), 'dashboard');
  assert.equal(await page.locator('main input[name="nameEn"]').inputValue(), 'Dashboard');
  // A new folder.
  await page.getByRole('button', { name: 'New folder' }).click();
  await page.locator('main input[name="menuId"]').fill('reports');
  await page.locator('main input[name="nameEn"]').fill('Reports');
  await page.locator('main input[name="nameKo"]').fill('보고서');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [role="treeitem"]').length === 25);
  // A new screen inside it (the folder is chosen after saving).
  await page.getByRole('button', { name: 'New screen' }).click();
  await page.locator('main input[name="menuId"]').fill('apitest');
  await page.locator('main select[name="programId"]').selectOption('ApiManageForm');
  await page.locator('main input[name="nameEn"]').fill('API test');
  await page.locator('main input[name="nameKo"]').fill('API 시험');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [role="treeitem"]').length === 26);
  // The folder holds the screen: it cannot be deleted before.
  await page.locator('main [role="tree"] >> text=Reports').click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await toast('first').first().waitFor();
  await page.locator('main [role="tree"] >> text=API test').click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [role="treeitem"]').length === 25);
  await page.locator('main [role="tree"] >> text=Reports').click();
  // The move reads the tree again afterwards: wait for the new order, or the redraw can swallow the next click.
  const position = () => page.locator('main [role="treeitem"]').evaluateAll((items) => items.findIndex((el) => el.textContent.trim().startsWith('Reports')));
  const before = await position();
  await page.getByRole('button', { name: 'Up', exact: true }).click();
  for (let waited = 0; waited < 5000 && await position() === before; waited += 50) await page.waitForTimeout(50);
  assert.notEqual(await position(), before, 'the folder moved up');
  await page.getByRole('button', { name: 'Delete' }).click();
  await dialog().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction(() => document.querySelectorAll('main [role="treeitem"]').length === 24);
  assert.deepEqual(problems, []);
});
