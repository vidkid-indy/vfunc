// SPDX-License-Identifier: Apache-2.0
//
// The Vani Prompt Builder in a real browser (VF_BROWSER, default Chromium), run by `npm run test:examples`.
// The page runs under its strict CSP with vfunc's strict mode (?vfdebug=1); any console error or warning,
// failed request or request to another host fails the tests.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startServer, ROOT } from '../../../../layer1/test/e2e/serve.mjs';

const APP = join(ROOT, 'projects/PromptBuilder');
const PATH = '/projects/PromptBuilder/index.html';
const CORE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const CLASS = JSON.parse(readFileSync(join(ROOT, 'layer3/dist/vfunc-class.meta.json'), 'utf8')).version;

let server;
let browser;

/** Runs `fn(page)` on a fresh page (empty storage) and checks that the page had no problem. */
async function withPage(query, options, fn) {
  const problems = [];
  const context = await browser.newContext(Object.assign({ locale: 'ko-KR', viewport: { width: 1280, height: 900 } }, options));
  try {
    const page = await context.newPage();
    page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text()); });
    page.on('pageerror', (err) => problems.push('page error: ' + err.message));
    page.on('request', (req) => { if (!/^(data|blob):/.test(req.url()) && new URL(req.url()).origin !== server.origin) problems.push('external request: ' + req.url()); });
    page.on('response', (res) => { if (res.status() >= 400) problems.push('HTTP ' + res.status() + ': ' + res.url()); });
    const classMeta = page.waitForResponse(/vfunc-class\.meta\.json$/);
    await page.goto(server.origin + PATH + '?vfdebug=1' + (query ? '&' + query : ''), { waitUntil: 'load' });
    await page.waitForFunction(() => window.promptBuilder && window.promptBuilder.ready);
    await (await classMeta).finished();
    await fn(page);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
}

const lang = (page) => page.evaluate(() => document.documentElement.lang);

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
});

test('files: the page uses the dist files of the repository, and no version number is written by hand', () => {
  const html = readFileSync(join(APP, 'index.html'), 'utf8');
  assert.match(html, /\.\.\/\.\.\/layer1\/dist\/vfunc\.min\.js/);
  assert.doesNotMatch(html, /vendor\//);
  assert.doesNotMatch(html, /\d+\.\d+\.\d+/);
  // "1.5.0+" says since when a rule applies, so it stays; any other number would go stale.
  for (const file of ['app.js', 'core/axes.js', 'core/presets.js', 'core/composer.js', 'core/simple.js', 'core/common.js', 'core/guards.js', 'core/i18n-en.js']) {
    assert.doesNotMatch(readFileSync(join(APP, file), 'utf8'), /vfunc(-class)?[ @]\d+\.\d+\.\d+(?!\+)/, file);
  }
});

test('language: ?lang= wins over the browser and the last choice; the links go to the pages of that language', async () => {
  for (const [code, locale, title] of [['ko', 'en-US', '바니 프롬프트 빌더'], ['en', 'ko-KR', 'Vani Prompt Builder']]) {
    await withPage('lang=' + code, { locale }, async (page) => {
      const other = code === 'ko' ? 'en' : 'ko';
      assert.equal(await lang(page), code);
      assert.equal(await page.textContent('h1'), title);
      assert.equal(await page.getAttribute('#home-link', 'href'), '../../' + code + '/index.html');
      assert.equal(await page.getAttribute('#family-link', 'href'), '../../' + code + '/family.html');
      assert.ok((await page.textContent('#eyebrow-text')).includes('vfunc ' + CORE));
      assert.ok((await page.textContent('#footer-text')).includes('vfunc ' + CORE));
      await page.click('[data-action="set-lang"][data-value="' + other + '"]');
      assert.equal(await lang(page), other);
      assert.equal(await page.getAttribute('#home-link', 'href'), '../../' + other + '/index.html');
      await page.goto(server.origin + PATH + '?vfdebug=1&lang=' + code);
      await page.waitForFunction(() => window.promptBuilder && window.promptBuilder.ready);
      assert.equal(await lang(page), code, 'the address wins over the saved choice');
    });
  }
});

test('top bar: the items of the vfunc site in its order, in both languages; the menu on a phone; the theme of the site', async () => {
  const site = JSON.parse(readFileSync(join(ROOT, 'site/i18n.json'), 'utf8'));
  const { pages } = JSON.parse(readFileSync(join(ROOT, 'site/pages.json'), 'utf8'));
  const products = pages.filter((p) => p.product);
  const family = pages.find((p) => p.family);
  for (const code of ['ko', 'en']) {
    await withPage('lang=' + code, {}, async (page) => {
      const items = await page.$$eval('#site-nav a', (as) => as.map((a) => [a.textContent.trim(), a.getAttribute('href'), a.getAttribute('aria-current')]));
      const url = (slug) => '../../' + code + '/' + slug + '.html';
      assert.deepEqual(items, [
        ...products.map((p, i) => [p.slug + ' L' + (i + 1), url(p.slug), null]),
        [site[code].docs, url('getting-started'), null],
        [family.nav[code], url(family.slug), null],
        [site[code].quickStart, '#page-h1', 'page']
      ]);
      const left = await page.evaluate(() => document.querySelector('#site-nav').getBoundingClientRect().left - document.querySelector('#home-link').getBoundingClientRect().right);
      assert.ok(left < 40, 'the menu follows the brand: ' + left);
      await page.click('#theme-toggle');
      assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'light');
      assert.equal(await page.evaluate(() => window.localStorage.getItem('vf-site-theme')), 'light');
    });
  }
  await withPage('lang=ko', { viewport: { width: 390, height: 800 } }, async (page) => {
    assert.equal(await page.isVisible('#site-nav'), false);
    await page.click('#nav-toggle');
    assert.equal(await page.isVisible('#site-nav'), true);
    assert.equal(await page.getAttribute('#nav-toggle', 'aria-expanded'), 'true');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    await page.click('#nav-toggle');
    assert.equal(await page.isVisible('#site-nav'), false);
  });
});

