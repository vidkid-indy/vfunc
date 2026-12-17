// SPDX-License-Identifier: Apache-2.0
//
// The website in the VF_BROWSER engine (npm run test:examples): every page of both languages opens with no
// console problem and a CSP, every internal link and anchor resolves, and the islands work.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './serve.mjs';
import { buildSite, kitPrompt, exampleRuns } from '../../../build/site.mjs';
import { CLASS_VERSION } from '../../../build/versions.mjs';

const config = JSON.parse(readFileSync(fileURLToPath(new URL('../../../site/pages.json', import.meta.url)), 'utf8'));

let browser;
let server;
let dir;

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'vf-site-'));
  buildSite(dir);
  server = await startServer(dir);
  browser = await launchBrowser();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

// What the engines say when a page leaves (a redirect, a link) while a file is still loading:
// Chromium, Firefox, WebKit. A missing file is not one of these; the response handler catches it.
const CANCELLED = /^(net::ERR_ABORTED|NS_BINDING_ABORTED|(Load request )?cancelled)$/;

async function open(path, contextOptions, initScript) {
  const context = await browser.newContext(contextOptions);
  if (initScript) await context.addInitScript(initScript);
  const page = await context.newPage();
  const problems = [];
  page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text()); });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('requestfailed', (req) => {
    const why = (req.failure() && req.failure().errorText) || '';
    if (!CANCELLED.test(why)) problems.push('request failed: ' + req.url() + ' ' + why);
  });
  page.on('response', (res) => { if (res.status() >= 400) problems.push('HTTP ' + res.status() + ': ' + res.url()); });
  await page.goto(server.origin + path);
  return { page, context, problems };
}

test('example test results: the filters hide the other runs in every table, the severity only the issues', async () => {
  const runs = exampleRuns();
  for (const lang of ['ko', 'en']) {
    const { page, context, problems } = await open('/' + lang + '/eval-history.html');
    const root = page.locator('[data-runs]');
    const visible = (selector) => root.locator(selector).evaluateAll((els) => els.filter((e) => !e.closest('[hidden]') && !e.hidden).length);
    const runRows = 'tr[data-run][data-llm]:not([data-severity])';
    assert.equal(await visible(runRows), runs.length);
    // one LLM: its runs only, in the runs table, the columns of the examples table and the issues
    const one = runs.find((r) => r.issues.length);
    const mine = runs.filter((r) => r.llm.name === one.llm.name);
    await root.locator('select[name="llm"]').selectOption(one.llm.name);
    assert.equal(await visible(runRows), mine.length);
    assert.equal(await visible('.runs__matrix thead th[data-run]'), mine.length);
    assert.equal(await visible('tr[data-severity]'), mine.reduce((n, r) => n + r.issues.length, 0));
    assert.match(await root.locator('[data-ref="count"]').innerText(), new RegExp('\\b' + mine.length + '\\b'));
    // a severity no issue of that run has: the issues go, the runs stay
    const absent = ['major', 'minor', 'info'].find((s) => !mine.some((r) => r.issues.some((i) => i.severity === s)));
    const option = await root.locator('select[name="severity"] option').nth(1 + ['major', 'minor', 'info'].indexOf(absent)).getAttribute('value');
    await root.locator('select[name="severity"]').selectOption(option);
    assert.equal(await visible('tr[data-severity]'), 0);
    assert.equal(await visible(runRows), mine.length);
    // back to all
    await root.locator('select[name="llm"]').selectOption('');
    await root.locator('select[name="severity"]').selectOption('');
    assert.equal(await visible(runRows), runs.length);
    assert.equal(await visible('.runs__matrix tbody td'), await root.locator('.runs__matrix tbody td').count());
    assert.deepEqual(problems, []);
    await context.close();
  }
});

test('every page opens cleanly, has a CSP, and every internal link and anchor resolves', async () => {
  const ids = {};       // absolute URL without hash -> Set of ids
  const links = [];     // { from, url }
  for (const lang of config.languages) {
    for (const p of config.pages) {
      const path = '/' + lang + '/' + p.slug + '.html';
      const { page, context, problems } = await open(path);
      try {
        assert.equal(await page.locator('meta[http-equiv="Content-Security-Policy"]').count(), 1, path + ' CSP');
        assert.equal(await page.getAttribute('html', 'lang'), lang);
        // Doc pages mark their entry in the docs navigation; every page marks one item of the top bar (D-061).
        assert.equal(await page.locator('.sidenav [aria-current="page"]').count(), p.group ? 1 : 0, path + ' current docs item');
        assert.equal(await page.locator('.topbar__brand[aria-current="page"], .topbar__nav [aria-current="page"], .topbar__tools [aria-current="page"]').count(), 1, path + ' current top bar item');
        const external = await page.$$eval('script[src^="http"], link[rel="stylesheet"][href^="http"]', (els) => els.filter((e) => !e.integrity).length);
        assert.equal(external, 0, path + ' CDN files without integrity');
        ids[server.origin + path] = new Set(await page.$$eval('[id]', (els) => els.map((e) => e.id)));
        const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.href));
        for (const url of hrefs) if (url.indexOf(server.origin) === 0) links.push({ from: path, url: url });
        await page.waitForTimeout(30);
        assert.deepEqual(problems, [], path);
      } finally {
        await context.close();
      }
    }
  }
  const broken = [];
  const checked = {};
  const request = (await browser.newContext()).request;
  for (const link of links) {
    const [base, hash] = link.url.split('#');
    if (!checked[base]) checked[base] = (await request.get(base)).status();
    if (checked[base] !== 200) broken.push(link.from + ' → ' + link.url + ' (' + checked[base] + ')');
    else if (hash && ids[base] && !ids[base].has(decodeURIComponent(hash))) broken.push(link.from + ' → ' + link.url + ' (missing anchor)');
  }
  assert.deepEqual(broken, []);
});

