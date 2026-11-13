// SPDX-License-Identifier: Apache-2.0
//
// The operations screens of S4: the batch jobs and their log, the audit log of what was done to
// personal data, the move of the data to a real database, the access log and the menu log. All of it
// is for the administrator, checked here on every call. `logs.visit` is the one call any signed-in
// user makes: the shell tells which menu was opened, and the menu log is what those add up to.

import { ApiError } from '../../api/client.js';
import { now, requireUser, requireRole, log } from './common.js';

const ADMIN = 'R_ADMIN';
const text = (value) => (value == null ? '' : String(value).trim());
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The jobs there are. Each one returns { status, count, message } and the server writes the log. */
const JOBS = [
  {
    key: 'DORMANT_CHECK',
    name: 'Dormant account check',
    schedule: 'Every day 03:00',
    description: 'Accounts that have not signed in for a year become dormant.',
    run(db, user) {
      const limit = new Date(Date.now() - 365 * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      const ids = db.query("SELECT user_id FROM tb_users WHERE status = 'ACTIVE' AND user_id <> ? AND COALESCE(last_login_at, created_at) < ?", [user.id, limit]).map((r) => r.user_id);
      ids.forEach((id) => db.run("UPDATE tb_users SET status = 'DORMANT' WHERE user_id = ?", [id]));
      return { status: 'SUCCESS', count: ids.length, message: ids.length ? 'Made dormant: ' + ids.join(', ') : 'No account was inactive for a year.' };
    }
  },
  {
    key: 'LOG_CLEANUP',
    name: 'Log cleanup',
    schedule: 'Every Sunday 04:00',
    description: 'Access logs older than 90 days are removed.',
    run(db) {
      const limit = new Date(Date.now() - 90 * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      const n = db.one('SELECT COUNT(*) AS n FROM tb_access_logs WHERE created_at < ?', [limit]).n;
      db.run('DELETE FROM tb_access_logs WHERE created_at < ?', [limit]);
      return { status: 'SUCCESS', count: n, message: 'Removed ' + n + ' logs older than 90 days.' };
    }
  },
  {
    key: 'BACKUP',
    name: 'Database backup',
    schedule: 'Every day 02:00',
    description: 'Copies the database to a safe place.',
    run() {
      // The mock database lives in the page and is rebuilt on every load: there is nothing to back up.
      return { status: 'FAIL', count: 0, message: 'The mock database lives in the page and is not backed up.' };
    }
  }
];

/** The tables in the order a real database takes them (the ones others refer to first). */
const MIGRATION_ORDER = ['tb_roles', 'tb_users', 'tb_user_roles', 'tb_user_agreements', 'tb_menus', 'tb_role_menus', 'tb_common_code_groups', 'tb_common_codes',
  'tb_config', 'tb_dictionaries', 'tb_sys_messages', 'tb_licenses', 'tb_boards', 'tb_apis', 'tb_api_history', 'tb_batch_logs', 'tb_access_logs', 'tb_privacy_access_logs'];

function tablesOf(db) {
  const there = db.query("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'tb_%'").map((r) => r.name);
  return MIGRATION_ORDER.filter((t) => there.indexOf(t) >= 0).concat(there.filter((t) => MIGRATION_ORDER.indexOf(t) < 0).sort());
}

function period(from, to) {
  const a = text(from);
  const b = text(to);
  if ((a && !DATE.test(a)) || (b && !DATE.test(b)) || (a && b && a > b)) throw new ApiError('BAD_DATE', 'The dates are not right.', 400);
  return { from: a ? a + ' 00:00:00' : '', to: b ? b + ' 23:59:59' : '' };
}

export const ops = {
  // --- batch jobs ------------------------------------------------------------------------------

  async 'batch.jobs'(db, params, session) {
    requireRole(session, ADMIN);
    return JOBS.map((j) => ({ jobKey: j.key, jobName: j.name, schedule: j.schedule, description: j.description }));
  },

  async 'batch.run'(db, { jobKey }, session) {
    const user = requireRole(session, ADMIN);
    const job = JOBS.filter((j) => j.key === text(jobKey))[0];
    if (!job) throw new ApiError('NOT_FOUND', 'There is no such job.', 404);
    const result = job.run(db, user);
    db.run('INSERT INTO tb_batch_logs (job_key, job_name, status, processed_count, message, executed_at) VALUES (?, ?, ?, ?, ?, ?)', [job.key, job.name, result.status, result.count, result.message, now()]);
    log(db, user, 'BATCH_RUN', 'batch', job.key + ' ' + result.status);
    return { jobKey: job.key, status: result.status, count: result.count, message: result.message };
  },

  async 'batch.logs'(db, { jobKey }, session) {
    requireRole(session, ADMIN);
    const key = text(jobKey);
    return db.query('SELECT batch_id, job_key, job_name, status, processed_count, message, executed_at FROM tb_batch_logs' + (key ? ' WHERE job_key LIKE ?' : '') + ' ORDER BY batch_id DESC LIMIT 200', key ? ['%' + key + '%'] : []);
  },

  /** Who did what to whose personal data (written by the user screens). */
  async 'privacy.logs'(db, { userId }, session) {
    requireRole(session, ADMIN);
    const id = text(userId);
    return db.query('SELECT log_id, operator_id, target_user_id, action_type, action_reason, action_at FROM tb_privacy_access_logs' + (id ? ' WHERE operator_id LIKE ? OR target_user_id LIKE ?' : '') + ' ORDER BY log_id DESC LIMIT 200',
      id ? ['%' + id + '%', '%' + id + '%'] : []);
  },

  // --- the move to a real database -------------------------------------------------------------

  async 'migration.tables'(db, params, session) {
    requireRole(session, ADMIN);
    return tablesOf(db).map((t) => ({ table: t, rows: db.one('SELECT COUNT(*) AS n FROM ' + t).n }));
  },

  /**
   * Moves one table. The mock server has no real database to move to, so it counts the rows and says
   * so (`dryRun`); a real backend writes them (upsert) and answers the same shape.
   */
  async 'migration.run'(db, { table }, session) {
    const user = requireRole(session, ADMIN);
    const name = text(table);
    if (tablesOf(db).indexOf(name) < 0) throw new ApiError('NOT_FOUND', 'There is no such table.', 404);
    const n = db.one('SELECT COUNT(*) AS n FROM ' + name).n;
    log(db, user, 'MIGRATION', 'migration', name + ' ' + n);
    return { table: name, processed: n, dryRun: true };
  },

  // --- access log and menu log -----------------------------------------------------------------

  async 'accesslogs.search'(db, params, session) {
    requireRole(session, ADMIN);
    const range = period(params.from, params.to);
    const where = ['1 = 1'];
    const args = [];
    if (range.from) { where.push('created_at >= ?'); args.push(range.from); }
    if (range.to) { where.push('created_at <= ?'); args.push(range.to); }
    if (text(params.userId)) { where.push('(user_id LIKE ? OR user_name LIKE ?)'); args.push('%' + text(params.userId) + '%', '%' + text(params.userId) + '%'); }
    if (text(params.action)) { where.push('action_type = ?'); args.push(text(params.action)); }
    return {
      items: db.query('SELECT log_id, user_id, user_name, client_ip, action_type, target_menu, detail_msg, created_at FROM tb_access_logs WHERE ' + where.join(' AND ') + ' ORDER BY log_id DESC LIMIT 1000', args),
      actions: db.query('SELECT DISTINCT action_type FROM tb_access_logs ORDER BY action_type').map((r) => r.action_type)
    };
  },

  /** The shell says which menu a user opened. Only a menu that exists is written. */
  async 'logs.visit'(db, { menuId }, session) {
    const user = requireUser(session);
    const id = text(menuId);
    if (!db.one('SELECT 1 AS x FROM tb_menus WHERE menu_id = ? AND is_deleted = 0', [id])) throw new ApiError('NOT_FOUND', 'There is no such menu.', 404);
    log(db, user, 'PAGE_VIEW', id, 'Opened ' + id);
    return { menuId: id };
  },

  /** How often each menu was opened, by how many people, in a period. */
  async 'menulogs.summary'(db, params, session) {
    requireRole(session, ADMIN);
    const range = period(params.from, params.to);
    const where = ["l.action_type = 'PAGE_VIEW'", 'l.target_menu IS NOT NULL'];
    const args = [];
    if (range.from) { where.push('l.created_at >= ?'); args.push(range.from); }
    if (range.to) { where.push('l.created_at <= ?'); args.push(range.to); }
    return db.query('SELECT l.target_menu AS menu_id, m.menu_name AS menu_name, COUNT(*) AS views, COUNT(DISTINCT l.user_id) AS visitors, MAX(l.created_at) AS last_at FROM tb_access_logs l LEFT JOIN tb_menus m ON m.menu_id = l.target_menu WHERE '
      + where.join(' AND ') + ' GROUP BY l.target_menu ORDER BY views DESC, l.target_menu', args);
  }
};
