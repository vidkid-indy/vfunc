// SPDX-License-Identifier: Apache-2.0
//
// Notices: written by the administrators (editor, category, optional popup after the sign-in);
// everybody reads them.

import { PostListForm } from './PostListForm.js';

export class NoticeForm extends PostListForm {
  postKind() {
    return { type: 'NOTICE', menu: 'menu.notice', addLabel: 'posts.noticeAdd', adminOnly: true, categoryGroup: 'NOTICE_CAT' };
  }
}
