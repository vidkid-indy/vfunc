// SPDX-License-Identifier: Apache-2.0
//
// Questions and answers: a user asks (optionally secret: only they and the administrators read it),
// an administrator answers in the dialog of the question. The writer changes or deletes a question
// until it is answered.

import { PostListForm } from './PostListForm.js';

export class QnaForm extends PostListForm {
  postKind() {
    return { type: 'QNA', menu: 'menu.qna', addLabel: 'posts.qnaAdd', adminOnly: false };
  }
}
