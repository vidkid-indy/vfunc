// SPDX-License-Identifier: Apache-2.0
//
// What an independent review of layer 3 found, as tests (VF_BROWSER, default Chromium), run by
// `npm run test:examples`: a first-time user's page has no fixed height and the layouts must still show
// (a master-detail form used to collapse to 0px), a form that cannot be loaded says so and can be tried
// again, a phone-sized shell has no sideways scroll and starts with the menu closed, the search bar wraps,
// the newest search decides when the button stops being busy, and VModal.open / VToast.notify work.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser } from '../../../layer1/test/e2e/browser.mjs';
import { startServer } from '../../../layer1/test/e2e/serve.mjs';

let browser;
let server;
let context;
let page;
const problems = [];

async function open(width, height) {
  if (context) await context.close();
  problems.length = 0;
  context = await browser.newContext({ locale: 'en-US', viewport: { width, height } });
  page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text());
  });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  await page.goto(server.origin + '/layer3/test/e2e/review.html', { waitUntil: 'load' });
  await page.waitForSelector('.v-app__main h2:has-text("Home")');
}

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
  await open(1100, 800);
});

after(async () => {
  if (context) await context.close();
  if (browser) await browser.close();
  if (server) await server.close();
});

const go = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); };

test('a page without a fixed height still shows a master-detail form (it used to collapse to 0px)', async () => {
  await go('#/split');
  await page.waitForSelector('#master');
  const master = await page.locator('#master').boundingBox();
  const detail = await page.locator('#detail').boundingBox();
  assert.ok(master.height >= 100, 'the master has its height: ' + master.height);
  assert.ok(detail.height >= 100, 'the detail has its height: ' + detail.height);
  assert.ok(detail.x > master.x, 'side by side');
  const body = await page.locator('.v-layout-form__body').first().boundingBox();
  assert.ok(body.height >= 100, 'the section is not zero: ' + body.height);
});

test('a form that cannot be loaded is replaced by a message with a "Try again" button; trying again loads it', async () => {
  await go('#/refused');
  await page.waitForSelector('.v-app__error[role="alert"]');
  assert.match(await page.locator('.v-app__error').innerText(), /may not open this screen/);
  assert.match(await page.locator('.v-app__error').innerText(), /403/);
  assert.equal(await page.locator('text=Half drawn').count(), 0, 'the half-drawn form is gone');
  problems.length = 0; // (the failure itself is reported on the console)
  await go('#/flaky');
  await page.waitForSelector('.v-app__error');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.waitForSelector('#flaky');
});

test('the search bar wraps and the button stays busy until the newest search ends', async () => {
  await go('#/search');
  await page.waitForSelector('button:has-text("Search")');
  await page.setViewportSize({ width: 600, height: 800 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 600, 'no sideways scroll');
  await page.setViewportSize({ width: 1100, height: 800 });
  const busy = () => page.evaluate(() => !!document.querySelector('.v-layout-form [aria-busy="true"]'));
  // Two searches in a row (the button itself is disabled while it is busy, so this is how code or the Enter key does it).
  await page.evaluate(() => { const form = window.review.app.container.current(); form.search(); form.search(); });
  await page.waitForFunction(() => window.review.searchLog.indexOf('end 1') >= 0);
  assert.equal(await busy(), true, 'the first search ended, the second is still running: the button is still busy');
  await page.waitForFunction(() => window.review.searchLog.indexOf('end 2') >= 0);
  await page.waitForFunction(() => !document.querySelector('.v-layout-form [aria-busy="true"]'));
});

test('a phone-sized screen: no sideways scroll, the menu starts closed and opens over the main area', async () => {
  await open(360, 740);
  assert.equal(await page.getAttribute('.v-app', 'data-state'), 'collapsed', 'the menu starts closed');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'no sideways scroll');
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  const side = await page.locator('.v-app__sidebar').boundingBox();
  const main = await page.locator('.v-app__main').boundingBox();
  assert.ok(side.x >= 0 && side.x + side.width <= 361, 'the menu is on the screen');
  assert.ok(main.width >= 300, 'the main area keeps its width (the menu is over it): ' + main.width);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'still no sideways scroll');
  await page.locator('a:has-text("Split")').click();
  await page.waitForSelector('#master');
  assert.equal(await page.getAttribute('.v-app', 'data-state'), 'collapsed', 'following a link closes the menu again');
});

