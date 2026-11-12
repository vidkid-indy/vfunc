// SPDX-License-Identifier: Apache-2.0
//
// The accounts of the mock database, offered on the login page so a visitor can try the sample.
// They are not secrets: they exist only in the mock server and are listed in the README. The page
// offers them in mock mode only; a real backend has other accounts and no such list.

export const DEMO_ACCOUNTS = [
  { userId: 'admin', password: 'Admin!2345', role: 'R_ADMIN' },
  { userId: 'user', password: 'User!2345', role: 'R_USER' },
  { userId: 'dev', password: 'Dev!23456', role: 'R_DEV' }
];
