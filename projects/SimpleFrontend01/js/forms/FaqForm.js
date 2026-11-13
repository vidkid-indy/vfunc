// SPDX-License-Identifier: Apache-2.0
//
// The FAQ (VSearchBodyForm): a search by category and keyword, the questions as an accordion whose
// panels hold the answers (HTML written in the editor, cleaned before it is shown). Administrators
// add, change and delete questions.

import { call } from '../api/client.js';
import { label } from '../i18n.js';
import { richHtml } from '../common/sanitize.js';
import { categoryOptions, writePost, removePosts } from '../common/posts.js';
import { makeToolbar } from '../common/toolbar.js';

export class FaqForm extends vf.VSearchBodyForm {
  onInit() {
    return { title: label('menu.faq') };
  }

  async makeControls() {
    const me = await call('auth.me');
    this.admin = me.roles.indexOf('R_ADMIN') >= 0;
    this.categories = await categoryOptions('FAQ_CAT');
    this.keywordField = new vf.VInput({ label: vf.t('posts.keyword'), name: 'keyword', autocomplete: 'off' });
    this.categoryField = new vf.VSelect({ label: vf.t('posts.category'), name: 'category', placeholder: vf.t('posts.faqAll'), options: this.categories });
    this.fields = new vf.VHBox({ gap: 'sm', wrap: true });
    this.fields.add(this.keywordField);
    this.fields.add(this.categoryField);
    this.accordion = new vf.VAccordion({ items: [], headingLevel: 2 });
    this.bar = makeToolbar(this.admin ? [{ key: 'add', label: vf.t('posts.faqAdd'), variant: 'primary', onClick: () => this.addPost() }] : []);
  }

  getSearchFields() { return this.fields; }
  getBodyLayout() { return this.accordion; }
  getBodyButtonsLayout() { return this.bar.box; }

  /** The questions of the search, as accordion items; an administrator's panel carries the buttons. */
  async refreshControls() {
    const rows = await call('boards.search', { type: 'FAQ', keyword: this.keywordField.getValue(), category: this.categoryField.getValue() });
    const items = rows.map((post) => ({ id: 'faq' + post.board_id, title: this.titleOf(post), content: this.panelOf(post) }));
    this.accordion.setProps({ items });
  }

  titleOf(post) {
    const category = this.categories.filter((c) => c.value === post.category)[0];
    return (category ? '[' + category.label + '] ' : '') + post.title;
  }

  panelOf(post) {
    const buttons = this.admin ? vf.html`<div class="sf-actions"><button type="button" class="sf-link" data-action="faq-edit" data-id="${post.board_id}">${vf.t('common.edit')}</button><button type="button" class="sf-link" data-action="faq-delete" data-id="${post.board_id}">${vf.t('common.delete')}</button></div>` : '';
    return vf.html`<div class="sf-richtext">${richHtml(post.content)}</div>${buttons}`;
  }

  delegates() {
    return Object.assign({}, vf.VSearchBodyForm.prototype.delegates.call(this), {
      'click faq-edit': 'onEdit',
      'click faq-delete': 'onDelete'
    });
  }

  async onEdit(e) {
    const post = await call('boards.get', { id: e.target.dataset.id });
    if (await writePost('FAQ', post, this.categories)) await this.refreshControls();
  }

  async onDelete(e) {
    const post = await call('boards.get', { id: e.target.dataset.id });
    if (await removePosts([post])) await this.refreshControls();
  }

  async addPost() {
    if (await writePost('FAQ', null, this.categories)) await this.refreshControls();
  }
}
