// SPDX-License-Identifier: Apache-2.0
// The shell (D-049 9): VNavTree, the menu as a tree of links, and VApplication, the header, sidebar,
// main area and footer with a router and canEnter.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click, captureWarnings } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass, VControl, VApplication, VNavTree, VContainer } from '../src/index.js';

const ITEMS = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'people', label: 'People', children: [
    { id: 'users', label: 'Users', href: '#/users' },
    { id: 'groups', label: 'Groups', children: [{ id: 'admins', label: 'Admins', href: '#/groups/admins' }] }
  ] },
  { id: 'about', label: 'About', href: '#/about' },
  { id: 'help', label: 'Help <b>' , disabled: true }
];

function host() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

test('VApplication mark (D-062): vf.vsMark("class") after the title when mark is true, nothing otherwise', async () => {
  const plain = new VApplication({ title: 'Admin <b>' });
  await plain.mount(host());
  assert.equal(plain.$node.querySelector('.vf-mark'), null, 'the default is no mark');
  assert.equal(plain.$node.querySelector('.v-app__title').textContent, 'Admin <b>');
  plain.destroy();
  const marked = new VApplication({ title: 'Admin <b>', mark: true });
  await marked.mount(host());
  const title = marked.$node.querySelector('.v-app__title');
  assert.equal(title.querySelector('b'), null, 'the title is still escaped');
  const mark = title.querySelector('a.vf-mark');
  assert.ok(mark, 'the mark is inside the title');
  assert.equal(mark.getAttribute('data-layer'), 'class');
  assert.equal(mark.textContent, 'vfunc class');
  assert.equal(title.textContent, 'Admin <b> vfunc class');
  assert.equal(title.firstChild.nodeType, 3, 'the title text comes first');
  assert.equal(VApplication.meta.props.mark.default, false);
  marked.setState({ title: 'Other' });
  await flush();
  assert.equal(marked.$node.querySelector('.v-app__title a.vf-mark') !== null, true, 'it stays through a new draw');
  marked.destroy();
});

function key(target, name) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

const at = (tree, id) => tree.$node.querySelector('[data-id="' + id + '"]');
const focusedId = () => document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-id') : null;
const tabStops = (tree) => Array.from(tree.$node.querySelectorAll('[data-id]')).filter((el) => el.getAttribute('tabindex') === '0');

async function makeTree(props) {
  const tree = new VNavTree(Object.assign({ items: ITEMS }, props));
  await tree.mount(host());
  await flush();
  return tree;
}

// --- VNavTree ---------------------------------------------------------------------------------

test('VNavTree: a nav with a name, links for leaves, buttons with aria-expanded for groups', async () => {
  const tree = await makeTree();
  assert.equal(tree.$node.tagName, 'NAV');
  assert.equal(tree.$node.getAttribute('aria-label'), 'Main menu');
  const link = at(tree, 'home');
  assert.equal(link.tagName, 'A');
  assert.equal(link.getAttribute('href'), '#/');
  assert.equal(link.hasAttribute('data-link'), true, 'the router follows it');
  const group = at(tree, 'people');
  assert.equal(group.tagName, 'BUTTON');
  assert.equal(group.getAttribute('aria-expanded'), 'false');
  const list = tree.$node.querySelector('#' + group.getAttribute('aria-controls'));
  assert.equal(list.hasAttribute('hidden'), true);
  assert.equal(at(tree, 'help').tagName, 'BUTTON');
  assert.equal(at(tree, 'help').disabled, true);
  assert.equal(at(tree, 'help').textContent, 'Help <b>', 'labels are text');
  assert.equal(new VNavTree({ items: ITEMS, label: 'Sections' }).$node.getAttribute('aria-label'), 'Sections');
  tree.destroy();
});

test('VNavTree: an href goes through vf.safeUrl', async () => {
  const tree = await makeTree({ items: [{ id: 'x', label: 'X', href: 'javascript:alert(1)' }] });
  assert.equal(at(tree, 'x').getAttribute('href'), '#');
  tree.destroy();
});

test('VNavTree: the current item has aria-current and its groups are open; setting it later opens them too', async () => {
  const tree = await makeTree({ current: 'admins' });
  assert.equal(at(tree, 'admins').getAttribute('aria-current'), 'page');
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'true');
  assert.equal(at(tree, 'groups').getAttribute('aria-expanded'), 'true');
  assert.equal(tabStops(tree).length, 1);
  assert.equal(tabStops(tree)[0].getAttribute('data-id'), 'admins', 'the current item is the tab stop');
  tree.setProps({ current: 'home' });
  await flush();
  assert.equal(at(tree, 'home').getAttribute('aria-current'), 'page');
  assert.equal(at(tree, 'admins').hasAttribute('aria-current'), false);
  const other = await makeTree();
  other.setProps({ current: 'users' });
  await flush();
  assert.equal(at(other, 'people').getAttribute('aria-expanded'), 'true');
  tree.destroy(); other.destroy();
});

