// SPDX-License-Identifier: Apache-2.0
//
// Tree — Tier P (vsTree + vfTree), data file (D-051). Spec reference: pilot VTreeMasterForm
// (the tree of a master-detail screen), rewritten on the WAI-ARIA tree pattern: ul[role=tree] >
// li[role=treeitem] with aria-level, aria-expanded (parents only) and aria-selected, children in
// ul[role=group]. One item has tabindex 0 (roving); arrow keys, Home, End, Enter and Space.
// `checkable` makes it the multi-select tree with check boxes of the pattern: aria-checked (true,
// false, mixed) on each item and aria-multiselectable on the tree; clicking an item or Space/Enter
// checks it. With `cascade` (the default) a parent shows what its items below hold: all checked,
// some (mixed) or none, and checking a parent checks everything below it.

import vf from '../_internal/ui.js';
import { attrs } from '../_internal/attrs.js';
import { msg } from '../_internal/messages.js';
import { cls, present, extend, hasValue, emit } from '../_internal/common.js';
import { stateOf, instance } from '../_internal/instance.js';

const html = vf.html;

function kidsOf(item) {
  return item && item.children && item.children.length ? item.children : null;
}

/** The items on screen, in order: { item, id, parent, level }. */
function visible(items, expanded, parent, level, out) {
  const list = items || [];
  for (let i = 0; i < list.length; i++) {
    const id = String(list[i].id);
    out.push({ item: list[i], id: id, parent: parent, level: level });
    if (kidsOf(list[i]) && hasValue(expanded, id)) visible(list[i].children, expanded, id, level + 1, out);
  }
  return out;
}

function find(items, id) {
  const list = items || [];
  for (let i = 0; i < list.length; i++) {
    if (String(list[i].id) === id) return list[i];
    const found = find(list[i].children, id);
    if (found) return found;
  }
  return null;
}

function ids(items, out) {
  const list = items || [];
  for (let i = 0; i < list.length; i++) {
    if (kidsOf(list[i])) out.push(String(list[i].id));
    ids(list[i].children, out);
  }
  return out;
}

/** The ids of the items below `item` that have no children and are not disabled. */
function leaves(item, out) {
  const kids = kidsOf(item);
  if (!kids) {
    if (!item.disabled) out.push(String(item.id));
    return out;
  }
  for (let i = 0; i < kids.length; i++) leaves(kids[i], out);
  return out;
}

/** 'true', 'false' or 'mixed' for one item (a parent follows the items below it unless `cascade` is false). */
function checkState(item, p) {
  if (p.cascade !== false && kidsOf(item)) {
    const below = leaves(item, []);
    if (below.length) {
      let n = 0;
      for (let i = 0; i < below.length; i++) if (hasValue(p.checked, below[i])) n++;
      return n === below.length ? 'true' : (n ? 'mixed' : 'false');
    }
  }
  return hasValue(p.checked, String(item.id)) ? 'true' : 'false';
}

/** Every id that is checked: with cascade the parents whose items are all checked too. */
function checkedIds(items, p, out) {
  const list = items || [];
  for (let i = 0; i < list.length; i++) {
    if (checkState(list[i], p) === 'true') out.push(String(list[i].id));
    checkedIds(list[i].children, p, out);
  }
  return out;
}

/** The ids to store: with cascade a parent in the list stands for the items below it, so only those are kept. */
function normalize(items, keys, cascade) {
  const out = [];
  const add = function (id) { if (!hasValue(out, id)) out.push(id); };
  for (let i = 0; i < (keys || []).length; i++) {
    const id = String(keys[i]);
    const item = find(items, id);
    if (!item) continue;
    if (cascade && kidsOf(item)) {
      const below = leaves(item, []);
      for (let j = 0; j < below.length; j++) add(below[j]);
    } else {
      add(id);
    }
  }
  return out;
}

/** The id that holds tabindex 0: `active` if it is on screen, else the selected one, else the first. */
function holder(p, rows) {
  const want = [p.active, p.selected];
  for (let w = 0; w < want.length; w++) {
    if (!present(want[w])) continue;
    for (let i = 0; i < rows.length; i++) if (rows[i].id === String(want[w])) return rows[i].id;
  }
  return rows.length ? rows[0].id : null;
}

function node(item, level, p, tab) {
  const id = String(item.id);
  const kids = kidsOf(item);
  const open = !!kids && hasValue(p.expanded, id);
  const check = p.checkable ? checkState(item, p) : null;
  const inner = [];
  if (open) for (let i = 0; i < kids.length; i++) inner.push(node(kids[i], level + 1, p, tab));
  return html`<li ${attrs({
    class: 'vf-tree__item',
    role: 'treeitem',
    'aria-level': level,
    'aria-expanded': kids ? open : null,
    'aria-selected': p.checkable ? null : present(p.selected) && String(p.selected) === id,
    'aria-checked': p.checkable ? check : null,
    'aria-disabled': item.disabled ? true : null,
    tabindex: id === tab ? 0 : -1,
    'data-value': id
  })}><div class="vf-tree__row"><span ${attrs({ class: 'vf-tree__toggle', 'data-action': kids ? 'toggle' : null, 'data-value': id, 'data-state': kids ? (open ? 'open' : 'closed') : null })}></span>${p.checkable ? html`<span ${attrs({ class: 'vf-tree__check', 'data-action': item.disabled ? null : 'check', 'data-value': id, 'data-state': check, 'aria-hidden': true })}></span>` : ''}<span ${attrs({ class: 'vf-tree__label', 'data-action': p.checkable ? (item.disabled ? null : 'check') : 'select', 'data-value': id })}>${item.label}</span></div>${open ? html`<ul class="vf-tree__group" role="group">${inner}</ul>` : ''}</li>`;
}

