// SPDX-License-Identifier: Apache-2.0
//
// The screens that come in later steps of the sample (S2 to S4) open as a short page, so that the menu,
// the routes and the permissions can be tried now. The step of each program is in STEPS.

import { label } from '../i18n.js';

/** The step of the sample that builds each screen. */
const STEPS = {
  UserManageForm: 'S2', RoleManageForm: 'S2', RoleMenuMapForm: 'S2', MenuManageForm: 'S2', CodeManageForm: 'S2',
  NoticeForm: 'S3', BoardForm: 'S3', FaqForm: 'S3', QnaForm: 'S3',
  SettingsForm: 'S4', SysMessageForm: 'S4', DictionaryForm: 'S4', LicenseManageForm: 'S4',
  ApiManageForm: 'S4', BatchManageForm: 'S4', DbMigrationForm: 'S4', AccessLogForm: 'S4', MenuLogForm: 'S4'
};

/** @param {string} program - a class name of tb_menus.program_id; @param {string} menuName - its dictionary key */
export function placeholderFor(program, menuName) {
  return class extends vf.VSingleBodyForm {
    onInit() {
      return { title: label(menuName) };
    }

    getBodyLayout() {
      return new vf.VEmptyState({ title: label(menuName), description: vf.t('screen.later', { step: STEPS[program] || 'S2' }) });
    }
  };
}

/** The screen for a path that is not a route. */
export class NotFoundForm extends vf.VSingleBodyForm {
  getBodyLayout() {
    return new vf.VEmptyState({ title: '404', description: vf.t('screen.notFound') });
  }
}

/** The screen canEnter sends to. The server refuses the data in any case. */
export class DeniedForm extends vf.VSingleBodyForm {
  getBodyLayout() {
    return new vf.VEmptyState({ title: '403', description: vf.t('screen.denied') });
  }
}
