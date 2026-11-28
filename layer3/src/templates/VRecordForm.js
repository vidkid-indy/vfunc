// SPDX-License-Identifier: Apache-2.0
//
// VRecordForm — the form that adds or changes one record, made from a list of fields (D-060). Use it
// in a page, in a pane, or in a dialog with VModal.open(MyForm, props, { title }).
//
//   getFields()  [{ key, label, type?, options?, required?, readonly?, hint?, placeholder?, maxlength?,
//                  rows?, span?, validate?(value, values), control? }]
//     type: 'text' (default), 'email', 'number', 'tel', 'url', 'date', 'password', 'textarea', 'select',
//     'radio', 'checkbox', 'switch'. For anything else give `control`, an instance with getValue() and
//     setValue() (an editor, a tree, a transfer list …).
//   save(values) (a method, or the prop) may return a promise. A rejection stays in the form: its
//     `fields` ({ key: message }) go to the fields and its `userMessage` to the top; what the server
//     says otherwise is not shown. After a success, onSaved(result) and the prop finish(result).
//
// The checks here are for the user's convenience only: the server checks again.

import { VClass } from '../VClass.js';
import { VButton } from '../controls/VButton.js';
import { VInput, VTextarea, VSelect, VCheckbox, VSwitch, VRadioGroup, VPasswordInput } from '../controls/input.js';
import ui from '../_internal/ui.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

const hasOwn = Object.prototype.hasOwnProperty;
const TEXT_TYPES = ['text', 'email', 'number', 'tel', 'url', 'date'];

function controlFor(field, value) {
  const type = field.type || 'text';
  const props = { label: field.label, name: field.key, hint: field.hint, required: !!field.required, readonly: !!field.readonly };
  if (type === 'checkbox' || type === 'switch') {
    props.checked = !!value;
    props.disabled = !!field.readonly;
    return type === 'switch' ? new VSwitch(props) : new VCheckbox(props);
  }
  props.value = value === undefined || value === null ? '' : String(value);
  if (type === 'select' || type === 'radio') {
    props.options = field.options || [];
    if (type === 'radio') return new VRadioGroup(props);
    props.placeholder = field.placeholder;
    return new VSelect(props);
  }
  props.placeholder = field.placeholder;
  props.maxlength = field.maxlength;
  if (type === 'textarea') {
    props.rows = field.rows || 4;
    return new VTextarea(props);
  }
  if (type === 'password') {
    props.autocomplete = 'new-password';
    return new VPasswordInput(props);
  }
  props.type = TEXT_TYPES.indexOf(type) >= 0 ? type : 'text';
  props.autocomplete = 'off';
  return new VInput(props);
}

function valueOf(entry) {
  const raw = entry.control.getValue();
  const type = entry.field.type || 'text';
  if (entry.field.control) return raw;
  if (type === 'checkbox' || type === 'switch') return !!raw;
  if (type === 'number') return raw === '' || raw === undefined || raw === null ? null : Number(raw);
  return typeof raw === 'string' && type !== 'password' ? raw.trim() : raw;
}

function isEmpty(entry, value) {
  if (typeof entry.control.isEmpty === 'function') return entry.control.isEmpty();
  return value === '' || value === null || value === undefined || value === false || (Array.isArray(value) && !value.length);
}

/** @constructor */
export function VRecordForm(props) {
  VClass.call(this, props);
}
inherit(VRecordForm, VClass);
const proto = VRecordForm.prototype;

proto.onInit = function () {
  return { error: '' };
};

proto.rootAttrs = function (state) {
  return { class: 'v-record', 'data-columns': state.columns === 2 ? '2' : null };
};

proto.template = function (state) {
  const error = state.error ? ui.html`<div class="v-record__error" role="alert" data-ref="error">${state.error}</div>` : '';
  return ui.html`<form class="v-record__form" data-action="v-record" novalidate>${error}${this.slot('fields', 'v-record__fields')}${this.slot('actions', 'v-record__actions')}</form>`;
};

proto.delegates = function () {
  return { 'submit v-record': 'onSubmit' };
};

/** The fields, in order. */
proto.getFields = function () {
  return this.props.fields || [];
};

proto.makeControls = function () {
  const self = this;
  const fields = this.getFields() || [];
  const values = this.props.values || {};
  this._entries = [];
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    const control = field.control || controlFor(field, hasOwn.call(values, field.key) ? values[field.key] : field.value);
    this._entries.push({ field: field, control: control });
    this.add(control, 'fields');
    if (field.span === 2) control.$node.setAttribute('data-span', '2');
  }
  if (this.props.cancelable !== false) {
    const cancel = new VButton({ label: msg('record.cancel', this.props.cancelLabel) });
    cancel.on('click', function () { self.onCancel(); });
    this.add(cancel, 'actions', { internal: true });
  }
  this._submit = new VButton({ label: msg('record.save', this.props.saveLabel), variant: 'primary', type: 'submit' });
  this.add(this._submit, 'actions', { internal: true });
};

