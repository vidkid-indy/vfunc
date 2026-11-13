// SPDX-License-Identifier: Apache-2.0
//
// A dialog to read rows from an .xlsx file: the user picks a file, the rows are read (layer 3
// VExcelSheetjs), given to `props.run(rows)` (the server checks them) and the answer is shown.

import { describe } from '../common/errors.js';
import { importRows } from '../common/excel.js';

export class ImportBody extends vf.VClass {
  onInit() {
    return { busy: false, error: '', result: null };
  }

  makeControls() {
    this.closeButton = new vf.VButton({ label: vf.t('common.close') });
    this.closeButton.on('click', () => this.props.finish(this.state.result ? true : undefined));
    this.add(this.closeButton, 'close');
  }

  template(state) {
    const result = state.result;
    return vf.html`<div class="sf-form">
      <p class="sf-meta">${this.props.hint}</p>
      <label class="sf-file">${vf.t('import.file')}<input type="file" name="file" accept=".xlsx" data-action="file"></label>
      ${state.busy ? vf.html`<p class="sf-meta" role="status">${vf.t('common.loading')}</p>` : ''}
      ${state.error ? vf.html`<p class="sf-error" role="alert" data-ref="error">${state.error}</p>` : ''}
      ${result ? vf.html`<div class="sf-answer" data-ref="result" role="status"><p class="sf-message">${vf.t('import.result', { created: result.created, skipped: result.skipped, refused: result.errors.length })}</p>${result.errors.length ? vf.html`<ul>${result.errors.map((e) => vf.html`<li>${vf.t('import.row', { row: e.row })}: ${describe({ code: e.code })}</li>`)}</ul>` : ''}</div>` : ''}
      <div class="sf-actions">${this.slot('close')}</div>
    </div>`;
  }

  delegates() {
    return { 'change file': 'onFile' };
  }

  async onFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    this.setState({ busy: true, error: '', result: null });
    try {
      const rows = await importRows(file, this.props.headerMap);
      this.setState({ busy: false, result: await this.props.run(rows) });
    } catch (error) {
      this.setState({ busy: false, error: error && error.code ? describe(error) : vf.t('import.unreadable') });
    }
  }
}
