// SPDX-License-Identifier: Apache-2.0
//
// VSectionForm — a title and any number of sections one under the other, for a long detail screen
// (D-058): each section has a heading, optional buttons and a body (a table, a grid, a chart,
// anything). getSections() returns them as { id, title, body, buttons?, load?, show?, visible? }.
//
// Every section loads on its own: it shows that it is busy, and a failure stays in that section with
// a button to try again. load(body, form) may return a promise; when the spec has show(body, data),
// the data is given to it only if no later load of the section has started, so a late answer cannot
// overwrite a newer one. `ready` does not wait for the loads: the screen is there at once.
//
// The frame of a section is an engine instance (vf.vfunc), the bodies and buttons are children of
// the form, so they are destroyed with it. The places of the bodies are the section ids (add(child,
// 'career'), toJSON().regions.career), like the tabs of VTabFrameForm.

import ui from '../_internal/ui.js';
import { VLayoutForm } from './VLayoutForm.js';
import { registry } from '../_internal/registry.js';
import { metaOf } from '../_internal/catalog.js';
import { inherit } from '../_internal/subclass.js';
import { msg } from '../_internal/messages.js';

const ID = /^[A-Za-z][A-Za-z0-9_-]*$/;
const BUTTONS = ':buttons';
let headings = 0;

/** @constructor */
export function VSectionForm(props) {
  VLayoutForm.call(this, props);
}
inherit(VSectionForm, VLayoutForm);
VSectionForm.areas = ['title', 'sections', 'globalButtons', 'footer'];
const proto = VSectionForm.prototype;

proto.rootAttrs = function () {
  return { class: 'v-layout-form v-section-form' };
};

/** The sections, top to bottom. */
proto.getSections = function () {
  return [];
};

proto.getSectionsLayout = function () {
  const specs = this.getSections() || [];
  for (let i = 0; i < specs.length; i++) this.addSection(specs[i]);
  return null;
};

/** Loads every section. A subclass that overrides this calls reload() itself. */
proto.refreshControls = function () {
  this.reload();
};

