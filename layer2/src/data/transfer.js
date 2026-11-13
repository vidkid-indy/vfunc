// SPDX-License-Identifier: Apache-2.0
//
// Transfer — Tier P (vsTransfer + vfTransfer), data file (D-051). Spec reference: pilot
// data/VTransfer.js (assign roles or rights: two lists with buttons between them), rewritten with
// native checkboxes in each list (keyboard and screen readers work without a custom listbox) and
// two buttons that move the checked items to the other list.

import vf from '../_internal/ui.js';
import { attrs } from '../_internal/attrs.js';
import { msg } from '../_internal/messages.js';
import { cls, present, extend, hasValue, emit, uid } from '../_internal/common.js';
import { stateOf, instance } from '../_internal/instance.js';

const html = vf.html;

function keyOf(item) {
  return String(item.key);
}

/** Items in the target list (keys in `value`) and the others, each in the order of `items`. */
function split(items, value) {
  const source = [];
  const target = [];
  const list = items || [];
  for (let i = 0; i < list.length; i++) (hasValue(value, keyOf(list[i])) ? target : source).push({ item: list[i], index: i });
  return { source: source, target: target };
}

function panel(base, side, rows, p) {
  const title = side === 'source' ? msg('transfer.source', p.sourceTitle) : msg('transfer.target', p.targetTitle);
  const boxes = [];
  for (let i = 0; i < rows.length; i++) {
    const item = rows[i].item;
    boxes.push(html`<li class="vf-transfer__item"><label class="vf-transfer__option"><input ${attrs({
      type: 'checkbox',
      class: 'vf-transfer__check',
      id: base + '-opt-' + rows[i].index,
      'data-action': 'check',
      'data-value': keyOf(item),
      checked: hasValue(p.checked, keyOf(item)),
      disabled: !!item.disabled
    })}><span>${item.label}</span></label></li>`);
  }
  return html`<div ${attrs({ class: 'vf-transfer__panel', 'data-side': side })}><p ${attrs({ class: 'vf-transfer__title', id: base + '-' + side + '-title' })}>${title} <span class="vf-transfer__count">${vf.fmt.number(rows.length)}</span></p><ul ${attrs({ class: 'vf-transfer__list', 'aria-labelledby': base + '-' + side + '-title' })}>${boxes.length ? boxes : html`<li class="vf-transfer__empty">${msg('transfer.empty')}</li>`}</ul></div>`;
}

/**
 * Two lists, the second one holds the chosen items (markup only).
 * @param {Object} props
 * @param {Array<{key: string, label: *, disabled?: boolean}>} props.items - all the candidates
 * @param {string[]} [props.value] - keys of the items in the second (chosen) list
 * @param {string[]} [props.checked] - keys of the checked items (either list)
 * @param {*} [props.sourceTitle] - title of the first list (default: the `transfer.source` message)
 * @param {*} [props.targetTitle] - title of the second list (default: the `transfer.target` message)
 * @param {boolean} [props.allButtons] - two more buttons move every item of a list at once
 * @param {string} [props.label] - the group's accessible name
 *   Also: id, ref, className
 * @returns {SafeHtml}
 */
export function vsTransfer(props) {
  const p = props || {};
  const base = present(p.id) ? String(p.id) : uid('transfer');
  const sides = split(p.items, p.value);
  let toTarget = false;
  let toSource = false;
  let anyToTarget = false;
  let anyToSource = false;
  for (let i = 0; i < sides.source.length; i++) if (!sides.source[i].item.disabled) anyToTarget = true;
  for (let i = 0; i < sides.target.length; i++) if (!sides.target[i].item.disabled) anyToSource = true;
  for (let i = 0; i < sides.source.length; i++) if (hasValue(p.checked, keyOf(sides.source[i].item))) toTarget = true;
  for (let i = 0; i < sides.target.length; i++) if (hasValue(p.checked, keyOf(sides.target[i].item))) toSource = true;
  return html`<div ${attrs({ class: cls('vf-transfer', p.className), id: base, role: 'group', 'aria-label': p.label, 'data-ref': p.ref })}>${panel(base, 'source', sides.source, p)}<div class="vf-transfer__controls">${p.allButtons ? html`<button ${attrs({ type: 'button', class: 'vf-transfer__move', 'data-action': 'all-to-target', 'aria-label': msg('transfer.allToTarget'), id: base + '-all-to-target', disabled: !anyToTarget })}>&raquo;</button>` : ''}<button ${attrs({ type: 'button', class: 'vf-transfer__move', 'data-action': 'to-target', 'aria-label': msg('transfer.toTarget'), id: base + '-to-target', disabled: !toTarget })}>&rsaquo;</button><button ${attrs({ type: 'button', class: 'vf-transfer__move', 'data-action': 'to-source', 'aria-label': msg('transfer.toSource'), id: base + '-to-source', disabled: !toSource })}>&lsaquo;</button>${p.allButtons ? html`<button ${attrs({ type: 'button', class: 'vf-transfer__move', 'data-action': 'all-to-source', 'aria-label': msg('transfer.allToSource'), id: base + '-all-to-source', disabled: !anyToSource })}>&laquo;</button>` : ''}</div>${panel(base, 'target', sides.target, p)}</div>`;
}

