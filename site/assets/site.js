// SPDX-License-Identifier: Apache-2.0
//
// The site's "islands": the pages are static HTML built from Markdown, and vfunc controls only the
// parts that need behaviour — "keep your HTML, control only what you need", on our own site.
// 사이트의 섬: 페이지는 정적 HTML이고, 동작이 필요한 곳만 vfunc가 제어합니다.
import vf from '../lib/vfunc.esm.min.js';

const body = document.body;
const lang = body.getAttribute('data-lang') || 'en';
const store = {
  get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ } }
};

// 1. Theme: system → light → dark. The attribute on <html> is all; tokens do the rest.
const THEMES = ['system', 'light', 'dark'];
vf.attach('#theme-toggle', {
  delegates: [{
    selector: '[data-action="theme"]',
    eventType: 'click',
    onEvent: (e) => {
      const current = document.documentElement.getAttribute('data-theme') || 'system';
      const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
      if (next === 'system') document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', next);
      store.set('vf-site-theme', next);
      e.target.setAttribute('data-state', next);
      e.target.setAttribute('title', next);
    }
  }],
  onMount: (inst) => inst.$node.setAttribute('data-state', document.documentElement.getAttribute('data-theme') || 'system')
});

// 2. The menu panel on phones: the same items as the top bar, then the docs navigation. / 휴대폰의 메뉴
vf.attach('#nav-toggle', {
  delegates: [{
    selector: '[data-action="nav"]',
    eventType: 'click',
    onEvent: (e) => {
      const open = e.target.getAttribute('aria-expanded') !== 'true';
      e.target.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.getElementById('site-menu').setAttribute('data-state', open ? 'open' : 'closed');
    }
  }]
});

// 2b. A page that was split keeps its old anchors: class.html#<id> goes to the page that has the section now.
// The build writes the map (id → page) in data-moved. / 나눈 페이지의 옛 앵커는 새 페이지의 같은 절로
const moved = body.getAttribute('data-moved');
if (moved && window.location.hash.length > 1) {
  try {
    const target = JSON.parse(moved)[decodeURIComponent(window.location.hash.slice(1))];
    if (typeof target === 'string' && /^[\w-]+$/.test(target)) window.location.replace('./' + target + '.html' + window.location.hash);
  } catch (e) { /* not an anchor of the map */ }
}

// 3. Remember the language when the reader switches. / 언어 전환을 기억
const other = vf.$('[data-ref="other-lang"]');
if (other) other.addEventListener('click', () => store.set('vf-site-lang', other.getAttribute('hreflang')));
store.set('vf-site-lang', lang);

// 3b. The addresses in the "give these first" block are of this site: @SITE@ becomes its root (this page's parent
// folder), so the copied text works wherever the site is served. / "먼저 줄 것" 블록의 주소는 이 사이트의 것
const siteRoot = new URL('../', window.location.href).href.replace(/\/$/, '');
for (const el of vf.$$('[data-site-text]')) el.textContent = el.textContent.split('@SITE@').join(siteRoot);