test('VNavTree: setValue(id) sets the current item (its groups open) without a select event; getValue gives it back', async () => {
  const tree = await makeTree();
  const log = [];
  tree.on('select', (e) => log.push(e.data));
  tree.setValue('admins');
  await flush();
  assert.equal(tree.getValue(), 'admins');
  assert.equal(tree.state.current, 'admins');
  assert.equal(tree.state.value, undefined, 'no stray value prop');
  assert.equal(at(tree, 'admins').getAttribute('aria-current'), 'page');
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'true');
  assert.equal(at(tree, 'groups').getAttribute('aria-expanded'), 'true');
  assert.equal(tree.toJSON().props.current, 'admins');
  assert.deepEqual(log, [], 'setValue is not an event');
  tree.destroy();
});

test('VNavTree: clicking a group opens and closes it; expand, collapse and toggle do the same', async () => {
  const tree = await makeTree();
  click(at(tree, 'people'));
  await flush();
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'true');
  click(at(tree, 'people'));
  await flush();
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'false');
  tree.expand('people');
  tree.expand('groups');
  await flush();
  assert.equal(at(tree, 'groups').getAttribute('aria-expanded'), 'true');
  tree.collapse('groups');
  tree.toggle('people');
  await flush();
  assert.equal(at(tree, 'groups').getAttribute('aria-expanded'), 'false');
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'false');
  tree.toggle('people', true);
  await flush();
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'true');
  tree.destroy();
});

test('VNavTree: clicking a link fires select with the id and href and makes it current', async () => {
  const tree = await makeTree();
  tree.expand('people');
  await flush();
  const log = [];
  tree.on('select', (e) => log.push(e.data));
  const link = at(tree, 'users');
  link.addEventListener('click', (e) => e.preventDefault());
  click(link);
  await flush();
  assert.deepEqual(log, [{ id: 'users', href: '#/users' }]);
  assert.equal(at(tree, 'users').getAttribute('aria-current'), 'page');
  assert.equal(tree.getValue(), 'users');
  click(at(tree, 'help'));
  assert.equal(log.length, 1, 'a disabled item does nothing');
  tree.destroy();
});

test('VNavTree: arrow keys move between the visible items, Home and End go to the ends', async () => {
  const tree = await makeTree();
  const press = async (id, name) => { key(at(tree, id), name); await flush(); };
  await press('home', 'ArrowDown');
  assert.equal(focusedId(), 'people');
  await press('people', 'ArrowDown');
  assert.equal(focusedId(), 'about', 'the hidden children are skipped');
  await press('about', 'End');
  assert.equal(focusedId(), 'about', 'End stops at the last item that can be reached: the disabled one is skipped');
  await press('help', 'Home');
  assert.equal(focusedId(), 'home');
  await press('home', 'ArrowUp');
  assert.equal(focusedId(), 'home', 'stays at the top');
  assert.equal(tabStops(tree).length, 1);
  assert.equal(tabStops(tree)[0].getAttribute('data-id'), 'home');
  tree.destroy();
});

test('VNavTree: right arrow opens a group and then goes in, left arrow closes it or goes to the parent', async () => {
  const tree = await makeTree();
  at(tree, 'people').focus();
  key(at(tree, 'people'), 'ArrowRight');
  await flush();
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'true');
  key(at(tree, 'people'), 'ArrowRight');
  await flush();
  assert.equal(focusedId(), 'users', 'goes to the first child');
  key(at(tree, 'users'), 'ArrowLeft');
  await flush();
  assert.equal(focusedId(), 'people', 'back to the parent');
  key(at(tree, 'people'), 'ArrowLeft');
  await flush();
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'false', 'a second left closes it');
  at(tree, 'home').focus();
  key(at(tree, 'home'), 'ArrowRight');
  await flush();
  assert.equal(focusedId(), 'home', 'right on a leaf does nothing');
  assert.equal(at(tree, 'people').getAttribute('aria-expanded'), 'false');
  tree.destroy();
});

// --- VApplication -----------------------------------------------------------------------------

// A hash set before the app exists still fires its hashchange a moment later: wait for it.
beforeEach(async () => {
  window.location.hash = '';
  await new Promise((resolve) => setTimeout(resolve, 10));
});

