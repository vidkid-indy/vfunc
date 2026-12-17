// SPDX-License-Identifier: Apache-2.0
// The site builder (build/site.mjs, build/markdown.mjs, D-020): safe Markdown, complete content.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { markdown, safeHref, slug, esc } from './markdown.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { tutorialBlocks, SECTION_TYPES, renderKit, buildSite, exampleFiles, compareLines, starterPromptFor, snippetFor, docCode, kitPrompt, promptCommon, promptCompare, siteBase, testPrompt, exampleRuns } from './site.mjs';
import { readTokens, checkContrast } from '../layer1/starter/tools/design-check.mjs';
import { createHash } from 'node:crypto';
import { VERSION, CLASS_VERSION } from './versions.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(ROOT + path, 'utf8').replace(/\r\n/g, '\n');

test('raw HTML and scripts in Markdown are shown as text', () => {
  const { html } = markdown('Hello <script>alert(1)</script> <img src=x onerror=alert(1)>\n\n# Title <b>x</b>');
  assert.doesNotMatch(html, /<script>|<img|<b>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('links pass a scheme allow-list and .md links become .html', () => {
  assert.equal(safeHref('javascript:alert(1)'), '#');
  assert.equal(safeHref('java\tscript:alert(1)'), '#');
  assert.equal(safeHref('data:text/html,x'), '#');
  assert.equal(safeHref('https://example.com'), 'https://example.com');
  const { html } = markdown('[a](javascript:alert(1)) [b](guide.md#x) [c](https://example.com)',
    { link: (href) => href.replace(/^([\w-]+)\.md(#.*)?$/, './$1.html$2') });
  assert.match(html, /<a href="#">a<\/a>/);
  assert.match(html, /<a href="\.\/guide\.html#x">b<\/a>/);
  assert.match(html, /<a href="https:\/\/example\.com" rel="noopener">c<\/a>/);
});

test('fences, tables, lists, quotes and directives', () => {
  const src = '```js\nconst a = "<b>";\n```\n\n| A | B |\n|---|---|\n| `x` | **y** |\n\n- one\n  - nested\n- two\n\n1. first\n\n> note\n\n{{demo}}';
  const { html } = markdown(src, { blocks: { demo: '<div id="demo"></div>' }, copyLabel: 'Copy' });
  assert.match(html, /<pre data-lang="js"><code>const a = &quot;&lt;b&gt;&quot;;<\/code><\/pre>/);
  assert.match(html, /data-action="copy">Copy<\/button>/);
  assert.match(html, /<td><code>x<\/code><\/td><td><strong>y<\/strong><\/td>/);
  assert.match(html, /<ul><li>one<ul><li>nested<\/li><\/ul><\/li><li>two<\/li><\/ul>/);
  assert.match(html, /<ol><li>first<\/li><\/ol>/);
  assert.match(html, /<blockquote><p>note<\/p><\/blockquote>/);
  assert.match(html, /<div id="demo"><\/div>/);
  assert.throws(() => markdown('{{unknown}}', { blocks: {} }), /unknown block/);
});

test('heading ids work for English and Korean', () => {
  assert.equal(slug('Official plugin — `vf.ext.update`'), 'official-plugin-vfextupdate');
  assert.equal(slug('IE11·Edge IE 모드'), 'ie11edge-ie-모드');
  assert.equal(slug('스타터로 시작하기'), '스타터로-시작하기');
  const { headings } = markdown('## A\n## A');
  assert.deepEqual(headings.map((h) => h.id), ['a', 'a-1']);
});

const config = JSON.parse(read('site/pages.json'));

// The shape of a landing JSON: every key path, with array lengths. / 랜딩 JSON의 모양(키와 배열 길이)
const shape = (value, path) => Array.isArray(value) ? [path + '[' + value.length + ']'].concat(...value.map((v, i) => shape(v, path + '.' + i)))
  : value && typeof value === 'object' ? [].concat(...Object.keys(value).sort().map((k) => shape(value[k], path + '.' + k))) : [path];

test('landing pages have the same keys in every language (D-048)', () => {
  const landing = config.pages.filter((p) => p.landing);
  assert.ok(landing.length >= 1);
  const shapes = config.languages.map((lang) => shape(JSON.parse(read('site/landing/' + lang + '.json')), ''));
  assert.deepEqual(shapes[1], shapes[0]);
});

test('gallery pages have the same keys in every language and all images exist', () => {
  const gallery = config.pages.filter((p) => p.gallery);
  assert.ok(gallery.length >= 1);
  const shapes = config.languages.map((lang) => shape(JSON.parse(read('site/gallery/' + lang + '.json')), ''));
  assert.deepEqual(shapes[1], shapes[0]);
  for (const lang of config.languages) {
    const data = JSON.parse(read('site/gallery/' + lang + '.json'));
    for (const item of data.items) assert.ok(existsSync(ROOT + 'site/' + item.src.replace(/^\.\.\//, '')), item.src);
  }
});

test('the vani family page: the same keys in every language, pictures exist (D-064)', () => {
  assert.equal(config.pages.filter((p) => p.family).length, 1);
  const data = config.languages.map((lang) => JSON.parse(read('site/family/' + lang + '.json')));
  assert.deepEqual(shape(data[1], ''), shape(data[0], ''));
  for (const doc of data) {
    for (const m of doc.members) {
      assert.ok(['core', 'ui', 'class'].indexOf(m.layer) >= 0, m.id + ' layer');
      assert.ok(existsSync(ROOT + 'site/' + m.image.slice(3)), m.image);
    }
  }
});

test('every page exists in every language, with the same sections', () => {
  for (const page of config.pages.filter((p) => !p.landing && !p.product && !p.gallery && !p.family)) {
    const counts = config.languages.map((lang) => {
      const path = 'site/content/' + lang + '/' + page.slug + '.md';
      assert.ok(existsSync(ROOT + path), path);
      const text = read(path);
      return { h2: (text.match(/^## /gm) || []).length, blocks: (text.match(/^\{\{[a-z0-9-]+\}\}$/gm) || []).sort().join(',') };
    });
    assert.deepEqual(counts[1], counts[0], page.slug);
  }
});

test('the API page documents every public export in both languages', () => {
  const dts = read('layer1/types/vfunc.d.ts');
  const names = [];
  const re = /^export declare (?:function|const) ([\w$]+)/gm;
  let m;
  while ((m = re.exec(dts)) !== null) if (names.indexOf(m[1]) < 0) names.push(m[1]);
  assert.ok(names.length >= 25);
  for (const lang of config.languages) {
    const api = read('site/content/' + lang + '/api.md');
    const missing = names.filter((name) => api.indexOf('### `vf.' + name) < 0);
    assert.deepEqual(missing, [], lang);
  }
});

test('images: a line of its own, relative image paths only, alt escaped', () => {
  const { html } = markdown('![A <b>step</b>](../tutorial/img/ko/01-hello.png)');
  assert.equal(html, '<figure class="figure"><img src="../tutorial/img/ko/01-hello.png" alt="A &lt;b&gt;step&lt;/b&gt;" loading="lazy" decoding="async">' +
    '<figcaption>A &lt;b&gt;step&lt;/b&gt;</figcaption></figure>');
  for (const bad of ['https://example.com/x.png', '//example.com/x.png', 'javascript:x.png', 'data:image/png,x', 'x.html', '/abs/x.png']) {
    assert.throws(() => markdown('![x](' + bad + ')'), /images must be relative/, bad);
  }
});

test('tutorial: every step of both languages becomes CDN code with SRI, the same blocks in both', () => {
  const t = { copy: 'Copy' };
  const ko = tutorialBlocks('ko', '9.9.9', t);
  const en = tutorialBlocks('en', '9.9.9', t);
  assert.deepEqual(Object.keys(en).sort(), Object.keys(ko).sort());
  assert.ok(ko['tutorial-01-html'] && ko['tutorial-01-js'] && ko['tutorial-01-css'] && ko['tutorial-05-html-min']);
  for (const [name, html] of Object.entries(ko).concat(Object.entries(en))) {
    assert.doesNotMatch(html, /\.\.\/\.\.\/\.\.\//, name + ' still loads a site path');
    if (/-html/.test(name)) {
      assert.match(html, /https:\/\/cdn\.jsdelivr\.net\/npm\/vfunc@9\.9\.9\/dist\/vfunc(\.min)?\.js&quot;\n\s+integrity=&quot;sha384-/, name);
      assert.match(html, /script-src &#39;self&#39; https:\/\/cdn\.jsdelivr\.net/, name);
    }
  }
  assert.match(ko['tutorial-05-html'], /vfunc@9\.9\.9\/css\/vfunc-ui\.css/);
  assert.match(ko['tutorial-05-html-min'], /vfunc@9\.9\.9\/dist\/vfunc-ui\.min\.js/);
  assert.doesNotMatch(ko['tutorial-05-html-min'], /vfunc\.js&quot;/);
});

test('tutorial: every screenshot the pages show exists', () => {
  for (const lang of config.languages) {
    const text = read('site/content/' + lang + '/tutorial.md');
    const images = text.match(/^!\[[^\]]*\]\(\.\.\/([^)]+)\)$/gm) || [];
    assert.ok(images.length >= 8, lang);
    for (const line of images) {
      const path = 'site/' + /\(\.\.\/([^)]+)\)/.exec(line)[1];
      assert.ok(existsSync(ROOT + path), path);
    }
  }
});

test('the site palette over the library tokens meets WCAG AA in light and dark (D-048)', () => {
  const tokens = readTokens(read('layer1/css/vfunc.tokens.css'));
  readTokens(read('site/assets/site-tokens.css'), tokens);
  assert.deepEqual(checkContrast(tokens, 'site-tokens.css').filter((f) => f.level === 'error'), []);
});

test('site pages use SVG icons, not symbol characters (D-048)', () => {
  const files = ['site/templates/page.html', 'site/templates/root.html'].concat(
    config.languages.flatMap((lang) => config.pages.filter((p) => !p.landing && !p.product && !p.gallery && !p.family).map((p) => 'site/content/' + lang + '/' + p.slug + '.md'))
      .concat(config.languages.map((lang) => 'site/landing/' + lang + '.json'))
      .concat(config.languages.map((lang) => 'site/gallery/' + lang + '.json'))
      .concat(config.languages.map((lang) => 'site/family/' + lang + '.json'))
      .concat(config.languages.flatMap((lang) => config.pages.filter((p) => p.product).map((p) => 'site/products/' + p.slug + '/' + lang + '.json'))));
  for (const file of files) assert.doesNotMatch(read(file), /[①-⓿■-◿☀-➿⭐⭕]|[\ud83c-\ud83e][\udc00-\udfff]/u, file);
});

// ---- D-061: the global navigation, the product pages, the docs groups ----------------------------

test('product pages: the same keys in every language, known section types, links that resolve', () => {
  const products = config.pages.filter((p) => p.product);
  assert.deepEqual(products.map((p) => p.slug), ['vfunc', 'vfunc-ui', 'vfunc-class']);
  for (const page of products) {
    const data = config.languages.map((lang) => JSON.parse(read('site/products/' + page.slug + '/' + lang + '.json')));
    assert.deepEqual(shape(data[1], ''), shape(data[0], ''), page.slug);
    assert.ok(config.pages.some((p) => p.group === page.layer), page.slug + ' has a docs group to link to');
    for (const doc of data) {
      assert.equal(doc.sections[0].type, 'hero', page.slug + ' starts with the hero');
      for (const s of doc.sections) assert.ok(Object.keys(SECTION_TYPES).indexOf(s.type) >= 0, page.slug + ' section ' + s.type);
      for (const raw of JSON.stringify(doc).match(/"href":"[^"]+"/g) || []) {
        const target = /"href":"([^"]+)"/.exec(raw)[1];
        if (target === '@docs' || /^https:/.test(target)) continue;
        if (/\.md(#.*)?$/.test(target)) assert.ok(config.pages.some((p) => p.slug === target.replace(/\.md.*$/, '')), page.slug + ' links to ' + target);
        else assert.ok(existsSync(ROOT + target.replace(/^\.\.\//, '')), page.slug + ' links to ' + target);
      }
    }
  }
});

test('every section type renders from a minimal definition and escapes its texts', () => {
  const kit = renderKit('en', '9.9.9', { copy: 'Copy' }, (href) => href.replace(/^([\w-]+)\.md(#.*)?$/, './$1.html$2'));
  const ctx = { docsHref: 'guide.md' };
  const samples = {
    hero: { eyebrow: 'e <b>', title: 'T <i>', lead: 'a `code`', install: 'npm i vfunc@{version}', note: 'n', actions: [{ label: 'Docs', href: '@docs', kind: 'primary' }, { label: 'Git', href: 'https://example.com/x' }] },
    cards: { title: 'C', items: [{ icon: 'bolt', title: '<b>x</b>', text: 't' }, { icon: 'html', title: 'y', text: 't' }] },
    steps: { title: 'S', items: [{ title: 'one', text: 't', href: 'guide.md' }, { title: 'two', text: 't' }] },
    table: { title: 'Ta', head: ['A', 'B'], rows: [['x', 'y']], link: { label: 'more', href: 'compare.md' } },
    faq: { title: 'F', items: [{ q: 'q?', a: 'a' }] },
    cta: { title: 'Go', text: 'now', actions: [{ label: 'Start', href: 'tutorial.md', kind: 'primary' }] },
    text: { title: 'AI <b>', id: 'ai', text: 'one <i>sentence', link: { label: 'AI', href: 'ai.md' } },
    showcase: { title: 'Try <b>', labels: { html: 'HTML', result: 'Result', open: 'Open' }, tabs: [{ label: '1 <i>', example: '01-hello', text: 't' }, { label: '2', example: '02-counter', text: 't' }] },
    diagram: { title: 'Order <b>', lead: 'l', alt: 'The hooks run in this order', steps: [{ name: 'onInit<b>', label: 'first', text: 't' }, { name: 'ready', label: 'end <i>', text: 't' }], side: { title: 'Beside', items: [{ name: 'onMount', text: 't' }] }, code: { page: 'class-forms', block: 0, caption: 'Code' } },
    templates: { title: 'Templates <b>', lead: 'l', labels: { code: 'Code', places: 'Places', props: 'props', none: 'none', open: 'Open' }, tabs: [{ class: 'VSectionForm' }, { class: 'VErrorForm' }] },
    prompts: {
      title: 'AI <b>', id: 'ai', lead: 'l',
      give: { lead: 'l', files: [{ path: 'llms.txt', use: 'u', copy: true }, { path: 'AGENTS.md', local: true, use: 'x' }], first: 'Read <b>first' },
      cards: { title: 'Cards', items: [{ kit: 'prompt-debug', title: 'T <b>', when: 'w', files: ['`a`', 'b'], check: ['c <i>'], mistake: 'm', follow: 'f' }] },
      compare: { title: 'Compare', lead: 'l', labels: { request: 'R', answer: 'A', lines: 'lines', bytes: 'bytes' }, note: 'n', tabs: [{ label: 'V', request: 'r <b>', source: { compare: 0 }, note: 'n' }, { label: 'W', request: 'r', source: { file: 'layer1/examples/01-hello/app.js' } }] }
    },
    tiers: { title: 'Tiers', lead: 'l', items: [{ tier: 'S', title: '<b>S', text: 't {tierS}', component: 'vsButton' }, { tier: 'P', title: 'P', text: 't', component: 'vfNumberInput' }, { tier: 'F', title: 'F', text: 't', component: 'vfConfirm' }] },
    embed: { title: 'Gallery <b>', lead: 'l', show: 'Show <i>', open: 'Open', frameTitle: 'Gallery', src: '../layer2/examples/gallery/index.html', block: 'components', blockTitle: 'List' },
    install: { title: 'Install', items: [{ title: 'CDN <b>', text: 't', snippet: 'cdn', lang: 'html' }, { title: 'npm', text: 't', snippet: 'npm', lang: 'js', wide: true }], starter: { title: 'Starter', text: 't', steps: ['a', 'b'], download: 'Get', more: { label: 'more', href: 'starter.md' } } }
  };
  ctx.snippets = { cdn: '<script src="x"></script>', npm: 'npm i vfunc' };
  ctx.blocks = { components: '<div class="table"></div>' };
  ctx.common = promptCommon('en');
  ctx.starterPrompt = 'Read AGENTS.md <first>';
  ctx.version = '9.9.9';
  assert.deepEqual(Object.keys(samples).sort(), Object.keys(SECTION_TYPES).sort(), 'a sample for every type');
  for (const [type, sample] of Object.entries(samples)) {
    const html = SECTION_TYPES[type](kit, sample, ctx);
    assert.ok(html.length > 20, type);
    assert.doesNotMatch(html, /<b>|<i>/, type + ' escapes');
  }
  assert.match(SECTION_TYPES.hero(kit, samples.hero, ctx), /href="\.\/guide\.html"/);
  assert.match(SECTION_TYPES.hero(kit, samples.hero, ctx), /npm i vfunc@9\.9\.9/);
  assert.throws(() => SECTION_TYPES.cta(kit, { title: 'x', text: 'y', actions: [{ label: 'z', href: 'javascript:alert(1)' }] }, ctx), /not allowed/);
});

test('built pages: the global navigation and its current item, the docs groups, the CSP, the split page "class"', () => {
  const texts = JSON.parse(read('site/i18n.json'));
  // The headings of the one-page version (before D-061) that moved off "class", per language.
  const old = {
    ko: { 'class-controls': ['V* 컨트롤', '컨테이너와 탭'], 'class-forms': ['레이아웃 템플릿', '섹션이 이어지는 상세 화면', '등록·수정 폼, 툴바, 오류 화면, 로그인'], 'class-app': ['앱 쉘과 라우트', '편집기를 위한 메타데이터', '파일럿에서 옮기기', '샘플 프로젝트', '클래스 목록'] },
    en: { 'class-controls': ['The V* controls', 'Containers and tabs'], 'class-forms': ['Layout templates', 'A detail screen of many sections', 'Record form, toolbar, error screen, sign-in'], 'class-app': ['The app shell and routes', 'Metadata for editors', 'Moving from the pilot', 'The sample project', 'All classes'] }
  };
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    buildSite(dir);
    for (const lang of config.languages) {
      const page = (slug) => readFileSync(join(dir, lang, slug + '.html'), 'utf8');
      const nav = (html) => (/<nav class="topbar__nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html) || [])[1];
      for (const p of config.pages) {
        const html = page(p.slug);
        const links = [...nav(html).matchAll(/<a class="topbar__link" href="([^"]+)"( aria-current="page")?>([^<]+)(?:<span class="vf-mark topbar__layer"[^>]*>.*?<\/span>)?<\/a>/g)];
        const builderHref = '../projects/PromptBuilder/index.html?lang=' + lang;
        assert.deepEqual(links.map((m) => m[1]), ['./vfunc.html', './vfunc-ui.html', './vfunc-class.html', './getting-started.html', './family.html', builderHref], lang + '/' + p.slug + ' GNB order');
        assert.equal(links[3][3], texts[lang].docs);
        assert.equal(links[5][3], texts[lang].quickStart);
        assert.deepEqual([...nav(html).matchAll(/class="vf-mark topbar__layer" data-layer="\d" data-tip="([^"]+)" role="img" aria-label="[^"]+">([^<]+)</g)].map((m) => m[2] + ' = ' + m[1]), ['L1 = layer 1 · vfunc core', 'L2 = layer 2 · vfunc ui', 'L3 = layer 3 · vfunc class'], lang + '/' + p.slug + ' layer marks');
        const current = links.filter((m) => m[2]).map((m) => m[1]);
        assert.deepEqual(current, p.product ? ['./' + p.slug + '.html'] : p.group ? ['./getting-started.html'] : p.family ? ['./family.html'] : [], lang + '/' + p.slug + ' current item');
        const galleryMatch = /id="search-open"[\s\S]*?<a class="topbar__link" href="\.\/vani\.html" data-ref="vani-gallery"( aria-current="page")?>/.exec(html);
        assert.ok(galleryMatch, lang + '/' + p.slug + ' gallery link after search');
        assert.equal(Boolean(galleryMatch[1]), !!p.gallery, lang + '/' + p.slug + ' gallery current');
        assert.equal(/class="topbar__brand" href="\.\/index\.html" aria-current="page"/.test(html), !!p.landing, p.slug + ' brand current');
        for (const m of html.matchAll(/<a class="topbar__link" href="\.\/([\w-]+\.html)"/g)) assert.ok(existsSync(join(dir, lang, m[1])), m[1]);
        // Only a product page may embed our own examples; the docs side navigation is for doc pages.
        assert.match(html, p.product ? /frame-src 'self'/ : /frame-src 'none'/, p.slug + ' frame-src');
        assert.equal(html.indexOf('class="sidenav"') >= 0, !!p.group, p.slug + ' docs navigation');
        assert.equal(html.indexOf('class="menu__docs"') >= 0, !!p.group, p.slug + ' docs navigation in the phone menu');
        assert.equal(html.indexOf('class="page__layer"') >= 0, !!p.group, p.slug + ' layer label');
      }
      // The docs side navigation: one block per layer, in this order, with no landing or product page in it.
      const side = (/<nav class="sidenav"[^>]*>([\s\S]*?)<\/nav>/.exec(page('guide')) || [])[1];
      const names = [...side.matchAll(/<p class="sidenav__group">([^<]+)<\/p>/g)].map((m) => m[1]);
      assert.deepEqual(names, ['start', 'vfunc', 'vfunc-ui', 'vfunc-class', 'common'].map((g) => texts[lang].groups[g]));
      const slugs = [...side.matchAll(/href="\.\/([\w-]+)\.html"/g)].map((m) => m[1]);
      assert.deepEqual(slugs, config.pages.filter((p) => p.group).map((p) => p.slug));
      assert.ok(['index', 'vfunc', 'vfunc-ui', 'vfunc-class', 'vani'].every((s) => slugs.indexOf(s) < 0));
      // The search index has the product pages with their layer, and the docs with their group.
      const index = JSON.parse(readFileSync(join(dir, 'assets', 'search-' + lang + '.json'), 'utf8'));
      const entry = index.pages.find((x) => x.url === 'vfunc-class.html');
      assert.ok(entry && entry.title.indexOf('vfunc-class') >= 0 && entry.group.indexOf('vfunc-class') >= 0);
      assert.equal(index.pages.find((x) => x.url === 'class-forms.html').group, texts[lang].groups['vfunc-class']);
      // The page "class" was split: every old anchor leads to the page that has the section now (site.js redirects).
      const map = JSON.parse(/data-moved="([^"]*)"/.exec(page('class'))[1].replace(/&quot;/g, '"'));
      for (const [target, titles] of Object.entries(old[lang])) {
        for (const title of titles) {
          assert.equal(map[slug(title)], target, lang + ' #' + slug(title));
          assert.ok(page(target).indexOf('id="' + slug(title) + '"') >= 0, target + ' has #' + slug(title));
        }
      }
      for (const id of ['불러오기', '첫-클래스', '생명주기와-자식', 'loading', 'a-first-class', 'lifecycle-and-children']) assert.equal(map[id], undefined, id);
      assert.doesNotMatch(page('class-app'), /data-moved/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the search index has the names written as inline code, so a class found only in the text is found (D-061)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    buildSite(dir);
    for (const lang of config.languages) {
      const index = JSON.parse(readFileSync(join(dir, 'assets', 'search-' + lang + '.json'), 'utf8'));
      const keysOf = (url) => { const p = index.pages.find((x) => x.url === url); return (p.k || []).concat(...p.headings.map((h) => h.k || [])); };
      const forms = index.pages.find((x) => x.url === 'class-forms.html');
      assert.ok(forms.headings.some((h) => (h.k || []).indexOf('VSectionForm') >= 0), lang + ' VSectionForm is a key of a section of class-forms');
      assert.ok(keysOf('class-forms.html').indexOf('getSections') >= 0, 'getSections() lost its parentheses');
      for (const name of ['VToolbar', 'VGrid', 'VApplication']) assert.ok(keysOf('class-app.html').indexOf(name) >= 0, lang + ' class-app lists ' + name);
      assert.ok(keysOf('components.html').indexOf('vfTabs') >= 0, lang + ' components lists vfTabs');
      assert.ok(keysOf('guide.html').some((k) => /^vf\./.test(k)), lang + ' keeps vf.* names');
      // Only identifiers: no spaces, no long spans, no trailing ().
      for (const page of index.pages) for (const k of keysOf(page.url)) assert.match(k, /^[A-Za-z_$][\w$./-]{0,38}$/, page.url + ' ' + k);
      // A product page's section keys come from its texts.
      assert.ok(keysOf('vfunc.html').indexOf('vf.attach') >= 0, lang + ' vfunc page key vf.attach');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the vfunc page (D-061): its sections in order, the showcase code is the example files, the numbers are counted', () => {
  const page = config.pages.find((p) => p.slug === 'vfunc');
  assert.equal(page.product, true);
  const kinds = config.languages.map((lang) => JSON.parse(read('site/products/vfunc/' + lang + '.json')).sections.map((s) => s.type));
  assert.deepEqual(kinds[0], ['hero', 'cards', 'showcase', 'table', 'steps', 'prompts', 'install', 'faq', 'cta']);
  assert.deepEqual(kinds[1], kinds[0]);
  for (const lang of config.languages) {
    const sections = JSON.parse(read('site/products/vfunc/' + lang + '.json')).sections;
    const tabs = sections.find((s) => s.type === 'showcase').tabs;
    assert.deepEqual(tabs.map((t) => t.example), ['01-hello', '02-counter', '03-todo', '04-methods-refs', '05-composition']);
    for (const t of tabs) {
      const files = exampleFiles(t.example);
      assert.equal(files.js + '\n', read('layer1/examples/' + t.example + '/app.js').replace(/^\/\/ SPDX[^\n]*\n/, ''), t.example + ' app.js');
      // the markup is the example's <main> without the header, and nothing is added
      const markup = read('layer1/examples/' + t.example + '/index.html');
      for (const line of files.html.split('\n').filter((l) => l.trim())) assert.ok(markup.indexOf(line.trim()) >= 0, t.example + ': ' + line);
      assert.doesNotMatch(files.html, /example__header|<h1/);
    }
    for (const step of sections.find((s) => s.type === 'steps').items) assert.ok(existsSync(ROOT + step.href.replace(/^\.\.\//, '')), step.href);
    assert.equal(sections.find((s) => s.type === 'prompts').id, 'ai');
    assert.equal(sections.find((s) => s.type === 'faq').items.length, 7);
    // nothing the project does not claim
    assert.doesNotMatch(JSON.stringify(sections), /MIT|~300|300줄|bug-free|버그 없|100%/);
  }
  // line counts come from the code blocks of compare.md
  const lines = compareLines();
  assert.deepEqual(Object.keys(lines), ['lineVanilla', 'lineVfunc', 'lineReact']);
  for (const v of Object.values(lines)) assert.ok(Number(v) > 3 && Number(v) < 40, v);
  assert.equal(starterPromptFor('en'), 'This folder is the vfunc.js starter. Read AGENTS.md and docs/llms.txt first and follow the rules.');
});

test('every relative link, picture, script, style, icon and frame of every built page points to a file that exists, and every #anchor to an id (D-061)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    const result = buildSite(dir);
    assert.ok(result.pages.length >= 50, result.pages.length + ' pages');
    const idsOf = {};
    const ids = (file) => idsOf[file] || (idsOf[file] = new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1].replace(/&#39;/g, "'"))));
    const broken = [];
    let checked = 0;
    for (const page of result.pages) {
      const file = join(dir, page);
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/\s(?:href|src|data-src)="([^"]+)"/g)) {
        const raw = m[1].replace(/&amp;/g, '&');
        if (/^([a-z][a-z0-9+.-]*:|\/\/|data:)/i.test(raw)) continue; // another site
        const [path, hash] = raw.split('#');
        let target = path ? resolve(dirname(file), decodeURIComponent(path.split('?')[0])) : file;
        checked++;
        if (existsSync(target) && !/\.[a-z0-9]+$/i.test(target)) target = join(target, 'index.html');
        if (!existsSync(target)) { broken.push(page + ' → ' + raw); continue; }
        if (hash && /\.html$/.test(target) && !ids(target).has(decodeURIComponent(hash))) broken.push(page + ' → ' + raw + ' (no such anchor)');
      }
    }
    assert.ok(checked > 1500, 'checked ' + checked + ' links');
    assert.deepEqual(broken, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the vfunc-ui page (D-061): its sections in order, the tiers use catalog components, the showcase code is the example files', () => {
  const kinds = config.languages.map((lang) => JSON.parse(read('site/products/vfunc-ui/' + lang + '.json')).sections.map((s) => s.type + (s.id ? '#' + s.id : '')));
  assert.deepEqual(kinds[0], ['hero', 'tiers', 'embed#gallery', 'cards', 'table', 'cards', 'showcase', 'prompts#ai', 'install', 'faq', 'cta']);
  assert.deepEqual(kinds[1], kinds[0]);
  const catalog = JSON.parse(read('layer2/catalog.json')).components;
  for (const lang of config.languages) {
    const sections = JSON.parse(read('site/products/vfunc-ui/' + lang + '.json')).sections;
    const tiers = sections.find((s) => s.type === 'tiers').items;
    assert.deepEqual(tiers.map((t) => t.tier), ['S', 'P', 'F']);
    for (const t of tiers) assert.equal(catalog.find((c) => c.names.indexOf(t.component) >= 0).tier, t.tier, t.component + ' is a ' + t.tier + ' component');
    const embed = sections.find((s) => s.type === 'embed');
    assert.ok(existsSync(ROOT + embed.src.replace(/^\.\.\//, '')), embed.src);
    for (const t of sections.find((s) => s.type === 'showcase').tabs) {
      assert.equal(t.base, 'layer2/examples');
      const files = exampleFiles(t.example, t.base, t.files);
      for (const f of files.scripts) assert.equal(f.text + '\n', read(t.base + '/' + t.example + '/' + f.name).replace(/^\/\/ SPDX[^\n]*\n/, ''), t.example + ' ' + f.name);
      const markup = read(t.base + '/' + t.example + '/index.html');
      for (const line of files.html.split('\n').filter((l) => l.trim())) assert.ok(markup.indexOf(line.trim()) >= 0, t.example + ': ' + line);
    }
    // the adapters table names the third-party entries it fills from third-party.json
    const table = sections.find((s) => s.type === 'table');
    const entries = JSON.parse(read('third-party.json')).entries.map((e) => e.name.replace(/\W+/g, '_'));
    for (const key of JSON.stringify(table.rows).match(/\{[vl]_\w+\}/g)) assert.ok(entries.indexOf(key.slice(3, -1)) >= 0, key);
    assert.doesNotMatch(JSON.stringify(sections), /MIT|bug-free|100%/);
    assert.equal(sections.find((s) => s.type === 'faq').items.length, 6);
  }
});

test('the vfunc-class page (D-061): its sections in order, the template tabs are catalog classes with a snippet, the code is real', () => {
  const kinds = config.languages.map((lang) => JSON.parse(read('site/products/vfunc-class/' + lang + '.json')).sections.map((s) => s.type + (s.id ? '#' + s.id : '')));
  assert.deepEqual(kinds[0], ['hero', 'text', 'diagram#lifecycle', 'cards', 'templates', 'embed#playground', 'cards', 'prompts#ai', 'install', 'faq', 'cta']);
  assert.deepEqual(kinds[1], kinds[0]);
  const catalog = JSON.parse(read('layer3/catalog.json')).components;
  for (const lang of config.languages) {
    const sections = JSON.parse(read('site/products/vfunc-class/' + lang + '.json')).sections;
    const tabs = sections.find((s) => s.type === 'templates').tabs;
    assert.deepEqual(tabs.map((t) => t.class), ['VSearchGridForm', 'VSearchGridGridForm', 'VTreeMasterForm', 'VSectionForm', 'VTabFrameForm', 'VDashboardForm', 'VRecordForm', 'VLoginForm', 'VErrorForm']);
    for (const t of tabs) {
      assert.equal(catalog.find((c) => c.name === t.class).kind, 'template', t.class);
      assert.match(snippetFor(t.class), new RegExp('vf\\.' + t.class + '\\b'), t.class + ' snippet uses its class');
    }
    // the code under the diagram is a block of the docs page, as written there
    const diagram = sections.find((s) => s.type === 'diagram');
    assert.match(docCode(lang, diagram.code.page, diagram.code.block), /class Customers extends vf\.VSearchBodyForm/);
    assert.deepEqual(diagram.steps.map((x) => x.name), ['onInit', 'template', 'makeControls', 'makeLayout', 'refreshControls', 'ready']);
    // the hooks the diagram names are the hooks of VClass
    const dts = read('layer3/types/vfunc-class.d.ts');
    for (const name of diagram.steps.map((x) => x.name).filter((n) => n !== 'ready' && n !== 'template').concat(diagram.side.items.map((x) => x.name))) assert.match(dts, new RegExp('\\b' + name + '\\('), name);
    assert.doesNotMatch(JSON.stringify(sections), /MIT|vf\.com|checkAuth|bug-free|100%/);
    assert.equal(sections.find((s) => s.type === 'faq').items.length, 6);
    for (const card of sections.filter((s) => s.type === 'cards')[1].items) assert.match(card.href, /^https:\/\/github\.com\/vidkid-indy\/vfunc\/tree\/main\/projects\/SimpleFrontend01$|SimpleBackend01$/);
  }
});

test('the built vfunc-class page: the diagram, the places from the metadata, no address of a package that is not published', () => {
  const catalog = JSON.parse(read('layer3/catalog.json')).components;
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    buildSite(dir);
    for (const lang of config.languages) {
      const html = readFileSync(join(dir, lang, 'vfunc-class.html'), 'utf8');
      // the diagram: both drawings, the steps in order, an accessible name that lists them
      assert.equal((html.match(/<svg class="diagram__svg/g) || []).length, 2);
      const label = /<svg class="diagram__svg diagram__svg--wide"[^>]*aria-label="([^"]+)"/.exec(html)[1];
      assert.match(label, /onInit → template → makeControls → makeLayout → refreshControls → ready/);
      assert.match(label, /onMount, onUpdate, onDestroy, onError/);
      const order = [...html.matchAll(/<text class="diagram__name" x="[\d.]+" y="[\d.]+" text-anchor="middle">(\w+)<\/text>/g)].map((m) => m[1]);
      assert.deepEqual(order.slice(0, 6), ['onInit', 'template', 'makeControls', 'makeLayout', 'refreshControls', 'ready']);
      const diagramHtml = (/<section class="landing__section landing__section--diagram"[\s\S]*?<\/section>/.exec(html) || [])[0] || '';
      assert.doesNotMatch(diagramHtml, /<image|<img/, 'diagram uses inline svg, no external picture');
      assert.equal((diagramHtml.match(/role="img"/g) || []).length, 2); // the two drawings (the menu has its own marks)
      // the places of each tab are the regions of the class metadata, in order
      const panels = html.split('role="tabpanel"').slice(1);
      assert.equal(panels.length, 9);
      for (const panel of panels) {
        const group = /<div class="places" role="group" aria-label="[^:]*: ([^"]+)">/.exec(panel);
        const open = /playground\/index\.html\?class=(\w+)"/.exec(panel)[1];
        const regions = catalog.find((c) => c.name === open).meta.regions || [];
        if (regions.length) assert.equal(group[1], regions.map((r) => r.name).join(', '), open);
        const cells = [...panel.matchAll(/<span class="places__cell(?: places__cell--buttons)?">(\w+)<\/span>/g)].map((m) => m[1]);
        assert.deepEqual(cells, regions.map((r) => r.name), open);
      }
      // the published package: CDN tags of both packages with exact versions, each file with the SRI of the repository's copy
      const shown = html.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const tags = [...shown.matchAll(/(?:src|href)="https:\/\/cdn\.jsdelivr\.net\/npm\/(vfunc(?:-class)?)@([\d.]+)\/([\w./-]+)"\s+integrity="([^"]+)"/g)];
      const classFiles = tags.filter((m) => m[1] === 'vfunc-class');
      assert.deepEqual(classFiles.map((m) => m[3]), ['css/vfunc-class.css', 'dist/vfunc-class.min.js', 'dist/vfunc-class-data.min.js', 'dist/vfunc-class-auth.min.js', 'dist/vfunc-class.locale.ko.js', 'dist/vfunc-class-thirdparty.min.js']);
      for (const m of tags) {
        assert.equal(m[2], m[1] === 'vfunc' ? VERSION : CLASS_VERSION, m[1] + ' version');
        const repo = m[1] === 'vfunc-class' ? 'layer3/' + m[3].replace(/^css\//, 'dist/')
          : m[3].startsWith('css/vfunc.tokens') ? 'layer1/' + m[3] : m[3].startsWith('css/') ? 'layer2/dist/' + m[3].slice(4)
            : (/vfunc-ui/.test(m[3]) ? 'layer2/' : 'layer1/') + m[3];
        assert.equal(m[4], 'sha384-' + createHash('sha384').update(readFileSync(ROOT + repo)).digest('base64'), repo);
      }
      assert.doesNotMatch(html, /src="layer3\/dist\//, 'no repository path left');
      assert.doesNotMatch(html, /게시 전|not published|not on npm|after publication/);
      assert.match(html, /npm i vfunc@[\d.]+ vfunc-class@[\d.]+/);
      assert.equal((html.match(/<iframe/g) || []).length, 0);
      assert.match(html, /data-src="\.\.\/layer3\/examples\/playground\/index\.html"/);
      assert.ok(existsSync(join(dir, 'layer3/examples/playground/index.html')) && existsSync(join(dir, 'layer3/dist/vfunc-class.meta.json')));
      assert.doesNotMatch(html, /\{(classes|app|classVersion|version)\}/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the AI prompts (D-061): cards name kit files that exist in both languages, the same checklist sizes, the shared texts have the same keys', () => {
  const expected = {
    vfunc: ['prompt-html-to-vfunc', 'prompt-spa-scaffold', 'prompt-add-feature', 'prompt-debug', 'prompt-migrate-from-react-vue', 'prompt-deploy-setup'],
    'vfunc-ui': ['prompt-html-to-components', 'prompt-integrate-third-party'],
    'vfunc-class': ['prompt-build-app', 'prompt-build-screen', 'prompt-port-screen']
  };
  const commons = config.languages.map((lang) => promptCommon(lang));
  assert.deepEqual(shape(commons[1], ''), shape(commons[0], ''), '_common has the same keys');
  for (const [slug, kits] of Object.entries(expected)) {
    const pages = config.languages.map((lang) => JSON.parse(read('site/products/' + slug + '/' + lang + '.json')).sections.find((s) => s.type === 'prompts'));
    assert.deepEqual(pages[0].cards.items.map((c) => c.kit), kits, slug);
    assert.deepEqual(pages[1].cards.items.map((c) => c.kit), kits, slug);
    assert.deepEqual(shape(pages[1].give, ''), shape(pages[0].give, ''), slug + ' give');
    for (let i = 0; i < kits.length; i++) {
      const [ko, en] = pages.map((p) => p.cards.items[i]);
      assert.equal(ko.check.length, en.check.length, slug + ' ' + kits[i] + ' checklist sizes');
      assert.ok(ko.check.length >= 3 && ko.check.length <= 6, kits[i]);
      assert.equal(ko.files.length, en.files.length, kits[i] + ' files');
      for (const key of ['when', 'mistake', 'follow', 'title']) assert.ok(ko[key].length > (key === 'title' ? 2 : 5) && en[key].length > (key === 'title' ? 2 : 5), kits[i] + ' ' + key);
      for (const lang of config.languages) assert.ok(kitPrompt(lang, kits[i]).body.length > 200, lang + ' ' + kits[i]);
    }
    assert.equal(Boolean(pages[0].compare), slug === 'vfunc', 'the request comparison is on the vfunc page only');
    assert.equal(Boolean(pages[1].compare), slug === 'vfunc');
  }
  // the two layer 3 prompts are new in both languages and the kit says so for the package
  for (const lang of ['en', 'ko']) for (const name of ['prompt-build-screen', 'prompt-port-screen']) assert.ok(existsSync(ROOT + 'layer3/ai/' + lang + '/' + name + '.md'));
});

test('the built pages: the prompt text is the kit file body, the reference answers are their sources, the numbers are filled', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    buildSite(dir);
    for (const lang of config.languages) {
      const common = promptCommon(lang);
      const ai = readFileSync(join(dir, lang, 'ai.html'), 'utf8');
      for (const slug of ['vfunc', 'vfunc-ui', 'vfunc-class']) {
        const html = readFileSync(join(dir, lang, slug + '.html'), 'utf8');
        const section = JSON.parse(read('site/products/' + slug + '/' + lang + '.json')).sections.find((s) => s.type === 'prompts');
        for (const card of section.cards.items) {
          const body = esc(kitPrompt(lang, card.kit).body);
          assert.ok(html.indexOf('<pre data-lang="md"><code>' + body + '</code></pre>') >= 0, slug + ' ' + card.kit + ' is the kit body');
          assert.ok(ai.indexOf('<pre data-lang="md"><code>' + body + '</code></pre>') >= 0, 'the ai page has ' + card.kit + ' too');
          assert.ok(existsSync(join(dir, 'ai', lang, card.kit + '.md')), 'the kit file is served: ' + card.kit);
        }
        for (const file of section.give.files.filter((f) => !f.local)) assert.ok(existsSync(join(dir, file.path)), 'served: ' + file.path);
        assert.match(html, /<code data-site-text>/);
        assert.doesNotMatch(html, /\{(evalTasks|evalRuns)\}/);
        assert.match(html, /Claude/);
        assert.ok(html.indexOf(esc(common.after.server.replace(/\*\*/g, ''))) >= 0 || html.indexOf(common.after.server.slice(0, 12)) >= 0);
      }
      // the reference answers of the request comparison are their sources, and are not called AI output
      const compare = JSON.parse(read('site/products/vfunc/' + lang + '.json')).sections.find((s) => s.type === 'prompts').compare;
      const vfunc = readFileSync(join(dir, lang, 'vfunc.html'), 'utf8');
      for (const tab of compare.tabs) {
        const code = typeof tab.source.compare === 'number' ? docCode(lang, 'compare', tab.source.compare) : read(tab.source.file.replace('{lang}', lang)).replace(/^\/\/ SPDX[^\n]*\n/, '').trim();
        assert.ok(vfunc.indexOf('<pre data-lang="js"><code>' + esc(code) + '</code></pre>') >= 0, tab.label + ' reference answer is its source');
        assert.ok(vfunc.indexOf(code.split('\n').filter((l) => l.trim()).length + ' ' + compare.labels.lines + ' · ' + Buffer.byteLength(code) + ' ' + compare.labels.bytes) >= 0, tab.label + ' counts');
      }
      assert.ok(vfunc.indexOf(compare.labels.answer) >= 0);
      // the docs page has the blocks and the full list at the end
      assert.doesNotMatch(ai, /\{\{ai-/);
      assert.ok(ai.indexOf('prompt-build-screen.md') >= 0 && ai.indexOf('prompt-port-screen.md') >= 0);
      assert.ok(ai.lastIndexOf('<details class="prompt">') > ai.indexOf(compare.labels.answer), 'the full list is at the end');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the built vfunc-ui page: the gallery waits for its button, the numbers and versions are filled, the install SRI is the files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    buildSite(dir);
    const pkg = JSON.parse(read('package.json'));
    const dots = pkg.version.replace(/\./g, '\\.');
    for (const lang of config.languages) {
      const html = readFileSync(join(dir, lang, 'vfunc-ui.html'), 'utf8');
      assert.equal((html.match(/<iframe/g) || []).length, 0);
      assert.match(html, /data-action="embed-show"/);
      assert.match(html, /class="showcase__frame embed__frame" data-src="\.\.\/layer2\/examples\/gallery\/index\.html"[^>]* hidden>/);
      assert.equal((html.match(/role="tab"/g) || []).length, 3);
      assert.doesNotMatch(html, /\{(v_|l_|tier|uiData|components|ui)\w*\}/, 'every number is filled');
      assert.match(html, />36\.\d+\.\d+</, 'the AG Grid version comes from third-party.json');
      assert.ok(html.indexOf('scope="colgroup"') >= 0 && html.indexOf('<code>vsField</code>') >= 0, 'the component table of the components page');
      for (const file of ['dist/vfunc.min.js', 'dist/vfunc-ui.min.js', 'dist/vfunc-ui-data.min.js', 'css/vfunc-ui.css', 'css/vfunc.tokens.css']) {
        assert.match(html, new RegExp('vfunc@' + dots + '/' + file.replace('.', '\\.') + '&quot;\\n\\s+integrity=&quot;sha384-'), file);
      }
      assert.match(html, /import &#39;vfunc\/ui&#39;;/);
      assert.match(html, /frame-src &#39;self&#39;|frame-src 'self'/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the built vfunc page: tabs, placeholders instead of iframes, the install snippets with the version and SRI', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vf-site-unit-'));
  try {
    buildSite(dir);
    const pkg = JSON.parse(read('package.json'));
    const dots = pkg.version.replace(/\./g, '\\.');
    for (const lang of config.languages) {
      const html = readFileSync(join(dir, lang, 'vfunc.html'), 'utf8');
      assert.equal((html.match(/role="tab"/g) || []).length, 8, 'five tabs of the showcase and three of the request comparison');
      assert.equal((html.match(/role="tabpanel"/g) || []).length, 8);
      assert.equal((html.match(/<iframe/g) || []).length, 0, 'iframes are made by site.js');
      assert.equal((html.match(/class="showcase__frame" data-src="\.\.\/layer1\/examples\//g) || []).length, 5);
      assert.match(html, /id="ai"/);
      assert.match(html, new RegExp('vfunc@' + dots + '/dist/vfunc\\.min\\.js'));
      assert.match(html, /integrity=&quot;sha384-[A-Za-z0-9+/]{64}&quot;/);
      assert.match(html, new RegExp('href="\\.\\./downloads/vfunc-starter-' + dots + '\\.zip"'));
      assert.ok(existsSync(join(dir, 'downloads', 'vfunc-starter-' + pkg.version + '.zip')));
      assert.ok(existsSync(join(dir, 'layer1/examples/05-composition/index.html')));
      assert.doesNotMatch(html, /\{(line\w+|engine|version)\}/, 'every number is filled');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('404.html gets a <base> at the site root, because Pages shows it at the missing address (SITE_BASE_PATH)', () => {
  assert.equal(siteBase(undefined), '/');
  assert.equal(siteBase(''), '/');
  assert.equal(siteBase('/vfunc'), '/vfunc/');
  assert.equal(siteBase('/vfunc/'), '/vfunc/');
  assert.equal(siteBase('docs/v1'), '/docs/v1/');
  // Leading slashes are dropped, so "//host" stays a path of this site, never another origin.
  assert.equal(siteBase('//evil.example'), '/evil.example/');
  for (const bad of ['https://evil.example', '/a b', '/"x', '/a/../b?']) assert.throws(() => siteBase(bad), /SITE_BASE_PATH/, bad);
  const out = mkdtempSync(join(tmpdir(), 'vf-site-404-'));
  const before = process.env.SITE_BASE_PATH;
  try {
    process.env.SITE_BASE_PATH = '/vfunc';
    buildSite(out);
    const html = readFileSync(join(out, '404.html'), 'utf8');
    assert.match(html, /<base href="\/vfunc\/">/);
    // Everything else of the page stays relative, so the <base> decides where it comes from.
    assert.doesNotMatch(html, /(src|href)="\/(?!vfunc\/)/);
  } finally {
    if (before === undefined) delete process.env.SITE_BASE_PATH; else process.env.SITE_BASE_PATH = before;
    rmSync(out, { recursive: true, force: true });
  }
});

test('the collected example test reports (site/data/example-runs) are valid, newest first, with no personal data, and both history pages show them', () => {
  const runs = exampleRuns();
  assert.ok(runs.length >= 1);
  const dates = runs.map((r) => r.run.startedAt);
  assert.deepEqual(dates, [...dates].sort().reverse(), 'newest first');
  for (const r of runs) {
    const text = read('site/data/example-runs/' + r.id + '.json');
    assert.doesNotMatch(text, /[A-Za-z]:\\\\|\/Users\/|\/home\/|@[\w.-]+\.\w{2,}/, r.id + ': no local paths or e-mail addresses');
    assert.match(r.id, /^\d{8}_[a-z0-9.-]+_[a-z0-9.-]+_[a-z0-9.-]+_[a-z0-9.-]+_vfunc-[\d.]+(_r\d+)?$/, r.id + ': the report ID rule of the prompt');
    assert.equal(new Set(r.results.map((x) => x.example)).size, r.results.length, r.id + ': one row per example');
  }
  for (const lang of ['ko', 'en']) assert.ok(read('site/content/' + lang + '/eval-history.md').includes('{{example-runs}}'), lang);
});

test('the prompt that tests every example has the versions, every example, the CDN tags and the required run information', () => {
  const prompts = ['ko', 'en'].map((lang) => testPrompt(lang, VERSION));
  const folders = ['layer1', 'layer2', 'layer3'].flatMap((l) => readdirSync(ROOT + l + '/examples').filter((n) => existsSync(ROOT + l + '/examples/' + n + '/README.md')).map((n) => l + '/examples/' + n));
  for (const text of prompts) {
    assert.doesNotMatch(text, /@[A-Z_]{3,}@/, 'no placeholder is left');
    assert.ok(text.includes(String(folders.length)), 'the number of examples in the text');
    for (const folder of folders) assert.ok(text.includes('/v' + VERSION + '/' + folder + '/README.md'), folder);
    for (const lib of ['bootstrap@', '@tailwindcss/browser@', 'chart.js@', 'tabulator-tables@', 'leaflet@']) assert.ok(text.includes('cdn.jsdelivr.net/npm/' + lib), lib);
    // the report format: valid JSON with the required run information, and a fixed outline for the Markdown file
    const report = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(text)[1]);
    assert.equal(report.format, 'vfunc-examples-report/1');
    assert.deepEqual(Object.keys(report.llm).concat(Object.keys(report.agent)), ['name', 'version', 'reasoningEffort', 'hosting', 'runtime', 'name', 'version', 'provider']);
    assert.deepEqual(Object.keys(report.environment).slice(0, 2), ['os', 'hardware']);
    // the AI fills in what it can find out, says where, and asks once
    const runInfo = text.slice(text.indexOf('\n## 1. '), text.indexOf('\n## 2. '));
    assert.equal((runInfo.match(/^\| [^|]+ \| \| \|$/gm) || []).length, 11, 'eleven items, each with a value and a source column');
    assert.match(runInfo, /--version/);
    assert.match(text, /UTF-8/, 'the encoding of the files is stated');
    assert.match(text, /Get-Content -Encoding UTF8/);
    assert.deepEqual(report.target, { vfunc: VERSION, vfuncClass: CLASS_VERSION });
    assert.deepEqual(Object.keys(report.results[0]), ['example', 'rules', 'chromium', 'firefox', 'webkit', 'note']);
    for (const key of ['severity', 'area', 'state', 'browsers', 'code', 'alsoIn']) assert.ok(key in report.issues[0], key);
    const outline = [...text.matchAll(/```text\n([\s\S]*?)\n```/g)].map((m) => m[1]).find((block) => block.startsWith('# '));
    assert.equal((outline.match(/^## \d\. /gm) || []).length, 8);
    assert.equal(report.id, '');
    assert.equal(report.run.scope, 'all');
    assert.match(text, /`vfunc\.js`/, 'the test uses the development file: the minified one has no warnings');
    const example = /\d{8}_[a-z0-9.-]+_[a-z0-9.-]+_[a-z0-9.-]+_[a-z0-9.-]+_vfunc-[\d.]+/.exec(text);
    assert.ok(example && example[0].endsWith('_vfunc-' + VERSION), 'an example of a report ID that keeps its own rule');
    assert.doesNotMatch(text, /run-info\.json|issues\.md|final-report\.md|\breport\.json/);
    // links into this repository point to files that exist
    for (const m of text.matchAll(/raw\.githubusercontent\.com\/vidkid-indy\/vfunc\/v[\d.]+\/([\w./-]+)/g)) assert.ok(existsSync(ROOT + m[1]), m[1]);
    for (const m of text.matchAll(/github\.io\/vfunc\/(ko|en)\/([\w-]+)\.html/g)) assert.ok(config.pages.some((p) => p.slug === m[2]), m[2]);
  }
  const shape = (text) => text.split('\n').filter((l) => /^## |^\| /.test(l)).length;
  assert.equal(shape(prompts[0]), shape(prompts[1]), 'both languages have the same sections and table rows');
});