// 4. Copy buttons on every code block and prompt. / 코드 블록 복사 버튼
vf.attach('#content', {
  delegates: [{
    selector: '[data-action="copy"]',
    eventType: 'click',
    onEvent: (e) => {
      const block = e.target.closest('[data-copy-root]');
      const code = block ? block.querySelector('pre') : null;
      if (!code) return;
      const label = e.target.textContent;
      const done = () => {
        e.target.textContent = body.getAttribute('data-copied-label') || 'Copied';
        e.target.setAttribute('data-state', 'copied');
        setTimeout(() => { e.target.textContent = label; e.target.removeAttribute('data-state'); }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.textContent).then(done, () => {});
    }
  }]
});

// 5. Search: an icon in the top bar (or the "/" key) opens a dialog at the top. The index has the titles
// and headings of every page of this language with the layer each belongs to; it is loaded on first use.
// / 검색: 상단 아이콘(또는 / 키)이 대화상자를 엽니다. 색인은 처음 열 때 불러옴
const dialog = document.getElementById('search-dialog');
const opener = document.getElementById('search-open');
const queryInput = vf.$('[data-ref="query"]');
let index = null;
const loadIndex = () => (index ? Promise.resolve(index)
  : fetch(new URL('search-' + lang + '.json', import.meta.url)).then((r) => r.json()).then((data) => (index = data)));
// The aria-live element stays in the page; only its inside is rendered. / 알림 영역은 그대로, 안쪽만 그림
const results = vf.attach('#search-results', {
  state: { query: '', hits: [], empty: '' },
  render: (s) => vf.html`
      ${!s.query ? '' : s.hits.length === 0 ? vf.html`<p class="search-results__empty">${s.empty}</p>` : vf.html`
        <ul class="search-results__list">${s.hits.map((h) => vf.html`
          <li><a class="search-results__link" data-ref="hit" href="${h.href}"><span class="search-results__title">${h.title}${h.section ? vf.html` <span class="muted">· ${h.section}</span>` : ''}${h.key ? vf.html` <span class="muted">— </span><code class="search-results__key">${h.key}</code>` : ''}</span>${h.group ? vf.html`<span class="search-results__group">${h.group}</span>` : ''}</a></li>`)}</ul>`}`,
  onUpdate: (inst) => inst.$node.setAttribute('data-state', inst.state.query ? 'open' : 'closed')
});

function search(query) {
  const q = query.trim().toLowerCase();
  if (!q) return results.setState({ query: '', hits: [] });
  loadIndex().then((data) => {
    const pages = [];
    const sections = [];
    const keyed = [];
    // The best of a list of names (the inline code of a section): an exact match, then a prefix, then a substring.
    const bestKey = (list) => {
      let best = null;
      for (const name of list || []) {
        const at = name.toLowerCase().indexOf(q);
        const rank = at < 0 ? -1 : name.length === q.length ? 0 : at === 0 ? 1 : 2;
        if (rank >= 0 && (!best || rank < best.rank)) best = { rank: rank, name: name };
      }
      return best;
    };
    for (const page of data.pages) {
      if (page.title.toLowerCase().indexOf(q) >= 0) pages.push({ href: './' + page.url, title: page.title, section: '', group: page.group });
      const pageKey = bestKey(page.k);
      if (pageKey) keyed.push({ rank: pageKey.rank, hit: { href: './' + page.url, title: page.title, section: '', key: pageKey.name, group: page.group } });
      for (const h of page.headings) {
        if (h.text.toLowerCase().indexOf(q) >= 0 && h.text !== page.title) { sections.push({ href: './' + page.url + '#' + h.id, title: page.title, section: h.text, group: page.group }); continue; }
        const key = bestKey(h.k);
        if (key) keyed.push({ rank: key.rank, hit: { href: './' + page.url + '#' + h.id, title: page.title, section: h.text === page.title ? '' : h.text, key: key.name, group: page.group } });
      }
    }
    // Page titles, then section headings, then names from the text (exact, prefix, substring; the order of the pages
    // otherwise). Ignore an answer that a newer keystroke has replaced.
    keyed.sort((a, b) => a.rank - b.rank);
    const hits = pages.concat(sections, keyed.map((x) => x.hit)).slice(0, 12);
    if (queryInput.value.trim().toLowerCase() === q) results.setState({ query: q, hits: hits, empty: data.noResults });
  });
}

function openSearch() {
  if (!dialog || dialog.open) return;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  queryInput.focus();
  queryInput.select();
  loadIndex().catch(() => {});
}
// Closing by any way (Esc, the button, a click outside, a chosen result) clears the box and returns focus to the icon.
function resetSearch() {
  queryInput.value = '';
  results.setState({ query: '', hits: [] });
  if (opener) opener.focus();
}
function closeSearch() {
  if (!dialog || !dialog.open) return;
  dialog.close();
  resetSearch(); // the close event comes a moment later; do not wait for it
}
if (dialog) {
  dialog.addEventListener('close', resetSearch); // the browser's own ways to close
  dialog.addEventListener('click', (event) => { if (event.target === dialog) closeSearch(); });
}

vf.attach('#search-open', {
  delegates: [{ selector: '[data-action="search-open"]', eventType: 'click', onEvent: openSearch }]
});
vf.attach('#site-search', {
  delegates: [
    { selector: '[data-action="search"]', eventType: 'input', onEvent: (e) => search(e.event.target.value) },
    { selector: '[data-action="search"]', eventType: 'submit', onEvent: (e) => {
      e.event.preventDefault();
      const first = vf.$('[data-ref="hit"]');
      if (first) { closeSearch(); window.location.href = first.getAttribute('href'); }
    } },
    { selector: '[data-action="search-close"]', eventType: 'click', onEvent: closeSearch },
    // A result on the page you are reading changes only the hash: close the dialog before the jump.
    { selector: '[data-ref="hit"]', eventType: 'click', onEvent: closeSearch },
    // Arrow keys: the box → the results → back; Enter follows the focused result (a link), or the first one from the box.
    { selector: '[data-action="search"]', eventType: 'keydown', onEvent: (e) => {
      const key = e.event.key;
      if (key === 'Escape') { e.event.preventDefault(); closeSearch(); return; }
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      const list = vf.$$('[data-ref="hit"]');
      const at = list.indexOf(document.activeElement);
      const next = key === 'ArrowDown' ? list[at + 1] : at > 0 ? list[at - 1] : queryInput;
      if (!list.length) return;
      e.event.preventDefault();
      if (next) next.focus();
    } }
  ]
});
document.addEventListener('keydown', (event) => {
  const target = event.target;
  const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    openSearch();
  }
});