test('simple: the prompt follows the name and the checks, what is typed stays text, and the address restores it', async () => {
  await withPage('lang=en', {}, async (page) => {
    const prompt = () => page.textContent('#simple-prompt-preview');
    assert.ok((await prompt()).includes('vfunc ' + CORE));
    await page.fill('#simple-app-name', '<img src=x onerror=alert(1)>');
    assert.ok((await prompt()).includes('<img src=x onerror=alert(1)>'));
    assert.equal(await page.locator('#simple-preview-slot img').count(), 0);
    await page.fill('#simple-app-name', 'Notes');
    const before = await prompt();
    await page.check('input[name="simpleCheck"][value="tab-style"]');
    assert.notEqual(await prompt(), before);
    assert.match(page.url(), /app=Notes/);
    const text = await prompt();
    await page.goto(page.url() + '&vfdebug=1');
    await page.waitForFunction(() => window.promptBuilder && window.promptBuilder.ready);
    assert.equal(await prompt(), text);
    await page.click('[data-action="clear-simple-checks"]');
    assert.equal(await page.locator('input[name="simpleCheck"]:checked').count(), 0);
  });
});

test('detailed: search, a preset of layer 3 with the vfunc-class version, the rules tab', async () => {
  await withPage('lang=ko&mode=detailed', {}, async (page) => {
    assert.equal(await page.locator('[data-action="pick-preset"]').count(), 27);
    await page.fill('#preset-search-slot input', 'tauri');
    await page.waitForFunction(() => document.querySelectorAll('[data-action="pick-preset"]').length < 27);
    assert.ok(await page.locator('[data-action="pick-preset"]').count() > 0);
    await page.click('[data-action="toggle-advanced"]');
    await page.click('#layer-select-slot button[data-value="layer3"]');
    assert.ok((await page.textContent('#prompt-preview')).includes('vfunc ' + CORE + ' / vfunc-class ' + CLASS));
    await page.click('#output-mode-slot button[data-value="rules"]');
    assert.match(await page.textContent('#csp-preview'), /script-src 'self'/);
  });
});

test('every preset gives a full prompt in both languages', async () => {
  for (const code of ['ko', 'en']) {
    await withPage('lang=' + code + '&mode=detailed', {}, async (page) => {
      const results = await page.evaluate(() => window.VFuncPromptPresets.PRESETS.map((p) => {
        window.promptBuilder.selectPreset(p.id);
        const c = window.promptBuilder.getComposed();
        return { id: p.id, matched: c.matchedPreset && c.matchedPreset.id, conflict: c.evaluation.flags.hasConflict, quick: c.quick, structured: c.structured };
      }));
      assert.equal(results.length, 27);
      for (const r of results) {
        assert.equal(r.matched, r.id);
        assert.ok(!r.conflict, r.id + ' has no conflict');
        for (const text of [r.quick, r.structured]) {
          assert.ok(text.length > 200, r.id);
          assert.doesNotMatch(text, /\bundefined\b(?![`'"])|\[object Object\]|\bNaN\b/, code + ' ' + r.id);
        }
      }
    });
  }
});

test('general and guide: a task changes the prompt, a recipe opens its tab, reset asks first', async () => {
  await withPage('lang=ko&mode=common', {}, async (page) => {
    const before = await page.textContent('#common-prompt-preview');
    await page.click('[data-action="pick-common-task"][aria-pressed="false"]');
    assert.notEqual(await page.textContent('#common-prompt-preview'), before);
    await page.click('[data-action="switch-mode"][data-value="guide"]');
    assert.equal(await page.isVisible('#common-view'), false);
    assert.equal(await page.locator('[data-action="apply-recipe"]').count(), 4);
    await page.locator('[data-action="apply-recipe"]').first().click();
    assert.equal(await page.isVisible('#guide-view'), false);
    await page.evaluate(() => window.promptBuilder.setMode('simple'));
    await page.fill('#simple-app-name', 'X');
    await page.click('[data-action="reset-all"]');
    await page.locator('dialog[open] button, [role="alertdialog"] button, [role="dialog"] button').last().click();
    await page.waitForFunction(() => window.promptBuilder.getSimpleState().appName === 'Todo 앱');
  });
});

test('the texts of both languages have the same keys', async () => {
  await withPage('lang=ko', {}, async (page) => {
    const [ko, en] = await page.evaluate(() => [Object.keys(window.VFuncPromptI18n.UI.ko).sort(), Object.keys(window.VFuncPromptI18n.UI.en).sort()]);
    assert.deepEqual(ko, en);
  });
});

test('no sideways scroll on any tab from a phone to a wide screen, light and dark', async () => {
  for (const width of [390, 768, 861, 1024, 1081, 1181, 1360]) {
    await withPage('lang=en', { viewport: { width, height: 800 }, colorScheme: width === 768 ? 'dark' : 'light' }, async (page) => {
      for (const mode of ['simple', 'detailed', 'common', 'guide']) {
        await page.click('[data-action="switch-mode"][data-value="' + mode + '"]');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, mode + ' at ' + width);
      }
    });
  }
});
