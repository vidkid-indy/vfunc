// SPDX-License-Identifier: Apache-2.0
//
// The free board: any signed-in user writes, and changes or deletes their own posts.

import { PostListForm } from './PostListForm.js';

export class BoardForm extends PostListForm {
  postKind() {
    return { type: 'FREE', menu: 'menu.board', addLabel: 'posts.boardAdd', adminOnly: false };
  }
}
