// SPDX-License-Identifier: Apache-2.0
//
// Accounts: sign in and out, who am I, register, and a new password after a lost one.

import { ApiError } from '../../api/client.js';
import { checkPassword, policyOf, validUserId } from '../../common/passwordPolicy.js';
import { hashPassword, newSalt } from '../crypto.js';
import { tickets } from './otp.js';
import { now, setting, settings, requireUser, log, rolesOf } from './common.js';

const stamp = (date) => date.toISOString().replace('T', ' ').slice(0, 19);

export const auth = {
  /** Checks the account and starts the session. A wrong password counts; too many lock the account for a while. */
  async 'auth.login'(db, { userId, password }, session) {
    const user = userId ? db.one('SELECT * FROM tb_users WHERE user_id = ?', [String(userId)]) : null;
    // The same answer for an unknown account and a wrong password: it does not tell which exists.
    if (!user) throw new ApiError('BAD_LOGIN', 'The user id or the password is wrong.', 401);
    if (user.locked_until && user.locked_until > now()) throw new ApiError('LOCKED', 'The account is locked for a while.', 423);
    if (user.status !== 'ACTIVE') throw new ApiError(user.status === 'PENDING' ? 'PENDING' : 'NOT_ACTIVE', 'The account is not active (' + user.status + ').', 403);
    const hash = await hashPassword(String(password || ''), user.password_salt);
    if (hash !== user.password_hash) {
      const fails = user.login_fail_count + 1;
      const limit = Number(setting(db, 'LOGIN_FAIL_LIMIT', '5'));
      const lockMinutes = Number(setting(db, 'LOGIN_LOCK_MINUTES', '10'));
      const until = fails >= limit ? stamp(new Date(Date.now() + lockMinutes * 60000)) : null;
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

  /**
   * A new account with the role "user", waiting for approval unless the settings say otherwise. The
   * id and the password are checked here too: what the dialog shows is only a convenience.
   */
  async 'auth.register'(db, p) {
    if (!validUserId(p.userId)) throw new ApiError('BAD_USER_ID', 'The user id is 4 to 16 letters and numbers.', 400);
    if (!p.name || !String(p.name).trim()) throw new ApiError('NAME_REQUIRED', 'The name is required.', 400);
    if (!p.agreeTerms || !p.agreePrivacy) throw new ApiError('AGREE_REQUIRED', 'The terms and the privacy policy must be accepted.', 400);
    const failed = checkPassword(p.password, p.passwordConfirm, policyOf(settings(db))).filter((r) => !r.ok);
    if (failed.length) throw new ApiError('BAD_PASSWORD', 'The password breaks: ' + failed.map((r) => r.rule).join(', ') + '.', 400);
    if (db.one('SELECT 1 AS x FROM tb_users WHERE user_id = ?', [String(p.userId)])) throw new ApiError('DUPLICATE_ID', 'That user id is taken.', 409);
    const status = setting(db, 'AUTO_APPROVE_USER', 'false') === 'true' ? 'ACTIVE' : 'PENDING';
    const salt = newSalt();
    const hash = await hashPassword(String(p.password), salt);
    db.transaction((tx) => {
      tx.run('INSERT INTO tb_users (user_id, password_hash, password_salt, user_name, status, email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [String(p.userId), hash, salt, String(p.name).trim(), status, p.email ? String(p.email) : null, now()]);
      tx.run('INSERT INTO tb_user_roles (user_id, role_id) VALUES (?, ?)', [String(p.userId), 'R_USER']);
      const agree = [['TERMS', 'Y'], ['PRIVACY', 'Y'], ['MARKETING', p.agreeMarketing ? 'Y' : 'N'], ['NIGHT_MARKETING', p.agreeNight ? 'Y' : 'N']];
      agree.forEach(([type, yn]) => tx.run('INSERT INTO tb_user_agreements (user_id, agree_type, agree_yn, agree_version, agreed_at) VALUES (?, ?, ?, ?, ?)', [String(p.userId), type, yn, '1.0', now()]));
    });
    return { userId: String(p.userId), status };
  },

  /**
   * A new password the user typed, after a one-time ticket from otp.verify for that user id. The
   * rules are checked first, so a weak password does not use the ticket up. Nothing secret is
   * ever sent back.
   */
  async 'auth.resetPassword'(db, { userId, ticket, newPassword, passwordConfirm }) {
    const id = String(userId || '');
    const failed = checkPassword(newPassword, passwordConfirm, policyOf(settings(db))).filter((r) => !r.ok);
    if (failed.length) throw new ApiError('BAD_PASSWORD', 'The password breaks: ' + failed.map((r) => r.rule).join(', ') + '.', 400);
    if (!tickets.take(id, ticket)) throw new ApiError('BAD_TICKET', 'The verification is missing or has expired.', 403);
    const user = db.one('SELECT user_id FROM tb_users WHERE user_id = ?', [id]);
    if (!user) throw new ApiError('NO_USER', 'There is no such account.', 404);
    const salt = newSalt();
    db.run('UPDATE tb_users SET password_hash = ?, password_salt = ?, login_fail_count = 0, locked_until = NULL WHERE user_id = ?', [await hashPassword(String(newPassword), salt), salt, id]);
    log(db, null, 'PASSWORD_RESET', null, 'Password reset for ' + id);
    return { ok: true };
  }
};