/**
 * vsTransfer with behavior: check items, then move them with the buttons.
 * @param {Object} props - vsTransfer props, plus onChange ({ sender, event, data: { value, moved, to } };
 *   `to` is 'target' or 'source')
 * @returns {Object} instance with getValue() → the keys in the chosen list (in the order of `items`),
 *   setValue(keys), getChecked(), setItems(items)
 */
export function vfTransfer(props) {
  const p = props || {};
  function ordered(items, keys) {
    const out = [];
    const list = items || [];
    for (let i = 0; i < list.length; i++) if (hasValue(keys, keyOf(list[i]))) out.push(keyOf(list[i]));
    return out;
  }
  function move(sender, event, to, all) {
    const s = sender.state;
    const sides = split(s.items, s.value);
    const from = to === 'target' ? sides.source : sides.target;
    const moved = [];
    for (let i = 0; i < from.length; i++) {
      const key = keyOf(from[i].item);
      if ((all || hasValue(s.checked, key)) && !from[i].item.disabled) moved.push(key);
    }
    if (!moved.length) return;
    const next = [];
    const current = s.value || [];
    if (to === 'target') {
      for (let i = 0; i < current.length; i++) next.push(current[i]);
      for (let i = 0; i < moved.length; i++) next.push(moved[i]);
    } else {
      for (let i = 0; i < current.length; i++) if (!hasValue(moved, current[i])) next.push(current[i]);
    }
    const checked = [];
    for (let i = 0; i < s.checked.length; i++) if (!hasValue(moved, s.checked[i])) checked.push(s.checked[i]);
    sender.setState({ value: ordered(s.items, next), checked: checked });
    if (event) emit(p.onChange, sender, event, { value: sender.state.value.slice(), moved: moved, to: to });
  }
  const state = stateOf(p, 'transfer');
  state.value = ordered(p.items, p.value || []);
  state.checked = (p.checked || []).map(String);
  return instance({
    state: state,
    render: function (s) { return vsTransfer(s); },
    delegates: [
      {
        selector: '[data-action="check"]',
        eventType: 'change',
        onEvent: function (e) {
          const key = e.target.getAttribute('data-value');
          const was = hasValue(e.sender.state.checked, key);
          const next = [];
          const list = e.sender.state.checked;
          for (let i = 0; i < list.length; i++) if (list[i] !== key) next.push(list[i]);
          if (!was) next.push(key);
          e.sender.setState({ checked: next });
        }
      },
      { selector: '[data-action="to-target"]', eventType: 'click', onEvent: function (e) { move(e.sender, e.event, 'target'); } },
      { selector: '[data-action="to-source"]', eventType: 'click', onEvent: function (e) { move(e.sender, e.event, 'source'); } },
      { selector: '[data-action="all-to-target"]', eventType: 'click', onEvent: function (e) { move(e.sender, e.event, 'target', true); } },
      { selector: '[data-action="all-to-source"]', eventType: 'click', onEvent: function (e) { move(e.sender, e.event, 'source', true); } }
    ],
    methods: {
      getValue: function () { return this.state.value.slice(); },
      setValue: function (keys) { this.setState({ value: ordered(this.state.items, keys || []) }); },
      getChecked: function () { return this.state.checked.slice(); },
      moveAll: function (to) { move(this, null, to === 'source' ? 'source' : 'target', true); },
      setItems: function (items) {
        this.setState({ items: items || [], value: ordered(items, this.state.value), checked: ordered(items, this.state.checked) });
      }
    }
  });
}
