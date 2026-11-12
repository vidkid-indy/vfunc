// SPDX-License-Identifier: Apache-2.0
// The tab classes (D-049 13): the bars (VTabBar, VHTabBar, VVTabBar) and the containers with a panel
// per tab (VTab, VSideTab), plus the orientation and panels options they need from layer 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush, click } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import { VClass, VControl, VBox, VVBox, VTabBar, VHTabBar, VVTabBar, VTab, VSideTab } from '../src/index.js';

const TABS = [{ id: 'profile', label: 'Profile' }, { id: 'security', label: 'Security' }, { id: 'billing', label: 'Billing', disabled: true }];

function host() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

function key(target, name) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

async function mounted(Class, props) {
  const inst = new Class(props);
  await inst.mount(host());
  await flush();
  return inst;
}

const tabButtons = (inst) => inst.$node.querySelectorAll('[role="tab"]');

test('the tab classes extend each other the way their meta says', () => {
  assert.ok(new VTabBar({ tabs: TABS }) instanceof VControl);
  assert.ok(new VHTabBar({ tabs: TABS }) instanceof VTabBar);
  assert.ok(new VVTabBar({ tabs: TABS }) instanceof VTabBar);
  assert.ok(new VTab({ tabs: TABS }) instanceof VVBox);
  assert.ok(new VSideTab({ tabs: TABS }) instanceof VTab);
  assert.equal(VHTabBar.meta.extends, 'VTabBar');
  assert.equal(VTab.meta.extends, 'VVBox');
  assert.equal(VSideTab.meta.extends, 'VTab');
  assert.equal(VTab.TabBar, VHTabBar);
  assert.equal(VSideTab.TabBar, VVTabBar);
  assert.equal(VSideTab.direction, 'row');
  assert.equal(VTab.direction, 'column');
  assert.ok(VBox.prototype.isPrototypeOf(VTab.prototype));
});

test('a tab bar draws the tabs without panels; the row follows left and right, the column up and down', async () => {
  const row = await mounted(VHTabBar, { tabs: TABS, label: 'Settings' });
  assert.equal(tabButtons(row).length, 3);
  assert.equal(row.$node.querySelectorAll('[role="tabpanel"]').length, 0);
  assert.equal(row.$node.querySelector('[role="tablist"]').hasAttribute('aria-orientation'), false);
  assert.equal(row.getValue(), 'profile', 'the first enabled tab');
  const changes = [];
  row.on('change', (e) => changes.push(e.data));
  key(tabButtons(row)[0], 'ArrowRight');
  await flush();
  assert.deepEqual(changes, [{ id: 'security', index: 1 }]);
  assert.equal(row.getValue(), 'security');

  const column = await mounted(VVTabBar, { tabs: TABS });
  assert.equal(column.$node.querySelector('[role="tablist"]').getAttribute('aria-orientation'), 'vertical');
  const log = [];
  column.on('change', (e) => log.push(e.data.id));
  key(tabButtons(column)[0], 'ArrowRight');
  key(tabButtons(column)[0], 'ArrowDown');
  await flush();
  assert.deepEqual(log, ['security']);
  row.destroy(); column.destroy();
});

test('a tab bar: setValue and select change the tab, setValue fires no event, a disabled tab is skipped', async () => {
  const bar = await mounted(VTabBar, { tabs: TABS });
  const log = [];
  bar.on('change', (e) => log.push(e.data.id));
  bar.setValue('security');
  await flush();
  assert.equal(bar.getValue(), 'security');
  assert.equal(tabButtons(bar)[1].getAttribute('aria-selected'), 'true');
  assert.deepEqual(log, []);
  bar.setProps({ tabs: TABS.concat([{ id: 'extra', label: 'Extra' }]) });
  await flush();
  assert.equal(tabButtons(bar).length, 4);
  bar.destroy();
});

test('VTab: the bar above, one panel per tab, the first enabled tab shown', async () => {
  const tab = await mounted(VTab, { tabs: TABS, label: 'Settings' });
  const panels = tab.$node.querySelectorAll('[role="tabpanel"]');
  assert.equal(panels.length, 3);
  assert.deepEqual(Array.from(panels).map((p) => p.hasAttribute('hidden')), [false, true, true]);
  assert.equal(tab.$node.firstElementChild.querySelector('[role="tablist"]') !== null, true, 'the bar comes first');
  const buttons = tabButtons(tab);
  for (let i = 0; i < 3; i++) assert.equal(panels[i].getAttribute('aria-labelledby'), buttons[i].id, 'each panel is labelled by its tab');
  assert.equal(tab.getValue(), 'profile');
  assert.equal(tab.$node.getAttribute('class'), 'v-box v-tab');
  assert.equal(tab.$node.getAttribute('data-direction'), 'column');
  tab.destroy();
});

