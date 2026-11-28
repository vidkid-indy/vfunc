// SPDX-License-Identifier: Apache-2.0
//
// What the four post screens (notices, board, FAQ, questions) do the same way: the categories from
// the common codes, the form of a post for each kind, reading one in a dialog, writing, deleting.
// Each function resolves to true when something changed, so the screen loads its list again.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { notify } from './notify.js';
import { describe } from './errors.js';
import { confirmAction } from './confirm.js';
import { editRecord } from '../dialogs/RecordForm.js';
import { openDialog } from '../dialogs/openDialog.js';
import { PostViewBody } from '../dialogs/PostViewBody.js';

/** The codes of a group as select options (their names are dictionary keys or plain text). */
export async function categoryOptions(groupId) {
  const codes = await call('codes.list', { groupId });
  return codes.filter((c) => c.is_active !== 0).map((c) => ({ value: c.code_id, label: label(c.code_name) }));
}

/** The fields of the form of a post: the kind decides what is asked. */
function fieldsFor(type, categories) {
  const title = { key: 'title', label: vf.t('posts.title'), required: true, maxlength: 200 };
  const editor = { key: 'content', label: vf.t('posts.editorLabel'), type: 'editor', required: true };
  if (type === 'QNA') {
    return [title, { key: 'content', label: vf.t('posts.text'), type: 'textarea', rows: 8, required: true, hint: vf.t('posts.qnaHint') },
      { key: 'isSecret', label: vf.t('posts.isSecret'), type: 'checkbox' }];
  }
  const category = { key: 'category', label: vf.t('posts.category'), type: 'select', options: categories || [], required: true };
  if (type === 'NOTICE') {
    return [category, title, editor,
      { key: 'isPopup', label: vf.t('posts.isPopup'), type: 'checkbox' },
      { key: 'popupTarget', label: vf.t('posts.popupTarget'), type: 'select', options: [
        { value: 'ALL', label: vf.t('posts.targetAll') }, { value: 'R_ADMIN', label: vf.t('posts.targetAdmin') },
        { value: 'R_USER', label: vf.t('posts.targetUser') }, { value: 'R_DEV', label: vf.t('posts.targetDev') }] },
      { key: 'popupStart', label: vf.t('posts.popupStart'), type: 'date' },
      { key: 'popupEnd', label: vf.t('posts.popupEnd'), type: 'date' }];
  }
  if (type === 'FAQ') return [category, Object.assign({}, title, { label: vf.t('posts.question') }), Object.assign({}, editor, { label: vf.t('posts.faqAnswer') })];
  return [title, editor];
}

const ADD = { NOTICE: 'posts.noticeAdd', FREE: 'posts.boardAdd', FAQ: 'posts.faqAdd', QNA: 'posts.qnaAdd' };
const EDIT = { NOTICE: 'posts.noticeEdit', FREE: 'posts.boardEdit', FAQ: 'posts.faqEdit', QNA: 'posts.qnaEdit' };

/** The dialog to write a post (`post` is null) or to change one. */
export async function writePost(type, post, categories) {
  const values = post ? {
    category: post.category, title: post.title, content: post.content, isSecret: !!post.is_secret,
    isPopup: !!post.is_popup, popupTarget: post.popup_target, popupStart: post.popup_start_date, popupEnd: post.popup_end_date
  } : { popupTarget: 'ALL', category: categories && categories[0] ? categories[0].value : '' };
  const done = await editRecord({
    title: vf.t(post ? EDIT[type] : ADD[type]),
    size: 'lg',
    fields: fieldsFor(type, categories),
    values,
    save: (v) => call('boards.save', Object.assign({ id: post ? post.board_id : undefined, type }, v))
  });
  if (done) notify(vf.t('common.saved'), 'success');
  return !!done;
}

/** Asks, then deletes. */
export async function removePosts(posts) {
  const names = posts.map((p) => p.title).join(', ');
  if (!await confirmAction({ title: vf.t('common.deleteWhat', { what: names }), message: vf.t('posts.deleteHint'), confirmLabel: vf.t('common.delete'), danger: true })) return false;
  try {
    await call('boards.delete', { ids: posts.map((p) => p.board_id) });
    notify(vf.t('common.deleted'), 'success');
    return true;
  } catch (error) {
    notify(describe(error), 'danger');
    return false;
  }
}

/** Reads one post in a dialog; the buttons of the dialog lead to the change, the deletion or the answer. */
export async function showPost(id, categories) {
  let post;
  try {
    post = await call('boards.get', { id });
  } catch (error) {
    notify(describe(error), 'danger');
    return false;
  }
  const result = await openDialog(PostViewBody, { post }, { title: post.title, size: 'lg' });
  if (!result) return post.board_type !== 'FAQ'; // a read counts a view: the list shows it
  if (result.action === 'edit') return writePost(post.board_type, post, categories);
  if (result.action === 'delete') return removePosts([post]);
  if (result.action === 'answered') { notify(vf.t('posts.answerSaved'), 'success'); return true; }
  return false;
}
