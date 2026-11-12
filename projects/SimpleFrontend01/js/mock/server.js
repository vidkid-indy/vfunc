// SPDX-License-Identifier: Apache-2.0
//
// The "server" of mock mode: opens the database once, runs the handler of a call, waits a moment
// (config.mockDelay) and hands back a copy, so a screen cannot change the database by changing what
// it got. Any error leaves as an ApiError, like a real server's status and code.

import { config } from '../config.js';
import { ApiError } from '../api/client.js';
import { openDb } from './db.js';
import { handlers } from './handlers/index.js';
import { session } from './session.js';

const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

/**
 * @param {string} name - a key of api/routes.js
 * @param {Object} params
 */
export async function runMock(name, params) {
  const handler = handlers[name];
  if (!handler) throw new ApiError('NOT_IMPLEMENTED', 'The mock server has no handler for "' + name + '" yet.', 501);
  const db = await openDb();
  if (config.mockDelay) await new Promise((resolve) => setTimeout(resolve, config.mockDelay));
  try {
    return copy(await handler(db, copy(params) || {}, session));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('SERVER_ERROR', error && error.message ? error.message : String(error), 500);
  }
}