function Form(name, log) {
  return VClass.extend({
    template: (s) => vf.html`<p class="page">${name} ${JSON.stringify(s.params)} ${JSON.stringify(s.query)}</p>`,
    onDestroy() { if (log) log.push(name + ' destroy'); }
  }, { meta: { name: 'VPage' + name } });
}

async function makeApp(extra) {
  const log = [];
  const Users = Form('Users', log);
  const Home = Form('Home', log);
  const Missing = Form('Missing', log);
  const App = VApplication.extend(extra && extra.members || {}, { meta: { name: 'VApp' + Math.random().toString(36).slice(2) } });
  const app = new App(Object.assign({
    title: 'Admin',
    menu: [{ id: 'home', label: 'Home', route: '/' }, { id: 'people', label: 'People', children: [{ id: 'users', label: 'Users', route: '/users/:id' }] }],
    routes: { '/': Home, '/users/:id': Users },
    notFound: Missing
  }, extra && extra.props));
  await app.mount(host());
  await flush();
  return { app, log, Users, Home, Missing };
}

const pageText = (app) => app.container.current() && app.container.current().$node.textContent;

test('VApplication: header with the title and a menu button, the sidebar with the menu, the main area', async () => {
  const { app } = await makeApp();
  assert.equal(app.$node.getAttribute('class'), 'v-app');
  assert.equal(app.$node.querySelector('.v-app__title').textContent, 'Admin');
  const button = app.$node.querySelector('[data-action="toggle-menu"]');
  assert.equal(button.getAttribute('aria-label'), 'Toggle menu');
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.ok(app.$node.querySelector('.v-app__sidebar nav.v-nav'));
  assert.ok(app.$node.querySelector('main.v-app__main .v-container'));
  assert.ok(app.container instanceof VContainer);
  assert.ok(app.nav instanceof VNavTree);
  assert.ok(app.nav instanceof VControl);
  app.destroy();
});

test('VApplication: the menu button closes and opens the sidebar', async () => {
  const { app } = await makeApp();
  click(app.$node.querySelector('[data-action="toggle-menu"]'));
  await flush();
  assert.equal(app.$node.getAttribute('data-state'), 'collapsed');
  assert.equal(app.$node.querySelector('[data-action="toggle-menu"]').getAttribute('aria-expanded'), 'false');
  app.toggleMenu();
  await flush();
  assert.equal(app.$node.hasAttribute('data-state'), false);
  assert.equal(new VApplication({ collapsed: true }).$node.getAttribute('data-state'), 'collapsed');
  app.destroy();
});

test('VApplication: the places header, sidebar and footer take your children; main is the container', async () => {
  const { app } = await makeApp();
  for (const place of ['header', 'sidebar', 'footer']) {
    const node = document.createElement('i');
    assert.deepEqual(captureWarnings(() => app.add(node, place)), [], place);
    assert.ok(app.$node.contains(node), place);
  }
  assert.ok(VClass.get('VApplication').meta.regions.map((r) => r.name).includes('main'));
  app.destroy();
});

test('VApplication: the route at start loads its form with the params, the query and the path', async () => {
  window.location.hash = '#/users/7?tab=a';
  const { app } = await makeApp();
  await flush();
  assert.match(pageText(app), /Users \{"id":"7"\} \{"tab":"a"\}/);
  assert.equal(app.current().route, '/users/:id');
  app.destroy();
});

test('VApplication: go changes the form and destroys the one before; the menu follows with aria-current', async () => {
  const { app, log } = await makeApp();
  await flush();
  assert.match(pageText(app), /^Home/);
  app.go('/users/3');
  await flush();
  await flush();
  assert.match(pageText(app), /^Users/);
  assert.deepEqual(log, ['Home destroy']);
  const current = app.nav.$node.querySelector('[aria-current="page"]');
  assert.equal(current.getAttribute('data-id'), 'users');
  assert.equal(app.nav.$node.querySelector('[data-id="people"]').getAttribute('aria-expanded'), 'true', 'its group is open');
  assert.equal(app.nav.$node.querySelector('[data-id="home"]').getAttribute('href'), '#/', 'menu links use the router href');
  app.destroy();
});

test('VApplication: a path no route matches goes to notFound; with none the main area stays as it is', async () => {
  const { app } = await makeApp();
  app.go('/nowhere');
  await flush();
  await flush();
  assert.match(pageText(app), /^Missing/);
  const bare = new VApplication({ routes: { '/': Form('Only') } });
  await bare.mount(host());
  await flush();
  bare.go('/nowhere');
  await flush();
  assert.equal(bare.container.current() === null || /^Only/.test(bare.container.current().$node.textContent), true);
  app.destroy(); bare.destroy();
});

