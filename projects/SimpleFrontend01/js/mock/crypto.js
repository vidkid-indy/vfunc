// SPDX-License-Identifier: Apache-2.0
//
// Salted password hashes for the mock server. A real server uses a slow, memory-hard hash (argon2,
// scrypt, bcrypt); SHA-256 here only keeps plain passwords out of the mock database, the way a
// real one would. crypto.subtle needs a secure context (https or localhost).

const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

/** A random salt. */
export function newSalt() {
  return hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
}

/** The hash of a password with its salt. */
export async function hashPassword(password, salt) {
  const bytes = new TextEncoder().encode(salt + ':' + password);
  return hex(await crypto.subtle.digest('SHA-256', bytes));
}
