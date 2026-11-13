// SPDX-License-Identifier: Apache-2.0
//
// The flat list of menus of the server as the nested nodes a tree takes (layer 3 VTree), and the ids
// of the screens (the menus that open a program) apart from the folders. A role holds folders too,
// but a checked folder stands for everything below it: when a role's menus are loaded into a
// checkable tree only its screens are given, so a folder with some of its screens shows as "mixed".

import { label } from '../i18n.js';

/** @param {Array} rows - tb_menus rows @param {{ off?: boolean }} [options] - off: mark the menus that are switched off */
export function nest(rows, options) {
  const nodes = {};
  rows.forEach((m) => {
    nodes[m.menu_id] = { id: m.menu_id, label: label(m.menu_name) + (options && options.off && !m.is_active ? ' (' + vf.t('menus.off') + ')' : ''), children: [] };
  });
  const roots = [];
  rows.forEach((m) => { (m.parent_id && nodes[m.parent_id] ? nodes[m.parent_id].children : roots).push(nodes[m.menu_id]); });
  return roots;
}

/** The ids of the folders (to open them) and of the screens. */
export function foldersOf(rows) { return rows.filter((m) => !m.program_id).map((m) => m.menu_id); }
export function screensOf(ids, rows) {
  const screens = {};
  rows.forEach((m) => { if (m.program_id) screens[m.menu_id] = true; });
  return ids.filter((id) => screens[id]);
}
