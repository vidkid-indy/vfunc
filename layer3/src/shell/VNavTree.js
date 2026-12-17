// SPDX-License-Identifier: Apache-2.0
//
// VNavTree — the menu of an app as a tree of links (D-049 9). Native elements, not an ARIA tree: a
// <nav> with lists, a link (<a href>) for each leaf and a button with aria-expanded for each group,
// and aria-current="page" on the current link. Only one item is in the tab order (roving tabindex);
// the arrow keys move between the visible items: up and down, Home and End, right opens a group or
// goes into it, left closes it or goes to its parent.
//
//   items    [{ id, label, href?, disabled?, children? }]; a leaf without href is a button
//   current  the id of the current item; its groups are opened when it is set
//   expanded the ids of the open groups
// A link with an app path (`#/users`, `/users`) is followed by vf.router when the link has
// data-link, which it has; the "select" event fires first, with { id, href }.

import vf from '../_internal/vf.js';
import { VControl } from '../VControl.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

const hasOwn = Object.prototype.hasOwnProperty;
let counter = 0;

/** The ids of the groups that hold the item `id`, outermost first; null when there is no such item. */
function ancestors(items, id, trail) {
  const here = trail || [];
  for (let i = 0; i < (items || []).length; i++) {
    const item = items[i];
    if (String(item.id) === String(id)) return here;
    if (item.children) {
      const found = ancestors(item.children, id, here.concat([String(item.id)]));
      if (found) return found;
    }
  }
  return null;
}

/** The ids in `a` followed by the ones of `b` that are not in it. */
function union(a, b) {
  const out = (a || []).map(String);
  for (let i = 0; i < b.length; i++) if (out.indexOf(b[i]) < 0) out.push(b[i]);
  return out;
}

function firstId(items) {
  return items && items.length ? String(items[0].id) : null;
}

/** True when an element, or one between it and the root, is hidden. */
function hiddenInside(el, root) {
  for (let node = el; node && node !== root; node = node.parentNode) {
    if (node.hasAttribute && node.hasAttribute('hidden')) return true;
  }
  return false;
}

/** @constructor */
export function VNavTree(props) {
  VControl.call(this, props);
}
inherit(VNavTree, VControl);
const proto = VNavTree.prototype;

proto.onInit = function (props) {
  counter += 1;
  this._base = 'v-nav-' + counter;
  const p = props || {};
  const reveal = p.current !== undefined && p.current !== null ? ancestors(p.items, p.current) : null;
  return { expanded: union(p.expanded, reveal || []) };
};

proto.rootTag = function () { return 'nav'; };

proto.rootAttrs = function (state) {
  return { class: 'v-nav', 'aria-label': msg('nav.label', state.label) };
};

/** The id that is in the tab order: the one asked for, else the current item, else the first. */
proto._tabId = function (state) {
  if (this._focusId) return this._focusId;
  if (state.current !== undefined && state.current !== null && ancestors(state.items, state.current)) return String(state.current);
  return firstId(state.items);
};

proto.template = function (state) {
  const self = this;
  const open = (state.expanded || []).map(String);
  const tabId = this._tabId(state);
  const node = function (item, path, level) {
    const id = String(item.id);
    const tab = id === tabId ? 0 : -1;
    const current = state.current !== undefined && state.current !== null && String(state.current) === id;
    if (item.children && item.children.length) {
      const isOpen = open.indexOf(id) >= 0;
      return vf.html`<li class="v-nav__item"><button type="button" class="v-nav__link v-nav__group" data-action="toggle" data-id="${id}" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="${self._base}-${path}" tabindex="${tab}">${item.label}</button><ul class="v-nav__list" id="${self._base}-${path}" data-level="${level + 1}"${isOpen ? '' : vf.html` hidden`}>${item.children.map(function (child, i) { return node(child, path + '-' + i, level + 1); })}</ul></li>`;
    }
    const mark = current ? vf.html` aria-current="page"` : '';
    if (item.href) {
      return vf.html`<li class="v-nav__item"><a class="v-nav__link" href="${vf.safeUrl(item.href)}" data-link data-action="go" data-id="${id}" tabindex="${tab}"${mark}>${item.label}</a></li>`;
    }
    return vf.html`<li class="v-nav__item"><button type="button" class="v-nav__link" data-action="go" data-id="${id}" tabindex="${tab}"${item.disabled ? vf.html` disabled` : ''}${mark}>${item.label}</button></li>`;
  };
  return vf.html`<ul class="v-nav__list" data-level="0">${(state.items || []).map(function (item, i) { return node(item, String(i), 0); })}</ul>`;
};