/**
 * A tree of items (markup only).
 * @param {Object} props
 * @param {Array<{id: string, label: *, children?: Array, disabled?: boolean}>} props.items
 * @param {string[]|'all'} [props.expanded] - ids of the open parents
 * @param {string} [props.selected] - id of the selected item
 * @param {boolean} [props.checkable] - a check box for each item (aria-checked) instead of a selected item
 * @param {string[]} [props.checked] - ids of the checked items (with cascade a parent stands for the items below it)
 * @param {boolean} [props.cascade=true] - a parent shows (and sets) the state of the items below it
 * @param {string} [props.active] - id of the item that has tabindex 0 (default: the selected one, else the first)
 * @param {string} [props.label] - the tree's accessible name (default: the `tree.label` message)
 *   Also: id, ref, className
 * @returns {SafeHtml}
 */
export function vsTree(props) {
  const p = extend({}, props);
  if (p.expanded === 'all') p.expanded = ids(p.items, []);
  if (p.checkable) p.checked = normalize(p.items, p.checked, p.cascade !== false);
  const rows = visible(p.items, p.expanded, null, 1, []);
  const tab = holder(p, rows);
  const items = [];
  const list = p.items || [];
  for (let i = 0; i < list.length; i++) items.push(node(list[i], 1, p, tab));
  return html`<ul ${attrs({ class: cls('vf-tree', p.className), role: 'tree', 'aria-label': msg('tree.label', p.label), 'aria-multiselectable': p.checkable ? true : null, id: p.id, 'data-ref': p.ref })}>${items}</ul>`;
}

/**
 * vsTree with behavior: click a label to select, click the arrow or use the keys to open and close.
 * Up and Down move through the items on screen, Right opens a parent (or goes to its first child),
 * Left closes it (or goes to the parent), Home and End go to the ends, Enter and Space select.
 * @param {Object} props - vsTree props, plus:
 * @param {function} [props.onSelect] - ({ sender, event, data: { id, item } })
 * @param {function} [props.onToggle] - ({ sender, event, data: { id, open, expanded } })
 * @param {function} [props.onCheck] - ({ sender, event, data: { id, checked, value } }) when a check box is changed by the user
 * @returns {Object} instance with getValue() → selected id (checkable: the checked ids), setValue(id),
 *   expand(id), collapse(id), toggle(id), expandAll(), collapseAll(), setItems(items),
 *   getChecked(), setChecked(ids), checkAll(), uncheckAll()
 */
