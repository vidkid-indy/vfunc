// SPDX-License-Identifier: Apache-2.0
//
// A form for one record, described by its fields: the same body serves the administration screens,
// in a dialog (`editRecord`) or inline in a panel (`new RecordBody({ ...props })`). A field is
// { key, label, type: 'text' | 'password' | 'email' | 'number' | 'textarea' | 'select' | 'checkbox' | 'transfer' | 'tree' | 'editor' | 'date',
// options, items, required, readonly, hint, maxlength, placeholder }. The values are collected by
// key and given to `save(values)`; when it throws, the message of the error is shown (the server
// checked the values too) and the form stays; when it returns, `finish(result)` is called.

import { describe } from '../common/errors.js';
import { openDialog } from './openDialog.js';

export class RecordBody extends vf.VClass {
  onInit() {
    return { error: '', busy: false };
  }

  makeControls() {
    this.controls = {};
    this.props.fields.forEach((field) => {
      const value = this.props.values ? this.props.values[field.key] : undefined;
      const common = { label: field.label, name: field.key, hint: field.hint, required: !!field.required, readonly: !!field.readonly };
      let control;
      switch (field.type) {
        case 'password':
          control = new vf.VPasswordInput(Object.assign(common, { value: value || '', autocomplete: 'new-password' }));
          break;
        case 'textarea':
          control = new vf.VTextarea(Object.assign(common, { value: value || '', rows: field.rows || 4, maxlength: field.maxlength }));
          break;
        case 'select':
          control = new vf.VSelect(Object.assign(common, { options: field.options, value: value == null ? '' : String(value), placeholder: field.placeholder }));
          break;
        case 'checkbox':
          control = new vf.VCheckbox({ label: field.label, name: field.key, checked: !!value });
          break;
        case 'editor': // the HTML editor on SunEditor (layer 3 VEditorSun); the server cleans what it gives
          control = new vf.VEditorSun({ label: field.label, name: field.key, value: value || '', height: field.height || '14rem', lib: window.SUNEDITOR });
          break;
        case 'tree': // a tree with check boxes (layer 3 VTree): the value is the checked ids
          control = new vf.VTree({ label: field.label, items: field.items, expanded: field.expanded, checkable: true, checked: value || [] });
          break;
        case 'transfer':
          control = new vf.VTransfer({ label: field.label, items: field.items, value: value || [], sourceTitle: field.sourceTitle, targetTitle: field.targetTitle, allButtons: true });
          break;
        default:
          control = new vf.VInput(Object.assign(common, { type: field.type === 'number' ? 'number' : field.type || 'text', value: value == null ? '' : String(value), maxlength: field.maxlength, placeholder: field.placeholder, autocomplete: 'off' }));
      }
      this.controls[field.key] = control;
      this.add(control, 'f_' + field.key);
    });
    this.cancel = new vf.VButton({ label: vf.t('common.cancel') });
    this.submit = new vf.VButton({ label: this.props.saveLabel || vf.t('common.save'), variant: 'primary', type: 'submit' });
    this.cancel.on('click', () => this.props.finish());
    this.add(this.cancel, 'cancel');
    this.add(this.submit, 'submit');
  }

  template(state) {
    return vf.html`<form class="sf-form" data-action="record" novalidate>
      ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
      ${this.props.fields.map((field) => this.slot('f_' + field.key))}
      <div class="sf-actions">${this.props.cancelable === false ? vf.html`<span hidden>${this.slot('cancel')}</span>` : this.slot('cancel')}${this.slot('submit')}</div>
    </form>`;
  }

  delegates() {
    return { 'submit record': 'onSubmit' };
  }

  /** The values of the fields, by key. */
  values() {
    const out = {};
    this.props.fields.forEach((field) => {
      const raw = this.controls[field.key].getValue();
      if (field.type === 'number') out[field.key] = raw === '' || raw == null ? null : Number(raw);
      else if (field.type === 'checkbox') out[field.key] = !!raw;
      else if (field.type === 'transfer' || field.type === 'tree') out[field.key] = raw || [];
      else out[field.key] = typeof raw === 'string' ? raw.trim() : raw;
    });
    return out;
  }

  async onSubmit(e) {
    e.event.preventDefault();
    if (this.state.busy) return;
    // An editor says whether anything is written (the server checks again).
    const empty = this.props.fields.filter((f) => f.type === 'editor' && f.required && this.controls[f.key].isEmpty());
    if (empty.length) { this.setState({ error: describe({ code: 'REQUIRED' }) }); return; }
    this.setState({ busy: true, error: '' });
    try {
      const result = await this.props.save(this.values());
      this.setState({ busy: false });
      this.props.finish(result === undefined ? true : result);
    } catch (error) {
      this.setState({ busy: false, error: describe(error) });
    }
  }
}

/**
 * Opens the form in a dialog.
 * @param {{ title: string, size?: string, fields: Array, values?: Object, save: function, saveLabel?: string }} options
 * @returns {Promise<*>} what save() returned, or undefined when the dialog was dismissed
 */
export function editRecord(options) {
  return openDialog(RecordBody, { fields: options.fields, values: options.values, save: options.save, saveLabel: options.saveLabel }, { title: options.title, size: options.size || 'md' });
}
