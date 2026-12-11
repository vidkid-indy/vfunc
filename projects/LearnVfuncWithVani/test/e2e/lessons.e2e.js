// SPDX-License-Identifier: Apache-2.0
//
// The lessons of the first-timer path: every node has code, a question and its texts, and the code the
// card shows really works. Each runnable lesson (js/data/lessons.js, `run`) is served as a page with
// the repository's vfunc and used the way the lesson says; a console error or warning fails the test.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startServer, ROOT } from '../../../../layer1/test/e2e/serve.mjs';
import { NODES } from '../../js/data/tree.js';
import { EXTRAS } from '../../js/data/extras.js';

const APP = join(ROOT, 'projects/LearnVfuncWithVani');
const FIRST = NODES.filter((n) => n.paths.includes('f'));

let server;
let browser;

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
});

/** The code as it stands after the node: every line but the removed ones. */
const source = (id, lang) => EXTRAS[id].code[lang].filter((l) => l[0] !== '-').map((l) => l[1]).join('\n');

/** Serves the lesson as a page, runs `use(page)` on it, and fails on any console problem. */
async function run(id, lang, use) {
  const lesson = EXTRAS[id];
  const base = '/__lesson/' + id + '-' + lang + '/';
  const js = (body) => ({ body: body, type: 'text/javascript; charset=utf-8' });
  let scripts;
  if (lesson.modules) {
    const [, greeter, app] = source(id, lang).split(/^\/\/ (?:greeter|app)\.js$/m);
    server.overrides[base + 'greeter.js'] = js(greeter);
    server.overrides[base + 'app.js'] = js(app);
    server.overrides[base + 'lib/vfunc.esm.min.js'] = js(readFileSync(join(ROOT, 'layer1/dist/vfunc.esm.min.js'), 'utf8'));
    scripts = '<script type="module" src="app.js"></script>';
  } else {
    server.overrides[base + 'app.js'] = js(source(id, lang));
    scripts = '<script src="/layer1/dist/vfunc.js"></script><script src="app.js"></script>';
  }
  server.overrides[base + 'index.html'] = {
    body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">' + lesson.run + scripts,
    type: 'text/html; charset=utf-8'
  };
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = [];
  page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text()); });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  try {
    await page.goto(server.origin + base + 'index.html', { waitUntil: 'load' });
    await use(page);
    assert.deepEqual(problems, [], id + ' ' + lang);
  } finally {
    await context.close();
  }
}

const text = (page, selector) => page.locator(selector).innerText();
/** Waits until the element's text matches (a redraw happens on the next tick). */
const shows = (page, selector, part) => page.waitForFunction(([s, p]) => (document.querySelector(s) || {}).textContent?.includes(p), [selector, part]);

const CHECKS = {
  'l1-mount': async (page) => shows(page, '#app strong', 'vfunc'),
  'l1-state': async (page, lang) => shows(page, '#app strong', lang === 'ko' ? '바니' : 'vani'),
  'l1-events': async (page) => {
    await page.click('#app button');
    await shows(page, '#app p', '1');
    await page.click('#app button'); // the new button after the redraw
    await shows(page, '#app p', '2');
  },
  'l1-safe': async (page) => {
    await shows(page, '#app p', '<b>');
    assert.equal(await page.locator('#app b').count(), 0);
  },
  'l1-two': async (page) => {
    await page.click('#button button');
    await page.click('#button button');
    await page.waitForFunction(() => document.querySelectorAll('#list li').length === 2);
  },
  'l1-module': async (page, lang) => {
    await shows(page, '#demo1 p', 'vfunc');
    await shows(page, '#demo2 p', lang === 'ko' ? '바니' : 'vani');
  },
  'l1-list': async (page) => {
    const boxes = page.locator('#app input[type="checkbox"]');
    assert.equal(await boxes.count(), 2);
    await boxes.nth(1).click();
    await page.waitForTimeout(50);
    assert.deepEqual([await boxes.nth(0).isChecked(), await boxes.nth(1).isChecked()], [false, true]);
    await boxes.nth(1).click();
    await page.waitForTimeout(50);
    assert.equal(await boxes.nth(1).isChecked(), false);
  },
  'l1-refs': async (page) => {
    await page.fill('#app input', 'one');
    await page.press('#app input', 'Enter');
    await shows(page, '#app li', 'one');
    assert.equal(await page.inputValue('#app input'), '');
  },
  'l1-life': async (page) => {
    await page.fill('#app input', 'remember me');
    await page.waitForFunction(() => localStorage.getItem('memo') === 'remember me');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#app input').value === 'remember me');
  }
};

test('every node of the first-timer path has code, a question and texts in both languages', () => {
  assert.equal(FIRST.length, 16);
  for (const lang of ['ko', 'en']) {
    const { ex } = JSON.parse(readFileSync(join(APP, 'locales/' + lang + '.json'), 'utf8'));
    for (const n of FIRST) {
      const lesson = EXTRAS[n.id];
      assert.ok(lesson && lesson.code && lesson.code[lang].length, n.id + ' code ' + lang);
      assert.ok([0, 1, 2].includes(lesson.quiz), n.id + ' answer');
      for (const key of ['why', 'q', 'o0', 'o1', 'o2', 'w0', 'w1', 'w2']) assert.ok(ex[n.id] && ex[n.id][key], 'ex.' + n.id + '.' + key + ' ' + lang);
    }
  }
});

test('every runnable lesson has a check', () => {
  assert.deepEqual(Object.keys(EXTRAS).filter((id) => EXTRAS[id].run).sort(), Object.keys(CHECKS).sort());
});

for (const [id, check] of Object.entries(CHECKS)) {
  test('the code of ' + id + ' works as the lesson says, in both languages', async () => {
    for (const lang of ['ko', 'en']) await run(id, lang, (page) => check(page, lang));
  });
}

test('the cards: every node of the path shows its code and question with no "in progress" note; the boss links to the tutorial', async () => {
  const context = await browser.newContext({ locale: 'ko-KR' });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') problems.push(msg.text()); });
  page.on('pageerror', (err) => problems.push(err.message));
  try {
    for (const n of FIRST) {
      await page.goto(server.origin + '/projects/LearnVfuncWithVani/?vfdebug=1#/n/' + n.id, { waitUntil: 'load' });
      await page.waitForSelector('#quiz-0');
      assert.ok(await page.locator('.card__line').count() > 0, n.id + ' code');
      assert.doesNotMatch(await text(page, '.card'), /준비 중/, n.id);
      await page.check('#quiz-' + EXTRAS[n.id].quiz);
      await page.waitForSelector('.card__feedback[data-state="right"]');
    }
    assert.equal(await page.getAttribute('[data-ref="lesson-link"]', 'href'), '../../ko/tutorial.html');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});
