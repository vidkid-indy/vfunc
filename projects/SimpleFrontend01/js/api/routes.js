// SPDX-License-Identifier: Apache-2.0
//
// Every call the screens can make: name → [HTTP method, path]. The names are what the code uses
// (`call('codes.list', { groupId })`); the method and the path are what a real server answers in
// http mode, so this table is the contract with SimpleBackend01. A call that is not here does not
// exist, in either mode.

export const routes = {
  'auth.login': ['POST', '/auth/login'],
  'auth.logout': ['POST', '/auth/logout'],
  'auth.me': ['GET', '/auth/me'],
  'menus.mine': ['GET', '/menus/mine'],
  'codes.groups': ['GET', '/codes/groups'],
  'codes.list': ['GET', '/codes'],
  'config.all': ['GET', '/config'],
  'dictionary.byLang': ['GET', '/dictionary']
};