// 5b. Showcase tabs on the product pages (WAI-ARIA tabs: arrow keys, Home, End). The result of an example is an
// iframe made when its tab is first shown, so only the tabs that were opened load their example.
// / 쇼케이스 탭. 결과 iframe은 탭을 처음 보일 때 만듭니다
function makeFrame(holder) {
  // No sandbox: the examples need scripts and the same origin (their CSP and module files), and a sandbox with both
  // allow-scripts and allow-same-origin protects nothing (Chromium warns). The page is of this site (CSP frame-src 'self').
  const frame = document.createElement('iframe');
  frame.className = 'showcase__iframe';
  frame.title = holder.getAttribute('data-title') || '';
  frame.loading = 'lazy';
  frame.src = holder.getAttribute('data-src');
  holder.removeAttribute('data-src');
  holder.appendChild(frame);
}
function showTab(root, tab) {
  for (const other of vf.$$('[role="tab"]', root)) {
    const on = other === tab;
    other.setAttribute('aria-selected', on ? 'true' : 'false');
    other.setAttribute('tabindex', on ? '0' : '-1');
    const panel = document.getElementById(other.getAttribute('aria-controls'));
    if (panel) panel.hidden = !on;
  }
  const holder = vf.$('[data-src]', document.getElementById(tab.getAttribute('aria-controls')));
  if (holder) makeFrame(holder);
}
// Results of the prompt that tests every example: the filters hide the runs (rows, matrix columns, issues)
// that do not match; the severity filter applies to the issues only.
// / 예제 전체 시험 결과: 필터에 맞지 않는 실행(행, 표의 열, 문제)을 숨김. 심각도는 문제 표에만
for (const root of vf.$$('[data-runs]')) {
  const apply = () => {
    const chosen = {};
    for (const field of vf.$$('select', root)) if (field.value) chosen[field.name] = field.value;
    const matches = (el) => Object.keys(chosen).every((name) => name === 'severity' || el.getAttribute('data-' + name) === chosen[name]);
    const runs = vf.$$('tr[data-run][data-llm]:not([data-severity])', root);
    const shown = new Set(runs.filter(matches).map((el) => el.getAttribute('data-run')));
    for (const el of vf.$$('[data-run]', root)) {
      const severityOk = !el.hasAttribute('data-severity') || !chosen.severity || el.getAttribute('data-severity') === chosen.severity;
      el.hidden = !shown.has(el.getAttribute('data-run')) || !severityOk;
    }
    const count = vf.$('[data-ref="count"]', root);
    if (count) count.textContent = count.getAttribute('data-template').replace('{shown}', shown.size).replace('{total}', runs.length);
  };
  vf.attach(root, { delegates: [{ selector: '[data-action="filter"]', eventType: 'change', onEvent: apply }] });
}
// A page of ours shown only when the reader asks (the button): the gallery on the vfunc-ui page.
for (const root of vf.$$('[data-embed]')) {
  vf.attach(root, {
    delegates: [{ selector: '[data-action="embed-show"]', eventType: 'click', onEvent: (e) => {
      const holder = vf.$('[data-src]', root);
      if (holder) { makeFrame(holder); holder.hidden = false; }
      e.target.setAttribute('aria-expanded', 'true'); // the button stays (focus stays); a second click finds nothing to load
    } }]
  });
}
for (const root of vf.$$('[data-showcase]')) {
  vf.attach(root, {
    delegates: [
      { selector: '[data-action="tab"]', eventType: 'click', onEvent: (e) => showTab(root, e.target) },
      { selector: '[data-action="tab"]', eventType: 'keydown', onEvent: (e) => {
        const tabs = vf.$$('[role="tab"]', root);
        const at = tabs.indexOf(e.target);
        const key = e.event.key;
        const next = key === 'ArrowRight' || key === 'ArrowDown' ? tabs[(at + 1) % tabs.length]
          : key === 'ArrowLeft' || key === 'ArrowUp' ? tabs[(at + tabs.length - 1) % tabs.length]
            : key === 'Home' ? tabs[0] : key === 'End' ? tabs[tabs.length - 1] : null;
        if (!next) return;
        e.event.preventDefault();
        next.focus();
        showTab(root, next);
      } }
    ],
    onMount: (inst) => { const first = vf.$('[role="tab"][aria-selected="true"]', inst.$node); if (first) showTab(inst.$node, first); }
  });
}

