// SPDX-License-Identifier: Apache-2.0
//
// VToolbar — a row of buttons, or of anything, with three places: start, center and end (D-060). It
// stands anywhere: above or under a grid, in the button places of a template, beside the heading of a
// section. It knows nothing about the grid: the app says what a button does and when it is off.
//
//   items  [{ key, label, preset?, variant?, size?, align?, disabled?, hidden?, confirm?, upload?,
//            accept?, busy?, onClick? }]
//   preset 'add' | 'remove' | 'save' | 'refresh' | 'excelDownload' | 'excelUpload': a label (a message)
//          and a look, nothing else. A button with `upload` (as excelUpload) opens the file dialog and
//          gives the file to onClick; reading it is the app's work (VExcelSheetjs, or the server).
//
// onClick(file, key) of the item, else onAction(key, file) of the toolbar. While a returned promise is
// not settled the button is busy and does not run again. With `busy: false` it looks as before (for a
// button that opens a dialog of its own) and still does not run again. `confirm` (true or a text)
// asks first.

import ui from '../_internal/ui.js';
import { VClass } from '../VClass.js';
import { VButton } from '../controls/VButton.js';
import { VConfirm } from '../controls/overlay.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

const KEY = /^[A-Za-z][A-Za-z0-9_-]*$/;
const ALIGNS = ['start', 'center', 'end'];

/** The look and the label of the presets. */
function presetOf(name) {
  switch (name) {
    case 'add': return { label: msg('toolbar.add'), variant: 'primary' };
    case 'remove': return { label: msg('toolbar.remove'), variant: 'danger' };
    case 'save': return { label: msg('toolbar.save'), variant: 'primary' };
    case 'refresh': return { label: msg('toolbar.refresh') };
    case 'excelDownload': return { label: msg('toolbar.excelDownload') };
    case 'excelUpload': return { label: msg('toolbar.excelUpload'), upload: true, accept: '.xlsx' };
    default: return {};
  }
}

/** @constructor */
export function VToolbar(props) {
  VClass.call(this, props);
}
inherit(VToolbar, VClass);
const proto = VToolbar.prototype;

proto.rootAttrs = function (state) {
  return { class: 'v-toolbar', role: 'group', 'aria-label': state.label || null };
};

proto.template = function () {
  const places = ALIGNS.map((align) => this.slot(align, 'v-toolbar__' + align));
  const files = (this.props.items || []).map((item) => {
    const preset = presetOf(item.preset);
    return item.upload || preset.upload
      ? ui.html`<input type="file" hidden tabindex="-1" data-action="v-toolbar-file" data-key="${item.key}" accept="${item.accept || preset.accept || ''}">` : '';
  });
  return ui.html`${places}${files}`;
};

proto.delegates = function () {
  return { 'change v-toolbar-file': 'onFile' };
};

proto.makeControls = function () {
  const items = this.props.items || [];
  for (let i = 0; i < items.length; i++) this._addItem(items[i]);
};

proto._addItem = function (item) {
  if (!item || !KEY.test(item.key || '')) throw new TypeError('VToolbar: an item needs a key made of letters, digits, "_" and "-".');
  const self = this;
  const preset = presetOf(item.preset);
  const button = new VButton({
    label: item.label || preset.label || item.key,
    variant: item.variant || preset.variant,
    size: item.size,
    disabled: !!item.disabled
  });
  const entry = { item: item, button: button, upload: !!(item.upload || preset.upload), busy: false };
  (this._entries || (this._entries = [])).push(entry);
  button.on('click', function () {
    // The file dialog must open in the click itself.
    if (entry.upload) {
      const input = self.$node.querySelector('input[data-key="' + item.key + '"]');
      if (input) input.click();
    } else {
      self._run(entry);
    }
  });
  this.add(button, ALIGNS.indexOf(item.align) >= 0 ? item.align : 'start', { internal: true });
  if (item.hidden) button.$node.hidden = true;
};

function entryOf(bar, key) {
  const list = bar._entries || [];
  for (let i = 0; i < list.length; i++) if (list[i].item.key === key) return list[i];
  return null;
}

proto.onFile = function (e) {
  const input = e.event.target;
  const entry = entryOf(this, input.getAttribute('data-key'));
  const file = input.files && input.files[0];
  input.value = ''; // the same file can be chosen again
  if (entry && file) this._run(entry, file);
};

proto._run = function (entry, file) {
  if (entry.busy) return;
  const self = this;
  const item = entry.item;
  // A busy button cannot hold the focus: when a dialog opened from it has closed, the focus would be
  // nowhere, so it comes back to the button.
  const held = typeof document !== 'undefined' && entry.button.$node.contains(document.activeElement);
  const done = function () {
    entry.busy = false;
    if (self._gone) return;
    entry.button.setProps({ loading: false });
    if (!held) return;
    entry.button.vfunc.refresh();
    const node = entry.button.$node.querySelector('button');
    if (node && (!document.activeElement || document.activeElement === document.body)) node.focus();
  };
  const fail = function (err) {
    done();
    self._fail(err);
  };
  const act = function () {
    const result = item.onClick ? item.onClick.call(self, file, item.key) : self.onAction(item.key, file);
    if (result && typeof result.then === 'function') {
      if (item.busy !== false) entry.button.setProps({ loading: true });
      result.then(done, fail);
    } else {
      done();
    }
  };
  entry.busy = true;
  try {
    if (!item.confirm) {
      act();
      return;
    }
    const dialog = new VConfirm({
      title: entry.button.getProp('label'),
      message: item.confirm === true ? msg('toolbar.confirm') : item.confirm,
      variant: entry.button.getProp('variant') === 'danger' ? 'danger' : undefined
    });
    dialog.open().then(function (yes) {
      // After the dialog has closed.
      setTimeout(function () { dialog.destroy(); }, 0);
      if (yes && !self._gone) act();
      else done();
    }).then(null, fail);
  } catch (err) {
    fail(err);
  }
};

/** A button without its own onClick was used: its key, and the file of an upload button. */
proto.onAction = function () {};

/** The button of an item, or null. */
proto.button = function (key) {
  const entry = entryOf(this, key);
  return entry ? entry.button : null;
};

/** Turns a button off (or on again with false). */
proto.setDisabled = function (key, disabled) {
  const entry = entryOf(this, key);
  if (entry) entry.button.setProps({ disabled: disabled !== false });
};

/** Hides a button (or shows it again with false). */
proto.setHidden = function (key, hidden) {
  const entry = entryOf(this, key);
  if (entry) entry.button.$node.hidden = hidden !== false;
};

VToolbar.meta = metaOf('VToolbar');
registry.register(VToolbar);
