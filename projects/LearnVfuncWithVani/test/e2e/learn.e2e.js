// SPDX-License-Identifier: Apache-2.0
//
// Learn vfunc with Vani in a real browser (VF_BROWSER, default Chromium), run by `npm run test:examples`.
// The page runs under its strict CSP with vfunc's strict mode (?vfdebug=1); any console error or warning,
// failed request or request to another host fails the tests. Also checks the data with no browser:
// the two locales have the same keys, every node has its texts, and no version number is written by hand.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from '../../../../layer1/test/e2e/browser.mjs';
import { startServer, ROOT } from '../../../../layer1/test/e2e/serve.mjs';

const APP = join(ROOT, 'projects/LearnVfuncWithVani');
const PATH = '/projects/LearnVfuncWithVani/';
const CORE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const CLASS = JSON.parse(readFileSync(join(ROOT, 'layer3/dist/vfunc-class.meta.json'), 'utf8')).version;

let server;
let browser;
const problems = [];

/** A fresh page (empty storage) on its own context; the caller closes the context. */
async function open(options) {
  const context = await browser.newContext(Object.assign({ locale: 'ko-KR' }, options || {}));
  const page = await context.newPage();
  page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') problems.push('console.' + msg.type() + ': ' + msg.text()); });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('requestfailed', (req) => problems.push('request failed: ' + req.url()));
  page.on('request', (req) => { if (!/^(data|blob):/.test(req.url()) && new URL(req.url()).origin !== server.origin) problems.push('external request: ' + req.url()); });
  page.on('response', (res) => { if (res.status() >= 400) problems.push('HTTP ' + res.status() + ': ' + res.url()); });
  return { context, page };
}

async function load(page, hash) {
  await page.goto(server.origin + PATH + '?vfdebug=1' + (hash || ''), { waitUntil: 'load' });
  await page.waitForSelector('#node-l1-html');
  await page.waitForSelector('.card__title', { state: 'attached' }); // on a phone the card is a closed sheet
}

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
});

test('data: both locales have the same keys, every node has its texts, and no version number is written by hand', async () => {
  const flat = (o, p) => Object.keys(o).flatMap((k) => (typeof o[k] === 'object' ? flat(o[k], p + k + '.') : [p + k]));
  const ko = JSON.parse(readFileSync(join(APP, 'locales/ko.json'), 'utf8'));
  const en = JSON.parse(readFileSync(join(APP, 'locales/en.json'), 'utf8'));
  assert.deepEqual(flat(ko, '').sort(), flat(en, '').sort());
  const { NODES } = await import('../../js/data/tree.js');
  assert.equal(NODES.length, 83);
  for (const n of NODES) for (const f of ['t', 'c', 'm', 's']) assert.ok(ko.node[n.id] && ko.node[n.id][f], 'node.' + n.id + '.' + f);
  for (const n of NODES) for (const q of n.reqs) assert.ok(NODES.some((m) => m.id === q), n.id + ' needs ' + q);
  // Plan 2026-12-11 §5: the running version fills the text; no x.y.z in the locales or the page.
  for (const file of ['locales/ko.json', 'locales/en.json', 'index.html']) {
    assert.doesNotMatch(readFileSync(join(APP, file), 'utf8'), /\d+\.\d+\.\d+/, file);
  }
});

test('the page starts under its CSP: the title, 83 nodes with their lines, the next node with vani, the running version', async () => {
  const { context, page } = await open();
  await load(page);
  assert.equal(await page.title(), '바니랑 vfunc 배우기 - 한 칸씩 배우는 vfunc 스킬 트리');
  assert.equal(await page.locator('.node').count(), 83);
  const lines = await page.$$eval('[data-vf-keep^="edges"]', (svgs) => svgs.map((s) => s.childElementCount));
  assert.ok(lines.every((n) => n > 0), 'lines in every layer: ' + lines);
  assert.equal(await page.getAttribute('#node-l1-html', 'data-next'), 'true');
  assert.equal(await page.locator('#node-l1-html .node__guide').count(), 1);
  assert.equal(await page.locator('.card__title').innerText(), '기본 HTML');
  assert.match(await page.locator('[data-ref="made"]').innerText(), new RegExp('vfunc ' + CORE.replace(/\./g, '\\.')));
  assert.equal(await page.getAttribute('[data-ref="family"]', 'href'), '../../ko/family.html');
  assert.equal(await page.locator('#mark .vf-mark').getAttribute('data-layer'), 'ui');
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});