test('VTab: add(child, tabId) puts the child in that panel, before ready too, and it survives hiding', async () => {
  const tab = new VTab({ tabs: TABS });
  const a = document.createElement('p');
  const b = document.createElement('p');
  tab.add(a, 'profile');
  tab.add(b, 'security');
  await tab.mount(host());
  await flush();
  const panels = tab.$node.querySelectorAll('[role="tabpanel"]');
  assert.ok(panels[0].contains(a));
  assert.ok(panels[1].contains(b));
  assert.equal(tab.$node.firstElementChild.getAttribute('role'), null, 'the panels did not come before the bar');
  tab.select('security');
  await flush();
  assert.ok(panels[1].contains(b), 'still there');
  assert.equal(panels[0].hasAttribute('hidden'), true);
  assert.equal(panels[1].hasAttribute('hidden'), false);
  tab.select('profile');
  await flush();
  assert.ok(panels[0].contains(a));
  assert.equal(panels[1].hasAttribute('hidden'), true);
  tab.destroy();
});

test('VTab: the bar changes the panel, select fires onSelect once, a disabled or unknown tab does nothing', async () => {
  const seen = [];
  const Tab = VTab.extend({ onSelect(id, index) { seen.push([id, index]); } }, { meta: { name: 'VTabSel', extends: 'VTab' } });
  const tab = await mounted(Tab, { tabs: TABS });
  click(tabButtons(tab)[1]);
  await flush();
  assert.deepEqual(seen, [['security', 1]]);
  assert.equal(tab.getValue(), 'security');
  assert.equal(tab.$node.querySelectorAll('[role="tabpanel"]')[1].hasAttribute('hidden'), false);
  tab.select('security');
  tab.select('billing');
  tab.select('nothing');
  await flush();
  assert.deepEqual(seen, [['security', 1]]);
  tab.select('profile');
  await flush();
  assert.deepEqual(seen.length, 2);
  assert.equal(tabButtons(tab)[0].getAttribute('aria-selected'), 'true', 'the bar follows select()');
  tab.destroy();
});

test('VTab: changing tabs adds panels and drops the children of a tab that is gone', async () => {
  const tab = await mounted(VTab, { tabs: TABS });
  const child = document.createElement('p');
  const owned = new VBox();
  tab.add(owned, 'security');
  tab.add(child, 'security');
  assert.equal(tab.children().length, 3, 'the bar and the two');
  tab.setState({ tabs: [TABS[0], { id: 'new', label: 'New' }] });
  await flush();
  const panels = tab.$node.querySelectorAll('[role="tabpanel"]');
  assert.equal(panels.length, 2);
  assert.equal(tabButtons(tab).length, 2);
  assert.equal(owned.$node.parentNode, null, 'the owned child of the gone tab was destroyed');
  assert.equal(child.parentNode, null);
  assert.equal(tab.children().length, 1);
  tab.destroy();
});

test('VTab: the default tab is the first enabled one, or the one asked for; toJSON has the panels as regions and not the bar', async () => {
  const first = await mounted(VTab, { tabs: [{ id: 'a', label: 'A', disabled: true }, { id: 'b', label: 'B' }] });
  assert.equal(first.getValue(), 'b');
  const wanted = await mounted(VTab, { tabs: TABS, active: 'security' });
  assert.equal(wanted.getValue(), 'security');
  const Item = VClass.extend({}, { meta: { name: 'VTabItemJ', props: { x: { type: 'string' } } } });
  wanted.add(new Item({ x: '1' }), 'profile');
  const json = wanted.toJSON();
  assert.deepEqual(Object.keys(json.regions), ['profile']);
  assert.equal(json.regions.profile[0].name, 'VTabItemJ');
  assert.equal(json.props.active, 'security');
  first.destroy(); wanted.destroy();
});

test('VSideTab: the column of tabs next to the panels', async () => {
  const side = await mounted(VSideTab, { tabs: TABS });
  assert.equal(side.$node.getAttribute('data-direction'), 'row');
  assert.equal(side.$node.querySelector('[role="tablist"]').getAttribute('aria-orientation'), 'vertical');
  assert.equal(side.$node.querySelectorAll('[role="tabpanel"]').length, 3);
  key(tabButtons(side)[0], 'ArrowDown');
  await flush();
  assert.equal(side.getValue(), 'security');
  side.destroy();
});

test('the layer 2 tabs the bars rely on: orientation and panels are accepted as props of vfTabs', () => {
  const bar = vf.vfTabs({ tabs: [{ id: 'a', label: 'A' }], panels: false, orientation: 'vertical' });
  assert.equal(bar.$node.getAttribute('data-orientation'), 'vertical');
  assert.equal(bar.$node.querySelectorAll('[role="tabpanel"]').length, 0);
});