proto.delegates = function () {
  return {
    'click toggle': 'onToggle',
    'click go': 'onGo',
    'keydown toggle': 'onKey',
    'keydown go': 'onKey',
    'focusin toggle': 'onFocus',
    'focusin go': 'onFocus'
  };
};

/** Opening the groups of a new current item, so that it is visible. */
proto.applyProps = function (patch) {
  const next = patch;
  if (patch.current !== undefined && patch.current !== null) {
    const items = patch.items !== undefined ? patch.items : this.state.items;
    const base = patch.expanded !== undefined ? patch.expanded : this.state.expanded;
    next.expanded = union(base, ancestors(items, patch.current) || []);
  }
  this.setState(next);
};

proto._element = function (id) {
  const all = this.$node.querySelectorAll('[data-id]');
  for (let i = 0; i < all.length; i++) if (all[i].getAttribute('data-id') === String(id)) return all[i];
  return null;
};

/** The items the arrow keys can reach: not inside a closed group, not disabled. */
proto._visible = function () {
  const all = this.$node.querySelectorAll('[data-id]');
  const out = [];
  for (let i = 0; i < all.length; i++) if (!all[i].disabled && !hiddenInside(all[i], this.$node)) out.push(all[i]);
  return out;
};

/** Makes one item the one in the tab order, without drawing again. */
proto._setTab = function (id) {
  this._focusId = String(id);
  const all = this.$node.querySelectorAll('[data-id]');
  for (let i = 0; i < all.length; i++) all[i].setAttribute('tabindex', all[i].getAttribute('data-id') === this._focusId ? '0' : '-1');
};

proto.onFocus = function (e) {
  this._setTab(e.target.getAttribute('data-id'));
};

/** Opens, closes or flips a group. */
proto.toggle = function (id, open) {
  const key = String(id);
  const list = (this.state.expanded || []).map(String);
  const isOpen = list.indexOf(key) >= 0;
  const wanted = open === undefined ? !isOpen : !!open;
  if (wanted === isOpen) return;
  this.setProps({ expanded: wanted ? list.concat([key]) : list.filter(function (x) { return x !== key; }) });
};

proto.expand = function (id) { this.toggle(id, true); };
proto.collapse = function (id) { this.toggle(id, false); };

proto.onToggle = function (e) {
  this.toggle(e.target.getAttribute('data-id'));
};

proto.onGo = function (e) {
  const id = e.target.getAttribute('data-id');
  if (e.target.disabled) return;
  this._setTab(id);
  this.emit('select', e.event, { id: id, href: e.target.getAttribute('href') });
  this.setProps({ current: id });
};

proto.onKey = function (e) {
  const el = e.target;
  const key = e.event.key;
  const list = this._visible();
  const at = list.indexOf(el);
  const group = el.getAttribute('data-action') === 'toggle';
  const open = group && el.getAttribute('aria-expanded') === 'true';
  let to = null;
  if (key === 'ArrowDown') to = list[at + 1];
  else if (key === 'ArrowUp') to = list[at - 1];
  else if (key === 'Home') to = list[0];
  else if (key === 'End') to = list[list.length - 1];
  else if (key === 'ArrowRight' && group) {
    if (!open) this.expand(el.getAttribute('data-id'));
    else to = list[at + 1];
  } else if (key === 'ArrowLeft') {
    if (group && open) this.collapse(el.getAttribute('data-id'));
    else {
      const parentList = el.parentNode && el.parentNode.parentNode;
      const parent = parentList && parentList.previousElementSibling;
      if (parent && parent.hasAttribute('data-id')) to = parent;
    }
  } else return;
  e.event.preventDefault();
  if (to) {
    this._setTab(to.getAttribute('data-id'));
    to.focus();
  }
};

/** The id of the current item. */
proto.getValue = function () {
  return this.state.current;
};

/** Makes this item current (its groups open); no event. */
proto.setValue = function (id) {
  return this.setProps({ current: id });
};

VNavTree.meta = metaOf('VNavTree');
registry.register(VNavTree);
