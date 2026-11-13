// SPDX-License-Identifier: Apache-2.0
//
// The shell of the signed-in site (VApplication): the title, who is signed in, the language and the
// way out in the header, the menu the server gave this user in the sidebar, and one class per screen
// in the main area. canEnter only saves a trip to a screen the menu would not have shown; the server
// refuses the data of any screen the user may not open (rule 20).

import { changeLocale, LOCALES, label } from '../i18n.js';
import { call } from '../api/client.js';
import { DashboardForm } from '../forms/DashboardForm.js';
import { CodeManageForm } from '../forms/CodeManageForm.js';
import { UserManageForm } from '../forms/UserManageForm.js';
import { RoleManageForm } from '../forms/RoleManageForm.js';
import { RoleMenuMapForm } from '../forms/RoleMenuMapForm.js';
import { MenuManageForm } from '../forms/MenuManageForm.js';
import { NoticeForm } from '../forms/NoticeForm.js';
import { BoardForm } from '../forms/BoardForm.js';
import { FaqForm } from '../forms/FaqForm.js';
import { QnaForm } from '../forms/QnaForm.js';
import { placeholderFor, NotFoundForm, DeniedForm } from '../forms/PlaceholderForm.js';

/** The screens built so far, by the class name of tb_menus.program_id. */
const BUILT = { DashboardForm, CodeManageForm, UserManageForm, RoleManageForm, RoleMenuMapForm, MenuManageForm, NoticeForm, BoardForm, FaqForm, QnaForm };

/** The menu of the server as the shell takes it, with the routes of its screens. */
function build(tree) {
  const routes = { '/denied': DeniedForm };
  const allowed = {};
  const items = (nodes) => nodes.map((node) => {
    const item = { id: node.id, label: label(node.name) };
    if (node.program) {
      const route = '/' + node.id;
      item.route = route;
      routes[route] = BUILT[node.program] || placeholderFor(node.program, node.name);
      allowed[route] = true;
      if (!routes['/'] && node.program === 'DashboardForm') routes['/'] = routes[route];
      allowed['/'] = allowed['/'] || node.program === 'DashboardForm';
    }
    if (node.children.length) item.children = items(node.children);
    return item;
  });
  const menu = items(tree);
  return { menu, routes, allowed };
}

export class SfApplication extends vf.VApplication {
  /** The signed-in user, the menu tree of the server and what to do on sign-out and on a new language are in the props. */
  static async create(user, handlers) {
    const tree = await call('menus.mine');
    const { menu, routes, allowed } = build(tree);
    const app = new SfApplication({ title: vf.t('app.title'), menu, routes, notFound: NotFoundForm, deniedRoute: '/denied', user, handlers });
    app.allowed = allowed;
    return app;
  }

  /** The groups of the menu are open from the start: the menu is small and the screens are why one comes. */
  onRoute() {
    if (this._opened) return;
    this._opened = true;
    this.state.menu.forEach((item) => { if (item.children) this.nav.expand(item.id); });
  }

  canEnter(ctx) {
    const route = ctx.route || ctx.path;
    // A path that is no route at all is the business of the "not found" screen, not of this check.
    return ctx.path === '/denied' || !this.props.routes[route] || !!this.allowed[route];
  }

  makeControls() {
    const { user, handlers } = this.props;
    const roles = user.roles.map((r) => vf.t('role.' + r)).join(', ');
    this.who = new vf.VBadge({ label: vf.t('app.user', { name: user.name, role: roles }), variant: 'info' });
    this.language = new vf.VSelectButton({ ariaLabel: vf.t('app.language'), options: LOCALES, value: vf.i18n.locale() });
    this.logout = new vf.VButton({ label: vf.t('app.logout'), variant: 'ghost' });
    this.language.on('change', async (e) => {
      await changeLocale(e.data.value);
      handlers.relocalize();
    });
    this.logout.on('click', () => handlers.logout());
    this.add(this.who, 'header');
    this.add(this.language, 'header');
    this.add(this.logout, 'header');
  }
}