export function vfTree(props) {
  const p = props || {};
  const state = stateOf(p, 'tree');
  state.expanded = p.expanded === 'all' ? ids(p.items, []) : (p.expanded || []).map(String);
  state.selected = present(p.selected) ? String(p.selected) : null;
  state.active = present(p.active) ? String(p.active) : null;
  state.checkable = !!p.checkable;
  state.checked = normalize(p.items, p.checked, p.cascade !== false);

  function focusOn(sender, id) {
    const list = sender.$node.querySelectorAll('[role="treeitem"]');
    for (let i = 0; i < list.length; i++) {
      if (list[i].getAttribute('data-value') === id) { list[i].focus(); return; }
    }
  }
  function activate(sender, id) {
    sender.state.active = id;
    sender.refresh(); // now, so the new item can take focus
    focusOn(sender, id);
  }
  function setOpen(sender, event, id, open) {
    const s = sender.state;
    const item = find(s.items, id);
    if (!kidsOf(item) || hasValue(s.expanded, id) === open) return;
    // The redraw replaces the items: remember which one has the focus, to give it back.
    const active = document.activeElement;
    let held = active && sender.$node.contains(active) ? active.getAttribute('data-value') : null;
    const next = [];
    for (let i = 0; i < s.expanded.length; i++) if (s.expanded[i] !== id) next.push(s.expanded[i]);
    if (open) next.push(id);
    s.expanded = next;
    if (held !== null) {
      // A focused item below a closed parent leaves the screen: the parent takes the focus.
      const rows = visible(s.items, next, null, 1, []);
      let shown = false;
      for (let i = 0; i < rows.length; i++) if (rows[i].id === held) shown = true;
      if (!shown) held = id;
      s.active = held;
    }
    sender.refresh();
    if (held !== null) focusOn(sender, held);
    if (event) emit(p.onToggle, sender, event, { id: id, open: open, expanded: next.slice() });
  }
  function choose(sender, event, id) {
    const item = find(sender.state.items, id);
    if (!item || item.disabled) return;
    const changed = sender.state.selected !== id;
    sender.state.selected = id;
    sender.state.active = id;
    sender.refresh();
    focusOn(sender, id);
    if (changed && event) emit(p.onSelect, sender, event, { id: id, item: item });
  }

  function toggleCheck(sender, event, id) {
    const s = sender.state;
    const item = find(s.items, id);
    if (!item || item.disabled) return;
    const below = s.cascade !== false && kidsOf(item) ? leaves(item, []) : [];
    const targets = below.length ? below : [id];
    const on = checkState(item, s) !== 'true'; // a mixed parent becomes fully checked
    const next = [];
    for (let i = 0; i < s.checked.length; i++) if (!hasValue(targets, s.checked[i])) next.push(s.checked[i]);
    if (on) for (let i = 0; i < targets.length; i++) next.push(targets[i]);
    s.checked = next;
    s.active = id;
    sender.refresh();
    focusOn(sender, id);
    if (event) emit(p.onCheck, sender, event, { id: id, checked: on, value: checkedIds(s.items, s, []) });
  }

  return instance({
    state: state,
    render: function (s) { return vsTree(s); },
    delegates: [
      { selector: '[data-action="check"]', eventType: 'click', onEvent: function (e) { toggleCheck(e.sender, e.event, e.target.getAttribute('data-value')); } },
      { selector: '[data-action="select"]', eventType: 'click', onEvent: function (e) { choose(e.sender, e.event, e.target.getAttribute('data-value')); } },
      {
        selector: '[data-action="toggle"]',
        eventType: 'click',
        onEvent: function (e) {
          const id = e.target.getAttribute('data-value');
          setOpen(e.sender, e.event, id, !hasValue(e.sender.state.expanded, id));
        }
      },
      {
        selector: '[role="treeitem"]',
        eventType: 'keydown',
        onEvent: function (e) {
          const s = e.sender.state;
          const id = e.target.getAttribute('data-value');
          const rows = visible(s.items, s.expanded, null, 1, []);
          let at = -1;
          for (let i = 0; i < rows.length; i++) if (rows[i].id === id) at = i;
          if (at < 0) return;
          const key = e.event.key;
          const open = hasValue(s.expanded, id);
          const kids = kidsOf(rows[at].item);
          let to = null;
          if (key === 'ArrowDown' || key === 'Down') to = rows[Math.min(rows.length - 1, at + 1)].id;
          else if (key === 'ArrowUp' || key === 'Up') to = rows[Math.max(0, at - 1)].id;
          else if (key === 'Home') to = rows[0].id;
          else if (key === 'End') to = rows[rows.length - 1].id;
          else if (key === 'ArrowRight' || key === 'Right') {
            if (kids && !open) { e.event.preventDefault(); setOpen(e.sender, e.event, id, true); return; }
            if (kids) to = rows[at + 1].id;
          } else if (key === 'ArrowLeft' || key === 'Left') {
            if (kids && open) { e.event.preventDefault(); setOpen(e.sender, e.event, id, false); return; }
            if (rows[at].parent) to = rows[at].parent;
          } else if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
            e.event.preventDefault();
            if (s.checkable) toggleCheck(e.sender, e.event, id);
            else choose(e.sender, e.event, id);
            return;
          }
          if (to == null) return;
          e.event.preventDefault();
          activate(e.sender, to);
        }
      }
    ],
    methods: {
      getChecked: function () { return checkedIds(this.state.items, this.state, []); },
      setChecked: function (keys) { this.setState({ checked: normalize(this.state.items, keys, this.state.cascade !== false) }); },
      checkAll: function () {
        const all = [];
        const walk = function (list) {
          for (let i = 0; i < (list || []).length; i++) {
            if (!list[i].disabled) all.push(String(list[i].id));
            walk(list[i].children);
          }
        };
        walk(this.state.items);
        this.setState({ checked: normalize(this.state.items, all, this.state.cascade !== false) });
      },
      uncheckAll: function () { this.setState({ checked: [] }); },
      getValue: function () { return this.state.checkable ? checkedIds(this.state.items, this.state, []) : this.state.selected; },
      setValue: function (id) {
        if (this.state.checkable) { this.setChecked(id || []); return; }
        const item = present(id) ? find(this.state.items, String(id)) : null;
        this.setState({ selected: item && !item.disabled ? String(id) : null });
      },
      expand: function (id) { setOpen(this, null, String(id), true); },
      collapse: function (id) { setOpen(this, null, String(id), false); },
      toggle: function (id) { setOpen(this, null, String(id), !hasValue(this.state.expanded, String(id))); },
      expandAll: function () { this.setState({ expanded: ids(this.state.items, []) }); },
      collapseAll: function () { this.setState({ expanded: [] }); },
      setItems: function (items) { this.setState({ items: items || [] }); }
    }
  });
}
