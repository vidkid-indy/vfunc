// SPDX-License-Identifier: Apache-2.0
//
// Every call the screens can make: name → [HTTP method, path]. The names are what the code uses
// (`call('codes.list', { groupId })`); the method and the path are what a real server answers in
// http mode, so this table is the contract with SimpleBackend01. A call that is not here does not
// exist, in either mode. Calls without a session are marked (public).

export const routes = {
  'auth.login': ['POST', '/auth/login'], // public
  'auth.logout': ['POST', '/auth/logout'],
  'auth.me': ['GET', '/auth/me'],
  'auth.register': ['POST', '/auth/register'], // public
  'auth.resetPassword': ['POST', '/auth/reset-password'], // public, needs the ticket of otp.verify
  'otp.send': ['POST', '/otp/send'], // public
  'otp.verify': ['POST', '/otp/verify'], // public
  'menus.mine': ['GET', '/menus/mine'],
  'codes.groups': ['GET', '/codes/groups'],
  'codes.list': ['GET', '/codes'],
  'config.all': ['GET', '/config'],
  'config.public': ['GET', '/config/public'], // public
  'dictionary.byLang': ['GET', '/dictionary'], // public
  'sysmessages.active': ['GET', '/sysmessages/active'], // public
  'boards.latest': ['GET', '/boards/latest'], // public
  'boards.popups': ['GET', '/boards/popups'],
  'dashboard.stats': ['GET', '/dashboard/stats']
};
