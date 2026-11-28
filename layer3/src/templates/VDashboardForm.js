// SPDX-License-Identifier: Apache-2.0
//
// VDashboardForm — a title, a row of figures and a grid of cards (D-049 8). Put the cards (VCard, a
// chart, a stat) in the place "cards" with getCardsLayout() or add(card, 'cards'); `columns` is how
// many fit in a row. Or give data (D-060): getKpiCards() returns the props of VStatCard for the row
// of figures, getWidgets() returns { title, body, span? } for titled boxes in the grid; both may
// return a promise, and refreshDashboard() makes them again.

import { VLayoutForm } from './VLayoutForm.js';
import { VFrame } from '../containers/VFrame.js';
import { VStatCard } from '../controls/display.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';

const COLUMNS = [1, 2, 3, 4];

/** @constructor */
export function VDashboardForm(props) {
  VLayoutForm.call(this, props);
}
inherit(VDashboardForm, VLayoutForm);
VDashboardForm.areas = ['title', 'kpi', 'cards', 'footer'];

VDashboardForm.prototype.rootAttrs = function (state) {
  return { class: 'v-layout-form', 'data-columns': COLUMNS.indexOf(state.columns) >= 0 ? state.columns : null };
};

const proto = VDashboardForm.prototype;

/** The figures of the top row: the props of VStatCard ({ label, value, delta … }). */
proto.getKpiCards = function () {
  return [];
};

/** The boxes of the grid: { title, body, span? } (span: how many columns it takes). */
proto.getWidgets = function () {
  return [];
};

/** A subclass that overrides this loads its data and then calls refreshDashboard(). */
proto.refreshControls = function () {
  return this.refreshDashboard();
};

/** Makes the figures and the boxes again; the latest call wins. */
proto.refreshDashboard = function () {
  const self = this;
  const seq = (this._dashSeq = (this._dashSeq || 0) + 1);
  return Promise.all([this.getKpiCards(), this.getWidgets()]).then(function (both) {
    if (self._gone || seq !== self._dashSeq) return;
    drawDashboard(self, both[0] || [], both[1] || []);
  });
};

// The boxes are made here; their bodies are only lent to them, so that a body returned again is
// kept. A body that is no longer returned, and every one with the form, is destroyed.
function drawDashboard(form, figures, widgets) {
  const made = form._drawn || [];
  for (let i = 0; i < made.length; i++) form.remove(made[i]);
  form._drawn = [];
  for (let j = 0; j < figures.length; j++) form._drawn.push(form.add(new VStatCard(figures[j]), 'kpi'));
  const columns = COLUMNS.indexOf(form.state.columns) >= 0 ? form.state.columns : 3;
  const bodies = [];
  for (let k = 0; k < widgets.length; k++) {
    const widget = widgets[k];
    const box = new VFrame({ title: widget.title });
    form._drawn.push(form.add(box, 'cards'));
    const span = Math.min(Number(widget.span) || 1, columns);
    if (span > 1) box.$node.setAttribute('data-span', String(span));
    if (widget.body) {
      box.add(widget.body, 'body', { keep: true });
      bodies.push(widget.body);
    }
  }
  destroyBodies(form._bodies, bodies);
  form._bodies = bodies;
}

function destroyBodies(list, keep) {
  for (let i = 0; i < (list || []).length; i++) {
    if (keep.indexOf(list[i]) < 0 && typeof list[i].destroy === 'function') list[i].destroy();
  }
}

proto.destroy = function () {
  destroyBodies(this._bodies, []);
  this._bodies = [];
  VLayoutForm.prototype.destroy.call(this);
};

VDashboardForm.meta = metaOf('VDashboardForm');
registry.register(VDashboardForm);
