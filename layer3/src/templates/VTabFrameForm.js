// SPDX-License-Identifier: Apache-2.0
//
// VTabFrameForm — a title and tabs, each tab with its own panel (D-049 8). `tabs` is the list of
// { id, label, disabled? } (the prop, or what getTabPanels() returns); the places are the ids of the
// tabs, so a subclass puts its children in makeControls() with add(child, 'profile'), or returns
// what a tab shows from getTabContent(id): it is made when the tab is first shown (D-060). Above the
// tabs are the places of an info line (a search, a profile), below them the global buttons.
// `static Tab` is the tab class (VTab; VSideTab for the bar at the side).

import { VLayoutForm } from './VLayoutForm.js';
import { VTab } from '../tabs/VTab.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';

/** @constructor */
export function VTabFrameForm(props) {
  VLayoutForm.call(this, props);
}
inherit(VTabFrameForm, VLayoutForm);
VTabFrameForm.areas = ['title', 'bodyInfo', 'bodyInfoButtons', 'tabs', 'globalButtons', 'footer'];
VTabFrameForm.Tab = VTab;
const proto = VTabFrameForm.prototype;
const hasOwn = Object.prototype.hasOwnProperty;

/** The tabs: [{ id, label, disabled? }]. */
proto.getTabPanels = function () {
  return this.state.tabs || [];
};

/** What a tab shows (a new instance or DOM node), made when the tab is first shown; or nothing. */
proto.getTabContent = function () {
  return null;
};

proto._fillTab = function (id) {
  if (id === undefined || id === null) return;
  const key = String(id);
  const made = this._made || (this._made = {});
  if (hasOwn.call(made, key)) return;
  const content = this.getTabContent(id);
  if (!content) return;
  made[key] = content;
  this.add(content, key);
};

/** Makes the content of getTabContent() again (the tab shown, when `id` is left out): now when it is shown, else when it next is. */
proto.refreshTab = function (id) {
  this.ensureTab();
  const target = id === undefined ? this._tab.getValue() : id;
  const key = String(target);
  if (this._made && hasOwn.call(this._made, key)) {
    this.remove(this._made[key]);
    delete this._made[key];
  }
  if (String(this._tab.getValue()) === key) this._fillTab(target);
};

/** Makes the tab container once; the places of the tabs must exist before ready. */
proto.ensureTab = function () {
  if (this._tab) return;
  const self = this;
  const Tab = this.constructor.Tab;
  this._tab = new Tab({ tabs: this.getTabPanels() || [], active: this.state.active, label: this.state.label, gap: 'none' });
  this._tab.onSelect = function (id, index) {
    self._fillTab(id);
    self.onTabSelect(id, index);
  };
  this.add(this._tab, 'tabs');
};

proto.getTabsLayout = function () {
  this.ensureTab();
  this._fillTab(this._tab.getValue());
  return null;
};

/** The place of a tab (its id), or of the form itself (title, tabs, footer). */
proto.place = function (ref) {
  const own = VLayoutForm.prototype.place.call(this, ref);
  if (own) return own;
  this.ensureTab();
  return this._tab.place(ref);
};

/** Shows the tab with this id. */
proto.select = function (id) {
  this.ensureTab();
  this._tab.select(id);
};

/** A tab was chosen: its id and position. */
proto.onTabSelect = function () {};

VTabFrameForm.meta = metaOf('VTabFrameForm');
registry.register(VTabFrameForm);