test('reuse: two live greeters keep their own counts, and marking done keeps them', async () => {
  const { context, page } = await open();
  await load(page);
  await page.click('#node-l1-reuse');
  await page.waitForURL(/#\/n\/l1-reuse$/);
  const greeters = page.locator('.card__greeter');
  await greeters.nth(0).locator('[data-action="add"]').click();
  await greeters.nth(0).locator('[data-action="add"]').click();
  assert.match(await greeters.nth(0).innerText(), /\b2\b/);
  assert.match(await greeters.nth(1).innerText(), /\b0\b/);
  await page.click('#card-done');
  assert.equal(await page.getAttribute('#node-l1-reuse', 'data-state'), 'done');
  assert.match(await greeters.nth(0).innerText(), /\b2\b/);
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});

test('judge: spot the bugs grades the picks, and a quiz answer says why', async () => {
  const { context, page } = await open();
  await load(page, '#/n/l1-ai-spot');
  for (const i of [0, 5, 6, 2]) await page.click('#bug-' + i);
  await page.click('#card-grade');
  assert.deepEqual(await page.$$eval('.card__bug', (b) => b.map((x) => x.getAttribute('data-grade'))),
    ['hit', 'none', 'wrong', 'none', 'none', 'hit', 'hit', 'miss', 'none', 'none', 'none']);
  assert.match(await page.locator('.card__result').innerText(), /3 \/ 4/);
  await page.goto(server.origin + PATH + '?vfdebug=1#/n/l1-control');
  await page.waitForSelector('#quiz-1');
  await page.check('#quiz-1');
  assert.equal(await page.getAttribute('.card__feedback', 'data-state'), 'right');
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});

test('paths and rewards: a path dims the others; a boss gives the layer mark and the cheering vani', async () => {
  const { context, page } = await open();
  await load(page);
  await page.click('#path-e');
  assert.equal(await page.locator('.node[data-dim="true"]').count(), 29);
  assert.match(await page.locator('.paths__summary').innerText(), /업무 앱 경로: 54노드/);
  await page.goto(server.origin + PATH + '?vfdebug=1#/n/l1-boss');
  await page.waitForSelector('#card-done');
  await page.click('#card-done');
  await page.waitForSelector('.card__cheer');
  assert.equal(await page.locator('.overall__marks .vf-mark').getAttribute('data-layer'), 'core');
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});

test('versions: requests say the running vfunc and the vfunc-class line; a newer feature says since when', async () => {
  const { context, page } = await open({ locale: 'en-US' });
  await load(page, '#/n/l1-mount');
  await page.click('#lang-en');
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.equal(await page.title(), 'Learn vfunc with Vani - a vfunc skill tree, one step at a time');
  const major = CORE.split('.')[0];
  assert.match(await page.locator('[data-ref="ask"]').innerText(), new RegExp('^Using vfunc ' + CORE.replace(/\./g, '\\.') + ' or later \\(' + major + '\\.x\\)'));
  await page.goto(server.origin + PATH + '?vfdebug=1#/n/l3-first');
  await page.waitForSelector('[data-ref="ask"]');
  const line = CLASS.split('.').slice(0, 2).join('.');
  await page.waitForFunction((text) => document.querySelector('[data-ref="ask"]').textContent.includes(text), 'vfunc-class ' + line + '.x (' + CLASS + ' or later)');
  await page.goto(server.origin + PATH + '?vfdebug=1#/n/l1-biglist');
  await page.waitForSelector('.card__since');
  assert.match(await page.locator('.card__since').innerText(), /vfunc 1\.1\.0/);
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});

test('storage: progress saved by the draft (vani-skilltree.v1) is read once and kept under the new key', async () => {
  const { context, page } = await open();
  await load(page); // let the app finish starting first: it saves its state under the new key as it starts
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('vani-skilltree.v1', JSON.stringify({ done: ['l1-html', 'l1-mount', 'nope'], path: 'u' }));
  });
  await load(page);
  assert.equal(await page.getAttribute('#node-l1-mount', 'data-state'), 'done');
  assert.equal(await page.getAttribute('#path-u', 'aria-pressed'), 'true');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('learn-vfunc-with-vani.v1')));
  assert.deepEqual(saved, { done: ['l1-html', 'l1-mount'], path: 'u' });
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});

test('phone: no sideways scroll, the card opens as a sheet with focus on its title and closes', async () => {
  const { context, page } = await open({ viewport: { width: 390, height: 844 } });
  await load(page);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  assert.equal(await page.isVisible('.card'), false);
  await page.click('#node-l1-two');
  await page.waitForSelector('.card[data-sheet="open"]');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'card-title');
  await page.click('#card-close');
  await page.waitForSelector('.card[data-sheet="closed"]', { state: 'attached' });
  assert.equal(await page.isVisible('.card'), false);
  await context.close();
  assert.deepEqual(problems.splice(0), []);
});
