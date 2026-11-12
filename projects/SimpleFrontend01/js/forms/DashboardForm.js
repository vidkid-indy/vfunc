// SPDX-License-Identifier: Apache-2.0
//
// The dashboard (VDashboardForm): cards for what the role of the user may see (the server sends only
// that), a chart of the posts by kind and the newest notices, all in the grid of the "cards" place.

import { call } from '../api/client.js';
import { label } from '../i18n.js';

const KIND_NAMES = { NOTICE: 'code.board_type.notice', FREE: 'code.board_type.free', QNA: 'code.board_type.qna', FAQ: 'code.board_type.faq' };

export class DashboardForm extends vf.VDashboardForm {
  onInit() {
    return { title: vf.t('dashboard.title'), columns: 3 };
  }

  makeControls() {
    this.refreshButton = new vf.VButton({ label: vf.t('dashboard.refresh'), variant: 'ghost', size: 'sm' });
    this.refreshButton.on('click', () => this.refreshControls());
    this.chart = new vf.VChart({ type: 'bar', label: vf.t('dashboard.postsLabel'), height: 160, legend: false, data: { labels: [], series: [] } });
    this.recent = new vf.VListView({ label: vf.t('dashboard.recent'), items: [], emptyText: vf.t('common.none') });
    // The two panels live as long as the form; the stat cards are made again for each refresh.
    this.chartPanel = new vf.VFrame({ title: vf.t('dashboard.posts'), scroll: false });
    this.chartPanel.add(this.chart, 'body', { keep: true });
    this.recentPanel = new vf.VFrame({ title: vf.t('dashboard.recent'), scroll: false });
    this.recentPanel.add(this.recent, 'body', { keep: true });
    this.statCards = [];
  }

  getTitleLayout() {
    return this.refreshButton;
  }

  async refreshControls() {
    const stats = await call('dashboard.stats');
    [this.chartPanel, this.recentPanel].forEach((panel) => this.remove(panel));
    this.statCards.forEach((card) => this.remove(card));
    this.statCards = [];
    const card = (props) => this.statCards.push(this.add(new vf.VStatCard(props), 'cards'));
    card({ label: vf.t('dashboard.notices'), value: stats.notices.length, description: stats.notices[0] ? stats.notices[0].title : '' });
    card({ label: vf.t('dashboard.myQna'), value: stats.myQna.total, description: vf.t('dashboard.myQnaValue', stats.myQna) });
    if (stats.users) {
      card({ label: vf.t('dashboard.users'), value: stats.users.total });
      card({ label: vf.t('dashboard.pending'), value: stats.users.pending });
      card({ label: vf.t('dashboard.qnaWaiting'), value: stats.qnaWaiting });
    }
    if (stats.apis) {
      card({ label: vf.t('dashboard.apis'), value: stats.apis.total });
      card({ label: vf.t('dashboard.apiReady'), value: stats.apis.ready });
      card({ label: vf.t('dashboard.apiDoing'), value: stats.apis.doing });
      card({ label: vf.t('dashboard.apiDone'), value: stats.apis.done });
    }
    this.add(this.chartPanel, 'cards', { keep: true });
    this.add(this.recentPanel, 'cards', { keep: true });
    this.chart.setData({ labels: stats.posts.map((p) => label(KIND_NAMES[p.type] || p.type)), series: [{ name: vf.t('dashboard.posts'), data: stats.posts.map((p) => p.n) }] });
    this.recent.setItems(stats.notices.map((n) => ({ id: String(n.board_id), label: n.title + ' · ' + n.created_at.slice(0, 10) })));
  }
}