test('islands: theme, copy, search, navigation and the home demo', async () => {
  // Clipboard permissions exist only in Chromium, so every engine records writeText instead.
  const { page, context, problems } = await open('/en/index.html', undefined, () => {
    if (navigator.clipboard) navigator.clipboard.writeText = (s) => { window.__copied = s; return Promise.resolve(); };
  });
  try {
    // theme: system → light → dark
    await page.click('#theme-toggle');
    assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
    await page.click('#theme-toggle');
    assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
    await page.reload();
    assert.equal(await page.getAttribute('html', 'data-theme'), 'dark', 'remembered before paint');

    // home demo, escaping included
    await page.waitForSelector('#home-demo[data-state="live"]');
    await page.fill('#home-demo-name', '<b>Kim</b>');
    await page.waitForFunction(() => /Kim/.test(document.querySelector('[data-ref="greeting"]').textContent));
    assert.equal(await page.locator('[data-ref="greeting"] b').count(), 0);
    await page.click('#home-demo [data-action="add"]');
    await page.waitForFunction(() => document.querySelector('[data-ref="count"]').textContent === '1');

    // copy button on the landing page's install line (D-048)
    const copy = page.locator('[data-copy-root]', { hasText: 'npm i vfunc@' }).first().locator('[data-action="copy"]');
    await copy.click();
    await page.waitForFunction(() => document.querySelector('[data-action="copy"][data-state="copied"]'));
    assert.match(await page.evaluate(() => window.__copied), /^npm i vfunc@\d+\.\d+\.\d+$/);

    // search: the icon opens the dialog (the box is not on the page until then)
    assert.equal(await page.isVisible('[data-ref="query"]'), false);
    await page.click('#search-open');
    await page.waitForSelector('#search-dialog[open]');
    await page.fill('[data-ref="query"]', 'router');
    await page.waitForSelector('[data-ref="hit"]');
    assert.ok(await page.locator('[data-ref="hit"][href*="spa.html"]').count() >= 1, 'finds the SPA page');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#search-dialog[open]'));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'search-open', 'focus returns to the icon');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('GNB: the order, the current item on the landing, a product page and a doc page, the layer label', async () => {
  // Each layer's item also carries the vfunc mark with its layer number.
  const layers = ['vfunc L1', 'vfunc-ui L2', 'vfunc-class L3'];
  const expected = { ko: layers.concat('문서', '바니 패밀리', '프롬프트 빌더'), en: layers.concat('Docs', 'Vani family', 'Prompt Builder') };
  const hrefs = (lang) => ['./vfunc.html', './vfunc-ui.html', './vfunc-class.html', './getting-started.html', './family.html', '../projects/PromptBuilder/index.html?lang=' + lang];
  const cases = [['index', null], ['vfunc', 0], ['vfunc-ui', 1], ['vfunc-class', 2], ['guide', 3], ['class-forms', 3], ['privacy', 3], ['family', 4], ['vani', null]];
  for (const lang of ['ko', 'en']) {
    for (const [slug, current] of cases) {
      const { page, context, problems } = await open('/' + lang + '/' + slug + '.html');
      try {
        const items = await page.$$eval('.topbar__nav a', (as) => as.map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]));
        assert.deepEqual(items.map((i) => i[0]), expected[lang], lang + '/' + slug);
        assert.deepEqual(items.map((i) => i[1]), hrefs(lang));
        assert.deepEqual(items.map((i) => i[2]), items.map((i, n) => (n === current ? 'page' : null)), lang + '/' + slug + ' current');
        assert.equal(await page.getAttribute('.topbar__brand', 'href'), './index.html');
        assert.equal(await page.getAttribute('.topbar__brand', 'aria-current'), slug === 'index' ? 'page' : null);
        assert.equal(await page.getAttribute('[data-ref="vani-gallery"]', 'aria-current'), slug === 'vani' ? 'page' : null);
        // brand | layers | Docs | vani family | Prompt Builder | search | gallery | language | GitHub | theme, in this order
        const order = await page.$$eval('.topbar__brand, .topbar__nav a, .topbar__tools > *', (els) => els.map((e) => e.id || e.getAttribute('data-ref') || e.getAttribute('href') || e.className));
        assert.deepEqual(order.slice(7), ['search-open', 'vani-gallery', 'other-lang', 'https://github.com/vidkid-indy/vfunc', 'theme-toggle']);
        const label = await page.locator('.page__layer').count();
        assert.equal(label, ['guide', 'class-forms', 'privacy'].indexOf(slug) >= 0 ? 1 : 0, slug + ' layer label');
        if (slug === 'class-forms') assert.equal(await page.textContent('.page__layer'), 'vfunc-class');
        if (slug === 'vfunc') {
          // the product page: hero with docs and GitHub buttons, cards, a call to action; no docs navigation
          assert.equal(await page.locator('.sidenav').count(), 0);
          assert.equal(await page.locator('.hero .button').count(), 3);
          assert.equal(await page.getAttribute('.hero .button--primary', 'href'), './guide.html');
          assert.ok(await page.locator('.landing__card').count() >= 3);
        }
        assert.deepEqual(problems, []);
      } finally {
        await context.close();
      }
    }
  }
});

