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
  'codes.saveGroup': ['POST', '/codes/groups/save'], // administrator
  'codes.deleteGroup': ['POST', '/codes/groups/delete'], // administrator
  'codes.saveCode': ['POST', '/codes/save'], // administrator
  'codes.deleteCode': ['POST', '/codes/delete'], // administrator
  'roles.list': ['GET', '/roles'],
  'roles.save': ['POST', '/roles/save'], // administrator
  'roles.delete': ['POST', '/roles/delete'], // administrator
  'rolemenus.get': ['GET', '/rolemenus'],
  'rolemenus.save': ['POST', '/rolemenus/save'], // administrator
  'users.search': ['GET', '/users'], // administrator
  'users.save': ['POST', '/users/save'], // administrator
  'users.delete': ['POST', '/users/delete'], // administrator
  'users.setStatus': ['POST', '/users/status'], // administrator
  'users.unlock': ['POST', '/users/unlock'], // administrator
  'menus.all': ['GET', '/menus'], // administrator
  'menus.save': ['POST', '/menus/save'], // administrator
  'menus.delete': ['POST', '/menus/delete'], // administrator
  'menus.move': ['POST', '/menus/move'], // administrator
  'me.save': ['POST', '/me/save'], // the signed-in user: name, e-mail, password (with a one-time code)
  'licenses.public': ['GET', '/licenses/public'], // public
  'config.all': ['GET', '/config'], // administrator
  'config.save': ['POST', '/config/save'], // administrator
  'sysmessages.list': ['GET', '/sysmessages'], // administrator
  'sysmessages.save': ['POST', '/sysmessages/save'], // administrator
  'sysmessages.delete': ['POST', '/sysmessages/delete'], // administrator
  'dictionary.list': ['GET', '/dictionary/all'], // administrator
  'dictionary.save': ['POST', '/dictionary/save'], // administrator
  'dictionary.delete': ['POST', '/dictionary/delete'], // administrator
  'licenses.list': ['GET', '/licenses'],
  'licenses.save': ['POST', '/licenses/save'], // administrator
  'licenses.delete': ['POST', '/licenses/delete'], // administrator
  'apis.search': ['GET', '/apis'], // administrator, developer
  'apis.groups': ['GET', '/apis/groups'], // administrator, developer
  'apis.history': ['GET', '/apis/history'], // administrator, developer
  'apis.save': ['POST', '/apis/save'], // administrator, developer
  'apis.delete': ['POST', '/apis/delete'], // administrator
  'apis.import': ['POST', '/apis/import'], // administrator, developer
  'batch.jobs': ['GET', '/batch/jobs'], // administrator
  'batch.run': ['POST', '/batch/run'], // administrator
  'batch.logs': ['GET', '/batch/logs'], // administrator
  'privacy.logs': ['GET', '/privacy/logs'], // administrator
  'migration.tables': ['GET', '/migration/tables'], // administrator
  'migration.run': ['POST', '/migration/run'], // administrator
  'accesslogs.search': ['GET', '/accesslogs'], // administrator
  'logs.visit': ['POST', '/logs/visit'],
  'menulogs.summary': ['GET', '/menulogs'], // administrator
  'config.public': ['GET', '/config/public'], // public
  'dictionary.byLang': ['GET', '/dictionary'], // public
  'sysmessages.active': ['GET', '/sysmessages/active'], // public
  'boards.latest': ['GET', '/boards/latest'], // public for notices and FAQ; the free board needs a sign-in
  'boards.popups': ['GET', '/boards/popups'],
  'boards.search': ['GET', '/boards'],
  'boards.get': ['GET', '/boards/item'],
  'boards.save': ['POST', '/boards/save'], // notice and FAQ: administrator; board and questions: the writer
  'boards.delete': ['POST', '/boards/delete'], // the writer or an administrator
  'boards.answer': ['POST', '/boards/answer'], // administrator
  'dashboard.stats': ['GET', '/dashboard/stats']
};
