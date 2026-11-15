// SPDX-License-Identifier: Apache-2.0
//
// What a screen tells the user when a call fails: the text for the code of the ApiError (the server
// answers with a code, the screen has the words, in the language in use).

const KNOWN = ['REQUIRED', 'BAD_ID', 'BAD_USER_ID', 'BAD_PASSWORD', 'BAD_STATUS', 'BAD_TYPE', 'BAD_PARENT', 'BAD_DATE', 'BAD_TARGET', 'BAD_VALUE', 'WRONG_PASSWORD', 'MISMATCH', 'SAME_PASSWORD', 'BAD_TICKET', 'OTP_CANCELLED', 'NAME_REQUIRED', 'DUPLICATE', 'NOT_FOUND', 'IN_USE',
  'PROTECTED', 'SELF', 'HAS_CHILDREN', 'FORBIDDEN', 'UNAUTHENTICATED',
  'TOO_LONG', 'BAD_REQUEST', 'LAST_ADMIN', 'TARGET_REQUIRED', 'TOO_MANY_REQUESTS', 'LENGTH_REQUIRED', 'INTERNAL_ERROR'];

/** @param {*} error - what a call threw */
export function describe(error) {
  const code = error && KNOWN.indexOf(error.code) >= 0 ? error.code : 'default';
  return vf.t('error.' + code);
}