function entryOf(form, key) {
  const list = form._entries || [];
  for (let i = 0; i < list.length; i++) if (list[i].field.key === key) return list[i];
  return null;
}

/** The control of a field, or null. */
proto.field = function (key) {
  const entry = entryOf(this, key);
  return entry ? entry.control : null;
};

/** The values by key. */
proto.getValues = function () {
  const out = {};
  const list = this._entries || [];
  for (let i = 0; i < list.length; i++) out[list[i].field.key] = valueOf(list[i]);
  return out;
};

/** Puts values into the fields that have one in `values`. */
proto.setValues = function (values) {
  const list = this._entries || [];
  for (let i = 0; i < list.length; i++) {
    const key = list[i].field.key;
    if (!hasOwn.call(values || {}, key)) continue;
    const type = list[i].field.type;
    const value = values[key];
    if (list[i].field.control) list[i].control.setValue(value);
    else if (type === 'checkbox' || type === 'switch') list[i].control.setValue(!!value);
    else list[i].control.setValue(value === undefined || value === null ? '' : String(value));
  }
};

/**
 * Shows messages: `fields` by key at their fields, `message` at the top. A field whose control has no
 * place for an error is named at the top. showErrors() with nothing clears them.
 */
proto.showErrors = function (fields, message) {
  const given = fields || {};
  const top = message ? [message] : [];
  let first = null;
  const list = this._entries || [];
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    const text = hasOwn.call(given, entry.field.key) ? String(given[entry.field.key]) : '';
    const meta = entry.control.constructor.meta;
    const has = !!(meta && meta.props && meta.props.error);
    if (has && (text || entry.control.getProp('error'))) entry.control.setProps({ error: text });
    if (text) {
      if (!has) top.push(text);
      if (!first) first = entry.control;
    }
  }
  this.setState({ error: top.join(' ') });
  if (first) {
    this.vfunc.refresh();
    const node = first.$node.querySelector('input, select, textarea, button, [tabindex]');
    if (node) node.focus();
  }
};

/** Checks the fields, then saves. Resolves with true when it was saved. */
proto.submit = function () {
  const self = this;
  if (this._busy) return Promise.resolve(false);
  const values = this.getValues();
  const errors = {};
  let invalid = false;
  const list = this._entries || [];
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    const field = entry.field;
    const value = values[field.key];
    let text = '';
    if (field.required && isEmpty(entry, value)) text = msg('record.required', null, { label: field.label || field.key });
    else if (field.validate) text = field.validate.call(this, value, values) || '';
    if (text) {
      errors[field.key] = text;
      invalid = true;
    }
  }
  this.showErrors(errors);
  if (invalid) return Promise.resolve(false);
  this._busy = true;
  if (this._submit) this._submit.setProps({ loading: true });
  const done = function () {
    self._busy = false;
    if (self._submit && !self._gone) self._submit.setProps({ loading: false });
  };
  return new Promise(function (resolve) { resolve(self.save(values)); }).then(function (result) {
    done();
    self.onSaved(result, values);
    if (self.props.finish) self.props.finish(result === undefined ? true : result);
    return true;
  }, function (err) {
    done();
    if (!self._gone) self.onSaveError(err);
    return false;
  });
};

proto.onSubmit = function (e) {
  e.event.preventDefault();
  this.submit().then(null, (err) => this._fail(err));
};

/** Saves the values; may return a promise. */
proto.save = function (values) {
  return this.props.save ? this.props.save.call(this, values) : undefined;
};

/** It was saved. */
proto.onSaved = function () {};

/** It was not saved. The default shows err.fields at the fields and errorMessage(err) at the top. */
proto.onSaveError = function (err) {
  this.showErrors(err && err.fields, this.errorMessage(err));
};

/** The text for a failed save: err.userMessage, else a plain message (the server's own text is not shown). */
proto.errorMessage = function (err) {
  return (err && err.userMessage) || msg('record.failed');
};

/** The Cancel button. The default closes a dialog (the prop finish, without a value). */
proto.onCancel = function () {
  if (this.props.finish) this.props.finish();
};

VRecordForm.meta = metaOf('VRecordForm');
registry.register(VRecordForm);
