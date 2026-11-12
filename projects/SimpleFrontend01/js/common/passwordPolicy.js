// SPDX-License-Identifier: Apache-2.0
//
// The password rules, in one place: the register dialog shows them while you type (a convenience),
// and the mock server applies the same function when the call arrives (the check that counts: a
// real server must do it too). The values come from the settings of the server (tb_config).

/** The rules as numbers and flags, from the key-value settings of the server. */
export function policyOf(settings) {
  const on = (key) => settings[key] === 'Y';
  return {
    minLength: Number(settings.PW_MIN_LENGTH || 8),
    number: on('PW_REQUIRE_NUMBER'),
    upper: on('PW_REQUIRE_UPPER'),
    special: on('PW_REQUIRE_SPECIAL')
  };
}

/**
 * @param {string} password
 * @param {string} confirm - the second typing (leave out to skip the match)
 * @param {{minLength: number, number: boolean, upper: boolean, special: boolean}} policy
 * @returns {Array<{ rule: string, ok: boolean, value?: number }>} one entry per rule that applies
 */
export function checkPassword(password, confirm, policy) {
  const text = String(password || '');
  const results = [{ rule: 'length', ok: text.length >= policy.minLength, value: policy.minLength }];
  results.push({ rule: 'lower', ok: /[a-z]/.test(text) });
  if (policy.upper) results.push({ rule: 'upper', ok: /[A-Z]/.test(text) });
  if (policy.number) results.push({ rule: 'number', ok: /[0-9]/.test(text) });
  if (policy.special) results.push({ rule: 'special', ok: /[^A-Za-z0-9]/.test(text) });
  if (confirm !== undefined) results.push({ rule: 'match', ok: text !== '' && text === confirm });
  return results;
}

/** The user id rule: letters and numbers, 4 to 16. */
export function validUserId(id) {
  return /^[A-Za-z0-9]{4,16}$/.test(String(id || ''));
}
