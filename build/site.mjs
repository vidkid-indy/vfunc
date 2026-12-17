// SPDX-License-Identifier: Apache-2.0
//
// The website (D-020): static pages from site/content/{ko,en}/*.md, with vfunc "islands" for the
// parts that need behaviour (theme, copy buttons, navigation, search, the landing demo). No build
// step for users; this is our deploy step for GitHub Pages.
//
//   node build/site.mjs              → build/out/site/
//   node build/site.mjs --out <dir>  → another folder (tests)
//
// The install snippet takes the version from package.json and the SRI hashes from layer1/dist,
// which equal the published CDN files once that version is on npm (checked after each publish).

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdown, esc, inline, slug } from './markdown.mjs';
import { zipFolder } from './zip.mjs';
import { classList } from './classes.mjs';
import { classInstallTags } from './llms.mjs';
import { VERSION, CLASS_VERSION } from './versions.mjs';
import { manualTotal } from '../layer1/ai/eval/tools/report.mjs';
import { VARIANTS as BENCH_VARIANTS, environmentLine, summaryRows } from '../layer1/bench/report.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');

const read = (path) => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');
const json = (path) => JSON.parse(read(path));

function sri(path) {
  return 'sha384-' + createHash('sha384').update(readFileSync(join(ROOT, path))).digest('base64');
}

function copyDir(from, to, skip) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (skip && skip(name, join(from, name))) continue;
    const source = join(from, name);
    if (statSync(source).isDirectory()) copyDir(source, join(to, name), skip);
    else copyFileSync(source, join(to, name));
  }
}

// ---- generated blocks ---------------------------------------------------------------------------

/** The install snippets of layer 1: the CDN tags (exact version, SRI, crossorigin) and the npm lines → { cdn, npm }. */
export function installSnippets(lang, version) {
  const cdn = 'https://cdn.jsdelivr.net/npm/vfunc@' + version + '/dist/';
  const html = [
    '<!-- ' + (lang === 'ko' ? '운영: 정확한 버전 + SRI' : 'Production: exact version + SRI') + ' -->',
    '<script src="' + cdn + 'vfunc.min.js"',
    '        integrity="' + sri('layer1/dist/vfunc.min.js') + '"',
    '        crossorigin="anonymous"></script>',
    '',
    '<!-- IE11 / Edge IE mode -->',
    '<script nomodule src="' + cdn + 'vfunc.legacy.min.js"',
    '        integrity="' + sri('layer1/dist/vfunc.legacy.min.js') + '"',
    '        crossorigin="anonymous"></script>'
  ].join('\n');
  return { cdn: html, npm: 'npm i vfunc@' + version + '\n\nimport vf from \'vfunc\';' };
}

/**
 * The install snippets of layer 2 (vfunc-ui is in the vfunc package): the tokens, the component CSS and the two
 * scripts with exact version, SRI and crossorigin; the optional data file; npm → { cdn, data, npm }.
 */
export function installSnippetsUi(lang, version) {
  const base = 'https://cdn.jsdelivr.net/npm/vfunc@' + version + '/';
  const link = (path, file) => '<link rel="stylesheet" href="' + base + path + '"\n      integrity="' + sri(file) + '" crossorigin="anonymous">';
  const script = (path, file) => '<script src="' + base + path + '"\n        integrity="' + sri(file) + '" crossorigin="anonymous"></script>';
  return {
    cdn: [
      '<!-- ' + (lang === 'ko' ? '운영: 정확한 버전 + SRI. vfunc-ui는 vfunc 패키지에 들어 있습니다' : 'Production: exact version + SRI. vfunc-ui is in the vfunc package') + ' -->',
      link('css/vfunc.tokens.css', 'layer1/css/vfunc.tokens.css'),
      link('css/vfunc-ui.css', 'layer2/dist/vfunc-ui.css'),
      script('dist/vfunc.min.js', 'layer1/dist/vfunc.min.js'),
      script('dist/vfunc-ui.min.js', 'layer2/dist/vfunc-ui.min.js')
    ].join('\n'),
    data: '<!-- ' + (lang === 'ko' ? '그리드, 차트, 트리, 전송 목록이 필요한 페이지에서만' : 'Only on a page that needs the grid, charts, tree or transfer list') + ' -->\n' +
      script('dist/vfunc-ui-data.min.js', 'layer2/dist/vfunc-ui-data.min.js'),
    npm: 'npm i vfunc@' + version + '\n\nimport vf from \'vfunc\';\nimport \'vfunc/ui\';\n' +
      '// ' + (lang === 'ko' ? '그리드, 차트, 트리, 전송 목록' : 'grid, charts, tree, transfer list') + '\nimport \'vfunc/ui/data\';'
  };
}

/**
 * The install snippets of layer 3: the CDN tags of both packages in their load order (vfunc, then vfunc-class, each
 * with its exact version, SRI and crossorigin; D-055) and the npm lines → { cdn, npm }.
 */
export function installSnippetsClass(lang, version) {
  const ko = lang === 'ko';
  const vfunc = 'https://cdn.jsdelivr.net/npm/vfunc@' + version + '/';
  const cls = 'https://cdn.jsdelivr.net/npm/vfunc-class@' + CLASS_VERSION + '/';
  const link = (base, path, file) => '<link rel="stylesheet" href="' + base + path + '"\n      integrity="' + sri(file) + '" crossorigin="anonymous">';
  const script = (base, path, file) => '<script src="' + base + path + '"\n        integrity="' + sri(file) + '" crossorigin="anonymous"></script>';
  return {
    cdn: [
      '<!-- ' + (ko ? '운영: 정확한 버전 + SRI. 순서: vfunc, vfunc-ui, 그다음 vfunc-class(버전이 따로입니다)' : 'Production: exact versions + SRI. Order: vfunc, vfunc-ui, then vfunc-class (its own version)') + ' -->',
      link(vfunc, 'css/vfunc.tokens.css', 'layer1/css/vfunc.tokens.css'),
      link(vfunc, 'css/vfunc-ui.css', 'layer2/dist/vfunc-ui.css'),
      link(cls, 'css/vfunc-class.css', 'layer3/dist/vfunc-class.css'),
      '',
      script(vfunc, 'dist/vfunc.min.js', 'layer1/dist/vfunc.min.js'),
      script(vfunc, 'dist/vfunc-ui.min.js', 'layer2/dist/vfunc-ui.min.js'),
      script(cls, 'dist/vfunc-class.min.js', 'layer3/dist/vfunc-class.min.js'),
      '',
      '<!-- ' + (ko ? '선택: 그리드·차트·트리와 그 폼(데이터 파일은 둘 다)' : 'Optional: grid, charts, tree and their forms (both data files)') + ' -->',
      script(vfunc, 'dist/vfunc-ui-data.min.js', 'layer2/dist/vfunc-ui-data.min.js'),
      script(cls, 'dist/vfunc-class-data.min.js', 'layer3/dist/vfunc-class-data.min.js'),
      '<!-- ' + (ko ? '선택: 로그인 화면, 한국어 문구' : 'Optional: the sign-in screen, the Korean texts') + ' -->',
      script(cls, 'dist/vfunc-class-auth.min.js', 'layer3/dist/vfunc-class-auth.min.js'),
      script(cls, 'dist/vfunc-class.locale.ko.js', 'layer3/dist/vfunc-class.locale.ko.js'),
      '<!-- ' + (ko ? '선택: 서드파티 래퍼(VGridAg 등)는 벤더 라이브러리와 그 layer2 어댑터 뒤에' : 'Optional: the third-party wrappers (VGridAg and others) go after the vendor library and its layer 2 adapter') + ' -->',
      script(cls, 'dist/vfunc-class-thirdparty.min.js', 'layer3/dist/vfunc-class-thirdparty.min.js')
    ].join('\n'),
    npm: [
      'npm i vfunc@' + version + ' vfunc-class@' + CLASS_VERSION,
      '',
      "import vf from 'vfunc';",
      "import 'vfunc/ui';",
      "import 'vfunc-class';",
      "import 'vfunc/ui/data';          // " + (ko ? '그리드·차트·트리' : 'grid, charts, tree'),
      "import 'vfunc-class/data';",
      "import 'vfunc-class/auth';       // " + (ko ? '로그인 화면' : 'the sign-in screen'),
      "import 'vfunc-class/locale/ko';  // " + (ko ? '한국어 문구' : 'Korean texts')
    ].join('\n')
  };
}

function installBlock(lang, version, t) {
  const snippets = installSnippets(lang, version);
  const code = (text, language) => '<div class="code" data-copy-root><button class="code__copy" type="button" data-action="copy">' +
    esc(t.copy) + '</button><pre data-lang="' + language + '"><code>' + esc(text) + '</code></pre></div>';
  return code(snippets.cdn, 'html') + '\n' + code(snippets.npm, 'js');
}

/** {{class-install}}: layer 3 from the CDN, two packages with their own versions (D-055). */
function classInstallBlock(lang, t) {
  const html = '<!-- ' + (lang === 'ko' ? '운영: 정확한 버전 + SRI. vfunc와 vfunc-class은 버전이 따로입니다' : 'Production: exact versions + SRI. vfunc and vfunc-class have their own versions') + ' -->\n' + classInstallTags();
  const code = (text, language) => '<div class="code" data-copy-root><button class="code__copy" type="button" data-action="copy">' +
    esc(t.copy) + '</button><pre data-lang="' + language + '"><code>' + esc(text) + '</code></pre></div>';
  return code(html, 'html') + '\n' + code('npm i vfunc@' + VERSION + ' vfunc-class@' + CLASS_VERSION, 'bash');
}

/**
 * The tutorial's step files (site/tutorial/<lang>/NN-name/) as code blocks {{tutorial-NN-html|js|css}}.
 * The step pages load the site's own copies of the vfunc files; the code the reader copies loads
 * the same files from the CDN with SRI, so the page shows exactly the code the tests run.
 */
