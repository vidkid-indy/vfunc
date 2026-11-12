// SPDX-License-Identifier: Apache-2.0
//
// VTab, VSideTab — a tab bar and one panel per tab (D-049 13). VTab is a VVBox: the bar above, the
// panels below. VSideTab is the same with the bar at the side. The places are the ids of the tabs:
// add(child, 'profile') puts the child in the panel of the tab "profile", and it stays alive when
// the tab is hidden. The tab bar is `static TabBar` (VHTabBar for VTab, VVTabBar for VSideTab).

import { VVBox, VBox } from '../containers/VBox.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { VHTabBar, VVTabBar } from './VTabBar.js';

const hasOwn = Object.prototype.hasOwnProperty;
let counter = 0;

/** The id of the tab to show: the wanted one when it exists and is enabled, else the first enabled. */
function pickActive(tabs, wanted) {
  let first = null;
  for (let i = 0; i < tabs.length; i++) {
    if (tabs[i].disabled) continue;
    if (first === null) first = tabs[i].id;
    if (wanted !== undefined && wanted !== null && String(tabs[i].id) === String(wanted)) return tabs[i].id;
  }
  return first;
}

/** The part of a tab the bar needs. */
function barTabs(tabs) {
  return tabs.map(function (tab) { return { id: tab.id, label: tab.label, disabled: !!tab.disabled }; });
}

/** @constructor */
export function VTab(props) {
  VVBox.call(this, props);
}
inherit(VTab, VVBox);
VTab.TabBar = VHTabBar;
const proto = VTab.prototype;

proto.onInit = function (props) {
  const tabs = (props && props.tabs) || [];
  return { tabs: tabs, active: pickActive(tabs, props && props.active) };
};

proto.rootAttrs = function (state) {
  const attrs = VBox.prototype.rootAttrs.call(this, state);
  attrs.class = 'v-box v-tab';
  return attrs;
};

/** Makes the bar and the panels once; the places must exist before ready, when the first add() may come. */
proto.ensure = function () {
  if (this._bar) return;
  const self = this;
  counter += 1;
  this._base = 'v-tab-' + counter;
  this._panels = {};
  const Bar = this.constructor.TabBar;
  this._barTabs = this.state.tabs;
  this._bar = new Bar({ id: this._base, tabs: barTabs(this.state.tabs), active: this.state.active, label: this.state.label });
  this._bar.on('change', function (e) { self._show(e.data.id); });
  this.add(this._bar, null, { internal: true });
  this._sync();
};

proto.makeControls = function () {
  this.ensure();
};

proto.onUpdate = function () {
  if (this._bar) this._sync();
};

/** Brings the panels and the bar in line with the state. */
proto._sync = function () {
  const tabs = this.state.tabs || [];
  const active = this.state.active;
  const seen = {};
  for (let i = 0; i < tabs.length; i++) {
    const id = String(tabs[i].id);
    seen[id] = true;
    let panel = this._panels[id];
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'v-tab__panel';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('tabindex', '0');
      this.$node.appendChild(panel);
      this._panels[id] = panel;
    }
    panel.id = this._base + '-panel-' + i;
    panel.setAttribute('aria-labelledby', this._base + '-tab-' + i);
    if (id === String(active)) panel.removeAttribute('hidden');
    else panel.setAttribute('hidden', '');
  }
  for (const id in this._panels) {
    if (!hasOwn.call(this._panels, id) || seen[id]) continue;
    // A tab that is gone takes its children with it.
    this._kids.slice().forEach(function (kid) { if (kid.ref === id) this.remove(kid.child); }, this);
    if (this._panels[id].parentNode) this._panels[id].parentNode.removeChild(this._panels[id]);
    delete this._panels[id];
  }
  if (this._barTabs !== this.state.tabs) {
    this._barTabs = this.state.tabs;
    this._bar.setProps({ tabs: barTabs(tabs) });
  }
  if (this._bar.getValue() !== active) this._bar.setValue(active);
};

/** The panel of the tab called `ref`; "items" is the box itself (where the bar is). */
proto.place = function (ref) {
  this.ensure();
  return hasOwn.call(this._panels, ref) ? this._panels[ref] : VBox.prototype.place.call(this, ref);
};

proto._show = function (id) {
  const tabs = this.state.tabs || [];
  for (let i = 0; i < tabs.length; i++) {
    if (String(tabs[i].id) !== String(id)) continue;
    if (tabs[i].disabled || String(this.state.active) === String(id)) return;
    this.setState({ active: tabs[i].id });
    this.onSelect(tabs[i].id, i);
    return;
  }
};

/** Shows the panel of a tab (a tab id) and calls onSelect. */
proto.select = function (id) {
  this._show(id);
};

/** A tab was chosen, by the bar or by select(): the id and the position. */
proto.onSelect = function () {};

/** The id of the tab that is shown. */
proto.getValue = function () {
  return this.state.active;
};

/** A tab bar at the side and the panels next to it. */
export function VSideTab(props) {
  VTab.call(this, props);
}
inherit(VSideTab, VTab);
VSideTab.direction = 'row';
VSideTab.TabBar = VVTabBar;

VTab.meta = metaOf('VTab');
VSideTab.meta = metaOf('VSideTab');
registry.register(VTab);
registry.register(VSideTab);
