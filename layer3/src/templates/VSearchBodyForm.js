// SPDX-License-Identifier: Apache-2.0
//
// VSearchBodyForm and VMultiBodyForm (D-049 8). VSearchBodyForm is a form with a search bar: the
// fields come from getSearchFields(), the bar adds a Search and a Reset button (messages
// layoutForm.search and layoutForm.reset), and Search — or Enter in a field — calls onSearch(),
// which loads the data again (refreshControls) by default. VMultiBodyForm adds a second body for the
// detail of a master-detail screen; masterSelected(item) tells it which item is chosen.

import { VSingleBodyForm } from './VLayoutForm.js';
import { VHBox } from '../containers/VBox.js';
import { VButton } from '../controls/VButton.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

/** @constructor */
export function VSearchBodyForm(props) {
  VSingleBodyForm.call(this, props);
}
inherit(VSearchBodyForm, VSingleBodyForm);
VSearchBodyForm.areas = ['title', 'search', 'bodyInfo', 'bodyInfoButtons', 'body', 'bodyButtons', 'globalButtons', 'footer'];
const proto = VSearchBodyForm.prototype;

proto.delegates = function () {
  return { keydown: 'onKey' };
};

/** The fields of the search bar: a VClass or instance or DOM node, or nothing. */
proto.getSearchFields = function () {
  return null;
};

/** The search bar: the fields, a Search button and a Reset button. */
proto.getSearchLayout = function () {
  const self = this;
  const bar = new VHBox({ gap: 'sm', align: 'center', wrap: true });
  const fields = this.getSearchFields();
  if (!fields && this.constructor.searchOptional) return null; // nothing to search with: no bar
  if (fields) bar.add(fields);
  this._searchButton = new VButton({ label: msg('layoutForm.search'), variant: 'primary' });
  const reset = new VButton({ label: msg('layoutForm.reset') });
  this._searchButton.on('click', function () { self.search(); });
  reset.on('click', function () { self.onReset(); });
  bar.add(this._searchButton);
  bar.add(reset);
  return bar;
};

/** Runs the search: the Search button shows it is busy until onSearch() is done. Resolves when it is. */
proto.search = function () {
  const self = this;
  const button = this._searchButton;
  // Only the latest search counts: a slow answer of an earlier one must not end the busy state of the newer one.
  const seq = (this._searchSeq = (this._searchSeq || 0) + 1);
  const done = function () { if (button && seq === self._searchSeq) button.setProps({ loading: false }); };
  if (button) button.setProps({ loading: true });
  return new Promise(function (resolve) { resolve(self.onSearch()); }).then(done, function (err) {
    done();
    self._fail(err);
  });
};

/** What a search does. The default loads the data again with refreshControls(). May return a promise. */
proto.onSearch = function () {
  return this.refreshControls();
};

/** The Reset button was pressed. */
proto.onReset = function () {};

proto.onKey = function (e) {
  const target = e.event.target;
  if (e.event.key !== 'Enter' || !target || target.tagName !== 'INPUT') return;
  if (!this.refs.search || !this.refs.search.contains(target)) return;
  e.event.preventDefault();
  this.search();
};

/** A master-detail form: the master in the body, the detail in the second body. */
export function VMultiBodyForm(props) {
  VSearchBodyForm.call(this, props);
}
inherit(VMultiBodyForm, VSearchBodyForm);
VMultiBodyForm.areas = ['title', 'search', 'bodyInfo', 'bodyInfoButtons', 'body', 'bodyButtons',
  'body2Info', 'body2InfoButtons', 'body2', 'body2Buttons', 'globalButtons', 'footer'];

VMultiBodyForm.prototype.rootAttrs = function (state) {
  return { class: 'v-layout-form', 'data-split': state.split === 'vertical' ? 'vertical' : 'horizontal' };
};

/** Call it when the user chooses an item of the master: it is kept as `master` and onMasterSelect gets it. */
VMultiBodyForm.prototype.masterSelected = function (item) {
  this.master = item;
  return this.onMasterSelect(item);
};

/** An item of the master was chosen: load and show its detail. May return a promise. */
VMultiBodyForm.prototype.onMasterSelect = function () {};

VSearchBodyForm.meta = metaOf('VSearchBodyForm');
VMultiBodyForm.meta = metaOf('VMultiBodyForm');
registry.register(VSearchBodyForm);
registry.register(VMultiBodyForm);