test('phone: only the brand and the menu button; the panel has the same items, then the docs navigation', async () => {
  for (const [slug, docs] of [['index', false], ['vfunc-ui', false], ['guide', true]]) {
    const { page, context, problems } = await open('/en/' + slug + '.html', { viewport: { width: 375, height: 800 } });
    try {
      assert.equal(await page.isVisible('.topbar__brand'), true);
      assert.equal(await page.isVisible('#nav-toggle'), true);
      for (const hidden of ['.topbar__nav a', '#search-open', '#theme-toggle', '[data-ref="other-lang"]']) assert.equal(await page.isVisible(hidden), false, hidden + ' hidden until the menu opens');
      assert.equal(await page.isVisible('#site-nav'), false);
      await page.click('#nav-toggle');
      assert.equal(await page.getAttribute('#nav-toggle', 'aria-expanded'), 'true');
      const names = await page.$$eval('#site-menu a, #site-menu button', (els) => els.filter((e) => e.offsetParent !== null).slice(0, 11).map((e) => e.getAttribute('href') || e.id));
      assert.deepEqual(names, ['./vfunc.html', './vfunc-ui.html', './vfunc-class.html', './getting-started.html', './family.html', '../projects/PromptBuilder/index.html?lang=en', 'search-open', './vani.html', '../ko/' + slug + '.html', 'https://github.com/vidkid-indy/vfunc', 'theme-toggle']);
      assert.equal(await page.locator('.menu__docs .sidenav__link').first().isVisible(), docs, 'docs navigation follows on doc pages');
      if (docs) assert.equal(await page.locator('.menu__docs [aria-current="page"]').count(), 1);
      const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      assert.ok(size[0] <= size[1], 'no sideways scroll with the menu open');
      // the menu closes again
      await page.click('#nav-toggle');
      assert.equal(await page.isVisible('#site-menu'), false);
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
});

test('search icon: a click and the / key open it, results show their layer, Esc closes and returns focus', async () => {
  for (const lang of ['ko', 'en']) {
    const { page, context, problems } = await open('/' + lang + '/guide.html');
    try {
      assert.equal(await page.isVisible('#search-dialog'), false);
      assert.equal(await page.getAttribute('#search-open', 'aria-label'), lang === 'ko' ? '문서 검색' : 'Search the site');
      // the / key: not while typing in a field, yes elsewhere
      await page.keyboard.press('/');
      await page.waitForSelector('#search-dialog[open]');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-ref')), 'query', 'the box has focus');
      await page.keyboard.type('vfunc-class');
      await page.waitForSelector('[data-ref="hit"]');
      assert.ok(await page.locator('[data-ref="hit"][href="./vfunc-class.html"]').count() >= 1, 'finds the new product page');
      assert.match(await page.locator('[data-ref="hit"][href="./vfunc-class.html"] .search-results__group').first().innerText(), /vfunc-class/);
      assert.equal(await page.getAttribute('[data-ref="hit"]', 'href'), './vfunc-class.html', 'pages before sections');
      // arrow keys move through the results and back to the box
      await page.keyboard.press('ArrowDown');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-ref')), 'hit');
      await page.keyboard.press('ArrowUp');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-ref')), 'query');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#search-dialog[open]'));
      assert.equal(await page.evaluate(() => document.activeElement.id), 'search-open', 'focus returns to the icon');
      assert.equal(await page.inputValue('[data-ref="query"]'), '', 'the box is empty again');

      // the icon, then Enter on the first result from the box
      await page.click('#search-open');
      await page.waitForSelector('#search-dialog[open]');
      await page.fill('[data-ref="query"]', 'vfunc-ui');
      await page.waitForSelector('[data-ref="hit"]');
      await page.keyboard.press('Enter');
      await page.waitForURL('**/vfunc-ui.html');
      assert.equal(await page.locator('#search-dialog[open]').count(), 0);

      // typing a / in a field does not open the search
      await page.goto(server.origin + '/' + lang + '/guide.html');
      await page.evaluate(() => { const i = document.createElement('input'); i.id = 'probe'; document.querySelector('#content').appendChild(i); i.focus(); });
      await page.keyboard.type('a/b');
      assert.equal(await page.locator('#search-dialog[open]').count(), 0);
      assert.equal(await page.inputValue('#probe'), 'a/b');
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
});

test('search finds a name that is only in the text: VSection leads to class-forms, Enter goes there', async () => {
  for (const lang of ['ko', 'en']) {
    const { page, context, problems } = await open('/' + lang + '/guide.html');
    try {
      await page.click('#search-open');
      await page.fill('[data-ref="query"]', 'VSection');
      await page.waitForSelector('[data-ref="hit"]');
      const first = page.locator('[data-ref="hit"]').first();
      assert.match(await first.getAttribute('href'), /^\.\/class-forms\.html#/);
      assert.match(await first.locator('.search-results__key').innerText(), /^VSection/);
      assert.match(await first.innerText(), /vfunc-class/);
      await page.keyboard.press('Enter');
      await page.waitForURL('**/class-forms.html#*');
      // an exact name beats a longer one, and a component name reaches the components page
      await page.click('#search-open');
      await page.fill('[data-ref="query"]', 'vfTabs');
      await page.waitForSelector('[data-ref="hit"]');
      assert.ok(await page.locator('[data-ref="hit"][href^="./components.html"]').count() >= 1, 'vfTabs reaches components');
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
});

test('the vfunc page: showcase tabs by click and by keys, one iframe per tab that was shown, the install copy button', async () => {
  const { page, context, problems } = await open('/ko/vfunc.html', undefined, () => {
    if (navigator.clipboard) navigator.clipboard.writeText = (s) => { window.__copied = s; return Promise.resolve(); };
  });
  try {
    const tabs = page.locator('.landing__section--showcase [role="tab"]');
    assert.equal(await tabs.count(), 5);
    assert.deepEqual(await tabs.allInnerTexts(), ['1 기본', '2 상태', '3 목록', '4 메서드와 refs', '5 합성']);
    const selected = () => page.$$eval('.landing__section--showcase [role="tab"]', (els) => els.map((e) => e.getAttribute('aria-selected')).join(','));
    const frames = () => page.locator('.landing__section--showcase iframe').count();
    assert.equal(await selected(), 'true,false,false,false,false');
    assert.equal(await page.locator('.landing__section--showcase [role="tabpanel"]:not([hidden])').count(), 1);
    // the first tab shows its example; nothing else is loaded
    await page.waitForSelector('.landing__section--showcase iframe');
    assert.equal(await frames(), 1);
    // loading="lazy": Firefox and WebKit load the frame when it comes near the screen, as a reader scrolls to it
    await page.locator('.landing__section--showcase .showcase__frame').first().scrollIntoViewIfNeeded();
    const hello = page.frameLocator('.landing__section--showcase iframe').first();
    await hello.locator('[data-ref="greeting"]').waitFor();
    assert.match(await hello.locator('[data-ref="greeting"]').innerText(), /Hello/);
    assert.equal(await page.getAttribute('.landing__section--showcase iframe', 'title'), '1 기본 — 결과');
    assert.equal(await page.getAttribute('.landing__section--showcase [role="tabpanel"]:not([hidden]) .showcase__result a', 'href'), '../layer1/examples/01-hello/index.html');
    // the code on the tab is the example's
    assert.match(await page.innerText('.landing__section--showcase [role="tabpanel"]:not([hidden]) .showcase__code'), /const hello = vf\.vfunc\(/);

    // click: the second tab, its own iframe
    await tabs.nth(1).click();
    assert.equal(await selected(), 'false,true,false,false,false');
    assert.equal(await frames(), 2);
    const counter = page.frameLocator('.landing__section--showcase iframe').nth(1);
    await counter.locator('[data-action="inc"]').click();
    await counter.locator('[data-ref="value"]:text-is("1")').waitFor();

    // keys: ArrowRight, End, Home, ArrowLeft wraps
    await tabs.nth(1).click(); // a real click also takes the focus back from the example's frame
    await page.keyboard.press('ArrowRight');
    assert.equal(await selected(), 'false,false,true,false,false');
    assert.equal(await page.evaluate(() => document.activeElement.id.slice(-5)), 'tab-2');
    await page.keyboard.press('End');
    assert.equal(await selected(), 'false,false,false,false,true');
    assert.equal(await frames(), 4, 'tabs 1, 2, 3 and 5 were shown; 4 was not');
    await page.keyboard.press('ArrowRight');
    assert.equal(await selected(), 'true,false,false,false,false', 'wraps to the first');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await selected(), 'false,false,false,false,true');
    await page.keyboard.press('Home');
    assert.equal(await selected(), 'true,false,false,false,false');
    assert.equal(await frames(), 4, 'a tab shown again does not load twice');
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    assert.equal(await frames(), 5);
    await page.keyboard.press('ArrowRight');
    const composition = page.frameLocator('.landing__section--showcase iframe').nth(4);
    await composition.locator('[data-ref="title"]').waitFor();
    assert.equal(await composition.locator('[data-ref="title"]').innerText(), 'Dashboard');

    // the install block: the copy button copies the CDN tag with the version and SRI
    const copy = page.locator('.install [data-copy-root]').first().locator('[data-action="copy"]');
    await copy.click();
    await page.waitForFunction(() => window.__copied);
    assert.match(await page.evaluate(() => window.__copied), /vfunc@\d+\.\d+\.\d+\/dist\/vfunc\.min\.js"\n\s+integrity="sha384-[\w+/=]+"\s+crossorigin="anonymous"/);
    assert.match(await page.getAttribute('.install a.button--primary', 'href'), /^\.\.\/downloads\/vfunc-starter-\d+\.\d+\.\d+\.zip$/);
    assert.equal(await page.locator('#ai').count(), 1);
    assert.equal(await page.locator('.landing__faq').count(), 7);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('the vfunc-ui page: tiers, the gallery on demand, showcase tabs with iframes, install copy, adapters from third-party.json', async () => {
  const { page, context, problems } = await open('/ko/vfunc-ui.html', undefined, () => {
    if (navigator.clipboard) navigator.clipboard.writeText = (s) => { window.__copied = s; return Promise.resolve(); };
  });
  try {
    const tiers = page.locator('.tier');
    assert.equal(await tiers.count(), 3);
    assert.deepEqual(await page.$$eval('.tier__badge', (els) => els.map((e) => e.textContent)), ['S', 'P', 'F']);
    assert.match(await tiers.nth(0).innerText(), /vf\.vsButton\(/);
    assert.match(await tiers.nth(2).innerText(), /vf\.vfConfirm\(/);
    assert.match(await tiers.nth(1).innerText(), /18개/);

    // the gallery: nothing loads until the button is pressed
    assert.equal(await page.locator('.landing__section--embed iframe').count(), 0);
    assert.equal(await page.locator('.embed__frame').isVisible(), false);
    await page.locator('[data-action="embed-show"]').scrollIntoViewIfNeeded();
    await page.click('[data-action="embed-show"]');
    assert.equal(await page.getAttribute('[data-action="embed-show"]', 'aria-expanded'), 'true');
    assert.equal(await page.locator('.landing__section--embed iframe').count(), 1);
    assert.equal(await page.getAttribute('.landing__section--embed iframe', 'title'), 'vfunc-ui 갤러리');
    const gallery = page.frameLocator('.landing__section--embed iframe');
    await gallery.locator('.gallery__title').waitFor();
    // The title carries the vfunc mark of layer 2 (D-062).
    assert.equal(await gallery.locator('.gallery__title').innerText(), 'vfunc-ui gallery vfunc ui');
    assert.equal(await gallery.locator('.gallery__title .vf-mark').getAttribute('data-layer'), 'ui');
    await page.click('[data-action="embed-show"]');
    assert.equal(await page.locator('.landing__section--embed iframe').count(), 1, 'a second press loads nothing more');
    // the component table is the components page's, 53 components
    assert.ok(await page.locator('.landing__section--embed .table--stack tbody tr').count() > 53);
    assert.match(await page.innerText('.landing__section--embed .table--stack'), /vfTabs/);

    // adapters: versions from third-party.json
    const adapters = await page.locator('.landing__section--table tbody tr').allInnerTexts();
    assert.equal(adapters.length, 5);
    assert.match(adapters[0], /vfGridAg\s+AG Grid\s+\d+\.\d+\.\d+\s+MIT/);
    assert.match(adapters[3], /vfChartEcharts\s+ECharts\s+\d+\.\d+\.\d+\s+Apache-2\.0/);

    // showcase of the layer 2 examples
    const tabs = page.locator('.landing__section--showcase [role="tab"]');
    assert.deepEqual(await tabs.allInnerTexts(), ['1 대시보드', '2 설정 폼', '3 내 컴포넌트']);
    assert.equal(await page.locator('.landing__section--showcase iframe').count(), 1);
    await page.locator('.showcase').scrollIntoViewIfNeeded();
    await page.frameLocator('.landing__section--showcase iframe').first().locator('.dash__title').waitFor();
    await tabs.nth(1).click();
    assert.equal(await page.locator('.landing__section--showcase iframe').count(), 2);
    await page.frameLocator('.landing__section--showcase iframe').nth(1).locator('.settings__title').waitFor();
    await tabs.nth(2).click();
    assert.equal(await page.locator('.landing__section--showcase iframe').count(), 3);
    await page.frameLocator('.landing__section--showcase iframe').nth(2).locator('.cart__title').waitFor();
    // the third tab shows both of its script files, read from the example
    const code = await page.innerText('.landing__section--showcase [role="tabpanel"]:not([hidden]) .showcase__code');
    assert.match(code, /app\.js/);
    assert.match(code, /shop-ui\.js/);
    assert.match(code, /vsPriceTag/);

    // install: the CDN block has both CSS and both scripts with SRI; the data file and npm are separate
    const copy = page.locator('.install [data-copy-root]').first().locator('[data-action="copy"]');
    await copy.scrollIntoViewIfNeeded();
    await copy.click();
    await page.waitForFunction(() => window.__copied);
    const copied = await page.evaluate(() => window.__copied);
    for (const file of ['css/vfunc.tokens.css', 'css/vfunc-ui.css', 'dist/vfunc.min.js', 'dist/vfunc-ui.min.js']) assert.ok(copied.indexOf('/' + file) >= 0, file);
    assert.equal((copied.match(/integrity="sha384-/g) || []).length, 4);
    assert.equal((copied.match(/crossorigin="anonymous"/g) || []).length, 4);
    assert.match(await page.locator('.install__item').nth(1).innerText(), /vfunc-ui-data\.min\.js/);
    assert.match(await page.locator('.install__item').nth(2).innerText(), /import 'vfunc\/ui'/);
    assert.equal(await page.locator('#ai').count(), 1);
    assert.equal(await page.locator('.landing__faq').count(), 6);
    // Firefox warns (about the examples' own pages, loaded in the frames) that layout ran before their styles; nothing else may be reported.
    assert.deepEqual(problems.filter((p) => !/Layout was forced before the page was fully loaded.*layer2\/examples\//.test(p)), []);
  } finally {
    await context.close();
  }
});

test('the vfunc-class page: the diagram, template tabs by click and keys, the playground opens the chosen class, the embed on demand, install', async () => {
  const { page, context, problems } = await open('/ko/vfunc-class.html', undefined, () => {
    if (navigator.clipboard) navigator.clipboard.writeText = (s) => { window.__copied = s; return Promise.resolve(); };
  });
  try {
    // the diagram: the row on a wide screen, an accessible name that lists the steps in order
    assert.equal(await page.locator('.diagram__svg--wide').isVisible(), true);
    assert.equal(await page.locator('.diagram__svg--narrow').isVisible(), false);
    const label = await page.getAttribute('.diagram__svg--wide', 'aria-label');
    assert.match(label, /onInit → template → makeControls → makeLayout → refreshControls → ready/);
    assert.equal(await page.locator('.diagram__notes li').count(), 10);
    assert.match(await page.innerText('.landing__section--diagram .code'), /class Customers extends vf\.VSearchBodyForm/);

    // template tabs
    const tabs = page.locator('.landing__section--templates [role="tab"]');
    assert.equal(await tabs.count(), 9);
    const selected = () => page.$$eval('.landing__section--templates [role="tab"]', (els) => els.findIndex((e) => e.getAttribute('aria-selected') === 'true'));
    const panel = () => page.locator('.landing__section--templates [role="tabpanel"]:not([hidden])');
    assert.equal(await selected(), 0);
    assert.match(await panel().innerText(), /class Customers extends vf\.VSearchGridForm/);
    assert.match(await panel().locator('.places').getAttribute('aria-label'), /title, search, bodyInfo, bodyInfoButtons, body, bodyButtons, globalButtons, footer/);
    await tabs.nth(3).click();
    assert.equal(await selected(), 3);
    assert.match(await panel().innerText(), /class MemberDetail extends vf\.VSectionForm/);
    assert.equal(await page.locator('.landing__section--templates iframe').count(), 0, 'the tabs load no frame');
    await page.keyboard.press('ArrowRight');
    assert.equal(await selected(), 4);
    await page.keyboard.press('End');
    assert.equal(await selected(), 8);
    assert.match(await panel().innerText(), /class|new vf\.VErrorForm/);
    await page.keyboard.press('Home');
    assert.equal(await selected(), 0);

    // "open in the playground" opens that class
    await tabs.nth(3).click();
    const href = await panel().locator('a[href*="playground"]').getAttribute('href');
    assert.equal(href, '../layer3/examples/playground/index.html?class=VSectionForm');
    const playground = await context.newPage();
    await playground.goto(new URL(href, page.url()).href);
    await playground.waitForFunction(() => document.getElementById('stage-title').textContent === 'VSectionForm');
    await playground.waitForFunction(() => /VSectionForm ready$/.test((document.querySelector('[data-ref="log"] li:last-child') || {}).textContent || ''));
    await playground.close();

    // the playground on demand
    assert.equal(await page.locator('.landing__section--embed iframe').count(), 0);
    await page.locator('[data-action="embed-show"]').scrollIntoViewIfNeeded();
    await page.click('[data-action="embed-show"]');
    assert.equal(await page.locator('.landing__section--embed iframe').count(), 1);
    const frame = page.frameLocator('.landing__section--embed iframe');
    await frame.locator('#stage-title:text-is("VButton")').waitFor();
    assert.equal(await frame.locator('[data-action="pick"]').count(), 96);

    // the samples link to GitHub; the install copies the CDN tags of both packages in load order
    const sample = await page.$$eval('.landing__section--cards .landing__card a[href^="https://github.com"]', (as) => as.map((a) => a.href));
    assert.deepEqual(sample, ['https://github.com/vidkid-indy/vfunc/tree/main/projects/SimpleFrontend01', 'https://github.com/vidkid-indy/vfunc/tree/main/projects/SimpleBackend01']);
    assert.equal(await page.locator('#ai').count(), 1);
    const copy = page.locator('.install [data-copy-root]').first().locator('[data-action="copy"]');
    await copy.scrollIntoViewIfNeeded();
    await copy.click();
    await page.waitForFunction(() => window.__copied);
    const copied = await page.evaluate(() => window.__copied);
    const at = (path) => copied.indexOf('https://cdn.jsdelivr.net/npm/' + path);
    assert.ok(at('vfunc@') >= 0 && at('vfunc-class@') >= 0, 'both packages from the CDN');
    assert.ok(at('vfunc-class@' + CLASS_VERSION + '/dist/vfunc-class.min.js') > copied.indexOf('/dist/vfunc-ui.min.js'));
    assert.ok(copied.indexOf('/dist/vfunc-ui.min.js') > copied.indexOf('/dist/vfunc.min.js'));
    assert.equal((copied.match(/integrity="sha384-/g) || []).length, (copied.match(/https:\/\/cdn\.jsdelivr\.net/g) || []).length, 'every tag has SRI');
    assert.doesNotMatch(copied, /src="layer\d\/dist\//);
    assert.match(await page.locator('.install__item').nth(1).innerText(), /npm i vfunc@\d+\.\d+\.\d+ vfunc-class@\d+\.\d+\.\d+/);
    assert.equal(await page.locator('.landing__faq').count(), 6);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }

  // on a phone the diagram is a column, readable at its own size
  const phone = await open('/ko/vfunc-class.html', { viewport: { width: 375, height: 800 } });
  try {
    assert.equal(await phone.page.locator('.diagram__svg--wide').isVisible(), false);
    assert.equal(await phone.page.locator('.diagram__svg--narrow').isVisible(), true);
    const box = await phone.page.locator('.diagram__svg--narrow').boundingBox();
    assert.ok(box.width >= 300 && box.width <= 345, 'the column is drawn at about its own size (' + box.width + ')');
    assert.deepEqual(phone.problems, []);
  } finally {
    await phone.context.close();
  }
});

test('the AI part of each page: files to give, prompt cards read from the kit, copy, the request comparison, results, the check after', async () => {
  const cases = [['ko', 'vfunc', ['prompt-html-to-vfunc', 'prompt-spa-scaffold', 'prompt-add-feature', 'prompt-debug', 'prompt-migrate-from-react-vue', 'prompt-deploy-setup']],
    ['ko', 'vfunc-ui', ['prompt-html-to-components', 'prompt-integrate-third-party']], ['ko', 'vfunc-class', ['prompt-build-app', 'prompt-build-screen', 'prompt-port-screen']],
    ['en', 'vfunc', ['prompt-html-to-vfunc', 'prompt-spa-scaffold', 'prompt-add-feature', 'prompt-debug', 'prompt-migrate-from-react-vue', 'prompt-deploy-setup']], ['en', 'vfunc-class', ['prompt-build-app', 'prompt-build-screen', 'prompt-port-screen']]];
  for (const [lang, slug, kits] of cases) {
    const { page, context, problems } = await open('/' + lang + '/' + slug + '.html', undefined, () => {
      if (navigator.clipboard) navigator.clipboard.writeText = (s) => { window.__copied = s; return Promise.resolve(); };
    });
    try {
      const section = page.locator('.landing__section--prompts');
      assert.equal(await section.count(), 1, slug);
      assert.equal(await page.locator('#ai').count(), 1);
      // what to give first: the files link to where the site serves them, and the copy block has this site's addresses
      const give = section.locator('table').first();
      for (const href of await give.locator('a').evaluateAll((as) => as.map((a) => a.href))) {
        const status = (await (await browser.newContext()).request.get(href)).status();
        assert.equal(status, 200, href);
      }
      const bundle = section.locator('code[data-site-text]');
      assert.doesNotMatch(await bundle.innerText(), /@SITE@/);
      assert.match(await bundle.innerText(), new RegExp('^http://127\\.0\\.0\\.1:\\d+/llms' + (lang === 'ko' ? '\\.ko' : '') + '\\.txt'));
      await bundle.locator('xpath=ancestor::*[@data-copy-root][1]').locator('[data-action="copy"]').click();
      await page.waitForFunction(() => window.__copied);
      assert.equal(await page.evaluate(() => window.__copied), await bundle.innerText());
      // the cards: the prompt of a card is the body of its kit file, folded; the button copies it though the card is folded
      const cards = section.locator('.prompt-card');
      assert.equal(await cards.count(), kits.length);
      for (let i = 0; i < kits.length; i++) {
        const card = cards.nth(i);
        assert.equal(await card.locator('details').getAttribute('open'), null, 'folded');
        assert.match(await card.locator('summary').innerText(), new RegExp(kits[i] + '\\.md'));
        assert.ok(await card.locator('.prompt-card__check li').count() >= 3 && await card.locator('.prompt-card__check li').count() <= 6);
        await page.evaluate(() => { window.__copied = ''; });
        await card.locator('.prompt-card__head [data-action="copy"]').click();
        await page.waitForFunction(() => window.__copied);
        const want = kitPrompt(lang, kits[i]).body;
        assert.equal(await page.evaluate(() => window.__copied), want, kits[i] + ' copies the kit prompt');
      }
      // a card expands and shows the prompt
      await cards.nth(0).locator('summary').click();
      assert.equal(await cards.nth(0).locator('pre').first().isVisible(), true);
      assert.equal(await cards.nth(1 % kits.length).locator('pre').first().isVisible(), kits.length === 1);
      // the measured results of the evaluation set and the check after
      const text = await section.innerText();
      assert.match(text, /Claude/);
      assert.match(text, /\d+\/14/);
      assert.match(text, lang === 'ko' ? /layer3\(vfunc-class\)는 아직 평가하지 않았습니다/ : /Layer 3 \(vfunc-class\) has not been evaluated yet/);
      assert.match(text, /design-check\.mjs/);
      assert.match(text, lang === 'ko' ? /권한 검사는 편의일 뿐/ : /only convenience/);
      assert.equal(await section.locator('a[href$="anti-patterns.md"]').count(), 1);
      if (slug === 'vfunc') {
        const tabs = section.locator('[role="tab"]');
        assert.equal(await tabs.count(), 3);
        assert.deepEqual(await tabs.allInnerTexts(), ['Vanilla', 'vfunc', 'vfunc-ui']);
        assert.match(await section.locator('[role="tabpanel"]:not([hidden])').innerText(), lang === 'ko' ? /기준 답안/ : /Reference answer/);
        assert.match(await section.locator('[role="tabpanel"]:not([hidden])').innerText(), /\d+ (줄|lines) · \d+ (바이트|bytes)/);
        assert.doesNotMatch(text, /AI가 만든 코드입니다|made by an AI\.$/m);
        await tabs.nth(0).click();
        await page.keyboard.press('ArrowRight');
        assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true');
        await page.keyboard.press('End');
        assert.equal(await tabs.nth(2).getAttribute('aria-selected'), 'true');
        assert.match(await section.locator('[role="tabpanel"]:not([hidden])').innerText(), /vfToast/);
      } else {
        assert.equal(await section.locator('[role="tab"]').count(), 0);
      }
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
});

test('the theme button cycles system, light and dark from the top bar', async () => {
  const { page, context, problems } = await open('/ko/vfunc.html');
  try {
    assert.equal(await page.getAttribute('#theme-toggle', 'data-state'), 'system');
    for (const next of ['light', 'dark', 'system']) {
      await page.click('#theme-toggle');
      assert.equal(await page.getAttribute('#theme-toggle', 'data-state'), next);
      assert.equal(await page.getAttribute('html', 'data-theme'), next === 'system' ? null : next);
    }
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('old anchors of the page "class" lead to the page that has the section now', async () => {
  const cases = [
    ['ko', '레이아웃-템플릿', 'class-forms'], ['ko', '앱-쉘과-라우트', 'class-app'], ['ko', '샘플-프로젝트', 'class-app'], ['ko', '컨테이너와-탭', 'class-controls'],
    ['en', 'layout-templates', 'class-forms'], ['en', 'the-sample-project', 'class-app'], ['en', 'the-v-controls', 'class-controls']
  ];
  for (const [lang, id, target] of cases) {
    const { page, context, problems } = await open('/' + lang + '/class.html#' + encodeURIComponent(id));
    try {
      await page.waitForURL('**/' + target + '.html*');
      assert.equal(decodeURIComponent(new URL(page.url()).hash), '#' + id);
      assert.equal(await page.locator('[id="' + id + '"]').count(), 1, target + ' has #' + id);
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
  // An anchor that stayed on "class" stays.
  const stay = await open('/ko/class.html#' + encodeURIComponent('첫-클래스'));
  try {
    await stay.page.waitForTimeout(200);
    assert.match(stay.page.url(), /\/class\.html#/);
    assert.deepEqual(stay.problems, []);
  } finally {
    await stay.context.close();
  }
});

test('no sideways scroll from 320 to 1440px on the landing, a product page and a doc page, top bar included', async () => {
  const wide = [];
  for (const path of ['/ko/index.html', '/en/index.html', '/ko/vfunc.html', '/ko/vfunc-ui.html', '/en/vfunc-ui.html', '/ko/vfunc-class.html', '/en/vfunc-class.html', '/ko/vani.html', '/en/vani.html', '/ko/guide.html', '/en/class-forms.html']) {
    // The page loads at the narrowest width and then grows. Shrinking a loaded page from the default 1280px gave an
    // intermittent measurement in WebKit (the top bar still at its desktop width, 574px, after the resize, though the
    // window was 320px); it was not reproduced outside the test run, so the test does not start with that resize.
    const { page, context, problems } = await open(path, { viewport: { width: 320, height: 800 } });
    try {
      for (const width of [320, 375, 760, 860, 861, 1081, 1181, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        // folded prompts and answers opened at this width: the longest content must not widen the page either
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        // WebKit may measure a busy page (frames loading) before its layout follows the resize: give it up to two seconds
        // to settle. An overflow that stays is still found by the check below.
        await page.waitForFunction(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth, null, { timeout: 2000 }).catch(() => {});
        const r = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, view: document.documentElement.clientWidth, bar: document.querySelector('.topbar').scrollWidth, barView: document.querySelector('.topbar').clientWidth }));
        if (r.scroll > r.view || r.bar > r.barView) wide.push(path + ' @' + width + ' ' + JSON.stringify(r));
      }
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(wide, []);
});

test('the root page sends readers to their language, and pages link to the other language', async () => {
  for (const [locale, lang] of [['ko-KR', 'ko'], ['en-US', 'en']]) {
    const { page, context, problems } = await open('/', { locale: locale });
    try {
      await page.waitForURL('**/' + lang + '/index.html');
      const other = page.locator('[data-ref="other-lang"]');
      assert.match(await other.getAttribute('href'), new RegExp('\\.\\./' + (lang === 'ko' ? 'en' : 'ko') + '/index\\.html$'));
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
});

test('the install snippet uses the package version and the dist SRI', async () => {
  const pkg = JSON.parse(readFileSync(fileURLToPath(new URL('../../../package.json', import.meta.url)), 'utf8'));
  const html = readFileSync(join(dir, 'ko', 'getting-started.html'), 'utf8');
  assert.match(html, new RegExp('vfunc@' + pkg.version.replace(/\./g, '\\.') + '/dist/vfunc\\.min\\.js'));
  assert.doesNotMatch(html, /@VERSION@/);
  assert.match(html, /integrity=&quot;sha384-[A-Za-z0-9+/]{64}&quot;/);
});

test('every page fits a 360px phone screen: nothing scrolls sideways but code and tables (D-048)', async () => {
  const wide = [];
  for (const lang of config.languages) {
    for (const p of config.pages) {
      const { page, context } = await open('/' + lang + '/' + p.slug + '.html', { viewport: { width: 360, height: 740 } });
      try {
        const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        if (size[0] > size[1]) wide.push(lang + '/' + p.slug + ' ' + size.join('/'));
      } finally {
        await context.close();
      }
    }
  }
  assert.deepEqual(wide, []);
});

test('the vani gallery page: images load, category filter works, lightbox opens, cycles and closes', async () => {
  const { page, context, problems } = await open('/ko/vani.html');
  try {
    const cards = page.locator('[data-ref="vani-card"]');
    assert.equal(await cards.count(), 12);
    // The card pictures load lazily: bring each into view and wait until it is decoded.
    const imgs = page.locator('[data-ref="vani-card"] img');
    for (let i = 0; i < await imgs.count(); i++) {
      await imgs.nth(i).scrollIntoViewIfNeeded();
      await imgs.nth(i).evaluate((img) => new Promise((done) => {
        const ready = () => img.complete && img.naturalWidth > 0;
        if (ready()) return done();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      }));
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    const loaded = await page.$$eval('[data-ref="vani-card"] img', (list) => list.every((img) => img.loading === 'lazy' && img.complete && img.naturalWidth > 0));
    assert.equal(loaded, true, 'all vani artworks load');

    // Filter to poses (4 artworks: ai, error, latte, rest)
    await page.click('[data-action="vani-filter"][data-cat="poses"]');
    assert.equal(await page.getAttribute('[data-action="vani-filter"][data-cat="poses"]', 'aria-pressed'), 'true');
    assert.equal(await page.locator('[data-ref="vani-card"]:not([hidden])').count(), 4);

    // Filter to layers (5 artworks)
    await page.click('[data-action="vani-filter"][data-cat="layers"]');
    assert.equal(await page.getAttribute('[data-action="vani-filter"][data-cat="layers"]', 'aria-pressed'), 'true');
    assert.equal(await page.locator('[data-ref="vani-card"]:not([hidden])').count(), 5);

    // Open lightbox on first visible card
    await page.locator('[data-ref="vani-card"]:not([hidden]) [data-action="vani-open"]').first().click();
    await page.waitForSelector('#vani-lightbox[open]');
    const firstTitle = await page.textContent('[data-ref="lb-title"]');
    assert.equal(await page.textContent('[data-ref="lb-counter"]'), '1 / 5');

    await page.click('[data-action="vani-next"]');
    assert.equal(await page.textContent('[data-ref="lb-counter"]'), '2 / 5');
    assert.notEqual(await page.textContent('[data-ref="lb-title"]'), firstTitle);

    await page.click('[data-action="vani-prev"]');
    assert.equal(await page.textContent('[data-ref="lb-counter"]'), '1 / 5');

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#vani-lightbox[open]'));
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});
test('the vani family page: four members with their pictures and marks, and the learning app opens from its card (D-064)', async () => {
  for (const [lang, openLabel] of [['ko', '열어 보기'], ['en', 'Open it']]) {
    const { page, context, problems } = await open('/' + lang + '/family.html', { locale: lang === 'ko' ? 'ko-KR' : 'en-US' });
    try {
      const cards = page.locator('[data-ref="family-card"]');
      assert.equal(await cards.count(), 4);
      assert.deepEqual(await page.$$eval('[data-ref="family-card"] .vf-mark', (els) => els.map((e) => e.getAttribute('data-layer'))), ['core', 'ui', 'ui', 'ui']);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
      // VaniMemo is public: homepage and source buttons, plus the steps to run it
      const memoButtons = page.locator('#member-vanimemo a.button');
      assert.equal(await memoButtons.count(), 2);
      assert.deepEqual(await memoButtons.evaluateAll((els) => els.map((e) => e.getAttribute('href'))), [
        'https://vidkid-indy.github.io/vfunc-memo/',
        'https://github.com/vidkid-indy/vfunc-memo'
      ]);
      await page.click('#member-vanimemo summary');
      assert.equal(await page.locator('#member-vanimemo li').first().isVisible(), true);
      await page.click('#member-learn >> text=' + openLabel);
      await page.waitForSelector('#node-l1-html');
      assert.equal(await page.locator('.node').count(), 83);
      assert.equal(await page.getAttribute('[data-ref="family"]', 'href'), '../../' + lang + '/family.html');
      await page.click('[data-ref="family"]');
      await page.waitForSelector('[data-ref="family-card"]');
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  }
});

test('the top bar fits beside the new item: no sideways scroll from a tablet to a wide screen', async () => {
  for (const width of [390, 860, 861, 1024, 1081, 1181, 1280]) {
    const { page, context } = await open('/ko/family.html', { viewport: { width: width, height: 800 } });
    try {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, 'width ' + width);
    } finally {
      await context.close();
    }
  }
});
