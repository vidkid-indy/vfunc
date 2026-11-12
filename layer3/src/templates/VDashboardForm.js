// SPDX-License-Identifier: Apache-2.0
//
// VDashboardForm — a title and a grid of cards (D-049 8). Put the cards (VCard, a chart, a stat) in
// the place "cards" with getCardsLayout() or add(card, 'cards'); `columns` is how many fit in a row.

import { VLayoutForm } from './VLayoutForm.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';

const COLUMNS = [1, 2, 3, 4];

/** @constructor */
export function VDashboardForm(props) {
  VLayoutForm.call(this, props);
}
inherit(VDashboardForm, VLayoutForm);
VDashboardForm.areas = ['title', 'cards', 'footer'];

VDashboardForm.prototype.rootAttrs = function (state) {
  return { class: 'v-layout-form', 'data-columns': COLUMNS.indexOf(state.columns) >= 0 ? state.columns : null };
};

VDashboardForm.meta = metaOf('VDashboardForm');
registry.register(VDashboardForm);
