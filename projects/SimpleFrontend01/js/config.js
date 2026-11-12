// SPDX-License-Identifier: Apache-2.0
//
// The settings of the app. Nothing secret belongs here (rule 20): the app talks to a server that
// keeps the secrets, and a login is a session cookie the server sets (HttpOnly), never a value
// this code stores.
//
//   mode 'mock'  the "server" is a SQLite database in the page (sql.js) with the handlers of js/mock/
//   mode 'http'  the same calls go to `baseUrl` with fetch (SimpleBackend01 answers them)
// `?mode=http` in the address switches a page without editing this file.

const query = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();

export const config = {
  mode: query.get('mode') === 'http' ? 'http' : 'mock',
  baseUrl: '/api',
  /** Milliseconds a mock answer waits, so a screen shows what it does while it loads. */
  mockDelay: 15,
  /** Where sql.js finds its .wasm file (the script in index.html has the same version). */
  sqlJsBase: 'https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/'
};