function entryOf(form, id) {
  const list = form._sections || [];
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

/** The place of a section's body (its id) or buttons, or of the form itself. */
proto.place = function (ref) {
  const name = String(ref);
  const buttons = name.slice(-BUTTONS.length) === BUTTONS;
  const entry = entryOf(this, buttons ? name.slice(0, -BUTTONS.length) : name);
  if (entry) return buttons ? entry.buttonsNode : entry.bodyNode;
  return VLayoutForm.prototype.place.call(this, ref);
};

/** The frame of a section: heading, buttons, busy or failed, and the place of the body. */
function frameOf(form, id, title) {
  const headingId = 'v-section-' + (++headings);
  const frame = ui.vfunc({
    tag: 'section',
    state: { title: title, status: 'idle' },
    render: function (s) {
      const busy = s.status === 'loading'
        ? ui.html`<div class="v-section-form__status">${ui.vsSpinner({ label: msg('sectionForm.loading') })}</div>` : '';
      const failed = s.status === 'error'
        ? ui.html`<div class="v-section-form__error" role="alert"><span>${msg('sectionForm.error')}</span>${ui.vsButton({ label: msg('sectionForm.retry'), action: 'v-section-retry', size: 'sm' })}</div>` : '';
      return ui.html`<div class="v-section-form__head"><h3 class="v-section-form__title" id="${headingId}">${s.title}</h3><div class="v-section-form__buttons" data-ref="sectionButtons" data-vf-keep="sectionButtons"></div></div>${busy}${failed}<div class="v-section-form__body" data-ref="sectionBody" data-vf-keep="sectionBody"></div>`;
    },
    delegates: [{ selector: '[data-action="v-section-retry"]', eventType: 'click', onEvent: function () { form.reload(id); } }]
  });
  const node = frame.$node;
  node.setAttribute('class', 'v-section-form__section');
  node.setAttribute('data-section', id);
  node.setAttribute('aria-labelledby', headingId);
  return frame;
}

/**
 * Adds a section at the end: { id, title, body, buttons?, load?, show?, visible? }. After the form
 * has loaded its sections, the new one is loaded at once.
 */
proto.addSection = function (spec) {
  if (this._gone) return;
  const id = spec && spec.id;
  if (typeof id !== 'string' || !ID.test(id)) throw new TypeError('addSection: a section needs an id made of letters, digits, "_" and "-".');
  if (entryOf(this, id) || this.constructor.areas.indexOf(id) >= 0) throw new TypeError('addSection: the id "' + id + '" is already used.');
  const frame = frameOf(this, id, spec.title || '');
  // Kept now: a body may hold elements with the same data-ref (a section form inside a section).
  const entry = { id: id, spec: spec, frame: frame, seq: 0, bodyNode: frame.refs.sectionBody, buttonsNode: frame.refs.sectionButtons };
  (this._sections || (this._sections = [])).push(entry);
  this.add(frame, 'sections', { internal: true });
  if (spec.buttons) this.add(spec.buttons, id + BUTTONS, { internal: true });
  if (spec.body) this.add(spec.body, id);
  if (spec.visible === false) frame.$node.hidden = true;
  if (this._started) this.reload(id);
};

/** Takes a section out, with its body and buttons. */
proto.removeSection = function (id) {
  const entry = entryOf(this, id);
  if (!entry) return false;
  entry.seq += 1;
  if (entry.spec.buttons) this.remove(entry.spec.buttons);
  if (entry.spec.body) this.remove(entry.spec.body);
  this.remove(entry.frame);
  this._sections.splice(this._sections.indexOf(entry), 1);
  return true;
};

/** The body of a section, or null. */
proto.section = function (id) {
  const entry = entryOf(this, id);
  return entry ? entry.spec.body || null : null;
};

/** Shows or hides a section; a hidden one keeps its content. */
proto.showSection = function (id, visible) {
  const entry = entryOf(this, id);
  if (entry) entry.frame.$node.hidden = visible === false;
};

/** Scrolls the page (or the pane the form is in) to a section. */
proto.scrollToSection = function (id) {
  const entry = entryOf(this, id);
  if (entry) entry.frame.$node.scrollIntoView();
};

function loadSection(form, entry) {
  const spec = entry.spec;
  if (typeof spec.load !== 'function') return Promise.resolve();
  const seq = ++entry.seq;
  const latest = function () { return !form._gone && seq === entry.seq; };
  const mark = function (status) {
    entry.frame.setState({ status: status });
    if (status === 'loading') entry.frame.$node.setAttribute('aria-busy', 'true');
    else entry.frame.$node.removeAttribute('aria-busy');
  };
  mark('loading');
  return new Promise(function (resolve) { resolve(spec.load.call(form, spec.body, form)); })
    .then(function (data) {
      if (!latest()) return;
      if (typeof spec.show === 'function' && data !== undefined) spec.show.call(form, spec.body, data);
      mark('idle');
    })
    .then(null, function (err) {
      if (!latest()) return;
      mark('error');
      form.onSectionError(entry.id, err);
    });
}

/**
 * Loads one section again, or all of them when `id` is left out. Resolves when they are done; a
 * section that failed shows it and does not make the promise reject.
 */
proto.reload = function (id) {
  this._started = true;
  const list = this._sections || [];
  const jobs = [];
  for (let i = 0; i < list.length; i++) {
    if (id === undefined || list[i].id === id) jobs.push(loadSection(this, list[i]));
  }
  return Promise.all(jobs).then(function () {});
};

/** A section could not be loaded. The default reports it like a failed hook (onError). */
proto.onSectionError = function (id, err) {
  this._fail(err);
};

VSectionForm.meta = metaOf('VSectionForm');
registry.register(VSectionForm);
