// SPDX-License-Identifier: Apache-2.0
//
// The administration of S2: common codes, roles and what a role may open, users, and the menus.
// Reading is for a signed-in user (the codes name the statuses everywhere); everything that changes
// something is for the role R_ADMIN, checked here on every call: the screens hide the buttons, but
// the server is what refuses.

import { ApiError } from '../../api/client.js';
import { checkPassword, policyOf, validUserId } from '../../common/passwordPolicy.js';
import { hashPassword, newSalt } from '../crypto.js';
import { now, settings, requireUser, requireRole, log, privacyLog } from './common.js';

const ADMIN = 'R_ADMIN';
const BUILT_IN_ROLES = ['R_ADMIN', 'R_USER', 'R_DEV'];
const STATUSES = ['ACTIVE', 'PENDING', 'DORMANT', 'WITHDRAWN'];

const text = (value) => (value == null ? '' : String(value).trim());
const list = (value) => (Array.isArray(value) ? value.map(String) : []);
const marks = (values) => values.map(() => '?').join(',');

function required(value, what) {
  if (!text(value)) throw new ApiError('REQUIRED', what + ' is required.', 400);
  return text(value);
}

export const admin = {
  // --- common codes ---------------------------------------------------------------------------

  async 'codes.groups'(db, { q }, session) {
    requireUser(session);
    const like = '%' + text(q) + '%';
    return db.query('SELECT group_id, group_name, description FROM tb_common_code_groups WHERE is_deleted = 0 AND (group_id LIKE ? OR group_name LIKE ?) ORDER BY group_id', [like, like]);
  },

  /** The codes of a group (all groups when none is given). */
  async 'codes.list'(db, { groupId }, session) {
    requireUser(session);
    const where = groupId ? ' AND group_id = ?' : '';
    return db.query('SELECT group_id, code_id, code_name, sort_order, is_active FROM tb_common_codes WHERE is_deleted = 0' + where + ' ORDER BY group_id, sort_order, code_id', groupId ? [String(groupId)] : []);
  },

  async 'codes.saveGroup'(db, p, session) {
    const user = requireRole(session, ADMIN);
    const id = required(p.groupId, 'The group id');
    if (!/^[A-Z][A-Z0-9_]{1,30}$/.test(id)) throw new ApiError('BAD_ID', 'The group id is capital letters, numbers and _.', 400);
    const name = required(p.name, 'The name');
    const found = db.one('SELECT is_deleted FROM tb_common_code_groups WHERE group_id = ?', [id]);
    if (p.isNew) {
      if (found && !found.is_deleted) throw new ApiError('DUPLICATE', 'That group id is taken.', 409);
      if (found) db.run('UPDATE tb_common_code_groups SET group_name = ?, description = ?, is_deleted = 0 WHERE group_id = ?', [name, text(p.description), id]);
      else db.run('INSERT INTO tb_common_code_groups (group_id, group_name, description) VALUES (?, ?, ?)', [id, name, text(p.description)]);
    } else {
      if (!found) throw new ApiError('NOT_FOUND', 'There is no such group.', 404);
      db.run('UPDATE tb_common_code_groups SET group_name = ?, description = ? WHERE group_id = ?', [name, text(p.description), id]);
    }
    log(db, user, 'CODE_GROUP_SAVE', 'code', id);
    return { groupId: id };
  },

  async 'codes.deleteGroup'(db, { groupId }, session) {
    const user = requireRole(session, ADMIN);
    db.transaction((tx) => {
      tx.run('UPDATE tb_common_codes SET is_deleted = 1 WHERE group_id = ?', [String(groupId)]);
      if (!tx.run('UPDATE tb_common_code_groups SET is_deleted = 1 WHERE group_id = ? AND is_deleted = 0', [String(groupId)])) throw new ApiError('NOT_FOUND', 'There is no such group.', 404);
    });
    log(db, user, 'CODE_GROUP_DELETE', 'code', String(groupId));
    return null;
  },

  async 'codes.saveCode'(db, p, session) {
    const user = requireRole(session, ADMIN);
    const group = required(p.groupId, 'The group id');
    const id = required(p.codeId, 'The code');
    if (!/^[A-Z0-9_]{1,30}$/.test(id)) throw new ApiError('BAD_ID', 'The code is capital letters, numbers and _.', 400);
    if (!db.one('SELECT 1 AS x FROM tb_common_code_groups WHERE group_id = ? AND is_deleted = 0', [group])) throw new ApiError('NOT_FOUND', 'There is no such group.', 404);
    const name = required(p.name, 'The name');
    const order = Number.isFinite(Number(p.sortOrder)) ? Number(p.sortOrder) : 1;
    const active = p.active === false || p.active === 0 ? 0 : 1;
    const found = db.one('SELECT is_deleted FROM tb_common_codes WHERE group_id = ? AND code_id = ?', [group, id]);
    if (p.isNew) {
      if (found && !found.is_deleted) throw new ApiError('DUPLICATE', 'That code exists in the group.', 409);
      if (found) db.run('UPDATE tb_common_codes SET code_name = ?, sort_order = ?, is_active = ?, is_deleted = 0 WHERE group_id = ? AND code_id = ?', [name, order, active, group, id]);
      else db.run('INSERT INTO tb_common_codes (group_id, code_id, code_name, sort_order, is_active) VALUES (?, ?, ?, ?, ?)', [group, id, name, order, active]);
    } else {
      if (!found) throw new ApiError('NOT_FOUND', 'There is no such code.', 404);
      db.run('UPDATE tb_common_codes SET code_name = ?, sort_order = ?, is_active = ? WHERE group_id = ? AND code_id = ?', [name, order, active, group, id]);
    }
    log(db, user, 'CODE_SAVE', 'code', group + '/' + id);
    return { groupId: group, codeId: id };
  },

  async 'codes.deleteCode'(db, { groupId, codeId }, session) {
    const user = requireRole(session, ADMIN);
    if (!db.run('UPDATE tb_common_codes SET is_deleted = 1 WHERE group_id = ? AND code_id = ? AND is_deleted = 0', [String(groupId), String(codeId)])) throw new ApiError('NOT_FOUND', 'There is no such code.', 404);
    log(db, user, 'CODE_DELETE', 'code', groupId + '/' + codeId);
    return null;
  },

  // --- roles and what a role may open ---------------------------------------------------------

  async 'roles.list'(db, params, session) {
    requireUser(session);
    return db.query(`SELECT r.role_id, r.role_name, r.description,
      (SELECT COUNT(*) FROM tb_user_roles ur WHERE ur.role_id = r.role_id) AS user_count,
      (SELECT COUNT(*) FROM tb_role_menus rm WHERE rm.role_id = r.role_id) AS menu_count
      FROM tb_roles r ORDER BY r.role_id`);
  },

  /** A role, and with `menuIds` the menus it may open (the administrator role keeps all of them). */
  async 'roles.save'(db, p, session) {
    const user = requireRole(session, ADMIN);
    const id = required(p.roleId, 'The role id');
    if (!/^R_[A-Z0-9_]{1,28}$/.test(id)) throw new ApiError('BAD_ID', 'The role id starts with R_ and has capital letters, numbers and _.', 400);
    const name = required(p.name, 'The name');
    const found = db.one('SELECT 1 AS x FROM tb_roles WHERE role_id = ?', [id]);
    if (p.isNew && found) throw new ApiError('DUPLICATE', 'That role id is taken.', 409);
    if (!p.isNew && !found) throw new ApiError('NOT_FOUND', 'There is no such role.', 404);
    if (id === ADMIN && Array.isArray(p.menuIds)) throw new ApiError('PROTECTED', 'The administrator role keeps every menu.', 409);
    db.transaction((tx) => {
      if (p.isNew) tx.run('INSERT INTO tb_roles (role_id, role_name, description) VALUES (?, ?, ?)', [id, name, text(p.description)]);
      else tx.run('UPDATE tb_roles SET role_name = ?, description = ? WHERE role_id = ?', [name, text(p.description), id]);
      if (Array.isArray(p.menuIds)) setMenus(tx, id, list(p.menuIds));
    });
    log(db, user, 'ROLE_SAVE', 'role', id);
    return { roleId: id };
  },

  async 'roles.delete'(db, { roleIds }, session) {
    const user = requireRole(session, ADMIN);
    const ids = list(roleIds);
    ids.forEach((id) => {
      if (BUILT_IN_ROLES.indexOf(id) >= 0) throw new ApiError('PROTECTED', id + ' is built in.', 409);
      if (db.one('SELECT 1 AS x FROM tb_user_roles WHERE role_id = ?', [id])) throw new ApiError('IN_USE', id + ' still has users.', 409);
    });
    db.transaction((tx) => {
      ids.forEach((id) => {
        tx.run('DELETE FROM tb_role_menus WHERE role_id = ?', [id]);
        tx.run('DELETE FROM tb_roles WHERE role_id = ?', [id]);
      });
    });
    log(db, user, 'ROLE_DELETE', 'role', ids.join(','));
    return null;
  },

  async 'rolemenus.get'(db, { roleId }, session) {
    requireUser(session);
    return db.query('SELECT menu_id FROM tb_role_menus WHERE role_id = ? AND can_read = 1', [String(roleId)]).map((r) => r.menu_id);
  },

  async 'rolemenus.save'(db, { roleId, menuIds }, session) {
    const user = requireRole(session, ADMIN);
    const id = String(roleId);
    if (id === ADMIN) throw new ApiError('PROTECTED', 'The administrator role keeps every menu.', 409);
    if (!db.one('SELECT 1 AS x FROM tb_roles WHERE role_id = ?', [id])) throw new ApiError('NOT_FOUND', 'There is no such role.', 404);
    db.transaction((tx) => setMenus(tx, id, list(menuIds)));
    log(db, user, 'ROLE_MENUS_SAVE', 'rolemenu', id);
    return null;
  },

  // --- users ----------------------------------------------------------------------------------

  async 'users.search'(db, p, session) {
    requireRole(session, ADMIN);
    const where = [];
    const params = [];
    if (text(p.userId)) { where.push('u.user_id LIKE ?'); params.push('%' + text(p.userId) + '%'); }
    if (text(p.name)) { where.push('u.user_name LIKE ?'); params.push('%' + text(p.name) + '%'); }
    if (text(p.status)) { where.push('u.status = ?'); params.push(text(p.status)); }
    if (text(p.role)) { where.push('EXISTS (SELECT 1 FROM tb_user_roles x WHERE x.user_id = u.user_id AND x.role_id = ?)'); params.push(text(p.role)); }
    const rows = db.query('SELECT u.user_id, u.user_name, u.email, u.status, u.last_login_at, u.created_at, u.locked_until FROM tb_users u' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY u.user_id', params);
    const roles = {};
    db.query('SELECT user_id, role_id FROM tb_user_roles').forEach((r) => { (roles[r.user_id] = roles[r.user_id] || []).push(r.role_id); });
    return rows.map((r) => Object.assign(r, { roles: roles[r.user_id] || [] }));
  },

  /** A new account (with a password the rules accept) or the data of an existing one; the roles are replaced. */
  async 'users.save'(db, p, session) {
    const user = requireRole(session, ADMIN);
    const id = required(p.userId, 'The user id');
    const name = required(p.name, 'The name');
    const roles = list(p.roleIds);
    if (!roles.length) throw new ApiError('REQUIRED', 'A user needs at least one role.', 400);
    const known = db.query('SELECT role_id FROM tb_roles WHERE role_id IN (' + marks(roles) + ')', roles).map((r) => r.role_id);
    if (known.length !== roles.length) throw new ApiError('NOT_FOUND', 'There is no such role.', 404);
    const status = text(p.status) || 'ACTIVE';
    if (STATUSES.indexOf(status) < 0) throw new ApiError('BAD_STATUS', 'Unknown status.', 400);
    const found = db.one('SELECT 1 AS x FROM tb_users WHERE user_id = ?', [id]);
    if (p.isNew) {
      if (!validUserId(id)) throw new ApiError('BAD_USER_ID', 'The user id is 4 to 16 letters and numbers.', 400);
      if (found) throw new ApiError('DUPLICATE', 'That user id is taken.', 409);
      const failed = checkPassword(p.password, undefined, policyOf(settings(db))).filter((r) => !r.ok);
      if (failed.length) throw new ApiError('BAD_PASSWORD', 'The password breaks: ' + failed.map((r) => r.rule).join(', ') + '.', 400);
      const salt = newSalt();
      const hash = await hashPassword(String(p.password), salt);
      db.transaction((tx) => {
        tx.run('INSERT INTO tb_users (user_id, password_hash, password_salt, user_name, status, email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, hash, salt, name, status, text(p.email) || null, now()]);
        roles.forEach((r) => tx.run('INSERT INTO tb_user_roles (user_id, role_id) VALUES (?, ?)', [id, r]));
      });
    } else {
      if (!found) throw new ApiError('NOT_FOUND', 'There is no such user.', 404);
      if (id === user.id && (status !== 'ACTIVE' || roles.indexOf(ADMIN) < 0)) throw new ApiError('SELF', 'You cannot lock yourself out.', 409);
      db.transaction((tx) => {
        tx.run('UPDATE tb_users SET user_name = ?, status = ?, email = ? WHERE user_id = ?', [name, status, text(p.email) || null, id]);
        tx.run('DELETE FROM tb_user_roles WHERE user_id = ?', [id]);
        roles.forEach((r) => tx.run('INSERT INTO tb_user_roles (user_id, role_id) VALUES (?, ?)', [id, r]));
      });
    }
    log(db, user, 'USER_SAVE', 'user', id);
    privacyLog(db, user, [id], p.isNew ? 'CREATE' : 'UPDATE');
    return { userId: id };
  },

  async 'users.delete'(db, { userIds }, session) {
    const user = requireRole(session, ADMIN);
    const ids = list(userIds);
    if (ids.indexOf(user.id) >= 0) throw new ApiError('SELF', 'You cannot delete yourself.', 409);
    db.transaction((tx) => {
      ids.forEach((id) => {
        tx.run('DELETE FROM tb_user_roles WHERE user_id = ?', [id]);
        tx.run('DELETE FROM tb_user_agreements WHERE user_id = ?', [id]);
        tx.run('DELETE FROM tb_users WHERE user_id = ?', [id]);
      });
    });
    log(db, user, 'USER_DELETE', 'user', ids.join(','));
    privacyLog(db, user, ids, 'DELETE');
    return { deleted: ids.length };
  },

  /** The same status for several users (approve the waiting ones, retire others). */
  async 'users.setStatus'(db, { userIds, status }, session) {
    const user = requireRole(session, ADMIN);
    const ids = list(userIds);
    if (STATUSES.indexOf(String(status)) < 0) throw new ApiError('BAD_STATUS', 'Unknown status.', 400);
    if (ids.indexOf(user.id) >= 0 && status !== 'ACTIVE') throw new ApiError('SELF', 'You cannot lock yourself out.', 409);
    const changed = db.transaction((tx) => ids.reduce((n, id) => n + tx.run('UPDATE tb_users SET status = ? WHERE user_id = ?', [String(status), id]), 0));
    log(db, user, 'USER_STATUS', 'user', ids.join(',') + ' → ' + status);
    privacyLog(db, user, ids, 'STATUS', String(status));
    return { changed };
  },

  /** Lifts a lock after too many wrong passwords. */
  async 'users.unlock'(db, { userIds }, session) {
    const user = requireRole(session, ADMIN);
    const ids = list(userIds);
    db.transaction((tx) => ids.forEach((id) => tx.run('UPDATE tb_users SET locked_until = NULL, login_fail_count = 0 WHERE user_id = ?', [id])));
    log(db, user, 'USER_UNLOCK', 'user', ids.join(','));
    return { unlocked: ids.length };
  },

  // --- menus ----------------------------------------------------------------------------------

  /** Every menu, the deleted ones left out, with its names in the two languages. */
  async 'menus.all'(db, params, session) {
    requireRole(session, ADMIN);
    const names = {};
    db.query("SELECT dict_key, lang_code, dict_value FROM tb_dictionaries WHERE dict_key LIKE 'menu.%'").forEach((r) => {
      (names[r.dict_key] = names[r.dict_key] || {})[r.lang_code] = r.dict_value;
    });
    return db.query('SELECT menu_id, parent_id, menu_name, program_id, sort_order, is_active FROM tb_menus WHERE is_deleted = 0 ORDER BY sort_order, menu_id')
      .map((m) => Object.assign(m, { names: names[m.menu_name] || {} }));
  },

  /** A folder (no program) or a screen (a program) with its names; a new one is open to the administrator at once. */
  async 'menus.save'(db, p, session) {
    const user = requireRole(session, ADMIN);
    const id = required(p.menuId, 'The menu id');
    if (!/^[a-z][a-z0-9_]{1,30}$/.test(id)) throw new ApiError('BAD_ID', 'The menu id is lowercase letters, numbers and _ (it is the path of the screen).', 400);
    const parent = text(p.parentId) || null;
    const program = text(p.programId) || null;
    if (p.type === 'screen' && !program) throw new ApiError('REQUIRED', 'A screen needs a program.', 400);
    if (p.type !== 'screen' && program) throw new ApiError('BAD_TYPE', 'A folder has no program.', 400);
    const nameEn = required(p.nameEn, 'The English name');
    const nameKo = required(p.nameKo, 'The Korean name');
    if (parent) {
      const row = db.one('SELECT program_id FROM tb_menus WHERE menu_id = ? AND is_deleted = 0', [parent]);
      if (!row) throw new ApiError('NOT_FOUND', 'There is no such parent.', 404);
      if (row.program_id) throw new ApiError('BAD_PARENT', 'A screen cannot hold other menus.', 400);
      for (let up = parent; up; up = (db.one('SELECT parent_id FROM tb_menus WHERE menu_id = ?', [up]) || {}).parent_id) {
        if (up === id) throw new ApiError('BAD_PARENT', 'A menu cannot go inside itself.', 400);
      }
    }
    const found = db.one('SELECT 1 AS x FROM tb_menus WHERE menu_id = ?', [id]);
    if (p.isNew && found) throw new ApiError('DUPLICATE', 'That menu id is taken.', 409);
    if (!p.isNew && !found) throw new ApiError('NOT_FOUND', 'There is no such menu.', 404);
    const order = Number.isFinite(Number(p.sortOrder)) ? Number(p.sortOrder) : 999;
    const active = p.active === false || p.active === 0 ? 0 : 1;
    const key = 'menu.' + id;
    db.transaction((tx) => {
      if (p.isNew) {
        tx.run('INSERT INTO tb_menus (menu_id, parent_id, menu_name, program_id, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)', [id, parent, key, program, order, active]);
        tx.run('INSERT INTO tb_role_menus (role_id, menu_id, can_read, can_write, can_delete) VALUES (?, ?, 1, 1, 1)', [ADMIN, id]);
      } else {
        tx.run('UPDATE tb_menus SET parent_id = ?, program_id = ?, sort_order = ?, is_active = ? WHERE menu_id = ?', [parent, program, order, active, id]);
      }
      tx.run('INSERT OR REPLACE INTO tb_dictionaries (dict_key, lang_code, dict_value) VALUES (?, ?, ?)', [key, 'en', nameEn]);
      tx.run('INSERT OR REPLACE INTO tb_dictionaries (dict_key, lang_code, dict_value) VALUES (?, ?, ?)', [key, 'ko', nameKo]);
    });
    log(db, user, 'MENU_SAVE', 'menu', id);
    return { menuId: id };
  },

  async 'menus.delete'(db, { menuId }, session) {
    const user = requireRole(session, ADMIN);
    const id = String(menuId);
    if (db.one('SELECT 1 AS x FROM tb_menus WHERE parent_id = ? AND is_deleted = 0', [id])) throw new ApiError('HAS_CHILDREN', 'Delete or move the menus inside first.', 409);
    db.transaction((tx) => {
      if (!tx.run('UPDATE tb_menus SET is_deleted = 1 WHERE menu_id = ? AND is_deleted = 0', [id])) throw new ApiError('NOT_FOUND', 'There is no such menu.', 404);
      tx.run('DELETE FROM tb_role_menus WHERE menu_id = ?', [id]);
    });
    log(db, user, 'MENU_DELETE', 'menu', id);
    return null;
  },

  /** One step up or down among the menus of the same parent. */
  async 'menus.move'(db, { menuId, direction }, session) {
    const user = requireRole(session, ADMIN);
    const me = db.one('SELECT menu_id, parent_id FROM tb_menus WHERE menu_id = ? AND is_deleted = 0', [String(menuId)]);
    if (!me) throw new ApiError('NOT_FOUND', 'There is no such menu.', 404);
    const siblings = db.query('SELECT menu_id FROM tb_menus WHERE is_deleted = 0 AND ' + (me.parent_id ? 'parent_id = ?' : 'parent_id IS NULL') + ' ORDER BY sort_order, menu_id', me.parent_id ? [me.parent_id] : []).map((r) => r.menu_id);
    const at = siblings.indexOf(me.menu_id);
    const to = at + (Number(direction) < 0 ? -1 : 1);
    if (to < 0 || to >= siblings.length) return null;
    siblings.splice(to, 0, siblings.splice(at, 1)[0]);
    db.transaction((tx) => siblings.forEach((id, i) => tx.run('UPDATE tb_menus SET sort_order = ? WHERE menu_id = ?', [(i + 1) * 10, id])));
    log(db, user, 'MENU_MOVE', 'menu', me.menu_id);
    return null;
  }
};

/** Replaces the menus a role may open: the menus and, for a screen, the folders above it. */
function setMenus(db, roleId, menuIds) {
  const parents = {};
  db.query('SELECT menu_id, parent_id FROM tb_menus WHERE is_deleted = 0').forEach((m) => { parents[m.menu_id] = m.parent_id; });
  const all = {};
  menuIds.forEach((id) => {
    if (!(id in parents)) throw new ApiError('NOT_FOUND', 'There is no menu "' + id + '".', 404);
    for (let at = id; at && !all[at]; at = parents[at]) all[at] = true;
  });
  db.run('DELETE FROM tb_role_menus WHERE role_id = ?', [roleId]);
  Object.keys(all).forEach((id) => db.run('INSERT INTO tb_role_menus (role_id, menu_id, can_read, can_write, can_delete) VALUES (?, ?, 1, 0, 0)', [roleId, id]));
}
