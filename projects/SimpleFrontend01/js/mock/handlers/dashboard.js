// SPDX-License-Identifier: Apache-2.0
//
// The numbers of the dashboard. The server decides who sees which: an administrator everything, a
// developer the state of the APIs, a user their own questions and the notices.

import { requireUser } from './common.js';

const count = (db, sql, params) => db.one(sql, params || []).n;

export const dashboard = {
  async 'dashboard.stats'(db, params, session) {
    const user = requireUser(session);
    const admin = user.roles.indexOf('R_ADMIN') >= 0;
    const dev = user.roles.indexOf('R_DEV') >= 0;
    const out = {
      notices: db.query('SELECT board_id, title, created_at FROM tb_boards WHERE board_type = ? AND is_deleted = 0 ORDER BY board_id DESC LIMIT 5', ['NOTICE']),
      posts: db.query('SELECT board_type AS type, COUNT(*) AS n FROM tb_boards WHERE is_deleted = 0 AND is_secret = 0 GROUP BY board_type ORDER BY board_type'),
      myQna: {
        total: count(db, 'SELECT COUNT(*) AS n FROM tb_boards WHERE board_type = ? AND writer_id = ? AND is_deleted = 0', ['QNA', user.id]),
        answered: count(db, "SELECT COUNT(*) AS n FROM tb_boards WHERE board_type = ? AND writer_id = ? AND is_deleted = 0 AND answer_content IS NOT NULL AND answer_content != ''", ['QNA', user.id])
      },
      users: null,
      qnaWaiting: null,
      apis: null
    };
    if (admin) {
      out.users = {
        total: count(db, 'SELECT COUNT(*) AS n FROM tb_users'),
        pending: count(db, 'SELECT COUNT(*) AS n FROM tb_users WHERE status = ?', ['PENDING'])
      };
      out.qnaWaiting = count(db, "SELECT COUNT(*) AS n FROM tb_boards WHERE board_type = ? AND is_deleted = 0 AND (answer_content IS NULL OR answer_content = '')", ['QNA']);
    }
    if (admin || dev) {
      const by = (status) => count(db, 'SELECT COUNT(*) AS n FROM tb_apis WHERE dev_status = ?', [status]);
      out.apis = { total: count(db, 'SELECT COUNT(*) AS n FROM tb_apis'), ready: by('READY'), doing: by('DOING'), done: by('DONE') };
    }
    return out;
  }
};
