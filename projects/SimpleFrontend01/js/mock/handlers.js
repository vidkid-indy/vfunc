// SPDX-License-Identifier: Apache-2.0
//
// What the mock server answers, per call of api/routes.js: (db, params, session) → data. Each handler
// checks who may ask (the server decides, never the screen) and throws an ApiError the way a real
// server answers with a status. More handlers come with the screens that need them.

import { ApiError } from '../api/client.js';
import { hashPassword } from './crypto.js';

const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

function config(db, key, fallback) {
  const row = db.one('SELECT config_value AS value FROM tb_config WHERE config_key = ?', [key]);
  return row ? row.value : fallback;
}

function requireUser(session) {
  if (!session.user) throw new ApiError('UNAUTHENTICATED', 'Sign in first.', 401);
  return session.user;
}

function log(db, user, action, menu, detail) {
  db.run('INSERT INTO tb_access_logs (user_id, user_name, action_type, target_menu, detail_msg, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [user ? user.id : null, user ? user.name : null, action, menu || null, detail || null, now()]);
}

function rolesOf(db, userId) {
  return db.query('SELECT role_id FROM tb_user_roles WHERE user_id = ?', [userId]).map((r) => r.role_id);
}

export const handlers = {
  /** Checks the account and starts the session. A wrong password counts; too many lock the account for a while. */
  async 'auth.login'(db, { userId, password }, session) {
    const user = userId ? db.one('SELECT * FROM tb_users WHERE user_id = ?', [String(userId)]) : null;
    // The same answer for an unknown account and a wrong password: it does not tell which exists.
    if (!user) throw new ApiError('BAD_LOGIN', 'The user id or the password is wrong.', 401);
    if (user.locked_until && user.locked_until > now()) throw new ApiError('LOCKED', 'The account is locked for a while.', 423);
    if (user.status !== 'ACTIVE') throw new ApiError('NOT_ACTIVE', 'The account is not active (' + user.status + ').', 403);
    const hash = await hashPassword(String(password || ''), user.password_salt);
    if (hash !== user.password_hash) {
      const fails = user.login_fail_count + 1;
      const limit = Number(config(db, 'LOGIN_FAIL_LIMIT', '5'));
      const lockMinutes = Number(config(db, 'LOGIN_LOCK_MINUTES', '10'));
      const until = fails >= limit ? new Date(Date.now() + lockMinutes * 60000).toISOString().replace('T', ' ').slice(0, 19) : null;
      db.run('UPDATE tb_users SET login_fail_count = ?, locked_until = ? WHERE user_id = ?', [until ? 0 : fails, until, user.user_id]);
      log(db, null, 'LOGIN_FAIL', null, 'Wrong password for ' + user.user_id);
      throw new ApiError('BAD_LOGIN', 'The user id or the password is wrong.', 401);
    }
    db.run('UPDATE tb_users SET login_fail_count = 0, locked_until = NULL, last_login_at = ? WHERE user_id = ?', [now(), user.user_id]);
    const signedIn = { id: user.user_id, name: user.user_name, email: user.email, roles: rolesOf(db, user.user_id) };
    session.start(signedIn);
    log(db, signedIn, 'LOGIN', null, 'Signed in');
    return signedIn;
  },

  async 'auth.logout'(db, params, session) {
    if (session.user) log(db, session.user, 'LOGOUT', null, 'Signed out');
    session.end();
    return null;
  },

  /** The signed-in user; 401 when there is none, so a page can tell. */
  async 'auth.me'(db, params, session) {
    return requireUser(session);
  },

  /** The menu tree the roles of the user may open: a group shows when one of its screens does. */
  async 'menus.mine'(db, params, session) {
    const user = requireUser(session);
    const marks = user.roles.map(() => '?').join(',');
    const granted = {};
    db.query('SELECT DISTINCT menu_id FROM tb_role_menus WHERE can_read = 1 AND role_id IN (' + marks + ')', user.roles)
      .forEach((r) => { granted[r.menu_id] = true; });
    const rows = db.query('SELECT menu_id, parent_id, menu_name, program_id FROM tb_menus WHERE is_active = 1 AND is_deleted = 0 ORDER BY sort_order');
    const byId = {};
    rows.forEach((m) => { byId[m.menu_id] = { id: m.menu_id, name: m.menu_name, program: m.program_id, children: [] }; });
    const roots = [];
    rows.forEach((m) => {
      if (!granted[m.menu_id]) return;
      if (m.parent_id && byId[m.parent_id]) byId[m.parent_id].children.push(byId[m.menu_id]);
      else if (!m.parent_id) roots.push(byId[m.menu_id]);
    });
    return roots.filter((root) => root.program || root.children.length);
  },

  async 'codes.groups'(db) {
    return db.query('SELECT group_id, group_name, description FROM tb_common_code_groups WHERE is_deleted = 0 ORDER BY group_id');
  },

  /** The codes of a group (all groups when none is given). */
  async 'codes.list'(db, { groupId }) {
    const where = groupId ? ' AND group_id = ?' : '';
    return db.query('SELECT group_id, code_id, code_name, sort_order, is_active FROM tb_common_codes WHERE is_deleted = 0' + where + ' ORDER BY group_id, sort_order, code_id', groupId ? [String(groupId)] : []);
  },

  async 'config.all'(db, params, session) {
    requireUser(session);
    return db.query('SELECT config_key, config_value, description FROM tb_config ORDER BY config_key');
  },

  /** The dynamic texts of a language: { key: text }. Public: the login screen needs them too. */
  async 'dictionary.byLang'(db, { lang }) {
    const out = {};
    db.query('SELECT dict_key, dict_value FROM tb_dictionaries WHERE lang_code = ?', [String(lang || 'en')])
      .forEach((r) => { out[r.dict_key] = r.dict_value; });
    return out;
  }
};
