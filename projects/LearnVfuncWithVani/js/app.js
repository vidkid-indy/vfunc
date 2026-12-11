// SPDX-License-Identifier: Apache-2.0
// Bootstrap: languages, the published parts (topbar, intro), the components, the router.
// The only module that knows every part of the page.
import vf from './vf.js';
import { NODES, nodeById, nextNode } from './data/tree.js';
import { progress, select } from './store.js';
import { pathBar } from './components/paths.js';
import { overall } from './components/overall.js';
import { treeView } from './components/tree.js';
import { nodeCard } from './components/card.js';
import { loadClassVersion } from './versions.js';

const LOCALE_KEY = 'learn-vfunc-with-vani.locale';
const OLD_LOCALE_KEY = 'vani-skilltree.locale'; // the name before 0.1.0 (Vani Skill Tree)
try {
  if (localStorage.getItem(LOCALE_KEY) === null && localStorage.getItem(OLD_LOCALE_KEY) !== null) {
    localStorage.setItem(LOCALE_KEY, localStorage.getItem(OLD_LOCALE_KEY));
  }
} catch (e) { /* storage blocked: the browser language decides */ }

await vf.i18n.setup({
  locales: ['ko', 'en'],
  fallback: 'en',
  load: (l) => fetch(new URL('../locales/' + l + '.json', import.meta.url)).then((r) => r.json()),
  persist: LOCALE_KEY
});

// The topbar and the footer are published HTML: adopt them as they are.
const topbar = vf.attach('#topbar', {
  delegates: [{ selector: '[data-action="lang"]', eventType: 'click',
    onEvent: (e) => vf.i18n.set(e.target.getAttribute('data-lang')) }]
});
const footer = vf.attach('#footer', {});
const mark = vf.attach('#mark', { render: () => vf.vsMark('ui') }); // this app uses layer 1 and 2

/** The parts of the published HTML that depend on the language or on the running vfunc. */
function syncPage() {
  const lang = vf.i18n.locale() === 'ko' ? 'ko' : 'en';
  ['ko', 'en'].forEach((l) => topbar.ids['lang-' + l].setAttribute('aria-pressed', String(l === lang)));
  // Relative to /projects/LearnVfuncWithVani/ on the vfunc site.
  topbar.refs.site.setAttribute('href', '../../' + lang + '/');
  footer.refs.family.setAttribute('href', '../../' + lang + '/family.html');
  footer.refs.made.textContent = vf.t('footer.made', { version: vf.version });
  document.title = vf.t('app.docTitle');
}

// A node address (#/n/l1-reuse) opens that node; the home address opens the next recommended one.
const router = vf.router({
  mode: 'hash',
  routes: {
    '/': () => select(nextNode(progress.get('done'), progress.get('path')) || NODES[0].id),
    '/n/:id': (ctx) => { if (nodeById(ctx.params.id)) select(ctx.params.id); else router.replace('/'); }
  },
  notFound: () => router.replace('/')
});

const parts = [mark, pathBar(), overall()];
const tree = treeView(router);
const card = nodeCard(router);
tree.mount('#tree');
card.mount('#card-slot');
parts.push(tree, card);

vf.i18n.apply();
syncPage();
vf.i18n.subscribe(() => {
  vf.i18n.apply();
  syncPage();
  parts.forEach((p) => p.refresh());
});

router.start();

// The vfunc-class version for the layer 3 requests; the card says it once it is known.
loadClassVersion().then((changed) => { if (changed) card.refresh(); });
