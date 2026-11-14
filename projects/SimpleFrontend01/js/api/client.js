// SPDX-License-Identifier: Apache-2.0
//
// The one place where the app reaches its server (the boundary SimpleBackend01 will answer).
//   call(name, params) → the data of the answer, or a thrown ApiError.
// In mock mode the answer comes from js/mock/ (loaded only then, so http mode never loads sql.js);
// in http mode it is a fetch to config.baseUrl, on the same origin, with the session cookie.
// What the user may see is decided by the server; a screen that hides a button is only manners.

import { config } from '../config.js';
import { routes } from './routes.js';

export class ApiError extends Error {
  /**
   * @param {string} code - a short name the screen can switch on ('BAD_LOGIN', 'LOCKED', 'FORBIDDEN' …)
   * @param {string} message - what happened, in English (the screen shows its own text for a code)
   * @param {number} [status] - the HTTP status
   */
  constructor(code, message, status) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status || 0;
  }
}

/** GET parameters go in the address, the others in a JSON body. */
async function http(method, path, params) {
  const url = new URL(config.baseUrl + path, location.origin);
  const init = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
  if (method === 'GET') {
    Object.keys(params).forEach((key) => { if (params[key] != null) url.searchParams.set(key, String(params[key])); });
  } else {
    // The server accepts a change only with this header and a JSON body (a page of another site cannot send both).
    init.headers['X-Requested-With'] = 'vfunc';
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(params);
  }
  const response = await fetch(url, init);
  // Always read the whole body (an answer without one too), so the browser can release the connection.
  const raw = await response.text().catch(() => '');
  let body = null;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch (error) {
    body = null;
  }
  if (!response.ok) {
    const error = body && body.error ? body.error : {};
    throw new ApiError(error.code || 'HTTP_' + response.status, error.message || response.statusText, response.status);
  }
  return body;
}

/**
 * @param {string} name - a key of routes.js
 * @param {Object} [params]
 * @returns {Promise<*>}
 */
export async function call(name, params) {
  const route = routes[name];
  if (!route) throw new ApiError('UNKNOWN_CALL', 'There is no call named "' + name + '".');
  const data = params || {};
  if (config.mode === 'http') return http(route[0], route[1], data);
  const { runMock } = await import('../mock/server.js');
  return runMock(name, data);
}