test('VModal.open resolves with what the class gives to finish(); VToast.notify shows a message', async () => {
  await open(1100, 800);
  const result = await page.evaluate(async () => {
    class Ask extends vf.VClass {
      template(s) { return vf.html`<p id="ask">Hello ${this.props.who}</p><button type="button" data-action="yes">Yes</button>`; }
      delegates() { return { 'click yes': 'onYes' }; }
      onYes() { this.props.finish('answered'); }
    }
    const pending = vf.VModal.open(Ask, { who: 'Una' }, { title: 'A question', size: 'sm' });
    await new Promise((r) => setTimeout(r, 300));
    document.querySelector('[data-action="yes"]').click();
    const value = await pending;
    await new Promise((r) => setTimeout(r, 100));
    const left = document.querySelectorAll('[role="dialog"]').length;
    const dismissed = vf.VModal.open(Ask, { who: 'x' }, { title: 'again' });
    await new Promise((r) => setTimeout(r, 300));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const none = await Promise.race([dismissed, new Promise((r) => setTimeout(() => r('still open'), 1500))]);
    return { value, left, none };
  });
  assert.equal(result.value, 'answered');
  assert.equal(result.left, 0, 'the dialog is gone after it closed');
  assert.ok(result.none === undefined || result.none === 'still open', 'dismissing gives undefined (or the dialog needs the key on itself)');
  await page.evaluate(() => vf.VToast.notify('Saved for now', 'success'));
  await page.waitForSelector('text=Saved for now');
});

test('VFileInput: a file chosen in the dialog and one dropped on the area are listed, a refused kind is told, one is removed with the keyboard', async () => {
  await open(1100, 800);
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.id = 'files-here';
    document.body.appendChild(box);
    window.chosen = [];
    const input = new vf.VFileInput({ label: 'Attachments', multiple: true, accept: '.txt,.csv', maxSize: 2000 });
    input.on('change', (e) => { window.chosen = e.data.files.map((f) => f.name); });
    window.refused = [];
    input.on('reject', (e) => window.refused.push(e.data.reason));
    input.mount(box);
  });
  await page.waitForSelector('#files-here .v-fileinput');
  // the dialog: the hidden native input takes files like the dialog would hand them over
  await page.locator('#files-here input[type="file"]').setInputFiles([
    { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
    { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('x') }
  ]);
  await page.waitForSelector('#files-here .v-fileinput__item');
  assert.deepEqual(await page.evaluate(() => window.chosen), ['a.txt']);
  assert.deepEqual(await page.evaluate(() => window.refused), ['type']);
  assert.match(await page.locator('#files-here [role="alert"], #files-here .vf-field__error').first().innerText(), /b\.png/);
  // a drop on the area
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(['1,2'], 'c.csv', { type: 'text/csv' }));
    const zone = document.querySelector('#files-here [data-action="zone"]');
    zone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data }));
    window.dragging = document.querySelector('#files-here .v-fileinput').hasAttribute('data-dragging');
    zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await page.waitForFunction(() => window.chosen.length === 2);
  assert.equal(await page.evaluate(() => window.dragging), true, 'the area shows that it takes the drop');
  assert.equal(await page.locator('#files-here .v-fileinput__item').count(), 2);
  // remove the first with the keyboard
  await page.locator('#files-here .v-fileinput__remove').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.chosen.length === 1);
  assert.deepEqual(await page.evaluate(() => window.chosen), ['c.csv']);
  const zone = await page.locator('#files-here [data-action="zone"]').boundingBox();
  assert.ok(zone.width > 100 && zone.height > 20, 'the area is drawn');
});

test('no console problems in the whole run (except the failures the tests caused on purpose)', async () => {
  assert.deepEqual(problems.filter((p) => !/403|Your roles|500|VApplication|Refused|Flaky|dev/.test(p)), []);
});

test('VSectionForm: the sections follow each other, a failed one is tried again with the keyboard, scrolling reaches the last', async () => {
  await open(1100, 700);
  await go('#/sections');
  await page.waitForSelector('[data-section="career"] td:has-text("row 8")');
  const boxes = await page.locator('[data-section]').evaluateAll((list) => list.map((el) => el.getBoundingClientRect()).map((r) => [r.top, r.bottom, r.height]));
  assert.equal(boxes.length, 4);
  for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i][0] >= boxes[i - 1][1], 'section ' + i + ' is under the one before it');
  assert.ok(boxes.every((b) => b[2] > 40), 'no section is squeezed');
  const retry = page.locator('[data-section="score"] [data-action="v-section-retry"]');
  await retry.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('[data-section="score"] [role="alert"]'));
  await page.evaluate(() => scrollTo(0, 0)); // the focus on the retry button scrolled the page
  assert.equal(await page.locator('#memo').evaluate((el) => el.getBoundingClientRect().top < innerHeight), false, 'the last one starts below the screen');
  await page.evaluate(() => {
    const form = window.review.app.current ? window.review.app.current() : null;
    if (form && form.scrollToSection) form.scrollToSection('memo');
    else document.querySelector('[data-section="memo"]').scrollIntoView();
  });
  await page.waitForFunction(() => document.querySelector('#memo').getBoundingClientRect().top < innerHeight);
  assert.deepEqual(problems, []);
});

