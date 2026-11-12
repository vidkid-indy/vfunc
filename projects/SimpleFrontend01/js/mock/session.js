// SPDX-License-Identifier: Apache-2.0
//
// Who is signed in, as far as the mock server knows. It stays in memory: a reload signs you out,
// as an expired session would. A real server keeps the session in a cookie the browser sends back
// (HttpOnly, Secure, SameSite), which no script of the page can read; the page never stores a login.

let current = null;

export const session = {
  /** { id, name, email, roles: [role ids] } or null. */
  get user() { return current; },
  start(user) { current = user; },
  end() { current = null; }
};
