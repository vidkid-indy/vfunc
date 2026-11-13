// SPDX-License-Identifier: Apache-2.0
//
// The entry of the sample. The page starts with the language and then asks the server who is there:
// nobody → the login page; somebody → the shell with their menu (and the popup notices once).
// Signing out or changing the language builds the page again, so every text follows the language.

import { setupI18n } from './i18n.js';
import { call, ApiError } from './api/client.js';
import { LoginPage } from './forms/LoginPage.js';
import { SfApplication } from './app/SfApplication.js';
import { showPopups } from './app/popups.js';

const root = document.getElementById('app');
let page = null;

function clear() {
  if (page) page.destroy();
  page = null;
  root.textContent = '';
}

async function showLogin() {
  clear();
  location.hash = '';
  document.title = vf.t('app.title');
  page = new LoginPage({ onLogin: (user) => showApp(user, true), relocalize: showLogin });
  await page.mount('#app');
}

async function showApp(user, fresh) {
  clear();
  document.title = vf.t('app.title');
  page = await SfApplication.create(user, {
    logout: async () => { await call('auth.logout'); showLogin(); },
    relocalize: () => showApp(user, false),
    refresh: async () => showApp(await call('auth.me'), false)
  });
  await page.mount('#app');
  if (fresh) showPopups();
}

async function start() {
  await setupI18n(); // the texts are there before anything asks for one
  try {
    await showApp(await call('auth.me'), false);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') await showLogin();
    else throw error;
  }
}

start().catch((error) => {
  console.error(error);
  root.textContent = String(error && error.message ? error.message : error);
});
