// SPDX-License-Identifier: Apache-2.0
//
// The list screens of posts (VSearchGridForm): a search by keyword (and category), the grid, a
// button to write. A row opens the post in a dialog. The notices, the board and the questions are
// this class with a different `postKind()`; the server decides who may write and change (the button for
// an administrator-only kind is hidden for others, but it is the server that refuses).

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { plainText } from '../common/sanitize.js';
import { categoryOptions, writePost, showPost } from '../common/posts.js';
import { makeToolbar } from '../common/toolbar.js';

export class PostListForm extends vf.VSearchGridForm {
  /** @returns {{ type: string, menu: string, addLabel: string, adminOnly: boolean, categoryGroup?: string }} */
  postKind() {
    throw new Error('A post list says its kind.');
  }

  onInit() {
    return { title: label(this.postKind().menu), pageSize: 10 };
  }

  async makeControls() {
    const kind = this.postKind();
    const me = await call('auth.me');
    const canWrite = !kind.adminOnly || me.roles.indexOf('R_ADMIN') >= 0;
    this.categories = kind.categoryGroup ? await categoryOptions(kind.categoryGroup) : null;
    this.keywordField = new vf.VInput({ label: vf.t('posts.keyword'), name: 'keyword', autocomplete: 'off' });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    this.fields.add(this.keywordField);
    if (this.categories) {
      this.categoryField = new vf.VSelect({ label: vf.t('posts.category'), name: 'category', placeholder: vf.t('common.all'), options: this.categories });
      this.fields.add(this.categoryField);
    }
    this.bar = makeToolbar(canWrite ? [{ key: 'add', label: vf.t(kind.addLabel), variant: 'primary', onClick: () => this.addPost() }] : []);
  }

  getSearchFields() { return this.fields; }
  getBodyButtonsLayout() { return this.bar.box; }

  getGridColumns() {
    const kind = this.postKind();
    const columns = [{ key: 'board_id', label: vf.t('posts.no') }];
    if (this.categories) columns.push({ key: 'category_name', label: vf.t('posts.category') });
    columns.push({ key: 'title_text', label: vf.t('posts.title') });
    columns.push({ key: 'writer_name', label: vf.t('posts.writer') });
    if (kind.type === 'QNA') columns.push({ key: 'status_text', label: vf.t('posts.status') });
    else columns.push({ key: 'view_count', label: vf.t('posts.views') });
    columns.push({ key: 'day', label: vf.t('posts.date') });
    return columns;
  }

  async getGridData() {
    const kind = this.postKind();
    const rows = await call('boards.search', {
      type: kind.type, keyword: this.keywordField.getValue(), category: this.categoryField ? this.categoryField.getValue() : ''
    });
    const names = {};
    (this.categories || []).forEach((c) => { names[c.value] = c.label; });
    return rows.map((row) => Object.assign({
      id: row.board_id,
      category_name: names[row.category] || row.category || '',
      title_text: (row.is_secret ? '[' + vf.t('posts.secret') + '] ' : '') + (row.is_popup ? '[' + vf.t('posts.popup') + '] ' : '') + plainText(row.title),
      status_text: vf.t(row.answered ? 'posts.answered' : 'posts.waiting'),
      day: String(row.created_at).slice(0, 10)
    }, row));
  }

  async onGridRowClick(row) {
    if (await showPost(row.board_id, this.categories)) await this.refreshGrid();
  }

  async addPost() {
    if (await writePost(this.postKind().type, null, this.categories)) await this.refreshGrid();
  }
}
