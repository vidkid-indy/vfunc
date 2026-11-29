// SPDX-License-Identifier: Apache-2.0
//
// VApplication — the shell of an app (D-049 9): a header with the title and a menu button, a
// sidebar with the menu (VNavTree), the main area (a VContainer that gets the form of the route) and
// a footer. It owns a vf.router: each route is a form class (or the name of a registered class) that
// the container loads, with { params, query, path, route } as its props.
//
//   menu     [{ id, label, route?, children? }]; a `route` becomes a link the router follows
//   routes   { '/users/:id': UserForm, '/': 'HomeForm' }  (kept from the constructor's props, since
//            classes are not state); `notFound` is the form for any other path
//   canEnter(ctx) is asked before a form is loaded: true to go on, false to refuse, or a path to go
//            to instead; it may return a promise. It is a convenience for the screen: a client check
//            is never access control, authorize on the server (rule 20). The shell stores no login.
// Places: header (the end of the header), sidebar (below the menu), main (the container), footer.

import vf from '../_internal/vf.js';
import { VClass } from '../VClass.js';
import { VContainer } from '../containers/VContainer.js';
import { VNavTree } from './VNavTree.js';
import { VErrorForm } from '../templates/VErrorForm.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';
import { layoutOverridden } from '../_internal/dev.js';

let counter = 0;

/** The menu item to mark as current for a route: the exact path first, then the matched pattern. */
function itemFor(menu, ctx) {
  let byPattern = null;
  let found = null;
  const walk = function (items) {
    for (let i = 0; i < (items || []).length && !found; i++) {
      const item = items[i];
      if (item.route && item.route === ctx.path) found = item;
      else if (item.route && ctx.route && item.route === ctx.route && !byPattern) byPattern = item;
      if (item.children) walk(item.children);
    }
  };
  walk(menu);
  return found || byPattern;
}

/** @constructor */
export function VApplication(props) {
  VClass.call(this, props);
}
inherit(VApplication, VClass);
const proto = VApplication.prototype;

/** A narrow screen (a phone): the menu starts closed and closes again after a link was followed. */
function narrow() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(max-width: 48rem)').matches;
}

proto.onInit = function () {
  counter += 1;
  this._mainId = 'v-app-main-' + counter;
  this._visit = 0;
  const given = this.props && this.props.collapsed;
  return { collapsed: given === undefined ? narrow() : !!given };
};

proto.rootAttrs = function (state) {
  return { class: 'v-app', 'data-state': state.collapsed ? 'collapsed' : null };
};

proto.template = function (state) {
  if (this.makeLayout !== VApplication.prototype.makeLayout) layoutOverridden(this);
  const label = msg('app.toggleMenu');
  return vf.html`<header class="v-app__header"><button type="button" class="v-app__toggle" data-action="toggle-menu" aria-expanded="${state.collapsed ? 'false' : 'true'}" aria-label="${label}"><span class="v-app__toggle-icon" aria-hidden="true"></span></button><span class="v-app__title">${state.title}${state.mark ? vf.html` ${vf.vsMark('class')}` : ''}</span>${this.slot('header', 'v-app__header-end')}</header><div class="v-app__body"><div class="v-app__sidebar">${this.slot('sidebar', 'v-app__sidebar-slot')}</div><main class="v-app__main" id="${this._mainId}">${this.slot('main', 'v-app__main-slot')}</main></div>${this.slot('footer', 'v-app__footer')}`;
};

proto.delegates = function () {
  return { 'click toggle-menu': 'onToggleMenu' };
};

proto.onToggleMenu = function () {
  this.toggleMenu();
};

/** Opens or closes the sidebar. */
proto.toggleMenu = function (collapsed) {
  this.setState({ collapsed: collapsed === undefined ? !this.state.collapsed : !!collapsed });
};

/**
 * Sealed (like the layout templates): builds the shell — the router, the container in "main", the
 * menu in "sidebar" — and starts the router. Put your own controls in the places in makeControls().
 */
