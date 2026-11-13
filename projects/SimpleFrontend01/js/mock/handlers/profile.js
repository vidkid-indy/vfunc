// SPDX-License-Identifier: Apache-2.0
//
// What a signed-in user may do to their own account (name, e-mail, password), and the list of the
// licenses that a signed-out page may show. A new password needs the current one, the rules of the
// settings, and the ticket of a one-time code for this user (the same proof as a lost password).

import { ApiError } from '../../api/client.js';
import { checkPassword, policyOf } from '../../common/passwordPolicy.js';
import { hashPassword, newSalt } from '../crypto.js';
import { tickets } from './otp.js';
import { settings, requireUser, log, rolesOf } from './common.js';
import { session as store } from '../session.js';

const text = (value) => (value == null ? '' : String(value).trim());

export const profile = {
  /**
   * Changes the name and the e-mail of the signed-in user; with `newPassword` also the password.
   * The user id and the roles are not here: they are not theirs to change.
   */
  async 'me.save'(db, p, session) {
    const me = requireUser(session);
    const name = text(p.name);
    const email = text(p.email);
    if (!name || name.length > 50) throw new ApiError('NAME_REQUIRED', 'The name is required (50 letters at most).', 400);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('BAD_VALUE', 'The e-mail is not right.', 400);
    const changing = !!(p.newPassword || p.currentPassword);
    let credentials = null;
    if (changing) {
      const user = db.one('SELECT password_hash, password_salt FROM tb_users WHERE user_id = ?', [me.id]);
      if (await hashPassword(text(p.currentPassword), user.password_salt) !== user.password_hash) throw new ApiError('WRONG_PASSWORD', 'The current password is wrong.', 403);
      const failed = checkPassword(p.newPassword, p.passwordConfirm, policyOf(settings(db))).filter((r) => !r.ok);
      if (failed.length) throw new ApiError('BAD_PASSWORD', 'The password breaks: ' + failed.map((r) => r.rule).join(', ') + '.', 400);
      if (String(p.newPassword) === String(p.currentPassword)) throw new ApiError('SAME_PASSWORD', 'The new password is the old one.', 400);
      if (!tickets.take(me.id, p.ticket)) throw new ApiError('BAD_TICKET', 'The verification is missing or has expired.', 403);
      const salt = newSalt();
      credentials = { salt, hash: await hashPassword(String(p.newPassword), salt) };
    }
    db.run('UPDATE tb_users SET user_name = ?, email = ? WHERE user_id = ?', [name, email || null, me.id]);
    if (credentials) db.run('UPDATE tb_users SET password_hash = ?, password_salt = ?, login_fail_count = 0, locked_until = NULL WHERE user_id = ?', [credentials.hash, credentials.salt, me.id]);
    const updated = { id: me.id, name, email: email || null, roles: rolesOf(db, me.id) };
    store.start(updated);
    log(db, updated, credentials ? 'PROFILE_PASSWORD' : 'PROFILE_SAVE', 'profile', me.id);
    return updated;
  },

  /** The libraries in use with their licenses: for the "open source licenses" notice, signed in or not. */
  async 'licenses.public'(db) {
    return db.query('SELECT library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text FROM tb_licenses WHERE is_active = 1 ORDER BY library_name');
  }
};
