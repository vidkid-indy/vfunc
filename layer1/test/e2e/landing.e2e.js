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
      await page.fill('#home-demo-name', '<b>Kim</b>');
      await page.waitForFunction(() => document.querySelector('[data-ref="greeting"]').textContent.indexOf('<b>Kim</b>') >= 0);
      assert.equal(await page.locator('[data-ref="greeting"] b').count(), 0, 'escaped, not bold');
      await page.click('#home-demo [data-action="add"]');
      await page.waitForFunction(() => document.querySelector('[data-ref="count"]').textContent === '1');
      const n = landingNumbers(lang);
      const text = await page.innerText('#content');
      for (const value of [n.engine, n.ui, n.app, n.components, n.classes]) assert.ok(text.indexOf(value) >= 0, 'shows ' + value);
      // The reuse tab: two instances of one component, each with its own state.
      await page.click('#demo-tab-1');
      await page.click('#home-demo2 [data-action="add"]');
      await page.waitForFunction(() => document.querySelector('#home-demo2 [data-ref="count"]').textContent === '1');
      assert.equal(await page.locator('#home-demo1 [data-ref="count"]').textContent(), '0');
      await page.fill('#home-demo1-name', 'Kim');
      await page.waitForFunction(() => document.querySelector('#home-demo1 [data-ref="greeting"]').textContent.indexOf('Kim') >= 0);
      assert.ok((await page.locator('#home-demo2 [data-ref="greeting"]').textContent()).indexOf('Kim') < 0);
      assert.equal(await page.locator('#demo-panel-1 .code code').count(), 1);
      assert.equal(await page.locator('#content h2').count(), 12);
      // The vfunc mark section (D-062): one mark per layer and a link to the code on the design page.
      assert.equal(await page.locator('.landing__marks .vf-mark').count(), 3);
      assert.equal(await page.locator('.landing__section--mark a[href*="design.html#"]').count(), 1);
      // The quick start code is what it says: run it and the button greets (D-063).
      const quick = await page.locator('.landing__section--quick .code code').allTextContents();
      assert.match(quick[0], /integrity="sha384-[^"]+" crossorigin="anonymous"/);
      const trial = await context.newPage();
      await trial.setContent(quick[0].replace(/<script[\s\S]*?<\/script>/g, ''));
      await trial.addScriptTag({ path: join(dir, 'layer1/dist/vfunc.min.js') });
      await trial.addScriptTag({ content: quick[1] });
      const greeted = trial.waitForEvent('dialog').then(async (d) => { const text = d.message(); await d.dismiss(); return text; });
      await trial.click('#hello');
      assert.ok((await greeted).length > 0);
      await trial.close();
      // The reuse code runs as shown: two components, the same factory.
      const reuse = await page.locator('#demo-panel-1 .code code').textContent();
      const two = await context.newPage();
      await two.setContent('<meta charset="utf-8"><div id="demo1"></div><div id="demo2"></div>');
      await two.addScriptTag({ path: join(dir, 'layer1/dist/vfunc.min.js') });
      await two.addScriptTag({ content: reuse });
      await two.click('#demo2 [data-action="add"]');
      await two.waitForFunction(() => /[1]/.test(document.querySelector('#demo2').textContent.replace('+1', '')));
      assert.ok(!/[1]/.test((await two.locator('#demo1').textContent()).replace('+1', '')), 'the other one is not counted');
      await two.locator('#demo1 input').pressSequentially('X');
      await two.waitForFunction(() => document.querySelector('#demo1 strong').textContent.indexOf('X') >= 0);
      assert.equal(await two.evaluate(() => document.activeElement.closest('#demo1') !== null), true, 'the typed input keeps the focus');
      await two.close();
      // The module tab: the three files run as shown, from a server.
      const [greeterJs, appJs, indexHtml] = await page.locator('#demo-panel-2 .code code').allTextContents();
      const mod = await context.newPage();
      const served = { '/index.html': ['text/html', indexHtml], '/greeter.js': ['text/javascript', greeterJs], '/app.js': ['text/javascript', appJs],
        '/lib/vfunc.esm.min.js': ['text/javascript', readFileSync(join(dir, 'layer1/dist/vfunc.esm.min.js'), 'utf8')] };
      await mod.route('http://module.test/**', (route) => {
        const file = served[new URL(route.request().url()).pathname];
        return file ? route.fulfill({ contentType: file[0] + '; charset=utf-8', body: file[1] }) : route.fulfill({ status: 404, body: '' });
      });
      await mod.goto('http://module.test/index.html');
      await mod.click('#demo1 [data-action="add"]');
      await mod.waitForFunction(() => /[1]/.test(document.querySelector('#demo1').textContent.replace('+1', '')));
      assert.equal(await mod.locator('[data-action="add"]').count(), 2);
      await mod.close();
      // The control tab: an outer component lays out two greeters; their values survive and the radio keeps the focus.
      await page.click('#demo-tab-3');
      await page.fill('#home-child1-name', 'Kim');
      await page.click('#home-child2 [data-action="add"]');
      // Select the radio with the keyboard: WebKit does not focus a radio on a mouse click, and the check is about the focus after the redraw.
      await page.focus('#home-layout-row');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => document.querySelector('.demo-panel__list').getAttribute('data-layout') === 'row');
      assert.equal(await page.inputValue('#home-child1-name'), 'Kim');
      assert.equal(await page.locator('#home-child2 [data-ref="count"]').textContent(), '1');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'home-layout-row');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('.demo-panel__list').getAttribute('data-layout') === 'column');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'home-layout-column');
      // The same three files run as shown, with the greeter of the module tab.
      const [panelJs, panelApp, panelCss] = await page.locator('#demo-panel-3 .code code').allTextContents();
      const outer = await context.newPage();
      const parts = Object.assign({}, served, { '/panel.js': ['text/javascript', panelJs], '/app.js': ['text/javascript', panelApp], '/style.css': ['text/css', panelCss],
        '/index.html': ['text/html', '<meta charset="utf-8"><link rel="stylesheet" href="style.css"><div id="demo"></div><script type="module" src="app.js"></script>'] });
      await outer.route('http://module.test/**', (route) => {
        const file = parts[new URL(route.request().url()).pathname];
        return file ? route.fulfill({ contentType: file[0] + '; charset=utf-8', body: file[1] }) : route.fulfill({ status: 404, body: '' });
      });
      await outer.goto('http://module.test/index.html');
      const tops = () => outer.$$eval('[data-action="add"]', (b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
      let at = await tops();
      assert.ok(at.length === 2 && at[1] > at[0], 'stacked at first');
      await outer.focus('#layout-row');
      await outer.keyboard.press('Space');
      await outer.waitForFunction(() => document.querySelector('.greeters').getAttribute('data-layout') === 'row');
      at = await tops();
      assert.ok(Math.abs(at[0] - at[1]) < 5, 'side by side: ' + at.join(' / '));
      assert.equal(await outer.evaluate(() => document.activeElement.id), 'layout-row');
      await outer.close();
      // The guide holds the same code as the demo.
      const onHome = await page.locator('.landing__section--demo .code code').allTextContents();
      const guide = await context.newPage();
      await guide.goto(new URL('guide.html', page.url()).href);
      const inGuide = await guide.locator('#content pre code').allTextContents();
      for (const text of onHome) assert.ok(inGuide.some((c) => c.trim() === text.trim()), 'the guide has: ' + text.slice(0, 60));
      await guide.close();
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
    for (const width of [320, 375, 760, 761, 860, 861, 1080, 1081, 1100, 1101, 1181, 1440]) {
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
