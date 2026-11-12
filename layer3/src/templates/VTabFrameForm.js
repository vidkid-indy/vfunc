// SPDX-License-Identifier: Apache-2.0
//
// VTabFrameForm — a title and tabs, each tab with its own panel (D-049 8). `tabs` is the list of
// { id, label, disabled? }; the places are the ids of the tabs, so a subclass puts its children in
// makeControls() with add(child, 'profile'). `static Tab` is the tab class (VTab; VSideTab for the
// bar at the side).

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
VTabFrameForm.areas = ['title', 'tabs', 'footer'];
VTabFrameForm.Tab = VTab;
const proto = VTabFrameForm.prototype;

/** Makes the tab container once; the places of the tabs must exist before ready. */
proto.ensureTab = function () {
  if (this._tab) return;
  const self = this;
  const Tab = this.constructor.Tab;
  this._tab = new Tab({ tabs: this.state.tabs || [], active: this.state.active, label: this.state.label, gap: 'none' });
  this._tab.onSelect = function (id, index) { self.onTabSelect(id, index); };
  this.add(this._tab, 'tabs');
};

proto.getTabsLayout = function () {
  this.ensureTab();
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
