// SPDX-License-Identifier: Apache-2.0
//
// The posts of S3: notices, the free board, the FAQ and the questions (tb_boards). The kind decides
// who may write: notices and FAQ are for the administrators; the board and the questions are for any
// signed-in user, who may change or delete their own (a question only until it is answered). A secret
// question is read by its writer and the administrators only. The HTML of the editor is cleaned
// here before it is stored. Reads need a sign-in; the public lists of the login page are in content.js.

import { ApiError } from '../../api/client.js';
import { cleanHtml } from '../../common/sanitize.js';
import { now, requireUser, log } from './common.js';

const ADMIN = 'R_ADMIN';
const TYPES = ['NOTICE', 'FREE', 'FAQ', 'QNA'];
const ADMIN_ONLY = ['NOTICE', 'FAQ'];
const TARGETS = ['ALL', 'R_ADMIN', 'R_USER', 'R_DEV'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const text = (value) => (value == null ? '' : String(value).trim());
const isAdmin = (user) => user.roles.indexOf(ADMIN) >= 0;

function typeOf(value) {
  const type = text(value);
  if (TYPES.indexOf(type) < 0) throw new ApiError('BAD_TYPE', 'The kind of post is unknown.', 400);
  return type;
}

function find(db, id) {
  const row = db.one('SELECT * FROM tb_boards WHERE board_id = ? AND is_deleted = 0', [Number(id)]);
  if (!row) throw new ApiError('NOT_FOUND', 'The post is not there.', 404);
  return row;
}

/** A secret question is for its writer and the administrators. */
function canRead(row, user) {
  return !row.is_secret || row.writer_id === user.id || isAdmin(user);
}

/** May this user change or delete the post? */
function canWrite(row, user) {
  if (isAdmin(user)) return true;
  if (ADMIN_ONLY.indexOf(row.board_type) >= 0) return false;
  if (row.writer_id !== user.id) return false;
  return row.board_type !== 'QNA' || !row.answer_content;
}

function view(row, user) {
  return Object.assign({}, row, { is_secret: row.is_secret ? 1 : 0, can_write: canWrite(row, user), can_answer: isAdmin(user) });
}

export const boards = {
  /** The list of a kind. A secret question shows its title to everybody, its text only to who may read it. */
  async 'boards.search'(db, { type, keyword, category }, session) {
    requireUser(session);
    const kind = typeOf(type);
    const where = ['board_type = ?', 'is_deleted = 0'];
    const args = [kind];
    if (text(keyword)) {
      where.push(kind === 'QNA' ? 'title LIKE ?' : '(title LIKE ? OR content LIKE ?)');
      const like = '%' + text(keyword) + '%';
      args.push(like);
      if (kind !== 'QNA') args.push(like);
    }
    if (text(category)) { where.push('category = ?'); args.push(text(category)); }
    return db.query('SELECT board_id, board_type, category, title, ' + (kind === 'FAQ' ? 'content, ' : '') + 'writer_id, writer_name, is_secret, is_popup, view_count, created_at, (answer_content IS NOT NULL AND answer_content <> \'\') AS answered FROM tb_boards WHERE '
      + where.join(' AND ') + ' ORDER BY board_id DESC', args);
  },

  /** One post with its text; reading counts a view (not the writer's own). */
  async 'boards.get'(db, { id }, session) {
    const user = requireUser(session);
    const row = find(db, id);
    if (!canRead(row, user)) throw new ApiError('FORBIDDEN', 'This question is secret.', 403);
    if (row.writer_id !== user.id && row.board_type !== 'FAQ') {
      db.run('UPDATE tb_boards SET view_count = view_count + 1 WHERE board_id = ?', [row.board_id]);
      row.view_count += 1;
    }
    return view(row, user);
  },

  /** Adds a post, or changes one (when `id` is given). */
  async 'boards.save'(db, params, session) {
    const user = requireUser(session);
    const type = typeOf(params.type);
    if (ADMIN_ONLY.indexOf(type) >= 0 && !isAdmin(user)) throw new ApiError('FORBIDDEN', 'Only an administrator writes this kind.', 403);
    const title = text(params.title);
    const content = type === 'QNA' ? text(params.content) : cleanHtml(params.content);
    if (!title || !(type === 'QNA' ? content : text(content.replace(/<[^>]*>/g, '')) || /<img/.test(content))) throw new ApiError('REQUIRED', 'The title and the text are required.', 400);
    if (title.length > 200) throw new ApiError('REQUIRED', 'The title is too long.', 400);

    const popup = type === 'NOTICE' && !!params.isPopup;
    const start = popup ? text(params.popupStart) : '';
    const end = popup ? text(params.popupEnd) : '';
    const target = popup ? text(params.popupTarget) || 'ALL' : 'ALL';
    if (popup) {
      if ((start && !DATE.test(start)) || (end && !DATE.test(end)) || (start && end && start > end)) throw new ApiError('BAD_DATE', 'The dates of the popup are not right.', 400);
      if (TARGETS.indexOf(target) < 0) throw new ApiError('BAD_TARGET', 'The target of the popup is unknown.', 400);
    }
    const category = type === 'NOTICE' || type === 'FAQ' ? text(params.category) || null : null;
    const secret = type === 'QNA' && params.isSecret ? 1 : 0;

    if (params.id) {
      const row = find(db, params.id);
      if (row.board_type !== type) throw new ApiError('BAD_TYPE', 'The kind of a post does not change.', 400);
      if (!canWrite(row, user)) throw new ApiError('FORBIDDEN', 'You may not change this post.', 403);
      db.run('UPDATE tb_boards SET category = ?, title = ?, content = ?, is_secret = ?, is_popup = ?, popup_start_date = ?, popup_end_date = ?, popup_target = ? WHERE board_id = ?',
        [category, title, content, secret, popup ? 1 : 0, start || null, end || null, target, row.board_id]);
      log(db, user, 'UPDATE', 'boards', type + ' #' + row.board_id);
      return { id: row.board_id };
    }
    db.run('INSERT INTO tb_boards (board_type, category, title, content, writer_id, writer_name, is_secret, is_popup, popup_start_date, popup_end_date, popup_target, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [type, category, title, content, user.id, user.name, secret, popup ? 1 : 0, start || null, end || null, target, now()]);
    const id = db.one('SELECT last_insert_rowid() AS id').id;
    log(db, user, 'CREATE', 'boards', type + ' #' + id);
    return { id };
  },

  /** Deletes posts (kept in the table, marked). */
  async 'boards.delete'(db, { ids }, session) {
    const user = requireUser(session);
    const rows = (Array.isArray(ids) ? ids : [ids]).map((id) => find(db, id));
    rows.forEach((row) => { if (!canWrite(row, user)) throw new ApiError('FORBIDDEN', 'You may not delete this post.', 403); });
    rows.forEach((row) => {
      db.run('UPDATE tb_boards SET is_deleted = 1 WHERE board_id = ?', [row.board_id]);
      log(db, user, 'DELETE', 'boards', row.board_type + ' #' + row.board_id);
    });
    return { deleted: rows.length };
  },

  /** The answer of an administrator to a question. */
  async 'boards.answer'(db, { id, answer }, session) {
    const user = requireUser(session);
    if (!isAdmin(user)) throw new ApiError('FORBIDDEN', 'Only an administrator answers.', 403);
    const row = find(db, id);
    if (row.board_type !== 'QNA') throw new ApiError('BAD_TYPE', 'Only a question has an answer.', 400);
    const body = text(answer);
    if (!body) throw new ApiError('REQUIRED', 'The answer is required.', 400);
    db.run('UPDATE tb_boards SET answer_content = ?, answer_writer_id = ?, answer_writer_name = ? WHERE board_id = ?', [body, user.id, user.name, row.board_id]);
    log(db, user, 'ANSWER', 'boards', 'QNA #' + row.board_id);
    return { id: row.board_id };
  }
};
