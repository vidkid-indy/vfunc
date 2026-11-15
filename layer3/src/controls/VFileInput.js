// SPDX-License-Identifier: Apache-2.0
//
// VFileInput — choose one file or several (D-054). A button opens the file dialog and the area around
// it takes dropped files; the chosen files are listed with a button to remove each. A file that is not
// of the kind in `accept`, or is bigger than `maxSize`, or is one too many, is not taken: the control
// fires "reject" and says why. The control only chooses and checks: it reads and sends nothing (the
// app does that with the File objects of getValue()).
//
// It is a layer 3 control with no layer 2 function behind it: the layer 2 core file is at its size
// limit, and a file chooser needs no part of layer 2 but the field and the button it draws with.

import ui from '../_internal/ui.js';
import { VControl } from '../VControl.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

const html = ui.html;

/** @constructor */
export function VFileInput(props) {
  VControl.call(this, props);
}
inherit(VFileInput, VControl);
const proto = VFileInput.prototype;

/** "1.5 MB": the size of a file, short. */
function sizeText(n) {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return Math.round(n / 102.4) / 10 + ' KB';
  return Math.round(n / 104857.6) / 10 + ' MB';
}

/** Does the file match `accept` (".xlsx,image/*,application/pdf")? Nothing given: every file does. */
function accepts(file, accept) {
  if (!accept) return true;
  const name = String(file.name || '').toLowerCase();
  const type = String(file.type || '').toLowerCase();
  const tokens = String(accept).toLowerCase().split(',');
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i].trim();
    if (!token) continue;
    if (token.charAt(0) === '.' ? name.slice(-token.length) === token
      : token.slice(-2) === '/*' ? type.indexOf(token.slice(0, -1)) === 0 : type === token) return true;
  }
  return false;
}

function same(a, b) {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
}

proto.rootAttrs = function (state) {
  return { class: 'v-fileinput', 'data-disabled': !!(state.disabled || state.readonly) };
};

proto.template = function (state) {
  const self = this;
  const files = Array.isArray(state.value) ? state.value : [];
  const locked = !!(state.disabled || state.readonly);
  return ui.vsField({
    label: state.label,
    hint: state.hint,
    error: state.error || this._problem || '',
    required: !!state.required,
    control: function (a) {
      const button = ui.vsButton({
        id: a.id,
        ref: 'open',
        action: 'open',
        label: state.multiple ? msg('fileInput.chooseMany', state.buttonLabel) : msg('fileInput.choose', state.buttonLabel),
        disabled: locked,
        describedBy: a.describedBy
      });
      const accept = state.accept ? html` accept="${state.accept}"` : '';
      const multiple = state.multiple ? html` multiple` : '';
      const name = state.name ? html` name="${state.name}"` : '';
      const empty = files.length ? '' : html`<span class="v-fileinput__empty">${msg('fileInput.empty', state.emptyText)}</span>`;
      const list = files.length ? html`<ul class="v-fileinput__list">${files.map(function (file, i) {
        const remove = locked ? '' : html`<button type="button" class="v-fileinput__remove" data-action="remove" data-index="${i}" aria-label="${msg('fileInput.remove', null, { name: file.name })}">&times;</button>`;
        return html`<li class="v-fileinput__item"><span class="v-fileinput__name">${file.name}</span><span class="v-fileinput__size">${sizeText(file.size)}</span>${remove}</li>`;
      })}</ul>` : '';
      return html`<div class="v-fileinput__zone" data-action="zone">${button}${empty}<input type="file" hidden data-ref="native" data-action="pick" tabindex="-1"${accept}${multiple}${name}></div>${list}`;
    }
  });
};

proto.delegates = function () {
  return {
    'click open': '_open',
    'change pick': '_pick',
    'click remove': '_remove',
    'dragover zone': '_dragover',
    'dragleave zone': '_dragleave',
    'drop zone': '_drop'
  };
};

proto._locked = function () { return !!(this.state.disabled || this.state.readonly); };

/** Opens the file dialog. */
proto.open = function () {
  if (!this._locked() && this.refs.native) this.refs.native.click();
};

/** Removes every chosen file (fires "change"). */
proto.clear = function () {
  if (this._locked() || !(this.state.value || []).length) return;
  this._problem = '';
  this.setState({ value: [] });
  this.emit('change', null, { files: [] });
};

proto.focus = function () {
  if (this.refs.open) this.refs.open.focus();
};

/** setValue never fires an event; it takes File objects, one, or nothing (an empty list). */
proto.setValue = function (value) {
  this._problem = '';
  this.setState({ value: Array.isArray(value) ? value.slice() : (value ? [value] : []) });
};

proto._open = function () { this.open(); };

proto._pick = function (e) {
  const input = e.event.target;
  this._take(Array.prototype.slice.call(input.files || []));
  input.value = ''; // choosing the same file again is a new choice
};

proto._remove = function (e) {
  if (this._locked()) return;
  const list = (this.state.value || []).slice();
  const at = Number(e.event.target.closest('[data-action="remove"]').getAttribute('data-index'));
  if (!(at >= 0 && at < list.length)) return;
  const gone = list.splice(at, 1)[0];
  this._problem = '';
  this.setState({ value: list });
  this.emit('remove', e.event, { file: gone });
  this.emit('change', e.event, { files: list });
};

proto._dragover = function (e) {
  if (this._locked()) return;
  e.event.preventDefault(); // without this the browser does not allow a drop here
  this.$node.setAttribute('data-dragging', '');
};

proto._dragleave = function () { this.$node.removeAttribute('data-dragging'); };

proto._drop = function (e) {
  e.event.preventDefault();
  this.$node.removeAttribute('data-dragging');
  if (this._locked()) return;
  const dropped = e.event.dataTransfer && e.event.dataTransfer.files;
  this._take(Array.prototype.slice.call(dropped || []));
};

/** Checks the files one by one, keeps the good ones, reports the rest. */
proto._take = function (incoming) {
  const state = this.state;
  const multiple = !!state.multiple;
  const max = multiple ? (state.maxFiles > 0 ? state.maxFiles : Infinity) : 1;
  let next = multiple ? (state.value || []).slice() : [];
  const before = (state.value || []).slice();
  let problem = '';
  const self = this;
  incoming.forEach(function (file) {
    let reason = null;
    if (!accepts(file, state.accept)) reason = 'type';
    else if (state.maxSize > 0 && file.size > state.maxSize) reason = 'size';
    else if (next.some(function (taken) { return same(taken, file); })) return; // the same file twice: once
    else if (next.length >= max) reason = 'count';
    if (reason) {
      const params = { name: file.name, max: reason === 'size' ? sizeText(state.maxSize) : max };
      const text = reason === 'type' ? msg('fileInput.type', null, params)
        : reason === 'size' ? msg('fileInput.size', null, params) : msg('fileInput.count', null, params);
      problem = problem || text;
      self.emit('reject', null, { file: file, reason: reason, message: text });
    } else {
      next.push(file);
    }
  });
  this._problem = problem;
  const changed = next.length !== before.length || next.some(function (file, i) { return file !== before[i]; });
  this.setState({ value: next });
  if (changed) this.emit('change', null, { files: next });
};

VFileInput.meta = metaOf('VFileInput');
registry.register(VFileInput);
