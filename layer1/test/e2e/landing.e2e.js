// SPDX-License-Identifier: Apache-2.0
//
// The landing page (/ko/, /en/, D-048) in the VF_BROWSER engine: the live demo works, the numbers are
// the build's, and it fits a phone. With VF_SITE_SHOTS=1 (Chromium) the run also saves the component
// gallery picture the page shows (site/assets/img/gallery.png); commit it after the gallery changes.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launchBrowser, ENGINE } from './browser.mjs';
import { startServer, ROOT } from './serve.mjs';
import { buildSite, landingNumbers } from '../../../build/site.mjs';

let browser;
let server;
let dir;

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'vf-landing-'));
  buildSite(dir);
  server = await startServer(dir);
  browser = await launchBrowser();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

async function open(path, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const problems = [];
  page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text()); });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('response', (res) => { if (res.status() >= 400) problems.push('HTTP ' + res.status() + ': ' + res.url()); });
  await page.goto(server.origin + path);
  return { page, context, problems };
}

for (const lang of ['ko', 'en']) {
  test(lang + ' landing: live demo, build numbers, menu on a phone', async () => {
    const { page, context, problems } = await open('/' + lang + '/index.html');
    try {
      await page.waitForSelector('#home-demo[data-state="live"]');
      await page.fill('#demo-name', '<b>Kim</b>');
      await page.waitForFunction(() => document.querySelector('[data-ref="greeting"]').textContent.indexOf('<b>Kim</b>') >= 0);
      assert.equal(await page.locator('[data-ref="greeting"] b').count(), 0, 'escaped, not bold');
      await page.click('#home-demo [data-action="add"]');
      await page.waitForFunction(() => document.querySelector('[data-ref="count"]').textContent === '1');
      const n = landingNumbers(lang);
      const text = await page.innerText('#content');
      for (const value of [n.engine, n.ui, n.app, n.components, n.classes]) assert.ok(text.indexOf(value) >= 0, 'shows ' + value);
      assert.equal(await page.locator('#content h2').count(), 10);
      // The vfunc mark section (D-062): one mark per layer, the HTML and the CSS to copy.
      assert.equal(await page.locator('.landing__marks .vf-mark').count(), 3);
      // the easy ways first: layer 3 and layer 2 each have a code block, then the HTML and CSS for layer 1 only
      assert.equal(await page.locator('.landing__section--mark .code').count(), 4);
      assert.match(await page.locator('.landing__section--mark .code').nth(0).innerText(), /mark: true/);
      assert.match(await page.locator('.landing__section--mark .code').nth(1).innerText(), /vf\.vsMark\('ui'\)/);
      assert.match(await page.locator('.landing__section--mark .code').nth(2).innerText(), /class="vf-mark"/);
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }

    const phone = await open('/' + lang + '/index.html', { viewport: { width: 360, height: 740 } });
    try {
      assert.equal(await phone.page.isVisible('#site-menu'), false);
      await phone.page.click('#nav-toggle');
      assert.equal(await phone.page.isVisible('#site-menu'), true, 'the menu opens the site navigation');
      assert.equal(await phone.page.isVisible('.topbar__nav a >> nth=0'), true);
      assert.deepEqual(phone.problems, []);
    } finally {
      await phone.context.close();
    }
  });
}

// The one column page keeps its width at every screen size (a rule for narrower screens once gave it a
// 220px column), nothing makes the page scroll sideways, and a phone shows all of the comparison.
test('landing: full width from a phone to a desktop, no sideways scroll', async () => {
  const { page, context, problems } = await open('/ko/index.html');
  try {
    for (const width of [320, 375, 760, 761, 900, 1070, 1100, 1101, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const r = await page.evaluate(() => ({
        view: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        main: document.getElementById('content').getBoundingClientRect().width
      }));
      assert.ok(r.main >= Math.min(r.view - 48, 1000), width + 'px: the content is ' + r.main + 'px wide');
      assert.ok(r.scroll <= r.view, width + 'px: the page scrolls sideways');
    }
    await page.setViewportSize({ width: 360, height: 740 });
    const table = await page.locator('.landing .table').first().evaluate((box) => box.scrollWidth - box.clientWidth);
    assert.ok(table <= 0, 'the comparison table hides ' + table + 'px');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('the component and class lists fit a phone without sideways scrolling', async () => {
  const { page, context, problems } = await open('/ko/components.html', { viewport: { width: 360, height: 740 } });
  try {
    for (const name of ['components', 'class-app']) {
      await page.goto(server.origin + '/ko/' + name + '.html');
      const hidden = await page.locator('.table--stack').evaluate((box) => box.scrollWidth - box.clientWidth);
      assert.ok(hidden <= 0, name + ' hides ' + hidden + 'px');
    }
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('every generated block of every page is filled in', async () => {
  const left = [];
  for (const lang of ['ko', 'en']) {
    for (const name of readdirSync(join(dir, lang))) {
      if (/<p>\{\{[\w-]+\}\}<\/p>/.test(readFileSync(join(dir, lang, name), 'utf8'))) left.push(lang + '/' + name);
    }
  }
  assert.deepEqual(left, []);
});

test('gallery picture for the landing page', { skip: process.env.VF_SITE_SHOTS !== '1' || ENGINE !== 'chromium' }, async () => {
  const { page, context, problems } = await open('/layer2/examples/gallery/index.html', { viewport: { width: 1100, height: 640 } });
  try {
    await page.waitForTimeout(500);
    const folder = join(ROOT, 'site', 'assets', 'img');
    mkdirSync(folder, { recursive: true });
    await page.screenshot({ path: join(folder, 'gallery.png'), animations: 'disabled' });
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});