test('VApplication: a route can be the name of a registered class', async () => {
  Form('Named');
  const Named = VClass.extend({ template: () => vf.html`<p>named page</p>` }, { meta: { name: 'VNamedPageX' } });
  VClass.register(Named);
  const app = new VApplication({ routes: { '/': 'VNamedPageX' } });
  await app.mount(host());
  await flush();
  await flush();
  assert.match(pageText(app), /named page/);
  app.destroy();
});

test('VApplication: onRoute gets the context and the ready form', async () => {
  const seen = [];
  const { app } = await makeApp({ members: { onRoute(ctx, form) { seen.push([ctx.route, form.$node.textContent.slice(0, 5)]); } } });
  await flush();
  app.go('/users/9');
  await flush();
  await flush();
  assert.deepEqual(seen, [['/', 'Home '], ['/users/:id', 'Users']]);
  app.destroy();
});

test('VApplication: canEnter false refuses (onDenied empties the main area), a path redirects, a promise is awaited', async () => {
  const asked = [];
  const { app } = await makeApp({
    members: {
      canEnter(ctx) {
        asked.push(ctx.path);
        if (ctx.path === '/users/1') return false;
        if (ctx.path === '/users/2') return '/';
        if (ctx.path === '/users/3') return new Promise((resolve) => setTimeout(() => resolve(true), 10));
        return true;
      }
    }
  });
  await flush();
  app.go('/users/1');
  await flush();
  await flush();
  assert.equal(app.container.current(), null, 'refused: nothing in the main area');
  app.go('/users/2');
  await flush();
  await flush();
  await flush();
  assert.equal(app.current().path, '/', 'sent to the path canEnter returned');
  app.go('/users/3');
  // The router answers a moment after go(), and canEnter takes 10 ms more: wait for the page, not for a fixed time
  // (a fixed 40 ms failed now and then on a busy machine).
  for (let waited = 0; waited < 2000 && !/^Users/.test(pageText(app) || ''); waited += 5) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.match(pageText(app), /^Users/);
  assert.ok(asked.indexOf('/users/3') >= 0);
  app.destroy();
});

test('VApplication: deniedRoute is where a refusal goes; the latest visit wins over a slow canEnter', async () => {
  const { app } = await makeApp({
    props: { deniedRoute: '/' },
    members: {
      canEnter(ctx) {
        if (ctx.path === '/users/slow') return new Promise((resolve) => setTimeout(() => resolve(true), 30));
        return ctx.path !== '/users/no';
      }
    }
  });
  await flush();
  app.go('/users/no');
  await flush(); await flush(); await flush();
  assert.equal(app.current().path, '/', 'refused and sent to deniedRoute');
  app.go('/users/slow');
  await flush();
  app.go('/users/fast');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.match(pageText(app), /"id":"fast"/, 'the slow one did not replace the later one');
  app.destroy();
});

test('VApplication: a form that fails goes to onError and the app keeps working', async () => {
  const Bad = VClass.extend({ makeControls() { throw new Error('form broke'); }, onError() {} }, { meta: { name: 'VBadPageX' } });
  const errors = [];
  const { app } = await makeApp({ props: { routes: { '/': Form('Home'), '/bad': Bad } }, members: { onError(err) { errors.push(err.message); } } });
  await flush();
  app.go('/bad');
  await flush(); await flush();
  assert.deepEqual(errors, ['form broke']);
  app.destroy();
});

test('VApplication: destroy stops the router and destroys the form', async () => {
  const { app, log } = await makeApp();
  await flush();
  app.destroy();
  assert.deepEqual(log, ['Home destroy']);
  window.location.hash = '#/users/1';
  await flush();
  assert.equal(app.container.current(), null, 'a stopped router loads nothing');
  assert.deepEqual(log, ['Home destroy']);
});

test('VApplication: makeLayout is sealed and says so when overridden', () => {
  const Bad = VApplication.extend({ makeLayout() {} }, { meta: { name: 'VAppBadLayout' } });
  const warnings = captureWarnings(() => { new Bad({ routes: {} }); });
  assert.match(warnings[0], /makeLayout\(\) is sealed/);
});

test('VApplication stores no login: nothing is written to localStorage or cookies', async () => {
  const before = JSON.stringify(Object.keys(window.localStorage || {}));
  const { app } = await makeApp();
  await flush();
  app.go('/users/1');
  await flush();
  assert.equal(JSON.stringify(Object.keys(window.localStorage || {})), before);
  assert.equal(document.cookie, '');
  app.destroy();
});