export function tutorialBlocks(lang, version, t) {
  const dir = join(SITE, 'tutorial', lang);
  const blocks = {};
  if (!existsSync(dir)) return blocks;
  const cdn = 'https://cdn.jsdelivr.net/npm/vfunc@' + version + '/';
  // Repository path → path in the npm package (both are the same bytes, so the SRI matches).
  const packaged = (path) => path.replace(/^layer1\/dist\//, 'dist/').replace(/^layer1\/css\//, 'css/')
    .replace(/^layer2\/dist\/(.+\.css)$/, 'css/$1').replace(/^layer2\/dist\//, 'dist/');
  const code = (text, language) => '<div class="code" data-copy-root><button class="code__copy" type="button" data-action="copy">' +
    esc(t.copy) + '</button><pre data-lang="' + language + '"><code>' + esc(text) + '</code></pre></div>';
  for (const step of readdirSync(dir).filter((name) => /^\d\d-/.test(name)).sort()) {
    const number = step.slice(0, 2);
    const file = (name) => join(dir, step, name);
    const text = (name) => readFileSync(file(name), 'utf8').replace(/\r\n/g, '\n');
    // min: the production build of each script where there is one (…-html-min).
    const page = (min) => text('index.html')
      .replace(/script-src 'self'/, "script-src 'self' https://cdn.jsdelivr.net")
      .replace(/style-src 'self'/, "style-src 'self' https://cdn.jsdelivr.net")
      .replace(/(href|src)="\.\.\/\.\.\/\.\.\/(layer[12]\/(?:dist|css)\/[\w.-]+)"/g, (all, attr, path) => {
        const minified = path.replace(/\.js$/, '.min.js');
        const chosen = min && /\.js$/.test(path) && existsSync(join(ROOT, minified)) ? minified : path;
        return attr + '="' + cdn + packaged(chosen) + '"\n        integrity="' + sri(chosen) + '" crossorigin="anonymous"';
      });
    if (existsSync(file('index.html'))) {
      const html = page(false);
      if (html.indexOf('../../../') >= 0) throw new Error('site: tutorial ' + lang + '/' + step + ' loads a file that is not in the package');
      blocks['tutorial-' + number + '-html'] = code(html, 'html');
      blocks['tutorial-' + number + '-html-min'] = code(page(true), 'html');
    }
    if (existsSync(file('app.js'))) blocks['tutorial-' + number + '-js'] = code(text('app.js'), 'js');
    if (existsSync(file('style.css'))) blocks['tutorial-' + number + '-css'] = code(text('style.css'), 'css');
  }
  return blocks;
}

/** The examples of layer 1 (numbered folders) and layer 2 (every folder with a README), one table each. */
/** The examples of each layer, in the order of the page: [{ base, names }]. */
function exampleFolders() {
  return [1, 2, 3].map((layer) => {
    const base = 'layer' + layer + '/examples';
    const dir = join(ROOT, base);
    return { base: base, names: !existsSync(dir) ? [] : readdirSync(dir).filter((name) => (layer === 1 ? /^\d\d-/.test(name) : existsSync(join(dir, name, 'README.md')))).sort() };
  });
}

/** The public address of the site, for texts that are read outside it (a prompt pasted into an AI tool). */
const SITE_URL = 'https://vidkid-indy.github.io/vfunc';

/**
 * The prompt that tests every example at once (site/prompts/test-examples.<lang>.md), with the versions, the
 * list of examples and the CDN tags of their pages filled in, so that they never drift from the repository.
 */
export function testPrompt(lang, version) {
  const repo = 'https://raw.githubusercontent.com/vidkid-indy/vfunc/v' + version;
  const folders = exampleFolders();
  const list = folders.map(({ base, names }) => '**' + base.split('/')[0] + ' (' + names.length + ')**\n\n' +
    names.map((name) => '- `' + name + '`: ' + repo + '/' + base + '/' + name + '/README.md').join('\n')).join('\n\n');
  const tags = [];
  for (const { base, names } of folders) {
    for (const name of names) {
      const page = join(ROOT, base, name, 'index.html');
      if (!existsSync(page)) continue;
      for (const tag of readFileSync(page, 'utf8').match(/<link\b[^>]*href="https:\/\/[^>]*>|<script\b[^>]*src="https:\/\/[^>]*><\/script>/g) || []) {
        const line = tag.replace(/\s+/g, ' ');
        if (!/integrity="sha384-/.test(line)) throw new Error('site: ' + base + '/' + name + ' loads a CDN file without SRI');
        if (tags.indexOf(line) < 0) tags.push(line);
      }
    }
  }
  return read('site/prompts/test-examples.' + lang + '.md').replace(/\r\n/g, '\n')
    .replace(/@EXAMPLES@/g, () => list).replace(/@CDN_TAGS@/g, () => tags.join('\n'))
    .replace(/@SITE@/g, SITE_URL).replace(/@REPO@/g, repo)
    .replace(/@CLASS_VERSION@/g, CLASS_VERSION).replace(/@VERSION@/g, version);
}

/** {{examples-test}}: that prompt with a copy button, and a link to the file an AI tool can open by itself. */
function testPromptBlock(lang, version, t) {
  return '<div class="prompt"><p><a href="../ai/' + lang + '/prompt-test-examples.md">' + (lang === 'ko' ? '프롬프트 파일 열기' : 'Open the prompt file') + '</a> <span class="muted">prompt-test-examples.md</span></p>' +
    '<div class="code" data-copy-root><button class="code__copy" type="button" data-action="copy">' + esc(t.copy) +
    '</button><pre data-lang="md"><code>' + esc(testPrompt(lang, version).trim()) + '</code></pre></div></div>';
}

function examplesBlock(lang) {
  const table = (base, names) => {
    const dir = join(ROOT, base);
    const rows = names.map((name) => {
      const readme = existsSync(join(dir, name, 'README.md')) ? readFileSync(join(dir, name, 'README.md'), 'utf8').replace(/\r\n/g, '\n') : '';
      // The lead is the first real paragraph after the title: skip headings, lists, tables, code fences
      // and installation snippets (Production / With npm / import / <script / npm i), which are not descriptions.
      let inFence = false;
      let lead = '';
      for (const line of readme.split('\n').slice(1)) {
        const trimmed = line.trim();
        if (/^```/.test(trimmed)) { inFence = !inFence; continue; }
        if (inFence || !trimmed || /^[#|`>-]/.test(trimmed)) continue;
        if (/^(Production|With npm|import |<script|npm i\b)/.test(trimmed)) continue;
        lead = trimmed;
        break;
      }
      if (!lead) throw new Error('site: ' + base + '/' + name + '/README.md has no description paragraph for the examples table');
      const parts = lead.split(' / ');
      const text = lang === 'ko' && parts.length > 1 ? parts.slice(1).join(' / ') : parts[0];
      if (!text) throw new Error('site: empty description for ' + base + '/' + name);
      return '<tr><td><a href="../' + base + '/' + esc(name) + '/">' + esc(name) + '</a></td><td>' +
        esc(text.replace(/[`*]/g, '')) + '</td><td><a href="https://github.com/vidkid-indy/vfunc/tree/main/' + base + '/' +
        esc(name) + '" rel="noopener">source</a></td></tr>';
    });
    return '<div class="table"><table><thead><tr><th>' + esc(base) + '</th><th>' + (lang === 'ko' ? '보여 주는 것' : 'What it shows') +
      '</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  };
  return exampleFolders().filter((x) => x.names.length).map((x) => table(x.base, x.names)).join('\n');
}

function promptsBlock(lang, t) {
  // Layer 1's kit, then layer 2's (published in the same /ai/<lang>/ folder). The generated
  // component list is a reference, linked from the components page instead.
  const files = [];
  for (const base of [join(ROOT, 'layer1/ai', lang), join(ROOT, 'layer2/ai', lang), join(ROOT, 'layer3/ai', lang)]) {
    (function walk(dir) {
      for (const name of readdirSync(dir).sort()) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name !== 'components.md' && name !== 'classes.md') files.push({ base: base, file: relative(base, full).split('\\').join('/') });
      }
    })(base);
  }
  return files.map(({ base, file }) => {
    const text = readFileSync(join(base, file), 'utf8').replace(/\r\n/g, '\n');
    const heading = (/^# (.+)$/m.exec(text) || [])[1] || file;
    const cut = text.indexOf('\n---\n');
    const body = cut >= 0 ? text.slice(cut + 5).trim() : text.trim();
    return '<details class="prompt"><summary><strong>' + esc(heading.replace(/`/g, '')) + '</strong> <span class="muted">' +
      esc(file) + '</span></summary><p><a href="../ai/' + lang + '/' + esc(file) + '">' + esc(t.file) + '</a></p>' +
      '<div class="code" data-copy-root><button class="code__copy" type="button" data-action="copy">' + esc(t.copy) +
      '</button><pre data-lang="md"><code>' + esc(body) + '</code></pre></div></details>';
  }).join('\n');
}

function licensesBlock(lang) {
  const data = json('site/data/licenses.json');
  const head = lang === 'ko' ? ['이름', '버전', '라이선스', '저작권', '쓰임', '번들'] : ['Name', 'Version', 'License', 'Copyright', 'Used in', 'Bundled'];
  const rows = data.entries.map((e) => '<tr><td><a href="' + esc(e.url) + '" rel="noopener">' + esc(e.name) + '</a></td><td>' +
    esc(e.version) + '</td><td>' + esc(e.license) + '</td><td>' + esc(e.copyright) + '</td><td>' + esc(e.usedIn.join(', ')) +
    '</td><td>' + (e.bundled ? (lang === 'ko' ? '예' : 'yes') : (lang === 'ko' ? '아니요' : 'no')) + '</td></tr>');
  return '<div class="table"><table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.join('') + '</tbody></table></div>';
}

/** Results of the LLM evaluation set (layer1/ai/eval/results/<run>/, D-024), newest first. */
function evalBlock(lang) {
  const dir = join(ROOT, 'layer1/ai/eval/results');
  const runs = existsSync(dir) ? readdirSync(dir).filter((name) => existsSync(join(dir, name, 'results.json'))).sort().reverse() : [];
  if (!runs.length) return '<p class="muted">' + (lang === 'ko' ? '아직 공개한 결과가 없습니다.' : 'No results published yet.') + '</p>';
  const head = lang === 'ko'
    ? ['모델', '실행 방식', '날짜', '킷 버전', '언어', '통과한 과제', '통과한 검사', '수동 점수', '추가 질문', '']
    : ['Model', 'How it ran', 'Date', 'Kit version', 'Language', 'Tasks passed', 'Checks passed', 'Manual score', 'Follow-ups', ''];
  const rows = runs.map((name) => {
    const results = json('layer1/ai/eval/results/' + name + '/results.json');
    const run = json('layer1/ai/eval/results/' + name + '/run.json');
    const followUps = Object.keys(run.tasks || {}).reduce((n, k) => n + (run.tasks[k].followUps || 0), 0);
    const manual = manualTotal(run);
    const s = results.summary;
    return '<tr><td>' + esc(run.model + (run.modelVersion ? ' (' + run.modelVersion + ')' : '')) + '</td><td>' + esc(run.service) +
      '</td><td>' + esc(run.date) + '</td><td>' + esc(run.kit) + '</td><td>' + esc(run.lang) + '</td><td>' + s.tasksPassed + ' / ' + s.tasks +
      '</td><td>' + s.checksPassed + ' / ' + s.checks + '</td><td>' + (manual ? manual.points + ' / ' + manual.max : '—') +
      '</td><td>' + followUps + '</td><td><a href="https://github.com/vidkid-indy/vfunc/blob/main/layer1/ai/eval/results/' +
      esc(name) + '/results.md" rel="noopener">' + (lang === 'ko' ? '자세히' : 'details') + '</a></td></tr>';
  });
  return '<div class="table"><table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.join('') + '</tbody></table></div>';
}

const RUN_VALUES = ['pass', 'fail', 'skipped', 'not-run'];
const RUN_CHECKS = ['rules', 'chromium', 'firefox', 'webkit'];
const RUN_SEVERITIES = ['major', 'minor', 'info'];

/**
 * The reports of the prompt that tests every example (site/data/example-runs/<id>.json, format
 * vfunc-examples-report/1), newest first. Checked here so that a wrong report fails the build.
 */
export function exampleRuns() {
  const dir = join(ROOT, 'site/data/example-runs');
  const files = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.json')).sort() : [];
  const runs = files.map((name) => {
    const r = json('site/data/example-runs/' + name);
    const fail = (why) => { throw new Error('site: site/data/example-runs/' + name + ': ' + why); };
    if (r.format !== 'vfunc-examples-report/1') fail('format is not vfunc-examples-report/1');
    if (r.id + '.json' !== name) fail('the id is not the file name');
    for (const key of ['llm', 'agent', 'target', 'environment', 'run']) if (!r[key] || typeof r[key] !== 'object') fail('no ' + key);
    if (!['all', 'partial'].includes(r.run.scope)) fail('run.scope is not "all" or "partial"');
    if (!Array.isArray(r.results) || !r.results.length) fail('no results');
    for (const row of r.results) for (const check of RUN_CHECKS) if (!RUN_VALUES.includes(row[check])) fail(row.example + ': ' + check + ' is "' + row[check] + '"');
    for (const issue of r.issues || []) if (!RUN_SEVERITIES.includes(issue.severity)) fail(issue.id + ': severity "' + issue.severity + '"');
    return r;
  });
  return runs.sort((a, b) => String(b.run.startedAt).localeCompare(String(a.run.startedAt)));
}

/** {{example-runs}}: every report of that prompt, with filters (site.js) over three tables: runs, examples, issues. */
function exampleRunsBlock(lang) {
  const ko = lang === 'ko';
  const runs = exampleRuns();
  if (!runs.length) return '<p class="muted">' + (ko ? '아직 모은 결과가 없습니다.' : 'No results collected yet.') + '</p>';
  const severity = ko ? { major: '주요', minor: '작음', info: '참고' } : { major: 'major', minor: 'minor', info: 'info' };
  const value = ko ? { pass: '통과', fail: '실패', skipped: '제외', 'not-run': '실행 못 함' } : { pass: 'pass', fail: 'fail', skipped: 'skipped', 'not-run': 'not run' };
  const checkName = { rules: ko ? '규칙' : 'Rules', chromium: 'Chromium', firefox: 'Firefox', webkit: 'WebKit' };
  const unknown = (v) => !v || v === 'unconfirmed';
  const hosting = (r) => (r.llm.hosting === 'local' ? (ko ? '로컬' : 'local') : r.llm.hosting === 'cloud' ? (ko ? '클라우드' : 'cloud') : (ko ? '미확인' : 'unconfirmed'));
  const fields = {
    llm: (r) => r.llm.name,
    agent: (r) => r.agent.name,
    effort: (r) => r.llm.reasoningEffort || 'unconfirmed',
    vfunc: (r) => r.target.vfunc,
    hosting,
    scope: (r) => (r.run.scope === 'all' ? (ko ? '전체' : 'all') : (ko ? '일부' : 'partial'))
  };
  const labels = ko
    ? { llm: 'LLM', agent: '에이전트', effort: '추론 강도', vfunc: 'vfunc 버전', hosting: '실행 위치', scope: '범위', severity: '문제 심각도', all: '전체' }
    : { llm: 'LLM', agent: 'Agent', effort: 'Reasoning effort', vfunc: 'vfunc version', hosting: 'Where it runs', scope: 'Scope', severity: 'Issue severity', all: 'All' };
  const attrs = (r) => ' data-run="' + esc(r.id) + '"' + Object.keys(fields).map((k) => ' data-' + k + '="' + esc(fields[k](r)) + '"').join('');
  const select = (name, values) => '<label class="runs__field">' + esc(labels[name]) + '<select name="' + name + '" data-action="filter"><option value="">' +
    esc(labels.all) + '</option>' + values.map((v) => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('') + '</select></label>';
  const distinct = (fn) => [...new Set(runs.map(fn))].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
  const filter = '<form class="runs__filter" data-ref="filter">' + Object.keys(fields).map((k) => select(k, distinct(fields[k]))).join('') +
    select('severity', RUN_SEVERITIES.map((s) => severity[s])) + '</form>' +
    '<p class="muted" data-ref="count" data-template="' + esc(ko ? '실행 {shown}개 / {total}개' : '{shown} of {total} runs') + '">' +
    esc(ko ? '실행 ' + runs.length + '개 / ' + runs.length + '개' : runs.length + ' of ' + runs.length + ' runs') + '</p>';
  const date = (r) => String(r.run.startedAt).slice(0, 10);
  // The version is often the model ID, which may repeat the name (subq-savant-1.4-free for SubQ Savant 1.4 Free).
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  const who = (r) => r.llm.name + (unknown(r.llm.version) || norm(r.llm.version) === norm(r.llm.name) ? '' : ' ' + r.llm.version);
  const count = (r, check) => {
    const ran = r.results.filter((x) => x[check] !== 'skipped');
    return ran.filter((x) => x[check] === 'pass').length + '/' + ran.length;
  };
  const issueCount = (r) => RUN_SEVERITIES.map((s) => (r.issues || []).filter((i) => i.severity === s).length).join(' / ');
  const head = (cells) => '<thead><tr>' + cells.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead>';
  const runRows = runs.map((r) => '<tr' + attrs(r) + '><td>' + esc(date(r)) + (r.converted ? '<br><span class="muted">' + esc(ko ? '이전 형식에서 옮김' : 'converted') + '</span>' : '') +
    '</td><td>' + esc(who(r)) + '</td><td>' + esc(fields.effort(r)) + '</td><td>' + esc(r.agent.name + (unknown(r.agent.version) ? '' : ' ' + r.agent.version)) +
    '</td><td>' + esc(hosting(r) + (r.llm.runtime ? ', ' + r.llm.runtime : '')) + '</td><td>' + esc(r.target.vfunc + ' / ' + r.target.vfuncClass) + '</td><td>' + esc(fields.scope(r)) +
    '</td>' + RUN_CHECKS.map((c) => '<td>' + count(r, c) + '</td>').join('') + '<td>' + issueCount(r) +
    '</td><td><a href="https://github.com/vidkid-indy/vfunc/blob/main/site/data/example-runs/' + esc(r.id) + '.json" rel="noopener">JSON</a></td></tr>');
  const runsTable = '<div class="table"><table><caption>' + esc(ko ? '실행별 결과 (통과/검사한 수)' : 'Results by run (passed/checked)') + '</caption>' +
    head(ko ? ['날짜', 'LLM', '추론 강도', '에이전트', '실행 위치', 'vfunc / vfunc-class', '범위', '규칙', 'Chromium', 'Firefox', 'WebKit', '문제 (주요/작음/참고)', '보고서']
      : ['Date', 'LLM', 'Reasoning effort', 'Agent', 'Where it runs', 'vfunc / vfunc-class', 'Scope', 'Rules', 'Chromium', 'Firefox', 'WebKit', 'Issues (major/minor/info)', 'Report']) +
    '<tbody>' + runRows.join('') + '</tbody></table></div>';
  // Examples × runs: the current examples first, then any a run had that is gone now.
  const examples = exampleFolders().flatMap((x) => x.names.map((n) => x.base.split('/')[0] + '/' + n));
  for (const r of runs) for (const row of r.results) if (!examples.includes(row.example)) examples.push(row.example);
  const cell = (r, example) => {
    const row = r.results.find((x) => x.example === example);
    if (!row) return '<td' + ' data-run="' + esc(r.id) + '" data-state="none">—</td>';
    const ran = RUN_CHECKS.filter((c) => row[c] !== 'skipped');
    const passed = ran.filter((c) => row[c] === 'pass').length;
    const state = ran.some((c) => row[c] === 'fail' || row[c] === 'not-run') ? 'fail' : !ran.length ? 'none' : ran.length < RUN_CHECKS.length ? 'partial' : 'pass';
    const title = RUN_CHECKS.map((c) => checkName[c] + ' ' + value[row[c]]).join(', ') + (row.note ? ' (' + row.note + ')' : '');
    return '<td data-run="' + esc(r.id) + '" data-state="' + state + '" title="' + esc(title) + '">' + (ran.length ? passed + '/' + ran.length : '—') + '</td>';
  };
  const matrix = '<div class="table runs__matrix"><table><caption>' + esc(ko ? '예제별 결과 (규칙과 브라우저 세 개 중 통과/검사한 수, 칸에 마우스를 올리면 자세히)' : 'Results by example (passed/checked of the rules and three browsers; hover a cell for details)') +
    '</caption><thead><tr><th>' + esc(ko ? '예제' : 'Example') + '</th>' + runs.map((r) => '<th data-run="' + esc(r.id) + '">' + esc(date(r)) + '<br>' + esc(who(r)) + '<br>' +
      esc('vfunc ' + r.target.vfunc) + '</th>').join('') + '</tr></thead><tbody>' +
    examples.map((ex) => '<tr><th scope="row">' + esc(ex) + '</th>' + runs.map((r) => cell(r, ex)).join('') + '</tr>').join('') + '</tbody></table></div>';
  const issues = runs.flatMap((r) => (r.issues || []).map((i) => ({ r, i })));
  const issuesTable = issues.length
    ? '<div class="table"><table><caption>' + esc(ko ? '찾은 문제' : 'Issues found') + '</caption>' +
      head(ko ? ['실행', '번호', '심각도', '영역', '위치', '실제 동작', '제안', '상태'] : ['Run', 'ID', 'Severity', 'Area', 'Where', 'What happens', 'Suggestion', 'State']) + '<tbody>' +
      issues.map(({ r, i }) => '<tr' + attrs(r) + ' data-severity="' + esc(severity[i.severity]) + '"><td>' + esc(date(r) + ' ' + who(r) + ' · vfunc ' + r.target.vfunc) + '</td><td>' + esc(i.id) +
        '</td><td>' + esc(severity[i.severity]) + '</td><td>' + esc(i.area) + '</td><td>' + esc(i.where) + '</td><td>' + esc(i.actual) + '</td><td>' + esc(i.suggestion) +
        '</td><td>' + esc(i.state) + '</td></tr>').join('') + '</tbody></table></div>'
    : '';
  return '<div class="runs" data-runs>' + filter + runsTable + matrix + issuesTable + '</div>';
}

/** The latest performance benchmark (layer1/bench/results/<run>/, plan N2), Chromium as the representative engine. */
function benchBlock(lang) {
  const dir = join(ROOT, 'layer1/bench/results');
  const runs = existsSync(dir) ? readdirSync(dir).filter((name) => existsSync(join(dir, name, 'results.json'))).sort().reverse() : [];
  if (!runs.length) return '<p class="muted">' + (lang === 'ko' ? '아직 공개한 결과가 없습니다.' : 'No results published yet.') + '</p>';
  const results = json('layer1/bench/results/' + runs[0] + '/results.json');
  const engine = results.engines.chromium ? 'chromium' : Object.keys(results.engines)[0];
  const head = [lang === 'ko' ? '조작(ms)' : 'Operation (ms)'].concat(BENCH_VARIANTS.map((v) => v[lang]));
  const rows = summaryRows(results, engine, lang).map((r) => '<tr><th scope="row">' + esc(r[0]) + '</th>' +
    r.slice(1).map((cell) => '<td>' + esc(cell) + '</td>').join('') + '</tr>');
  return '<p class="muted">' + esc(engine + ' ' + results.engines[engine].browser + ' · ' + environmentLine(results, lang)) + '</p>' +
    '<div class="table"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.join('') + '</tbody></table></div><p><a href="https://github.com/vidkid-indy/vfunc/blob/main/layer1/bench/results/' +
    esc(runs[0]) + '/results.md" rel="noopener">' + (lang === 'ko' ? 'Firefox·WebKit 결과와 최소·최대' : 'Firefox and WebKit results, min and max') + '</a></p>';
}

/** The layer 2 component list from layer2/catalog.json (D-036): one table, a row per category. */
export function componentsBlock(lang) {
  const catalog = json('layer2/catalog.json');
  const categories = lang === 'ko'
    ? { input: '입력', display: '표시', navigation: '내비게이션', overlay: '오버레이', data: '데이터' }
    : { input: 'Input', display: 'Display', navigation: 'Navigation', overlay: 'Overlay', data: 'Data' };
  const head = lang === 'ko' ? ['이름', 'Tier', '설명', '예시'] : ['Name', 'Tier', 'What it is', 'Example'];
  const dataNote = ' (vfunc-ui-data.js)';
  const rows = [];
  for (const category of catalog.categories) {
    rows.push('<tr><th colspan="4" scope="colgroup">' + esc(categories[category]) + '</th></tr>');
    for (const c of catalog.components.filter((x) => x.category === category)) {
      rows.push('<tr><td>' + c.names.map((n) => '<code>' + esc(n) + '</code>').join('<br>') + '</td><td>' + esc(c.tier) + '</td><td>' +
        esc(c.summary[lang]) + (c.file === 'data' ? '<span class="muted">' + esc(dataNote) + '</span>' : '') + '</td><td><code>' +
        esc(c.example) + '</code></td></tr>');
    }
  }
  return '<div class="table table--stack"><table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.join('') + '</tbody></table></div>';
}

/** The layer 3 class list from layer3/catalog.json (D-049): one table, a group per kind. */
export function classesBlock(lang) {
  const groups = lang === 'ko'
    ? { base: '기반', container: '컨테이너', tab: '탭', template: '레이아웃 템플릿', shell: '쉘', control: 'V* 컨트롤' }
    : { base: 'Base', container: 'Containers', tab: 'Tabs', template: 'Layout templates', shell: 'Shell', control: 'V* controls' };
  const head = lang === 'ko' ? ['이름', '상속', '설명'] : ['Name', 'Extends', 'What it is'];
  const all = classList();
  const rows = [];
  for (const kind of Object.keys(groups)) {
    const items = all.filter((c) => c.kind === kind);
    if (!items.length) continue;
    rows.push('<tr><th colspan="3" scope="colgroup">' + esc(groups[kind]) + '</th></tr>');
    for (const c of items) {
      rows.push('<tr><td><code>' + esc(c.name) + '</code></td><td>' + (c.meta.extends ? '<code>' + esc(c.meta.extends) + '</code>' : '') + '</td><td>' +
        esc(c.summary[lang]) + (c.file === 'data' ? '<span class="muted"> (vfunc-class-data.js)</span>' : c.file === 'thirdparty' ? '<span class="muted"> (vfunc-class-thirdparty.js)</span>' : c.file === 'auth' ? '<span class="muted"> (vfunc-class-auth.js)</span>' : '') + '</td></tr>');
    }
  }
  return '<div class="table table--stack"><table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.join('') + '</tbody></table></div>';
}
// ---- landing page (D-048) -------------------------------------------------------------------------

const gzipKB = (path) => (gzipSync(readFileSync(join(ROOT, path)), { level: 9 }).length / 1024).toFixed(1);

/** The numbers the landing page shows, from the built files, the catalog and the latest evaluation runs. */
export function landingNumbers(lang) {
  const dir = join(ROOT, 'layer1/ai/eval/results');
  const runs = existsSync(dir) ? readdirSync(dir).filter((name) => existsSync(join(dir, name, 'results.json'))).sort().reverse() : [];
  const latest = {};
  let tasks = 0;
  for (const name of runs) {
    const run = json('layer1/ai/eval/results/' + name + '/run.json');
    if (latest[run.lang]) continue;
    const s = json('layer1/ai/eval/results/' + name + '/results.json').summary;
    latest[run.lang] = { model: run.model, text: s.tasksPassed + '/' + s.tasks, date: run.date, kit: run.kit };
    tasks = Math.max(tasks, s.tasks);
  }
  const names = lang === 'ko' ? { en: '영어', ko: '한국어' } : { en: 'English', ko: 'Korean' };
  // "Claude Sonnet 5 — English 13/14, Korean 10/14"; the model is named once when both runs share it.
  const langs = Object.keys(names).filter((l) => latest[l]);
  const models = langs.map((l) => latest[l].model).filter((m, i, all) => all.indexOf(m) === i);
  const evalRuns = models.map((m) => m + ' — ' + langs.filter((l) => latest[l].model === m).map((l) => names[l] + ' ' + latest[l].text).join(', ')).join('; ');
  const unique = (key) => langs.map((l) => latest[l][key]).filter((v, i, all) => all.indexOf(v) === i).join(', ');
  return {
    evalDate: unique('date'),
    evalKit: unique('kit'),
    engine: gzipKB('layer1/dist/vfunc.min.js'),
    ui: gzipKB('layer2/dist/vfunc-ui.min.js'),
    app: gzipKB('layer3/dist/vfunc-class.min.js'),
    components: String(json('layer2/catalog.json').components.length),
    classes: String(json('layer3/catalog.json').components.length),
    evalTasks: String(tasks),
    evalRuns: evalRuns
  };
}

/**
 * The helpers the landing page and the product pages (D-061) share: inline Markdown with {numbers},
 * links, icons from icons.svg, a section with a heading id (collected in `headings`), a copyable code block.
 */
/** The lines of the three code blocks of the compare page (Vanilla, vfunc, React), blank lines not counted. */
export function compareLines() {
  const blocks = [...read('site/content/en/compare.md').matchAll(/^```\w*\n([\s\S]*?)^```$/gm)].map((m) => m[1].split('\n').filter((l) => l.trim()).length);
  if (blocks.length < 3) throw new Error('site: compare.md should have three code blocks');
  return { lineVanilla: String(blocks[0]), lineVfunc: String(blocks[1]), lineReact: String(blocks[2]) };
}

export function renderKit(lang, version, t, link) {
  const catalog = json('layer2/catalog.json');
  const tiers = { tierS: 'S', tierP: 'P', tierF: 'F' };
  const numbers = Object.assign({}, landingNumbers(lang), compareLines(), { version: version, classVersion: CLASS_VERSION, uiData: gzipKB('layer2/dist/vfunc-ui-data.min.js') });
  for (const key of Object.keys(tiers)) numbers[key] = String(catalog.components.filter((c) => c.tier === tiers[key]).length);
  // {v_<name>} and {l_<name>}: the version and the license of a third-party entry (third-party.json), the name with non-word characters as _.
  for (const entry of json('third-party.json').entries) {
    numbers['v_' + entry.name.replace(/\W+/g, '_')] = entry.version;
    numbers['l_' + entry.name.replace(/\W+/g, '_')] = entry.license;
  }
  let tabsets = 0;
  const hasNumber = (key) => Object.prototype.hasOwnProperty.call(numbers, key);
  const fillNumbers = (text) => String(text).replace(/\{(\w+)\}/g, (all, key) => (hasNumber(key) ? numbers[key] : all));
  const headings = [];
  return {
    lang: lang,
    numbers: numbers,
    headings: headings,
    fillNumbers: fillNumbers,
    md: (text) => inline(fillNumbers(text), { link: link }),
    href: (target) => esc(link(target)),
    icon: (id, cls) => '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="../assets/icons.svg#' + id + '"/></svg>',
    nextTabset: () => ++tabsets,
    section: (key, title, body, fixedId) => {
      const id = fixedId || slug(title);
      headings.push({ level: 2, text: title, id: id });
      return '<section class="landing__section landing__section--' + key + '" aria-labelledby="' + esc(id) + '"><h2 id="' + esc(id) + '">' +
        esc(title) + '</h2>' + body + '</section>';
    },
    code: (text, language) => '<div class="code" data-copy-root><button class="code__copy" type="button" data-action="copy">' +
      esc(t.copy) + '</button><pre data-lang="' + language + '"><code>' + esc(text) + '</code></pre></div>'
  };
}

/**
 * The landing page of a language from site/landing/<lang>.json (texts with inline Markdown and
 * {name} numbers) → { html, title, description, headings }. The demo island is site.js's #home-demo.
 */
export function landingPage(lang, version, t, link) {
  const L = json('site/landing/' + lang + '.json');
  const kit = renderKit(lang, version, t, link);
  const { headings, fillNumbers, md, href, icon, section, code } = kit;
  const more = (l) => '<p class="landing__more"><a href="' + href(l.href) + '">' + esc(l.label) + icon('arrow') + '</a></p>';

  // The pinned CDN tag with the SRI of the built file, in the hero and in the quick start.
  const cdnTag = '<script src="https://cdn.jsdelivr.net/npm/vfunc@' + version + '/dist/vfunc.min.js"\n' +
    '        integrity="' + sri('layer1/dist/vfunc.min.js') + '" crossorigin="anonymous"></' + 'script>';

  const h = L.hero;
  const hero = '<section class="hero hero--split"><div class="hero__grid"><div class="hero__content"><p class="hero__eyebrow">' + esc(h.eyebrow) + ' · v' + esc(version) + '</p>' +
    '<h1 class="hero__title">' + h.title.split('\n').map(esc).join('<br>') + '</h1><p class="hero__lead">' + md(h.lead) + '</p>' +
    '<p class="hero__actions"><a class="button button--primary" href="' + href(h.primary.href) + '">' + esc(h.primary.label) + icon('arrow') + '</a>' +
    '<a class="button" href="' + esc(h.secondary.href) + '" rel="noopener">' + esc(h.secondary.label) + '</a></p>' +
    code(cdnTag, 'html') + code('npm i vfunc@' + version, 'bash') + '<p class="hero__note">' + md(h.install) + '</p></div>' +
    '<figure class="hero__visual"><img class="hero__art" width="880" height="657" src="../assets/img/vani/vani-hero.webp" alt="' + esc(h.imageAlt) + '" decoding="async"></figure></div></section>';

  const s = L.quick;
  const quickHtml = ['<meta charset="utf-8">', '<button type="button" id="hello">' + s.button + '</button>', cdnTag, '<script src="app.js"></' + 'script>'].join('\n');
  const quickJs = ["vf.attach('#hello', {", "  events: [{ eventType: 'click', onEvent: () => alert('" + s.alert + "') }]", '});'].join('\n');
  const quick = section('quick', s.title, '<p>' + md(s.lead) + '</p><p><code>index.html</code></p>' + code(quickHtml, 'html') +
    '<p><code>app.js</code></p>' + code(quickJs, 'js'));

  const d = L.demo;
  const demoCode = [
    'const demo = vf.vfunc({',
    "  state: { name: 'vfunc', count: 0 },",
    '  render: (s) => vf.html`',
    '    <label>' + d.name,
    '      <input id="demo-name" value="${s.name}" data-action="name">',
    '    </label>',
    '    <p>' + d.hello + ', <strong>${s.name}</strong>!</p>',
    '    <button type="button" data-action="add">+1</button> ' + (lang === 'ko' ? '${s.count}' + d.clicks : '${s.count} ' + d.clicks) + '`,',
    '  delegates: [',
    "    { selector: '[data-action=\"name\"]', eventType: 'input',",
    '      onEvent: (e) => { e.sender.name = e.target.value; } },',
    "    { selector: '[data-action=\"add\"]', eventType: 'click',",
    '      onEvent: (e) => { e.sender.count++; } }',
    '  ]',
    '});',
    "demo.mount('#demo');"
  ].join('\n');
  // Reuse: the same component inside a function. `name` instead of `id`, since there are two of them.
  const reuseCode = ['const greeter = (name) => vf.vfunc({', "  state: { name: name, count: 0 },"]
    .concat(demoCode.split('\n').slice(2, -2).map((line) => line.replace('id="demo-name"', 'name="name"')))
    .concat(['});', '', "const demo1 = greeter('vfunc');", "const demo2 = greeter('" + d.second + "');", "demo1.mount('#demo1');", "demo2.mount('#demo2');"])
    .join('\n');
  // The same greeter as a module of its own: another file imports it. The library is a local copy, since an
  // import cannot carry an SRI value.
  const moduleFiles = [
    ['greeter.js', 'js', ["import vf from './lib/vfunc.esm.min.js';", '', 'export function greeter(name) {', '  return vf.vfunc({', '    state: { name: name, count: 0 },']
      .concat(demoCode.split('\n').slice(2, -2).map((line) => '  ' + line.replace('id="demo-name"', 'name="name"')))
      .concat(['  });', '}']).join('\n')],
    ['app.js', 'js', ["import { greeter } from './greeter.js';", '', "greeter('vfunc').mount('#demo1');", "greeter('" + d.second + "').mount('#demo2');"].join('\n')],
    ['index.html', 'html', ['<meta charset="utf-8">', '<div id="demo1"></div>', '<div id="demo2"></div>', '<script type="module" src="app.js"></' + 'script>'].join('\n')]
  ];
  const files = '<div>' + moduleFiles.map((f) => '<p class="showcase__file">' + esc(f[0]) + '</p>' + code(f[2], f[1])).join('') + '</div>';
  // An outer component that holds two greeters in variables and lays them out (childs).
  const radio = (value, label) => '      <label><input type="radio" id="layout-' + value + '" name="layout" value="' + value + '"\n        data-action="layout" ${s.layout === \'' + value + '\' ? \'checked\' : \'\'}> ' + label + '</label>';
  const panelFiles = [
    ['panel.js', 'js', [
      "import vf from './lib/vfunc.esm.min.js';",
      "import { greeter } from './greeter.js';",
      '',
      'export function greeterPanel() {',
      "  const greeter1 = greeter('vfunc');",
      "  const greeter2 = greeter('" + d.second + "');",
      '',
      '  return vf.vfunc({',
      "    state: { layout: 'column' },",
      '    render: (s) => vf.html`',
      radio('row', d.row),
      radio('column', d.column),
      '      <div class="greeters" data-layout="${s.layout}">',
      '        <div id="slot1"></div>',
      '        <div id="slot2"></div>',
      '      </div>`,',
      '    childs: [',
      "      { targetId: 'slot1', component: greeter1 },",
      "      { targetId: 'slot2', component: greeter2 }",
      '    ],',
      '    delegates: [',
      "      { selector: '[data-action=\"layout\"]', eventType: 'change',",
      '        onEvent: (e) => { e.sender.layout = e.target.value; } }',
      '    ]',
      '  });',
      '}'
    ].join('\n')],
    ['app.js', 'js', ["import { greeterPanel } from './panel.js';", '', "greeterPanel().mount('#demo');"].join('\n')],
    ['style.css', 'css', ['.greeters { display: flex; flex-direction: column; gap: 1rem; }', '.greeters[data-layout="row"] { flex-direction: row; }'].join('\n')]
  ];
  const panelCode = panelFiles.map((f) => '<p class="showcase__file">' + esc(f[0]) + '</p>' + code(f[2], f[1])).join('');
  const box = (id, name) => '<div class="demo" id="' + id + '" data-state="static" data-start="' + esc(name) + '" data-name="' + esc(d.name) +
    '" data-hello="' + esc(d.hello) + '" data-clicks="' + esc(d.clicks) + '"></div>';
  const tabs = [d.tabOne, d.tabReuse, d.tabModule, d.tabPanel].map((label, i) => '<button class="showcase__tab" type="button" role="tab" id="demo-tab-' + i + '" aria-controls="demo-panel-' + i +
    '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? '0' : '-1') + '" data-action="tab">' + esc(label) + '</button>').join('');
  const panel = (i, lead, left, result, hint) => '<div class="showcase__panel" role="tabpanel" id="demo-panel-' + i + '" aria-labelledby="demo-tab-' + i + '" tabindex="0"' +
    (i === 0 ? '' : ' hidden') + '><p>' + md(lead) + '</p><div class="landing__split">' + left + result + '</div><p class="landing__hint">' + md(hint) + '</p></div>';
  const demo = section('demo', d.title, '<div class="showcase" data-showcase><div class="showcase__tabs" role="tablist" aria-label="' + esc(d.title) + '">' + tabs + '</div>' +
    panel(0, d.lead, code(demoCode, 'js'), box('home-demo', 'vfunc'), d.hint) +
    panel(1, d.reuseLead, code(reuseCode, 'js'), '<div class="demo-stack">' + box('home-demo1', 'vfunc') + box('home-demo2', d.second) + '</div>', d.reuseHint) +
    panel(2, d.moduleLead, files, '<div class="demo-stack">' + box('home-demo3', 'vfunc') + box('home-demo4', d.second) + '</div>', d.moduleHint) +
    '<div class="showcase__panel" role="tabpanel" id="demo-panel-3" aria-labelledby="demo-tab-3" tabindex="0" hidden><p>' + md(d.panelLead) + '</p>' +
    '<div class="demo-panel" id="home-panel" data-state="static" data-name="' + esc(d.name) + '" data-hello="' + esc(d.hello) + '" data-clicks="' + esc(d.clicks) +
    '" data-row="' + esc(d.row) + '" data-column="' + esc(d.column) + '" data-second="' + esc(d.second) + '"></div>' +
    panelCode + '<p class="landing__hint">' + md(d.panelHint) + '</p></div>' + '</div>');

  const card = (iconId, title, text, extra) => '<div class="landing__card">' + icon(iconId, 'icon--lg') + '<h3>' + esc(title) + '</h3><p>' + md(text) + '</p>' + (extra || '') + '</div>';
  // Each layer card ends with a link to the page of that layer (D-061).
  const layerMore = (m) => '<p class="landing__more"><a href="' + href(m.href) + '">' + esc(m.label) + icon('arrow') + '</a></p>';
  const layers = section('layers', L.layers.title, '<div class="landing__grid landing__grid--3">' +
    card('engine', L.layers.engine.name, L.layers.engine.text, '<p class="landing__when">' + md(L.layers.engine.when) + '</p><p class="landing__size">' + esc(fillNumbers(L.layers.engine.size)) + '</p>' + layerMore(L.layers.engine.more)) +
    card('components', L.layers.ui.name, L.layers.ui.text, '<p class="landing__when">' + md(L.layers.ui.when) + '</p><p class="landing__size">' + esc(fillNumbers(L.layers.ui.size)) + '</p>' + layerMore(L.layers.ui.more)) +
    card('app', L.layers.app.name, L.layers.app.text, '<p class="landing__when">' + md(L.layers.app.when) + '</p><p class="landing__size">' + esc(fillNumbers(L.layers.app.size)) + '</p>' + layerMore(L.layers.app.more)) + '</div>');
  const features = section('features', L.features.title, '<div class="landing__grid landing__grid--4">' +
    L.features.items.map((f) => card(f.icon, f.title, f.text)).join('') + '</div>');

  const c = L.compare;
  const compare = section('compare', c.title, '<div class="table"><table><thead><tr>' + c.head.map((x) => '<th>' + esc(x) + '</th>').join('') +
    '</tr></thead><tbody>' + c.rows.map((r) => '<tr><th scope="row">' + md(r[0]) + '</th>' + r.slice(1).map((x) => '<td>' + md(x) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>' + more(c.link));

  const k = L.components;
  const components = section('components', k.title, '<p>' + md(k.lead) + '</p><figure class="figure landing__shot"><img src="../assets/img/gallery.png" alt="' +
    esc(k.image) + '" loading="lazy" decoding="async"></figure><p class="landing__links"><a href="' + href(k.link.href) + '">' + esc(k.link.label) + icon('arrow') +
    '</a> <a href="' + href(k.more.href) + '">' + esc(k.more.label) + icon('arrow') + '</a> <a href="' + href(k.gallery.href) + '">' + esc(k.gallery.label) + icon('arrow') + '</a></p>');

  const o = L.app;
  const app = section('app', o.title, '<div class="feature-panel"><p>' + md(o.lead) + '</p><ul class="landing__list">' + o.items.map((x) => '<li>' + md(x) + '</li>').join('') + '</ul>' +
    '<p class="landing__links"><a href="' + href(o.link.href) + '">' + esc(o.link.label) + icon('arrow') + '</a> <a href="' + href(o.more.href) + '">' + esc(o.more.label) + icon('arrow') + '</a> <a href="' + href(o.sample.href) + '">' + esc(o.sample.label) + icon('arrow') + '</a> <a href="' + esc(o.source.href) + '" rel="noopener">' + esc(o.source.label) + icon('arrow') + '</a></p></div>');

  const a = L.ai;
  const ai = section('ai', a.title, '<p>' + md(a.lead) + '</p><div class="ai-callout"><div class="ai-callout__body"><ul class="landing__list">' + a.items.map((x) => '<li>' + md(x) + '</li>').join('') + '</ul>' +
    code(fillNumbers(a.prompt), 'text') +
    // Plain links: the kit files are served as they are, and md() would turn .md into .html.
    '<p class="landing__links"><a href="../ai/' + lang + '/AGENTS.template.md">' + esc(a.rules) + icon('arrow') + '</a> <a href="../llms' + (lang === 'ko' ? '.ko' : '') + '.txt">' + esc(a.reference) + icon('arrow') + '</a> <a href="' + href(a.history.href) + '">' + esc(a.history.label) + icon('arrow') + '</a></p>' +
    '<p class="landing__links"><a href="' + href(a.link.href) + '">' + esc(a.link.label) + icon('arrow') + '</a> <a href="' + href(a.more.href) + '">' + esc(a.more.label) + icon('arrow') + '</a> <a href="' + href(a.kit.href) + '">' +
    esc(a.kit.label) + icon('arrow') + '</a>' + (a.builder ? ' <a href="' + href(a.builder.href) + '">' + esc(a.builder.label) + icon('arrow') + '</a>' : '') + '</p></div>' +
    '<figure class="ai-callout__visual"><img class="ai-callout__art" width="680" height="508" loading="lazy" src="../assets/img/vani/vani-ai.webp" alt="' + esc(a.imageAlt) + '" decoding="async"></figure></div>');

  // Who it is for and who it is not for (D-065): two lists and a closing line.
  const f = L.fit;
  const fitCard = (x) => '<div class="landing__card"><h3>' + esc(x.title) + '</h3><ul class="landing__list">' + x.items.map((i) => '<li>' + md(i) + '</li>').join('') + '</ul></div>';
  const fit = section('fit', f.title, '<div class="landing__grid landing__grid--2">' + fitCard(f.good) + fitCard(f.other) + '</div><p>' + md(f.close) + '</p>');

  const start = section('start', L.start.title, '<ol class="landing__steps">' + L.start.steps.map((s) => '<li><a class="landing__step" href="' +
    href(s.href) + '"><strong>' + esc(s.title) + '</strong><span>' + md(s.text) + '</span></a></li>').join('') + '</ol>');

  // The vfunc mark (D-062): an optional badge an app puts beside its title, naming the highest layer it uses.
  const m = L.mark;
  const mark = section('mark', m.title, '<p>' + md(m.lead) + '</p><ul class="landing__marks">' +
    m.items.map((x) => '<li><span class="vf-mark">' + esc(x.name) + '</span><span>' + md(x.text) + '</span></li>').join('') + '</ul>' +
    '<p>' + md(m.rule) + '</p>' + more(m.link));

  const q = L.faq;
  const faq = section('faq', q.title, q.items.map((x) => '<details class="landing__faq"><summary>' + esc(x.q) + '</summary><p>' + md(x.a) + '</p></details>').join('') + more(q.link));

  return {
    html: hero + ai + quick + demo + layers + features + fit + compare + components + app + start + mark + faq,
    title: L.title,
    description: L.description,
    headings: headings
  };
}

/**
 * The Vani mascot gallery page (site/gallery/<lang>.json) → { html, title, description, headings }.
 * Interactive category filtering and the lightbox modal are attached by site.js (#vani-gallery).
 */
export function galleryPage(lang, version, t, link) {
  const G = json('site/gallery/' + lang + '.json');
  const kit = renderKit(lang, version, t, link);
  const { headings, md, href, icon, section } = kit;

  const h = G.hero;
  const tags = '<ul class="vani-tags">' + h.tags.map((tag) => '<li class="vani-tag">' + esc(tag) + '</li>').join('') + '</ul>';
  const hero = '<section class="hero hero--split"><div class="hero__grid"><div class="hero__content">' +
    '<p class="hero__eyebrow">' + esc(h.eyebrow) + '</p>' +
    '<h1 class="hero__title">' + h.title.split('\n').map(esc).join('<br>') + '</h1>' +
    '<p class="hero__lead">' + md(h.lead) + '</p>' + tags + '</div>' +
    '<figure class="hero__visual"><img class="hero__art" width="880" height="657" src="../assets/img/vani/vani-hero.webp" alt="' + esc(G.items[0].title) + '" decoding="async"></figure>' +
    '</div></section>';

  const filters = '<div class="vani-filters" role="toolbar" aria-label="' + esc(G.filters.label) + '" data-ref="vani-filters">' +
    '<button class="vani-filter" type="button" data-action="vani-filter" data-cat="all" aria-pressed="true">' + esc(G.filters.all) + '</button>' +
    G.filters.categories.map((c) => '<button class="vani-filter" type="button" data-action="vani-filter" data-cat="' + esc(c.id) + '" aria-pressed="false">' + esc(c.label) + '</button>').join('') +
    '</div>';

  const cards = '<div class="vani-grid" data-ref="vani-grid">' + G.items.map((item, i) =>
    '<article class="vani-card" data-ref="vani-card" data-cat="' + esc(item.category) + '">' +
    '<button class="vani-card__trigger" type="button" data-action="vani-open" data-index="' + i + '"' +
    ' data-src="' + esc(item.src) + '" data-title="' + esc(item.title) + '" data-cat-label="' + esc(item.categoryLabel) + '"' +
    ' data-caption="' + esc(item.caption) + '" data-where="' + esc(item.where) + '">' +
    '<span class="vani-card__media"><img class="vani-card__img" width="680" height="508" loading="lazy" src="' + esc(item.src) + '" alt="' + esc(item.title) + '" decoding="async"></span>' +
    '<span class="vani-card__body">' +
    '<span class="vani-card__meta"><span class="vani-card__badge">' + esc(item.categoryLabel) + '</span><span class="vani-card__mood">' + esc(item.mood) + '</span></span>' +
    '<strong class="vani-card__title">' + esc(item.title) + '</strong>' +
    '<span class="vani-card__sub">' + esc(item.subtitle) + '</span>' +
    '<span class="vani-card__where">' + esc(item.where) + '</span>' +
    '</span></button></article>'
  ).join('') + '</div>';

  const lightbox = '<dialog class="vani-lightbox" id="vani-lightbox" aria-labelledby="vani-lightbox-title"' +
    ' data-counter-tpl="' + esc(G.lightbox.counter) + '" data-where-label="' + esc(G.lightbox.whereLabel) + '">' +
    '<div class="vani-lightbox__head">' +
    '<span class="vani-card__badge" data-ref="lb-cat"></span>' +
    '<span class="vani-lightbox__counter muted" data-ref="lb-counter"></span>' +
    '<button class="topbar__button" type="button" data-action="vani-close">' + esc(G.lightbox.close) + '</button>' +
    '</div>' +
    '<figure class="vani-lightbox__frame"><img class="vani-lightbox__img" src="' + esc(G.items[0].src) + '" alt="" data-ref="lb-img"></figure>' +
    '<div class="vani-lightbox__body">' +
    '<h3 class="vani-lightbox__title" id="vani-lightbox-title" data-ref="lb-title"></h3>' +
    '<p class="vani-lightbox__caption" data-ref="lb-caption"></p>' +
    '<p class="vani-lightbox__where muted" data-ref="lb-where"></p>' +
    '</div>' +
    '<div class="vani-lightbox__foot">' +
    '<button class="button" type="button" data-action="vani-prev">' + esc(G.lightbox.prev) + '</button>' +
    '<button class="button" type="button" data-action="vani-next">' + esc(G.lightbox.next) + '</button>' +
    '</div></dialog>';

  const exhibit = '<section class="landing__section landing__section--gallery" id="vani-gallery" aria-label="' + esc(G.filters.label) + '">' +
    filters + cards + lightbox + '</section>';

  const P = G.profile;
  const facts = '<dl class="vani-facts">' + P.facts.map((f) => '<div class="vani-facts__row"><dt>' + esc(f.label) + '</dt><dd>' + esc(f.value) + '</dd></div>').join('') + '</dl>';
  const swatches = '<div class="vani-swatches"><h3>' + esc(P.paletteTitle) + '</h3><ul class="vani-swatch__list">' +
    P.palette.map((sw) => '<li class="vani-swatch"><span class="vani-swatch__chip vani-swatch__chip--' + esc(sw.token) + '" aria-hidden="true"></span>' +
      '<div class="vani-swatch__info"><strong>' + esc(sw.name) + '</strong><code>' + esc(sw.hex) + '</code><span>' + esc(sw.use) + '</span></div></li>').join('') +
    '</ul></div>';
  const profile = section('vani-profile', P.title, '<p>' + md(P.lead) + '</p><div class="vani-profile">' + facts + swatches + '</div>');

  const S = G.specLink;
  const spec = section('cta', S.title, '<div class="product__cta"><p>' + md(S.text) + '</p><p class="hero__actions">' +
    '<a class="button button--primary" href="' + esc(S.href) + '" rel="noopener">' + esc(S.label) + icon('arrow') + '</a>' +
    '<a class="button" href="' + href('index.md') + '">' + esc(S.homeLabel) + '</a></p></div>');

  return {
    html: hero + exhibit + profile + spec,
    title: G.title,
    description: G.description,
    headings: headings
  };
}

/**
 * The vani family page (site/family/<lang>.json, D-064) → { html, title, description, headings }:
 * the apps built with vfunc, each with its own vani. No script: "How to run it" is a <details>.
 */
export function familyPage(lang, version, t, link) {
  const F = json('site/family/' + lang + '.json');
  const kit = renderKit(lang, version, t, link);
  const { headings, md, href, icon, section } = kit;

  const h = F.hero;
  const lineup = '<ul class="family-lineup">' + F.members.map((m) =>
    '<li><img class="family-lineup__img" width="96" height="96" src="' + esc(m.image) + '" alt="" decoding="async"><span>' + esc(m.name) + '</span></li>').join('') + '</ul>';
  const hero = '<section class="hero hero--split"><div class="hero__grid"><div class="hero__content">' +
    '<p class="hero__eyebrow">' + esc(h.eyebrow) + '</p>' +
    '<h1 class="hero__title">' + esc(h.title) + '</h1>' +
    '<p class="hero__lead">' + md(h.lead) + '</p></div>' +
    '<div class="hero__visual">' + lineup + '</div></div></section>';

  const action = (a) => '<a class="button' + (a.kind === 'primary' ? ' button--primary' : '') + '" href="' + href(a.href) + '"' +
    (/^https:/.test(a.href) ? ' rel="noopener"' : '') + '>' + esc(a.label) + (a.kind === 'primary' ? icon('arrow') : '') + '</a>';
  const card = (m) => '<article class="family-card" data-ref="family-card" id="member-' + esc(m.id) + '">' +
    '<div class="family-card__head"><img class="family-card__img" width="64" height="64" src="' + esc(m.image) + '" alt="" decoding="async">' +
    '<div><h3 class="family-card__name">' + esc(m.name) + '</h3><p class="family-card__badges"><span class="vf-mark" data-layer="' + esc(m.layer) + '">vfunc ' + esc(m.layer) + '</span>' +
    m.badges.map((b) => '<span class="family-card__badge">' + esc(b) + '</span>').join('') + '</p></div></div>' +
    '<p>' + md(m.summary) + '</p>' +
    '<p class="family-card__prop">' + fieldTag(F.labels.prop) + ' ' + esc(m.prop) + '</p>' +
    (m.howto.length ? '<details class="family-card__howto"><summary>' + esc(F.labels.howto) + '</summary><ol>' + m.howto.map((s) => '<li>' + md(s) + '</li>').join('') + '</ol></details>' : '') +
    (m.actions.length ? '<p class="family-card__actions">' + m.actions.map(action).join('') + '</p>' : '') +
    '</article>';
  const members = section('family', F.membersTitle, '<div class="family-grid">' + F.members.map(card).join('') + '</div>', 'members');

  const rules = section('family-rules', F.rules.title, '<ul class="family-rules">' + F.rules.items.map((r) =>
    '<li><strong>' + esc(r.title) + '</strong><span>' + md(r.text) + '</span></li>').join('') + '</ul>', 'rules');

  const G = F.gallery;
  const more = section('cta', G.title, '<div class="product__cta"><p>' + md(G.text) + '</p><p class="hero__actions">' +
    '<a class="button button--primary" href="' + href(G.href) + '">' + esc(G.label) + icon('arrow') + '</a></p></div>', 'more');

  return {
    html: hero + members + rules + more,
    title: F.title,
    description: F.description,
    headings: headings
  };
}

// ---- product pages (D-061) -----------------------------------------------------------------------

/** A link of a product section: a page of the site (x.md), a relative path or an https address; "@docs" is the layer's docs. */
function sectionHref(kit, target, ctx) {
  const value = target === '@docs' ? ctx.docsHref : target;
  if (!/^(https:\/\/|\.\.?\/|[\w-]+\.md(#.*)?$)/.test(value)) throw new Error('site: product link not allowed: ' + target);
  return { href: kit.href(value), external: /^https:/.test(value) };
}

function sectionActions(kit, list, ctx) {
  return list.map((a) => {
    const to = sectionHref(kit, a.href, ctx);
    return '<a class="button' + (a.kind ? ' button--' + esc(a.kind) : '') + '" href="' + to.href + '"' + (to.external ? ' rel="noopener"' : '') + '>' +
      esc(a.label) + (a.kind === 'primary' ? kit.icon('arrow') : '') + '</a>';
  }).join('');
}

/**
 * The section types of a product page. Each is (kit, section, ctx) → HTML; a new type is one more
 * entry here (and its keys in the JSON of both languages). Texts are inline Markdown, never HTML.
 */
export const SECTION_TYPES = {
  hero: (kit, s, ctx) => {
    const body = '<p class="hero__eyebrow">' + esc(kit.fillNumbers(s.eyebrow)) + '</p>' +
      '<h1 class="hero__title">' + s.title.split('\n').map(esc).join('<br>') + '</h1><p class="hero__lead">' + kit.md(s.lead) + '</p>' +
      '<p class="hero__actions">' + sectionActions(kit, s.actions || [], ctx) + '</p>' +
      (s.install ? kit.code(kit.fillNumbers(s.install), 'bash') : '') + (s.note ? '<p class="hero__note">' + kit.md(s.note) + '</p>' : '');
    if (s.image && s.image.src) {
      return '<section class="hero hero--split"><div class="hero__grid"><div class="hero__content">' + body + '</div>' +
        '<figure class="hero__visual"><img class="hero__art" width="880" height="657" src="' + esc(s.image.src) + '" alt="' + esc(s.image.alt || '') + '" decoding="async"></figure></div></section>';
    }
    return '<section class="hero">' + body + '</section>';
  },

  cards: (kit, s, ctx) => kit.section('cards', s.title, (s.lead ? '<p>' + kit.md(s.lead) + '</p>' : '') +
    '<div class="landing__grid landing__grid--' + (s.items.length === 4 ? 4 : s.items.length === 2 ? 2 : 3) + '">' +
    s.items.map((c) => '<div class="landing__card">' + kit.icon(c.icon, 'icon--lg') + '<h3>' + kit.md(c.title) + '</h3><p>' + kit.md(c.text) + '</p>' +
      (c.href ? '<p class="landing__more"><a href="' + sectionHref(kit, c.href, ctx).href + '">' + esc(s.more || '') + kit.icon('arrow') + '</a></p>' : '') + '</div>').join('') + '</div>', s.id),

  steps: (kit, s) => kit.section('steps', s.title, (s.lead ? '<p>' + kit.md(s.lead) + '</p>' : '') + '<ol class="landing__steps landing__steps--' + (s.items.length === 3 ? 3 : 4) + '">' +
    s.items.map((x) => '<li>' + (x.href ? '<a class="landing__step" href="' + kit.href(x.href) + '">' : '<div class="landing__step">') +
      '<strong>' + kit.md(x.title) + '</strong><span>' + kit.md(x.text) + '</span>' + (x.href ? '</a>' : '</div>') + '</li>').join('') + '</ol>', s.id),

  table: (kit, s) => kit.section('table', s.title, (s.lead ? '<p>' + kit.md(s.lead) + '</p>' : '') + '<div class="table"><table><thead><tr>' +
    s.head.map((x) => '<th>' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
    s.rows.map((r) => '<tr><th scope="row">' + kit.md(r[0]) + '</th>' + r.slice(1).map((x) => '<td>' + kit.md(x) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>' + (s.link ? '<p class="landing__more"><a href="' + kit.href(s.link.href) + '">' + esc(s.link.label) + kit.icon('arrow') + '</a></p>' : ''), s.id),

  faq: (kit, s) => kit.section('faq', s.title, s.items.map((x) => '<details class="landing__faq"><summary>' + esc(x.q) + '</summary><p>' + kit.md(x.a) + '</p></details>').join(''), s.id),

  cta: (kit, s, ctx) => kit.section('cta', s.title, '<div class="product__cta"><p>' + kit.md(s.text) + '</p><p class="hero__actions">' +
    sectionActions(kit, s.actions || [], ctx) + '</p></div>', s.id),

  // A heading, a paragraph and an optional link (a place a later step fills).
  text: (kit, s, ctx) => kit.section('text', s.title, '<p>' + kit.md(s.text) + '</p>' + (s.link ? '<p class="landing__more"><a href="' + sectionHref(kit, s.link.href, ctx).href + '">' +
    esc(s.link.label) + kit.icon('arrow') + '</a></p>' : ''), s.id),

  /**
   * Tabs, each with a text, the code of an example of layer 1 and its result (D-061). The code is read from the
   * example's own files (index.html's <main> without the header, and app.js), never written by hand. The result is
   * the example page in an iframe that site.js creates when the tab is first shown (the placeholder has data-src).
   */
  showcase: (kit, s) => {
    const set = 'sc' + kit.nextTabset();
    const labels = s.labels;
    const tabs = s.tabs.map((tab, i) => '<button class="showcase__tab" type="button" role="tab" id="' + set + '-tab-' + i + '" aria-controls="' + set + '-panel-' + i +
      '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? '0' : '-1') + '" data-action="tab">' + esc(tab.label) + '</button>').join('');
    const panels = s.tabs.map((tab, i) => {
      const files = exampleFiles(tab.example, tab.base, tab.files);
      const url = '../' + (tab.base || 'layer1/examples') + '/' + tab.example + '/index.html';
      return '<div class="showcase__panel" role="tabpanel" id="' + set + '-panel-' + i + '" aria-labelledby="' + set + '-tab-' + i + '" tabindex="0"' + (i === 0 ? '' : ' hidden') + '>' +
        '<p>' + kit.md(tab.text) + '</p><div class="showcase__grid"><div class="showcase__code">' +
        '<p class="showcase__file">' + esc(labels.html) + '</p>' + kit.code(files.html, 'html') +
        files.scripts.map((f) => '<p class="showcase__file">' + esc(f.name) + '</p>' + kit.code(f.text, 'js')).join('') + '</div>' +
        '<div class="showcase__result"><p class="showcase__file">' + esc(labels.result) + '</p>' +
        '<div class="showcase__frame" data-src="' + esc(url) + '" data-title="' + esc(tab.label + ' — ' + labels.result) + '"></div>' +
        '<p class="landing__more"><a href="' + esc(url) + '">' + esc(labels.open) + kit.icon('arrow') + '</a></p></div></div></div>';
    }).join('');
    return kit.section('showcase', s.title, (s.lead ? '<p>' + kit.md(s.lead) + '</p>' : '') + '<div class="showcase" data-showcase><div class="showcase__tabs" role="tablist" aria-label="' +
      esc(s.title) + '">' + tabs + '</div>' + panels + '</div>', s.id);
  },

  /**
   * The ways to install: code blocks from the build's snippets (ctx.snippets: exact version and SRI from the files),
   * each `{ title, text, snippet, lang, wide? }`, and optionally the starter with its first steps.
   */
  install: (kit, s, ctx) => kit.section('install', s.title, '<div class="install">' +
    s.items.map((x) => {
      if (!Object.prototype.hasOwnProperty.call(ctx.snippets, x.snippet)) throw new Error('site: unknown install snippet ' + x.snippet);
      return '<div class="install__item' + (x.wide ? ' install__item--wide' : '') + '"><h3>' + kit.md(x.title) + '</h3><p>' + kit.md(x.text) + '</p>' + kit.code(ctx.snippets[x.snippet], x.lang) + '</div>';
    }).join('') + (s.starter ? '<div class="install__item install__item--wide"><h3>' + esc(s.starter.title) + '</h3><p>' + kit.md(s.starter.text) + '</p><ol class="install__steps">' +
      s.starter.steps.map((x, i) => '<li>' + kit.md(x) + (i === s.starter.steps.length - 1 ? kit.code(ctx.starterPrompt, 'text') : '') + '</li>').join('') + '</ol>' +
      '<p class="hero__actions"><a class="button button--primary" href="../downloads/vfunc-starter-' + esc(ctx.version) + '.zip">' + esc(s.starter.download) + kit.icon('arrow') + '</a>' +
      '<a class="button" href="' + sectionHref(kit, s.starter.more.href, ctx).href + '">' + esc(s.starter.more.label) + '</a></p></div>' : '') + '</div>', s.id),

  /** The three tiers of layer 2 (S, P, F), each with the example of one of its components from layer2/catalog.json. */
  tiers: (kit, s) => {
    const catalog = json('layer2/catalog.json').components;
    return kit.section('tiers', s.title, '<p>' + kit.md(s.lead) + '</p><div class="landing__grid landing__grid--3">' + s.items.map((x) => {
      const component = catalog.find((c) => c.names.indexOf(x.component) >= 0);
      if (!component) throw new Error('site: tiers: no such component in the catalog: ' + x.component);
      return '<div class="landing__card tier"><p class="tier__badge">' + esc(x.tier) + '</p><h3>' + kit.md(x.title) + '</h3><p>' + kit.md(x.text) + '</p>' + kit.code(component.example, 'js') + '</div>';
    }).join('') + '</div>', s.id);
  },

  /**
   * The AI part of a layer's page (plan 3.6): what to give first, prompt cards (the prompts are read from the kit files
   * by the build, the rest of a card is in the page's JSON), on the vfunc page the same request three ways with reference
   * answers, the measured results of the evaluation set and what to do with the code you get. Shared texts: _common/<lang>.json.
   */
  prompts: (kit, s, ctx) => {
    const parts = [promptGive(kit, s.give, ctx.common, 3), promptCards(kit, s.cards, ctx.common, 3)];
    if (s.compare) parts.push(promptCompare(kit, s.compare, ctx.common, 3));
    parts.push(promptMeasured(kit, ctx.common, 3), promptAfter(kit, ctx.common, 3));
    return kit.section('prompts', s.title, '<p>' + kit.md(s.lead) + '</p>' + parts.join(''), s.id);
  },

  /**
   * A flow of steps drawn as inline SVG by the build (no image file): a row of boxes joined by arrows on wide
   * screens, a column on phones (CSS shows one of the two), the hooks that run beside it as pills, a list of what each
   * step does under the drawing, and optionally a code block taken from a fenced block of a docs page. The colours are
   * classes that the style sheet gives tokens to; the text is escaped; the figure has an accessible name that lists the steps.
   */
  diagram: (kit, s) => {
    const names = s.steps.map((x) => x.name);
    const label = s.alt + ': ' + names.join(' → ') + '. ' + s.side.title + ': ' + s.side.items.map((x) => x.name).join(', ') + '.';
    const svg = (cls, view, inner) => '<svg class="diagram__svg diagram__svg--' + cls + '" viewBox="0 0 ' + view[0] + ' ' + view[1] + '" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title>' + inner + '</svg>';
    const text = (x, y, cls, value) => '<text class="diagram__' + cls + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + esc(value) + '</text>';
    const box = (x, y, w, h, step, last) => '<rect class="diagram__box' + (last ? ' diagram__box--end' : '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8"/>' +
      text(x + w / 2, y + h / 2 - 3, 'name', step.name) + text(x + w / 2, y + h / 2 + 17, 'caption', step.label);
    const pill = (x, y, w, h, item) => '<rect class="diagram__pill" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '"/>' + text(x + w / 2, y + h / 2 + 5, 'name', item.name);
    // wide: boxes in a row
    const n = s.steps.length;
    const bw = 136;
    const gap = 28;
    const rowWidth = n * bw + (n - 1) * gap;
    const x0 = 22;
    let wide = '';
    s.steps.forEach((step, i) => {
      const x = x0 + i * (bw + gap);
      wide += box(x, 18, bw, 66, step, i === n - 1);
      if (i < n - 1) wide += '<path class="diagram__arrow" d="M' + (x + bw + 4) + ' 51h' + (gap - 8) + 'm-6-5 6 5-6 5"/>';
    });
    wide += '<text class="diagram__side" x="' + x0 + '" y="126">' + esc(s.side.title) + '</text>';
    const pw = Math.floor((rowWidth - (s.side.items.length - 1) * 16) / s.side.items.length);
    s.side.items.forEach((item, i) => { wide += pill(x0 + i * (pw + 16), 138, pw, 32, item); });
    // narrow: boxes in a column
    const colW = 280;
    const colH = 54;
    const colGap = 26;
    let narrow = '';
    s.steps.forEach((step, i) => {
      const y = 12 + i * (colH + colGap);
      narrow += box(20, y, colW, colH, step, i === n - 1);
      if (i < n - 1) narrow += '<path class="diagram__arrow" d="M160 ' + (y + colH + 4) + 'v' + (colGap - 8) + 'm-5-6 5 6 5-6"/>';
    });
    const sideY = 12 + n * (colH + colGap) + 10;
    narrow += '<text class="diagram__side" x="20" y="' + sideY + '">' + esc(s.side.title) + '</text>';
    s.side.items.forEach((item, i) => { narrow += pill(20, sideY + 14 + i * 42, colW, 32, item); });
    const narrowH = sideY + 14 + s.side.items.length * 42 + 6;
    const notes = '<ol class="diagram__notes">' + s.steps.map((x) => '<li><code>' + esc(x.name) + '</code> ' + kit.md(x.text) + '</li>').join('') + '</ol>' +
      '<p class="diagram__side-title">' + esc(s.side.title) + '</p><ul class="diagram__notes">' + s.side.items.map((x) => '<li><code>' + esc(x.name) + '</code> ' + kit.md(x.text) + '</li>').join('') + '</ul>';
    const code = s.code ? '<p class="showcase__file">' + esc(s.code.caption) + '</p>' + kit.code(docCode(kit.lang, s.code.page, s.code.block), 'js') : '';
    return kit.section('diagram', s.title, '<p>' + kit.md(s.lead) + '</p><figure class="diagram">' + svg('wide', [rowWidth + 2 * x0, 186], wide) + svg('narrow', [340, narrowH], narrow) + '</figure>' + notes + code, s.id);
  },

  /**
   * Tabs of the layout templates (D-061): for each class of layer3/catalog.json its summary, a drawing of its places
   * (the regions of its metadata, as boxes), a code snippet (site/products/vfunc-class/snippets/<Class>.js, run by
   * build/class-snippets.test.js) and a link to open it in the playground. The tabs work like the showcase's.
   */
  templates: (kit, s) => {
    const set = 'sc' + kit.nextTabset();
    const all = classList();
    const tabs = s.tabs.map((tab, i) => '<button class="showcase__tab" type="button" role="tab" id="' + set + '-tab-' + i + '" aria-controls="' + set + '-panel-' + i +
      '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? '0' : '-1') + '" data-action="tab">' + esc(tab.class) + '</button>').join('');
    const panels = s.tabs.map((tab, i) => {
      const item = all.find((c) => c.name === tab.class);
      if (!item) throw new Error('site: templates: no such class in the catalog: ' + tab.class);
      const file = item.file === 'data' ? 'vfunc-class-data.js' : item.file === 'auth' ? 'vfunc-class-auth.js' : '';
      const places = placesHtml(item.meta, s.labels);
      return '<div class="showcase__panel" role="tabpanel" id="' + set + '-panel-' + i + '" aria-labelledby="' + set + '-tab-' + i + '" tabindex="0"' + (i === 0 ? '' : ' hidden') + '>' +
        '<p>' + esc(item.summary[kit.lang]) + (file ? ' <span class="muted">(' + esc(file) + ')</span>' : '') + '</p><div class="showcase__grid"><div class="showcase__code">' +
        '<p class="showcase__file">' + esc(s.labels.code) + '</p>' + kit.code(snippetFor(tab.class), 'js') + '</div>' +
        '<div class="showcase__result"><p class="showcase__file">' + esc(s.labels.places) + '</p>' + places +
        '<p class="landing__more"><a href="../layer3/examples/playground/index.html?class=' + esc(tab.class) + '">' + esc(s.labels.open) + kit.icon('arrow') + '</a></p></div></div></div>';
    }).join('');
    return kit.section('templates', s.title, '<p>' + kit.md(s.lead) + '</p><div class="showcase" data-showcase><div class="showcase__tabs" role="tablist" aria-label="' + esc(s.title) + '">' + tabs + '</div>' + panels + '</div>', s.id);
  },

  /**
   * A page of ours that opens in an iframe when the reader asks for it (a button), and optionally a generated block
   * under it (the component table). site.js makes the iframe from the placeholder's data-src, as for the showcase.
   */
  embed: (kit, s, ctx) => {
    const to = sectionHref(kit, s.src, ctx);
    let block = '';
    if (s.block) {
      if (!Object.prototype.hasOwnProperty.call(ctx.blocks, s.block)) throw new Error('site: unknown block ' + s.block);
      block = '<h3>' + esc(s.blockTitle) + '</h3>' + ctx.blocks[s.block];
    }
    return kit.section('embed', s.title, '<p>' + kit.md(s.lead) + '</p><div class="embed" data-embed><p class="hero__actions"><button class="button button--primary" type="button" data-action="embed-show">' +
      esc(s.show) + '</button><a class="button" href="' + to.href + '">' + esc(s.open) + kit.icon('arrow') + '</a></p>' +
      '<div class="showcase__frame embed__frame" data-src="' + to.href + '" data-title="' + esc(s.frameTitle) + '" hidden></div></div>' + block, s.id);
  }
};

const EXAMPLE_BASES = ['layer1/examples', 'layer2/examples'];

/**
 * An example for a showcase tab: the markup of the <main> of its index.html (the example title block of layer 1
 * is left out) and its script files (app.js unless the tab names others), each without the license line.
 * → { html, js (the first script), scripts: [{ name, text }] }
 */
export function exampleFiles(name, base, scripts) {
  base = base || 'layer1/examples';
  const names = scripts || ['app.js'];
  if (EXAMPLE_BASES.indexOf(base) < 0 || !/^[\w-]+$/.test(name) || !existsSync(join(ROOT, base, name, 'index.html'))) throw new Error('site: showcase example not found: ' + base + '/' + name);
  const dir = base + '/' + name + '/';
  const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(read(dir + 'index.html'));
  if (!main) throw new Error('site: ' + dir + 'index.html has no <main>');
  const lines = main[1].replace(/\s*<header class="example__header">[\s\S]*?<\/header>\s*/, '\n').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)[0].length));
  const files = names.map((file) => {
    if (!/^[\w.-]+\.js$/.test(file) || !existsSync(join(ROOT, dir, file))) throw new Error('site: showcase file not found: ' + dir + file);
    return { name: file, text: read(dir + file).replace(/^\/\/ SPDX[^\n]*\n/, '').trim() };
  });
  return { html: lines.map((l) => l.slice(indent)).join('\n'), js: files[0].text, scripts: files };
}

// ---- AI prompts (D-061, plan 3.6) ------------------------------------------------------------------

/** A prompt of the kit (layer1/ai/<lang>/<name>.md, layer2, layer3): { file, heading, body } with the body as promptsBlock gives it (after the first ---). */
export function kitPrompt(lang, name) {
  if (!/^prompt-[\w-]+$/.test(name)) throw new Error('site: not a prompt name: ' + name);
  for (const layer of ['layer1', 'layer2', 'layer3']) {
    const path = layer + '/ai/' + lang + '/' + name + '.md';
    if (!existsSync(join(ROOT, path))) continue;
    const text = read(path);
    const cut = text.indexOf('\n---\n');
    return { file: name + '.md', path: path, heading: ((/^# (.+)$/m.exec(text) || [])[1] || name).replace(/`/g, ''), body: cut >= 0 ? text.slice(cut + 5).trim() : text.trim() };
  }
  throw new Error('site: no prompt ' + name + ' in ' + lang);
}

/** The shared texts of the prompt parts (site/products/_common/<lang>.json) merged under what a page gives. */
export function promptCommon(lang) {
  return json('site/products/_common/' + lang + '.json');
}

const h = (level, title) => '<h' + level + '>' + esc(title) + '</h' + level + '>';
/** The name of an item in a card ("When to use it"), shown on a tinted background so it does not read as part of the text. */
const fieldTag = (text) => '<span class="field-tag">' + esc(text) + '</span>';
const codeWithSite = (kit, text, language) => kit.code(text, language).replace('<code>', '<code data-site-text>');

/** "What to give first": the files of the layer (links to where the site serves them), the tools, and one block to copy. */
export function promptGive(kit, give, common, level) {
  const labels = common.give;
  const rows = give.files.map((f) => '<tr><td>' + (f.local ? '<code>' + esc(f.path) + '</code>' : '<a href="../' + esc(f.path) + '"><code>' + esc(f.path) + '</code></a>') + '</td><td>' + kit.md(f.use) + '</td></tr>').join('');
  const urls = give.files.filter((f) => f.copy).map((f) => '@SITE@/' + f.path);
  const text = urls.join('\n') + '\n\n' + give.first;
  return h(level, labels.title) + '<p>' + kit.md(give.lead) + '</p><div class="table"><table><thead><tr><th>' + esc(labels.head[0]) + '</th><th>' + esc(labels.head[1]) + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="prompt-label">' + fieldTag(labels.copyTitle) + '</p>' + codeWithSite(kit, text, 'text') + '<p class="muted">' + kit.md(labels.copyNote) + '</p>' +
    '<p class="prompt-label">' + fieldTag(labels.tools.title) + '</p><ul>' + labels.tools.items.map((x) => '<li>' + kit.md(x) + '</li>').join('') + '</ul>';
}

/** The prompt cards: when, the prompt (read from the kit file by the build, folded, with a copy button that is always there), files, a checklist, a common mistake and the sentence to send. */
export function promptCards(kit, cards, common, level) {
  const L = common.labels;
  const lang = kit.lang;
  return h(level, cards.title) + (cards.lead ? '<p>' + kit.md(cards.lead) + '</p>' : '') + cards.items.map((c) => {
    const prompt = kitPrompt(lang, c.kit);
    return '<article class="prompt-card" data-copy-root><header class="prompt-card__head"><h' + (level + 1) + ' class="prompt-card__title">' + esc(c.title) + '</h' + (level + 1) + '>' +
      '<button class="button" type="button" data-action="copy">' + esc(L.copyPrompt) + '</button></header>' +
      '<p>' + fieldTag(L.when) + ' ' + kit.md(c.when) + '</p>' +
      '<p>' + fieldTag(L.files) + ' ' + c.files.map((f) => kit.md(f)).join(' · ') + '</p>' +
      '<details class="prompt-card__prompt"><summary>' + esc(L.show) + ' <span class="muted">' + esc(prompt.file) + '</span></summary><p><a href="../ai/' + lang + '/' + esc(prompt.file) + '">' + esc(L.kitFile) + '</a></p>' +
      '<pre data-lang="md"><code>' + esc(prompt.body) + '</code></pre></details>' +
      '<p class="prompt-label">' + fieldTag(L.check) + '</p><ul class="prompt-card__check">' + c.check.map((x) => '<li>' + kit.md(x) + '</li>').join('') + '</ul>' +
      '<p>' + fieldTag(L.mistake) + ' ' + kit.md(c.mistake) + '</p>' +
      '<p class="prompt-label">' + fieldTag(L.follow) + '</p>' + kit.code(c.follow, 'text') + '</article>';
  }).join('');
}

/** The same request, three results: tabs with the request and the reference answer (never "AI output"), its lines and bytes counted by the build. */
export function promptCompare(kit, compare, common, level) {
  const set = 'sc' + kit.nextTabset();
  const lang = kit.lang;
  const L = compare.labels;
  const source = (src) => {
    if (typeof src.compare === 'number') return docCode(lang, 'compare', src.compare);
    const path = String(src.file).replace('{lang}', lang);
    if (!/^(site\/tutorial|layer1\/examples|layer2\/examples)\/[\w./-]+\.js$/.test(path) || path.indexOf('..') >= 0 || !existsSync(join(ROOT, path))) throw new Error('site: reference answer not found: ' + path);
    return read(path).replace(/^\/\/ SPDX[^\n]*\n/, '').trim();
  };
  const tabs = compare.tabs.map((tab, i) => '<button class="showcase__tab" type="button" role="tab" id="' + set + '-tab-' + i + '" aria-controls="' + set + '-panel-' + i +
    '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? '0' : '-1') + '" data-action="tab">' + esc(tab.label) + '</button>').join('');
  const panels = compare.tabs.map((tab, i) => {
    const code = source(tab.source);
    const lines = code.split('\n').filter((l) => l.trim()).length;
    return '<div class="showcase__panel" role="tabpanel" id="' + set + '-panel-' + i + '" aria-labelledby="' + set + '-tab-' + i + '" tabindex="0"' + (i === 0 ? '' : ' hidden') + '>' +
      '<p class="prompt-label">' + fieldTag(L.request) + '</p>' + kit.code(tab.request, 'text') +
      '<p class="prompt-label">' + fieldTag(L.answer) + ' <span class="muted">· ' + lines + ' ' + esc(L.lines) + ' · ' + Buffer.byteLength(code) + ' ' + esc(L.bytes) + '</span></p>' + kit.code(code, 'js') +
      (tab.note ? '<p class="muted">' + kit.md(tab.note) + '</p>' : '') + '</div>';
  }).join('');
  return h(level, compare.title) + '<p>' + kit.md(compare.lead) + '</p><div class="showcase" data-showcase><div class="showcase__tabs" role="tablist" aria-label="' + esc(compare.title) + '">' + tabs + '</div>' + panels + '</div>' +
    '<p class="muted">' + kit.md(compare.note) + '</p>';
}

/** The latest results of the evaluation set: the numbers come from the build (landingNumbers), with the honest note on what it covers. */
export function promptMeasured(kit, common, level) {
  const m = common.measured;
  return h(level, m.title) + '<p>' + kit.md(m.text) + '</p><p class="muted">' + kit.md(m.note) + '</p><p class="landing__more"><a href="' + kit.href(m.link.href) + '">' + esc(m.link.label) + kit.icon('arrow') + '</a></p>';
}

/** What to do with the code the AI gave back. */
export function promptAfter(kit, common, level) {
  const a = common.after;
  return h(level, a.title) + '<ol>' + a.items.map((x) => '<li>' + kit.md(x) + '</li>').join('') + '</ol><p><strong>' + kit.md(a.server) + '</strong></p>' +
    '<p class="landing__more"><a href="../ai/' + kit.lang + '/anti-patterns.md">' + esc(a.link) + kit.icon('arrow') + '</a></p>';
}

/**
 * The blocks of the docs page "ai" ({{ai-vfunc}}, {{ai-vfunc-ui}}, {{ai-vfunc-class}}, {{ai-compare}}, {{ai-measured}}, {{ai-after}}):
 * the same parts and the same JSON as the product pages, at the heading level of a docs page.
 */
export function aiBlocks(lang, version, t, link) {
  const common = promptCommon(lang);
  const kit = renderKit(lang, version, t, link);
  const blocks = {};
  const prompts = {};
  for (const slug of ['vfunc', 'vfunc-ui', 'vfunc-class']) {
    prompts[slug] = json('site/products/' + slug + '/' + lang + '.json').sections.find((s) => s.type === 'prompts');
    blocks['ai-' + slug] = promptGive(kit, prompts[slug].give, common, 3) + promptCards(kit, prompts[slug].cards, common, 3);
  }
  blocks['ai-compare'] = promptCompare(kit, prompts.vfunc.compare, common, 3);
  blocks['ai-measured'] = promptMeasured(kit, common, 3);
  blocks['ai-after'] = promptAfter(kit, common, 3);
  return blocks;
}

/** The n-th ```js block of a docs page of this language (site/content/<lang>/<page>.md), as it is written there. */
export function docCode(lang, page, index) {
  const blocks = [...read('site/content/' + lang + '/' + page + '.md').matchAll(/^```js\n([\s\S]*?)^```$/gm)].map((m) => m[1].trimEnd());
  if (!blocks[index]) throw new Error('site: ' + page + '.md has no js block ' + index);
  return blocks[index];
}

/** The code snippet of a class for the vfunc-class page (site/products/vfunc-class/snippets/<Class>.js). */
export function snippetFor(name) {
  if (!/^V\w+$/.test(name) || !existsSync(join(SITE, 'products/vfunc-class/snippets', name + '.js'))) throw new Error('site: no snippet for ' + name);
  return readFileSync(join(SITE, 'products/vfunc-class/snippets', name + '.js'), 'utf8').replace(/\r\n/g, '\n').trimEnd();
}

/**
 * The places of a template as boxes, from the regions of its metadata: one box per place in order, a place named
 * <x>Buttons beside the place <x> before it; a class with few places also lists its props.
 */
export function placesHtml(meta, labels) {
  const names = (meta.regions || []).map((r) => r.name);
  const rows = [];
  for (const name of names) {
    const last = rows[rows.length - 1];
    if (/Buttons$/.test(name) && last && last[0] === name.replace(/Buttons$/, '')) last.push(name);
    else rows.push([name]);
  }
  const cell = (name, cls) => '<span class="places__cell' + (cls ? ' places__cell--' + cls : '') + '">' + esc(name) + '</span>';
  const keys = Object.keys(meta.props || {});
  const props = names.length < 3 && keys.length ? '<div class="places__row places__row--props" role="group" aria-label="' + esc(labels.props) + '">' + keys.slice(0, 8).map((k) => cell(k, 'prop')).join('') + '</div>' : '';
  return '<div class="places" role="group" aria-label="' + esc(labels.places + ': ' + (names.join(', ') || labels.none)) + '">' +
    rows.map((row) => '<div class="places__row">' + row.map((name, i) => cell(name, i ? 'buttons' : '')).join('') + '</div>').join('') + props + '</div>';
}

/** The first line of the first prompt of the starter page (what to say to the AI tool first), from the Markdown itself. */
export function starterPromptFor(lang) {
  const m = /^```text\n([^\n]+)\n/m.exec(read('site/content/' + lang + '/starter.md'));
  if (!m) throw new Error('site: starter.md has no prompt block');
  return m[1];
}

/** A product page of a language from site/products/<slug>/<lang>.json → { html, title, description, headings }. */
export function productPage(page, lang, version, t, link, pages) {
  const P = json('site/products/' + page.slug + '/' + lang + '.json');
  const kit = renderKit(lang, version, t, link);
  const first = pages.find((p) => p.group === page.layer);
  const base = installSnippets(lang, version);
  const ui = installSnippetsUi(lang, version);
  const cls = installSnippetsClass(lang, version);
  const ctx = {
    docsHref: (first ? first.slug : 'getting-started') + '.md',
    snippets: { cdn: base.cdn, npm: base.npm, 'ui-cdn': ui.cdn, 'ui-data': ui.data, 'ui-npm': ui.npm, 'class-cdn': cls.cdn, 'class-npm': cls.npm },
    blocks: { components: componentsBlock(lang) },
    common: promptCommon(lang),
    starterPrompt: starterPromptFor(lang),
    version: version
  };
  const html = P.sections.map((s) => {
    if (!Object.prototype.hasOwnProperty.call(SECTION_TYPES, s.type)) throw new Error('site: product ' + page.slug + ': unknown section type ' + s.type);
    return SECTION_TYPES[s.type](kit, s, ctx);
  }).join('');
  return { html: html, title: P.title, description: P.description, headings: kit.headings };
}

// ---- search keys ---------------------------------------------------------------------------------

/** An identifier written as inline code: letters, digits and . _ - / $, an optional trailing "()"; no sentences. */
const KEY_RE = /^[A-Za-z_$][\w$./-]{0,38}(\(\))?$/;

function codeKeys(text, into) {
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    if (!KEY_RE.test(m[1])) continue;
    const key = m[1].replace(/\(\)$/, '');
    if (key.length > 1 && into.indexOf(key) < 0) into.push(key);
  }
}

/**
 * The names a reader may search for that are not in a heading: the inline code of each ## / ### section of a
 * Markdown page (fenced code is skipped) and the names of a generated list ({{classes}}, {{components}}).
 * → { page: keys before the first section, byId: { headingId: keys } }. `headings` are the page's, from markdown().
 */
export function markdownKeys(source, headings, blockNames) {
  const sections = headings.filter((h) => h.level === 2 || h.level === 3);
  const result = { page: [], byId: {} };
  let target = result.page;
  let next = 0;
  let fence = false;
  let buffer = '';
  const flush = () => { codeKeys(buffer, target); buffer = ''; };
  for (const line of source.split('\n')) {
    if (/^```/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const heading = /^(#{2,3}) /.exec(line);
    if (heading && sections[next]) {
      flush();
      target = result.byId[sections[next].id] = [];
      next++;
      continue;
    }
    const block = /^\{\{([\w-]+)\}\}$/.exec(line);
    if (block && blockNames && blockNames[block[1]]) for (const name of blockNames[block[1]]) if (target.indexOf(name) < 0) target.push(name);
    buffer += line + '\n';
  }
  flush();
  return result;
}

/** The same for a product page: the inline code of the texts of each section (the hero has no heading: page level). */
function productKeys(page, lang, headings) {
  const result = { page: [], byId: {} };
  for (const s of json('site/products/' + page.slug + '/' + lang + '.json').sections) {
    const target = s.title && s.type !== 'hero' ? (result.byId[slug(s.title)] = []) : result.page;
    codeKeys(JSON.stringify(s).replace(/\\"/g, '"'), target);
  }
  return result;
}

// ---- pages --------------------------------------------------------------------------------------

/** The docs side navigation (pages that have a group), one block per layer. */
function navHtml(pages, lang, current, titles, t) {
  const groups = [];
  for (const page of pages.filter((p) => p.group)) {
    let group = groups.find((g) => g.name === page.group);
    if (!group) groups.push(group = { name: page.group, items: [] });
    group.items.push(page);
  }
  return groups.map((g) => '      <p class="sidenav__group">' + esc(t.groups[g.name]) + '</p>\n      <ul class="sidenav__list">' +
    g.items.map((p) => '<li><a class="sidenav__link" href="./' + p.slug + '.html"' + (p.slug === current ? ' aria-current="page"' : '') +
      '>' + esc((p.nav && p.nav[lang]) || titles[p.slug]) + '</a></li>').join('') + '</ul>').join('\n');
}

/** The global navigation: the layers' pages (each with the vfunc mark naming its layer), Docs, then the vani family (D-064). The current page's item gets aria-current (every doc page marks Docs). */
function gnbHtml(pages, page, t, lang) {
  const full = (layer) => 'layer ' + layer + ' · vfunc ' + ['core', 'ui', 'class'][layer - 1];
  const item = (href, label, current, layer) => '      <a class="topbar__link" href="' + href + '"' + (current ? ' aria-current="page"' : '') + '>' + esc(label) +
    (layer ? ' <span class="vf-mark topbar__layer" data-layer="' + layer + '" data-tip="' + full(layer) + '" role="img" aria-label="' + full(layer) + '">L' + layer + '</span>' : '') + '</a>';
  const docs = pages.find((p) => p.slug === 'getting-started');
  // The product pages are listed in the order of their layers.
  return pages.filter((p) => p.product).map((p, i) => item('./' + p.slug + '.html', p.slug, page.slug === p.slug, i + 1)).join('\n      <span class="topbar__sep" aria-hidden="true">|</span>\n') + '\n' +
    item('./' + docs.slug + '.html', t.docs, !!page.group) +
    pages.filter((p) => p.family).map((p) => '\n' + item('./' + p.slug + '.html', p.nav[lang], page.slug === p.slug)).join('') + '\n' +
    item('../projects/PromptBuilder/index.html?lang=' + lang, t.quickStart, false);
}

/** The gallery link in the top-right tools bar, right after the search icon. */
function galleryLinkHtml(pages, page, lang) {
  return pages.filter((p) => p.gallery).map((p) =>
    '        <a class="topbar__link" href="./' + p.slug + '.html" data-ref="vani-gallery"' +
    (page.slug === p.slug ? ' aria-current="page"' : '') + '>' + esc((p.nav && p.nav[lang]) || p.slug) + '</a>'
  ).join('\n');
}

function tocHtml(headings, t) {
  const items = headings.filter((h) => h.level === 2);
  if (!items.length) return '';
  return '      <p class="toc__title">' + esc(t.onThisPage) + '</p>\n      <ul class="toc__list">' +
    items.map((h) => '<li><a href="#' + esc(h.id) + '">' + esc(h.text.replace(/`/g, '')) + '</a></li>').join('') + '</ul>';
}

function fill(template, values) {
  return template.replace(/\{\{([a-zA-Z]+)\}\}/g, (all, key) => {
    if (!Object.prototype.hasOwnProperty.call(values, key)) throw new Error('site: template value missing: ' + key);
    return values[key];
  });
}

// The style sheets and scripts of the pages carry a stamp of their content: a browser (or the CDN of
// GitHub Pages) that kept the old file asks for the new one as soon as the page is read again.
function assetStamp() {
  const hash = createHash('sha256');
  for (const path of ['layer1/css/vfunc.tokens.css', 'site/assets/site-tokens.css', 'site/assets/site.css',
    'site/assets/theme-early.js', 'site/assets/site.js', 'site/assets/root.js']) hash.update(read(path));
  return hash.digest('hex').slice(0, 10);
}

/** The root path of the site for the <base> of 404.html: "" or undefined → "/", "/vfunc" → "/vfunc/". Only path characters. */
export function siteBase(value) {
  const path = String(value || '').trim().replace(/^\/+|\/+$/g, '');
  if (path && !/^[\w.~-]+(\/[\w.~-]+)*$/.test(path)) throw new Error('site: SITE_BASE_PATH is not a plain path: ' + value);
  return path ? '/' + path + '/' : '/';
}

export function buildSite(outDir) {
  const out = outDir || join(ROOT, 'build/out/site');
  const config = json('site/pages.json');
  const texts = json('site/i18n.json');
  const version = json('package.json').version;
  const template = read('site/templates/page.html');
  const stamp = assetStamp();
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const report = { pages: [], search: {} };
  for (const lang of config.languages) {
    const t = texts[lang];
    const other = config.languages.find((l) => l !== lang);
    const sources = {};
    const titles = {};
    for (const page of config.pages) {
      if (page.landing) {
        titles[page.slug] = json('site/landing/' + lang + '.json').title;
        continue;
      }
      if (page.product) {
        titles[page.slug] = json('site/products/' + page.slug + '/' + lang + '.json').title;
        continue;
      }
      if (page.gallery) {
        titles[page.slug] = json('site/gallery/' + lang + '.json').title;
        continue;
      }
      if (page.family) {
        titles[page.slug] = json('site/family/' + lang + '.json').title;
        continue;
      }
      const file = 'site/content/' + lang + '/' + page.slug + '.md';
      if (!existsSync(join(ROOT, file))) throw new Error('site: missing ' + file);
      // @VERSION@ in the text becomes the package version (exact versions in every example).
      sources[page.slug] = read(file).replace(/@CLASS_VERSION@/g, CLASS_VERSION).replace(/@VERSION@/g, version);
      titles[page.slug] = (/^# (.+)$/m.exec(sources[page.slug]) || [])[1] || page.slug;
    }
    const link = (href) => href.replace(/^([\w-]+)\.md(#.*)?$/, './$1.html$2');
    const blocks = {
      install: installBlock(lang, version, t),
      'class-install': classInstallBlock(lang, t),
      examples: examplesBlock(lang),
      'examples-test': testPromptBlock(lang, version, t),
      prompts: promptsBlock(lang, t),
      licenses: licensesBlock(lang),
      eval: evalBlock(lang),
      'example-runs': exampleRunsBlock(lang),
      bench: benchBlock(lang),
      components: componentsBlock(lang),
      classes: classesBlock(lang),
      ...aiBlocks(lang, version, t, link),
      ...tutorialBlocks(lang, version, t)
    };
    const search = [];
    mkdirSync(join(out, lang), { recursive: true });
    // Render every page first: the page that kept the old anchors of a split page needs the headings of the others.
    const docs = {};
    for (const page of config.pages) {
      // The landing page (D-048) comes from site/landing/<lang>.json, a product page (D-061) from
      // site/products/<slug>/<lang>.json; every other page from Markdown.
      docs[page.slug] = page.landing ? landingPage(lang, version, t, link)
        : page.product ? productPage(page, lang, version, t, link, config.pages)
          : page.gallery ? galleryPage(lang, version, t, link)
          : page.family ? familyPage(lang, version, t, link)
            : markdown(sources[page.slug], { blocks: blocks, copyLabel: t.copy, link: link });
    }
    for (const page of config.pages) {
      const doc = docs[page.slug];
      const isDoc = !!page.group;
      const firstPara = (/<p>([\s\S]*?)<\/p>/.exec(doc.html) || [])[1] || '';
      const description = page.landing || page.product || page.gallery || page.family ? esc(doc.description) : firstPara.replace(/<[^>]+>/g, '').slice(0, 160);
      // Old anchors of a page that was split (class.html#…): id → the page that has the section now (site.js redirects).
      const moved = {};
      for (const p of config.pages.filter((x) => x.anchorsFrom === page.slug)) for (const h of docs[p.slug].headings) moved[h.id] = p.slug;
      const sidenav = navHtml(config.pages, lang, page.slug, titles, t);
      const html = fill(template, {
        stamp: stamp,
        lang: lang,
        otherLang: other,
        otherHref: '../' + other + '/' + page.slug + '.html',
        other: esc(texts[other].lang),
        root: '../',
        title: esc(doc.title || titles[page.slug]),
        description: description,
        copiedLabel: esc(t.copied),
        skip: esc(t.skip),
        search: esc(t.search),
        searchPlaceholder: esc(t.searchPlaceholder),
        searchTitle: esc(t.searchTitle),
        searchClose: esc(t.searchClose),
        source: esc(t.source),
        theme: esc(t.theme),
        menu: esc(t.menu),
        siteNav: esc(t.siteNav),
        docsNav: esc(t.docsNav),
        onThisPage: esc(t.onThisPage),
        // The layers' pages may embed our own examples (D-061), so only they open frame-src.
        frameSrc: page.product ? "'self'" : "'none'",
        bodyData: Object.keys(moved).length ? ' data-moved="' + esc(JSON.stringify(moved)) + '"' : '',
        brandCurrent: page.landing ? ' aria-current="page"' : '',
        gnb: gnbHtml(config.pages, page, t, lang),
        galleryLink: galleryLinkHtml(config.pages, page, lang),
        // The docs navigation: the side column on wide screens, the end of the menu panel on phones.
        sidenav: isDoc ? '    <nav class="sidenav" id="site-nav" aria-label="' + esc(t.docsNav) + '">\n' + sidenav + '\n    </nav>\n' : '',
        menuDocs: isDoc ? '    <nav class="menu__docs" aria-label="' + esc(t.docsNav) + '">\n' + sidenav + '\n    </nav>\n' : '',
        layerLabel: isDoc ? '      <p class="page__layer">' + esc(t.groups[page.group]) + '</p>\n' : '',
        layout: isDoc ? 'layout' : 'layout layout--landing',
        main: page.landing ? 'page landing' : page.product ? 'page landing product' : page.gallery ? 'page landing vani-page' : page.family ? 'page landing family-page' : 'page',
        docs: esc(t.docs),
        content: doc.html,
        toc: isDoc ? tocHtml(doc.headings, t) : '',
        footer: esc(t.footer) + '<br>' + esc(t.disclaimer) + ' <a href="https://github.com/vidkid-indy/vfunc/blob/main/LICENSE" rel="noopener">LICENSE</a>',
        version: esc(version)
      });
      writeFileSync(join(out, lang, page.slug + '.html'), html);
      report.pages.push(lang + '/' + page.slug + '.html');
      const group = isDoc ? t.groups[page.group] : page.product ? t.groups[page.layer] + ' · ' + t.overview : page.gallery || page.family ? ((page.nav && page.nav[lang]) || page.slug) : '';
      // k: the identifiers written as inline code in the section (and the names of a generated list), so a search
      // for VSectionForm finds the page that documents it even though no heading has that name.
      const keys = page.landing || page.gallery || page.family ? { page: [], byId: {} } : page.product ? productKeys(page, lang, doc.headings)
        : markdownKeys(sources[page.slug], doc.headings, { classes: classList().map((c) => c.name), components: json('layer2/catalog.json').components.flatMap((c) => c.names) });
      const entry = { url: page.slug + '.html', title: titles[page.slug], group: group, headings: doc.headings.filter((h) => h.level <= 3).map((h) => {
        const k = keys.byId[h.id];
        return k && k.length ? { id: h.id, text: h.text.replace(/`/g, ''), k: k } : { id: h.id, text: h.text.replace(/`/g, '') };
      }) };
      if (keys.page.length) entry.k = keys.page;
      search.push(entry);
    }
    mkdirSync(join(out, 'assets'), { recursive: true });
    writeFileSync(join(out, 'assets', 'search-' + lang + '.json'), JSON.stringify({ noResults: t.noResults, pages: search }) + '\n');
    report.search[lang] = search.length;
  }

  // Language chooser at the root (no inline script: CSP). / 루트는 언어 선택
  const chooser = fill(read('site/templates/root.html'), { version: esc(version), stamp: stamp });
  writeFileSync(join(out, 'index.html'), chooser);
  // GitHub Pages shows 404.html at the missing address itself (/ko/missing.html), so its relative paths need a
  // <base> at the site root: SITE_BASE_PATH is the path the site is served under (the base_path output of
  // actions/configure-pages, e.g. "/vfunc"; empty with a custom domain or locally).
  writeFileSync(join(out, '404.html'), fill(read('site/templates/404.html'), { version: esc(version), stamp: stamp, base: esc(siteBase(process.env.SITE_BASE_PATH)) }));

  // Assets, the files the islands and examples need, and the AI references at the root.
  copyDir(join(SITE, 'assets'), join(out, 'assets'));
  // The tutorial's step pages and screenshots (they load ../../../layer1/… from the site root).
  copyDir(join(SITE, 'tutorial'), join(out, 'tutorial'));
  // The starter as one download for readers without Node (D-048). / Node 없이 받는 스타터
  mkdirSync(join(out, 'downloads'), { recursive: true });
  writeFileSync(join(out, 'downloads', 'vfunc-starter-' + version + '.zip'), zipFolder(join(ROOT, 'layer1/starter'), 'vfunc-starter'));
  for (const file of ['vfunc.esm.min.js', 'vfunc.esm.min.js.map']) {
    mkdirSync(join(out, 'lib'), { recursive: true });
    copyFileSync(join(ROOT, 'layer1/dist', file), join(out, 'lib', file));
  }
  copyDir(join(ROOT, 'layer1/dist'), join(out, 'layer1/dist'));
  copyDir(join(ROOT, 'layer1/css'), join(out, 'layer1/css'));
  copyDir(join(ROOT, 'layer1/examples'), join(out, 'layer1/examples'));
  // Layer 2: the built files and the examples with their relative paths (gallery, D-036).
  copyDir(join(ROOT, 'layer2/dist'), join(out, 'layer2/dist'));
  copyDir(join(ROOT, 'layer2/examples'), join(out, 'layer2/examples'));
  // Layer 3: the built files (and the editor data) and the examples (D-049).
  copyDir(join(ROOT, 'layer3/dist'), join(out, 'layer3/dist'));
  copyDir(join(ROOT, 'layer3/examples'), join(out, 'layer3/examples'));
  // The vani family's learning app runs on the site, at the same place beside layer1/ and layer2/ (D-064).
  copyDir(join(ROOT, 'projects/LearnVfuncWithVani'), join(out, 'projects/LearnVfuncWithVani'), (name) => name === 'test');
  copyDir(join(ROOT, 'projects/PromptBuilder'), join(out, 'projects/PromptBuilder'), (name) => name === 'test' || name === 'scripts' || name === 'exports');
  // The evaluation set is repository tooling: the site shows its results table only (D-024).
  copyDir(join(ROOT, 'layer1/ai'), join(out, 'ai'), (name, path) => name === 'eval' && dirname(path) === join(ROOT, 'layer1/ai'));
  // The layer 2 kit joins the same language folders, as in the npm package (D-034 9).
  copyDir(join(ROOT, 'layer2/ai'), join(out, 'ai'));
  copyDir(join(ROOT, 'layer3/ai'), join(out, 'ai'));
  for (const lang of config.languages) writeFileSync(join(out, 'ai', lang, 'prompt-test-examples.md'), testPrompt(lang, version));
  for (const file of ['llms.txt', 'llms.ko.txt', 'llms-full.txt']) copyFileSync(join(ROOT, 'layer1/ai', file), join(out, file));
  for (const file of ['llms-class.txt', 'llms-class.ko.txt', 'llms-class-full.txt']) copyFileSync(join(ROOT, 'layer3/ai', file), join(out, file));
  writeFileSync(join(out, '.nojekyll'), '');
  return { out: out, pages: report.pages, version: version };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const i = process.argv.indexOf('--out');
  try {
    const result = buildSite(i > 0 ? process.argv[i + 1] : undefined);
    console.log('site: ' + result.pages.length + ' pages → ' + relative(ROOT, result.out) + ' (v' + result.version + ')');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