// 6. The landing page demos: the components the code blocks show, escaping included. One greeter, used alone,
// twice in the reuse and module tabs, and twice inside an outer component that lays them out. The texts are the
// page's own (data-* from site/landing/<lang>.json). / 랜딩 데모. 같은 컴포넌트를 여러 곳에서 씁니다. 문구는 페이지의 data-* 속성
const demoTexts = (root) => ({ name: root.getAttribute('data-name'), hello: root.getAttribute('data-hello'), clicks: root.getAttribute('data-clicks') });
const greeterOptions = (L, start, id) => ({
  state: { name: start, count: 0 },
  render: (s) => vf.html`
        <label class="demo__field">${L.name} <input class="demo__input" id="${id}" name="name" value="${s.name}" data-action="name" autocomplete="off"></label>
        <p class="demo__output" data-ref="greeting">${L.hello}, <strong>${s.name}</strong>!</p>
        <p><button class="demo__button" type="button" data-action="add">+1</button> <span data-ref="count">${s.count}</span>${lang === 'ko' ? '' : ' '}${L.clicks}</p>`,
  delegates: [
    { selector: '[data-action="name"]', eventType: 'input', onEvent: (e) => { e.sender.name = e.target.value; } },
    { selector: '[data-action="add"]', eventType: 'click', onEvent: (e) => { e.sender.count++; } }
  ]
});
const live = (inst) => inst.$node.setAttribute('data-state', 'live');
for (const selector of ['#home-demo', '#home-demo1', '#home-demo2', '#home-demo3', '#home-demo4']) {
  const root = vf.$(selector);
  // Ids stay unique: each box makes its own from its own id.
  if (root) vf.attach(root, Object.assign({ onMount: live }, greeterOptions(demoTexts(root), root.getAttribute('data-start'), root.id + '-name')));
}
const panelRoot = vf.$('#home-panel');
if (panelRoot) {
  const L = demoTexts(panelRoot);
  const child = (n, start) => vf.vfunc(Object.assign({ opts: { className: 'demo', id: 'home-child' + n } }, greeterOptions(L, start, 'home-child' + n + '-name')));
  const greeter1 = child(1, 'vfunc');
  const greeter2 = child(2, panelRoot.getAttribute('data-second'));
  const radio = (value, layout) => vf.html`<label class="demo-panel__option"><input type="radio" id="home-layout-${value}" name="home-layout" value="${value}" data-action="layout" ${layout === value ? 'checked' : ''}> ${panelRoot.getAttribute('data-' + value)}</label>`;
  vf.attach(panelRoot, {
    state: { layout: 'column' },
    render: (s) => vf.html`
        <p class="demo-panel__options">${radio('row', s.layout)} ${radio('column', s.layout)}</p>
        <div class="demo-panel__list" data-layout="${s.layout}">
          <div id="home-slot1"></div>
          <div id="home-slot2"></div>
        </div>`,
    childs: [{ targetId: 'home-slot1', component: greeter1 }, { targetId: 'home-slot2', component: greeter2 }],
    onMount: live,
    delegates: [{ selector: '[data-action="layout"]', eventType: 'change', onEvent: (e) => { e.sender.layout = e.target.value; } }]
  });
}

