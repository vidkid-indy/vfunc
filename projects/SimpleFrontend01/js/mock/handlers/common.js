// SPDX-License-Identifier: Apache-2.0
//
// What the handlers share: the clock, the settings, who is asking, the access log.

import { ApiError } from '../../api/client.js';

export const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

/** A setting of tb_config, or the fallback. */
export function setting(db, key, fallback) {
  const row = db.one('SELECT config_value AS value FROM tb_config WHERE config_key = ?', [key]);
  return row ? row.value : fallback;
}

/** All the settings as { key: value }. */
export function settings(db) {
  const out = {};
  db.query('SELECT config_key, config_value FROM tb_config').forEach((r) => { out[r.config_key] = r.config_value; });
  return out;
}

/** The signed-in user, or a 401. */
export function requireUser(session) {
  if (!session.user) throw new ApiError('UNAUTHENTICATED', 'Sign in first.', 401);
  return session.user;
}

/** The signed-in user if one of the roles is theirs, or a 403. */
export function requireRole(session, ...roles) {
  const user = requireUser(session);
  if (!roles.some((r) => user.roles.indexOf(r) >= 0)) throw new ApiError('FORBIDDEN', 'Your roles may not do this.', 403);
  return user;
}

export function log(db, user, action, menu, detail) {
  db.run('INSERT INTO tb_access_logs (user_id, user_name, action_type, target_menu, detail_msg, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [user ? user.id : null, user ? user.name : null, action, menu || null, detail || null, now()]);
}

/** What an administrator did to the personal data of users: one row for each user (the audit trail). */
export function privacyLog(db, operator, targetIds, action, reason) {
  targetIds.forEach((id) => {
    db.run('INSERT INTO tb_privacy_access_logs (operator_id, target_user_id, action_type, action_reason, action_at) VALUES (?, ?, ?, ?, ?)', [operator.id, id, action, reason || null, now()]);
  });
}

export function rolesOf(db, userId) {
  return db.query('SELECT role_id FROM tb_user_roles WHERE user_id = ?', [userId]).map((r) => r.role_id);
}