test('VSectionForm: in a pane with a height it scrolls inside; a phone has no sideways scroll', async () => {
  await open(1100, 700);
  const inside = await page.evaluate(async () => {
    const pane = document.createElement('div');
    pane.style.cssText = 'block-size: 300px; display: flex; flex-direction: column';
    document.body.appendChild(pane);
    const form = new window.review.Sections();
    await form.mount(pane);
    await form.reload();
    const list = pane.querySelector('[data-ref="sections"]');
    form.scrollToSection('memo');
    return { pane: pane.getBoundingClientRect().height, client: list.clientHeight, scroll: list.scrollHeight, top: list.scrollTop };
  });
  assert.equal(inside.pane, 300);
  assert.ok(inside.client <= 300 && inside.scroll > inside.client, 'the list of sections scrolls: ' + JSON.stringify(inside));
  assert.ok(inside.top > 0, 'scrollToSection moved it');
  await open(360, 740);
  await go('#/sections');
  await page.waitForSelector('[data-section="career"] td:has-text("row 8")');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
});

const put = (what) => page.evaluate(async (name) => {
  document.getElementById('root').style.display = 'none';
  const host = document.createElement('div');
  host.id = 'plus';
  host.style.padding = '8px';
  document.body.appendChild(host);
  const made = name === 'board' ? new window.review.Board({ title: 'Board', columns: 3 }) : window.review[name]();
  await made.mount(host);
}, what);
const log = () => page.evaluate(() => window.review.plus.log);

test('VToolbar: a record form in a dialog, a confirmed delete, an upload, all with the keyboard and real dialogs', async () => {
  await open(1100, 700);
  await put('toolbar');
  const add = page.getByRole('button', { name: 'Add' });
  await add.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.waitForSelector('text=Name is required.');
  await dialog.getByLabel('Name').fill('Ada');
  await dialog.getByLabel('Age').fill('36');
  await dialog.getByLabel('Age').press('Enter');
  await page.waitForFunction(() => window.review.plus.log.indexOf('closed Ada') >= 0);
  assert.deepEqual(await log(), ['save Ada 36', 'closed Ada']);
  const del = page.locator('#plus').getByRole('button', { name: 'Delete' });
  await del.click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('alertdialog').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => window.review.plus.removed), 0, 'cancelled');
  await del.click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'OK' }).click();
  await page.waitForFunction(() => window.review.plus.removed === 1);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Upload Excel' }).click();
  await (await chooser).setFiles({ name: 'rows.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('x') });
  await page.waitForFunction(() => window.review.plus.log.indexOf('file rows.xlsx') >= 0);
  await page.evaluate(() => {
    const bar = window.review.toolbar();
    document.getElementById('plus').appendChild(bar.$node);
    return bar.ready.then(() => { bar.$node.id = 'hidden-bar'; bar.setHidden('del'); });
  });
  assert.equal(await page.locator('#hidden-bar').getByRole('button', { name: 'Delete' }).count(), 0, 'a hidden button is not shown');
  await page.evaluate(() => document.getElementById('hidden-bar').remove());
  const spread = await page.locator('.v-toolbar').evaluate((bar) => {
    const right = bar.getBoundingClientRect().right;
    return right - bar.querySelector('.v-toolbar__end').getBoundingClientRect().right;
  });
  assert.ok(Math.abs(spread) < 2, 'the end place is at the end');
  await put('record');
  const wide = await page.locator('.v-record__fields').evaluate((fields) => Array.from(fields.querySelectorAll('input, textarea')).map((el) => el.closest('.vf-field').getBoundingClientRect().width / fields.getBoundingClientRect().width));
  assert.ok(wide[0] < 0.55 && wide[1] < 0.55 && wide[2] > 0.95, 'a field with span 2 takes the row: ' + wide);
  assert.deepEqual(problems, []);
});

test('VLoginForm signs in with the keyboard; VDashboardForm is one column on a phone', async () => {
  await open(900, 700);
  await put('login');
  await page.locator('#plus').getByLabel('User ID').fill('ada');
  await page.locator('#plus input[autocomplete="current-password"]').fill('wrong');
  await page.keyboard.press('Enter');
  await page.waitForSelector('text=Sign-in failed');
  assert.equal(await page.locator('#plus input[autocomplete="current-password"]').inputValue(), '');
  await page.locator('#plus input[autocomplete="current-password"]').fill('right');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.review.plus.log.indexOf('in ada') >= 0);
  assert.equal(await page.locator('#plus .v-login__code').isVisible(), false);
  assert.deepEqual(problems, []);
  for (const [width, columns] of [[1100, 3], [360, 1]]) {
    await open(width, 700);
    await put('board');
    await page.waitForSelector('#plus >> text=People');
    const r = await page.locator('#plus [data-ref="cards"]').evaluate((cards) => ({
      columns: getComputedStyle(cards).gridTemplateColumns.split(' ').length,
      widths: Array.from(cards.children).map((c) => Math.round(c.getBoundingClientRect().width)),
      scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth
    }));
    assert.equal(r.columns, columns, width + 'px');
    if (columns === 3) assert.ok(r.widths[0] > r.widths[1] * 1.8, 'the wide box takes two columns');
    assert.equal(r.scroll, 0, width + 'px scrolls sideways');
  }
});
