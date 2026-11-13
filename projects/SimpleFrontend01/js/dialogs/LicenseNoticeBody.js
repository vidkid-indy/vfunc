// SPDX-License-Identifier: Apache-2.0
//
// The open source licenses notice: the libraries in use as an accordion (name, version, license),
// each panel with the use, the copyright, the home page and the license text. Public: the server
// answers a signed-out page too (`licenses.public`).

import { call } from '../api/client.js';
import { openDialog } from './openDialog.js';

class LicenseNoticeBody extends vf.VClass {
  async onInit() {
    return { licenses: await call('licenses.public') };
  }

  makeControls() {
    this.accordion = new vf.VAccordion({ items: this.state.licenses.map((l, i) => ({
      id: 'lic' + i,
      title: l.library_name + (l.version ? ' ' + l.version : '') + ' — ' + l.license_type,
      content: vf.html`<p class="sf-meta">${l.used_scope || ''}</p><p class="sf-meta">${l.copyright_notice || ''}</p>${l.homepage_url ? vf.html`<p><a href="${l.homepage_url}" target="_blank" rel="noopener noreferrer">${l.homepage_url}</a></p>` : ''}<pre class="sf-license">${l.license_text || ''}</pre>`
    })), headingLevel: 3 });
    this.close = new vf.VButton({ label: vf.t('common.close'), variant: 'primary' });
    this.close.on('click', () => this.props.finish());
    this.add(this.accordion, 'list');
    this.add(this.close, 'close');
  }

  template(state) {
    return vf.html`<div class="sf-form">
      ${(state.licenses || []).length ? this.slot('list') : vf.html`<p class="sf-meta">${vf.t('common.none')}</p>`}
      <div class="sf-actions">${this.slot('close')}</div>
    </div>`;
  }
}

export async function showLicenses() {
  await openDialog(LicenseNoticeBody, {}, { title: vf.t('licensenotice.title'), size: 'lg' });
}
