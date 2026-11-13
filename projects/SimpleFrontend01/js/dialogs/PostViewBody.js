// SPDX-License-Identifier: Apache-2.0
//
// One post in a dialog: who wrote it and when, the text, and for a question the answer (an
// administrator writes it here). The buttons only say what the user wants (`finish({ action })`);
// the list screen does it. The HTML of the editor is cleaned again before it is shown.

import { call } from '../api/client.js';
import { describe } from '../common/errors.js';
import { richHtml } from '../common/sanitize.js';

export class PostViewBody extends vf.VClass {
  onInit() {
    return { error: '' };
  }

  makeControls() {
    const post = this.props.post;
    this.closeButton = new vf.VButton({ label: vf.t('common.close') });
    this.closeButton.on('click', () => this.props.finish());
    this.add(this.closeButton, 'close');
    if (post.can_write) {
      this.editButton = new vf.VButton({ label: vf.t('common.edit') });
      this.removeButton = new vf.VButton({ label: vf.t('common.delete'), variant: 'danger' });
      this.editButton.on('click', () => this.props.finish({ action: 'edit' }));
      this.removeButton.on('click', () => this.props.finish({ action: 'delete' }));
      this.add(this.editButton, 'edit');
      this.add(this.removeButton, 'remove');
    }
    if (post.board_type === 'QNA' && post.can_answer) {
      this.answer = new vf.VTextarea({ label: vf.t('posts.answer'), name: 'answer', rows: 5, value: post.answer_content || '' });
      this.saveAnswer = new vf.VButton({ label: vf.t('posts.saveAnswer'), variant: 'primary' });
      this.saveAnswer.on('click', () => this.onSaveAnswer());
      this.add(this.answer, 'answer');
      this.add(this.saveAnswer, 'saveAnswer');
    }
  }

  async onSaveAnswer() {
    try {
      await call('boards.answer', { id: this.props.post.board_id, answer: this.answer.getValue() });
      this.props.finish({ action: 'answered' });
    } catch (error) {
      this.setState({ error: describe(error) });
    }
  }

  template(state) {
    const post = this.props.post;
    const isQna = post.board_type === 'QNA';
    const text = isQna ? vf.html`<p class="sf-message">${vf.nl2br(post.content)}</p>` : vf.html`<div class="sf-richtext" data-ref="text">${richHtml(post.content)}</div>`;
    let answer = '';
    if (isQna) {
      if (post.can_answer) answer = vf.html`<div class="sf-answer">${this.slot('answer')}<div class="sf-actions">${this.slot('saveAnswer')}</div></div>`;
      else if (post.answer_content) {
        answer = vf.html`<div class="sf-answer" data-ref="answer"><h3>${vf.t('posts.answer')}</h3><p class="sf-message">${vf.nl2br(post.answer_content)}</p><p class="sf-meta">${vf.t('posts.answeredBy', { name: post.answer_writer_name })}</p></div>`;
      } else {
        answer = vf.html`<p class="sf-meta" data-ref="answer">${vf.t('posts.answerEmpty')}</p>`;
      }
    }
    return vf.html`<div class="sf-form">
      <p class="sf-meta">${vf.t('posts.byline', { name: post.writer_name, date: String(post.created_at).slice(0, 10), views: post.view_count })}</p>
      ${state.error ? vf.html`<p class="sf-error" role="alert">${state.error}</p>` : ''}
      ${text}
      ${answer}
      <div class="sf-actions">${post.can_write ? vf.html`${this.slot('edit')}${this.slot('remove')}` : ''}${this.slot('close')}</div>
    </div>`;
  }
}
