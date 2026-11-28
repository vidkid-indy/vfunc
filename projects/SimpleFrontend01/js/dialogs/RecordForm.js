// SPDX-License-Identifier: Apache-2.0
//
// The record forms of the sample, on layer 3 VRecordForm: the same description of fields serves the
// administration screens, in a dialog (`editRecord`) or inline in a panel (`new RecordForm({ ... })`).
// VRecordForm knows the plain field types; this adds three more as `control` (an HTML editor, a tree
// with check boxes, a transfer list) and puts the server's error code into words.

import { describe } from '../common/errors.js';
import { openDialog } from './openDialog.js';

/** A field of the sample as VRecordForm takes it. */
function toField(field, value) {
  switch (field.type) {
    case 'editor': // the HTML editor on SunEditor (layer 3 VEditorSun); the server cleans what it gives
      return Object.assign({}, field, { type: undefined, control: new vf.VEditorSun({ label: field.label, name: field.key, value: value || '', height: field.height || '14rem', lib: window.SUNEDITOR }) });
    case 'tree': // the value is the checked ids
      return Object.assign({}, field, { type: undefined, control: new vf.VTree({ label: field.label, items: field.items, expanded: field.expanded, checkable: true, checked: value || [] }) });
    case 'transfer':
      return Object.assign({}, field, { type: undefined, control: new vf.VTransfer({ label: field.label, items: field.items, value: value || [], sourceTitle: field.sourceTitle, targetTitle: field.targetTitle, allButtons: true }) });
    default:
      return field;
  }
}

export class RecordForm extends vf.VRecordForm {
  getFields() {
    const values = this.props.values || {};
    return this.props.fields.map((field) => toField(field, values[field.key]));
  }

  /** The server answers with a code; the screen has the words, in the language in use. */
  errorMessage(error) {
    return describe(error);
  }
}

/**
 * Opens the form in a dialog.
 * @param {{ title: string, size?: string, fields: Array, values?: Object, save: function, saveLabel?: string }} options
 * @returns {Promise<*>} what save() returned, or undefined when the dialog was dismissed
 */
export function editRecord(options) {
  return openDialog(RecordForm, { fields: options.fields, values: options.values, save: options.save, saveLabel: options.saveLabel }, { title: options.title, size: options.size || 'md' });
}