proto.makeLayout = function () {
  const self = this;
  const routes = {};
  const given = this.props.routes || {};
  Object.keys(given).forEach(function (pattern) {
    routes[pattern] = function (ctx) { self._enter(ctx, given[pattern]); };
  });
  this.router = vf.router({
    mode: this.props.mode === 'history' ? 'history' : 'hash',
    base: this.props.base,
    routes: routes,
    notFound: this.props.notFound ? function (ctx) { self._enter(ctx, self.props.notFound); } : undefined,
    onChange: function (ctx) { self._markCurrent(ctx); },
    focus: '#' + this._mainId
  });
  this.container = new VContainer();
  this.add(this.container, 'main');
  const router = this.router;
  const mapItems = function (items) {
    return (items || []).map(function (item) {
      const out = { id: item.id, label: item.label, disabled: item.disabled };
      if (item.route) out.href = router.href(item.route);
      if (item.children) out.children = mapItems(item.children);
      return out;
    });
  };
  this.nav = new VNavTree({ items: mapItems(this.state.menu) });
  this.add(this.nav, 'sidebar');
  this.router.start();
};

proto.destroy = function () {
  if (this.router) this.router.stop();
  VClass.prototype.destroy.call(this);
};

proto._markCurrent = function (ctx) {
  const item = itemFor(this.state.menu, ctx);
  if (this.nav && item) this.nav.setProps({ current: item.id });
};

/** A route was matched: ask canEnter, then load the form. The latest visit wins. */
proto._enter = function (ctx, target) {
  const self = this;
  const visit = ++this._visit;
  new Promise(function (resolve) { resolve(self.canEnter(ctx)); }).then(function (answer) {
    if (visit !== self._visit || self._gone) return undefined;
    if (typeof answer === 'string') {
      if (answer !== ctx.path) self.router.replace(answer);
      return undefined;
    }
    if (!answer) {
      self.onDenied(ctx);
      return undefined;
    }
    if (narrow() && !self.state.collapsed) self.toggleMenu(true);
    const props = { params: ctx.params, query: ctx.query, path: ctx.path, route: ctx.route };
    return self.container.load(target, props).then(function (form) {
      if (visit === self._visit) return self.onRoute(ctx, form);
      return undefined;
    }, function (err) {
      if (visit !== self._visit) return undefined;
      self._fail(err);
      return self.onLoadError(err, ctx, target);
    });
  }).then(null, function (err) { self._fail(err); });
};

/**
 * A form could not be loaded (its makeControls or a hook was rejected, for example by a 403 of the
 * server). A 401 goes to onUnauthorized first; when that does not handle it, and for everything else,
 * the half-drawn form is replaced by the error form with a "Try again" button.
 */
proto.onLoadError = function (err, ctx, target) {
  const self = this;
  if (err && err.status === 401 && this.onUnauthorized(ctx, err) === true) {
    this.container.clear();
    return undefined;
  }
  this.showError(err, { retry: function () { self._enter(ctx, target); } });
  return undefined;
};

/** A form was refused with a 401. Go to the login here and return true; the default does nothing. */
proto.onUnauthorized = function () {
  return false;
};

/**
 * Shows the error form (`static ErrorForm`, VErrorForm) in place of the screen; the address stays.
 * `options` are its props (retry, back, signIn, title, message …); status and reference come from `err`.
 * A "home" button is added when there is a route "/" and the screen is another one.
 * @returns the error form
 */
proto.showError = function (err, options) {
  const self = this;
  const given = options || {};
  const props = { status: err ? err.status : undefined, reference: err ? err.reference : undefined, className: 'v-app__error' };
  const at = this.router && this.router.current();
  const routes = this.props.routes || {};
  if (Object.prototype.hasOwnProperty.call(routes, '/') && at && at.path !== '/') props.home = function () { self.go('/'); };
  for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) props[key] = given[key];
  this._visit += 1; // a form still on its way does not take the place of the message
  const Form = this.constructor.ErrorForm;
  const view = new Form(props);
  this.container._put(view);
  return view;
};

/** Before a form is loaded: true to go on, false to refuse, a path to go to instead. May return a promise. */
proto.canEnter = function () {
  return true;
};

/** canEnter refused. The default empties the main area and goes to `deniedRoute` when there is one. */
proto.onDenied = function (ctx) {
  this.container.clear();
  const to = this.state.deniedRoute;
  if (to && to !== ctx.path) this.router.replace(to);
};

/** The form of a route is loaded and ready. */
proto.onRoute = function () {};

/** Goes to an app path (a route of `routes`). */
proto.go = function (path) {
  this.router.go(path);
};

/** The route that is shown: { path, params, query, route }. */
proto.current = function () {
  return this.router.current();
};

// The error form of the app: a subclass of VApplication sets its own.
VApplication.ErrorForm = VErrorForm;

VApplication.meta = metaOf('VApplication');
registry.register(VApplication);
