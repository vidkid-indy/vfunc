// SPDX-License-Identifier: Apache-2.0
//
// The entry of the sample. S0 shows the foundation: the language, the mock server and one screen
// built from layer 3. The shell, the login and the other screens come in the next steps.

import { setupI18n, changeLocale, LOCALES } from './i18n.js';
import { CodesForm } from './forms/CodesForm.js';

let shell = null;
let form = null;

async function show() {
  document.title = vf.t('app.title');
  shell.refresh();
  if (form) form.destroy();
  form = new CodesForm();
  await form.mount('#main');
}

async function start() {
  await setupI18n(); // the texts are there before anything asks for one
  shell = vf.attach('#app', {
    state: {},
    render: () => vf.html`<header class="sf-header"><h1 class="sf-header__title">${vf.t('app.title')}</h1><div id="lang" data-vf-keep="lang"></div></header><main id="main" class="sf-main" data-vf-keep="main"></main>`
  });
  await show();
  const choice = new vf.VSelectButton({ ariaLabel: vf.t('app.language'), options: LOCALES, value: vf.i18n.locale() });
  choice.on('change', async (e) => {
    await changeLocale(e.data.value);
    choice.setProps({ ariaLabel: vf.t('app.language') });
    await show();
  });
  await choice.mount('#lang');
}

start().catch((error) => {
  console.error(error);
  document.getElementById('app').textContent = String(error && error.message ? error.message : error);
});
