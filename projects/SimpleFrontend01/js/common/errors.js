// SPDX-License-Identifier: Apache-2.0
//
// What a screen tells the user when a call fails: the text for the code of the ApiError (the server
// answers with a code, the screen has the words, in the language in use).

import { ApiError } from '../api/client.js';

const KNOWN = ['REQUIRED', 'BAD_ID', 'BAD_USER_ID', 'BAD_PASSWORD', 'BAD_STATUS', 'BAD_TYPE', 'BAD_PARENT', 'BAD_DATE', 'BAD_TARGET', 'DUPLICATE', 'NOT_FOUND', 'IN_USE',
  'PROTECTED', 'SELF', 'HAS_CHILDREN', 'FORBIDDEN', 'UNAUTHENTICATED'];

/** @param {*} error - what a call threw */
export function describe(error) {
  const code = error instanceof ApiError && KNOWN.indexOf(error.code) >= 0 ? error.code : 'default';
  return vf.t('error.' + code);
}