// 7. Vani Gallery: category filtering and lightbox modal. / 바니 갤러리: 카테고리 필터와 크게 보기 모달
const vaniGallery = vf.$('#vani-gallery');
if (vaniGallery) {
  const lb = document.getElementById('vani-lightbox');
  const lbImg = vf.$('[data-ref="lb-img"]', lb);
  const lbCat = vf.$('[data-ref="lb-cat"]', lb);
  const lbTitle = vf.$('[data-ref="lb-title"]', lb);
  const lbCaption = vf.$('[data-ref="lb-caption"]', lb);
  const lbWhere = vf.$('[data-ref="lb-where"]', lb);
  const lbCounter = vf.$('[data-ref="lb-counter"]', lb);
  const whereLabel = lb.getAttribute('data-where-label') || '';
  const counterTpl = lb.getAttribute('data-counter-tpl') || '{current} / {total}';
  let activeTrigger = null;
  let activeList = [];
  let activePos = 0;

  const visibleTriggers = () => vf.$$('[data-ref="vani-card"]', vaniGallery)
    .filter((card) => !card.hidden)
    .map((card) => vf.$('[data-action="vani-open"]', card))
    .filter(Boolean);

  const showSlide = (pos) => {
    if (!activeList.length) return;
    activePos = (pos + activeList.length) % activeList.length;
    const btn = activeList[activePos];
    lbImg.src = btn.getAttribute('data-src') || '';
    lbImg.alt = btn.getAttribute('data-title') || '';
    lbCat.textContent = btn.getAttribute('data-cat-label') || '';
    lbTitle.textContent = btn.getAttribute('data-title') || '';
    lbCaption.textContent = btn.getAttribute('data-caption') || '';
    lbWhere.textContent = (whereLabel ? whereLabel + ': ' : '') + (btn.getAttribute('data-where') || '');
    lbCounter.textContent = counterTpl.replace('{current}', String(activePos + 1)).replace('{total}', String(activeList.length));
  };

  const closeLightbox = () => {
    if (lb.open && typeof lb.close === 'function') lb.close();
    else lb.removeAttribute('open');
    if (activeTrigger) activeTrigger.focus();
  };

  lb.addEventListener('close', () => { if (activeTrigger) activeTrigger.focus(); });
  lb.addEventListener('click', (event) => { if (event.target === lb) closeLightbox(); });

  vf.attach(vaniGallery, {
    delegates: [
      { selector: '[data-action="vani-filter"]', eventType: 'click', onEvent: (e) => {
        const cat = e.target.getAttribute('data-cat');
        for (const btn of vf.$$('[data-action="vani-filter"]', vaniGallery)) {
          btn.setAttribute('aria-pressed', btn === e.target ? 'true' : 'false');
        }
        for (const card of vf.$$('[data-ref="vani-card"]', vaniGallery)) {
          card.hidden = cat !== 'all' && card.getAttribute('data-cat') !== cat;
        }
      } },
      { selector: '[data-action="vani-open"]', eventType: 'click', onEvent: (e) => {
        activeTrigger = e.target;
        activeList = visibleTriggers();
        const at = activeList.indexOf(e.target);
        showSlide(at >= 0 ? at : 0);
        if (typeof lb.showModal === 'function') lb.showModal();
        else lb.setAttribute('open', '');
      } },
      { selector: '[data-action="vani-prev"]', eventType: 'click', onEvent: () => showSlide(activePos - 1) },
      { selector: '[data-action="vani-next"]', eventType: 'click', onEvent: () => showSlide(activePos + 1) },
      { selector: '[data-action="vani-close"]', eventType: 'click', onEvent: closeLightbox },
      { selector: '#vani-lightbox', eventType: 'keydown', onEvent: (e) => {
        const key = e.event.key;
        if (key === 'ArrowLeft') { e.event.preventDefault(); showSlide(activePos - 1); }
        else if (key === 'ArrowRight') { e.event.preventDefault(); showSlide(activePos + 1); }
        else if (key === 'Escape') { e.event.preventDefault(); closeLightbox(); }
      } }
    ]
  });
}
