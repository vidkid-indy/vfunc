// SPDX-License-Identifier: Apache-2.0
//
// The control gallery of layer 3: everything on screen besides the control itself is drawn from the
// control's metadata (VClass.get(name).meta): the names of the list, the property panel (one
// editor per prop, chosen by meta.props.*.editor), the events it logs and the methods it can call.
// This is what a form editor needs, so the page doubles as a check that the metadata is enough.

import { makeSamples } from './samples.js';

const { VClass } = vf;
const samples = makeSamples(vf);
const CATEGORIES = ['input', 'display', 'navigation', 'overlay', 'data'];

const logLine = document.getElementById('log');
const say = (text) => { logLine.textContent = text; };

/** One line for the data of an event. */
function describe(data) {
  try {
    const text = JSON.stringify(data);
    return text.length > 120 ? text.slice(0, 117) + '...' : text;
  } catch (error) {
    return '(data)';
  }
}

const controls = VClass.list().filter((meta) => meta.layer2);
const groups = CATEGORIES.map((category) => ({
  category,
  items: controls.filter((meta) => meta.category === category).sort((a, b) => (a.name < b.name ? -1 : 1))
})).filter((group) => group.items.length);

let instance = null;
let current = null; // { name, meta, values }

// --- the list ---------------------------------------------------------------------------------

const nav = vf.attach('#nav', {
  state: { current: '' },
  render: (s) => vf.html`${groups.map((group) => vf.html`<h3 class="gallery__group">${group.category}</h3><ul class="gallery__list">${group.items.map((meta) => vf.html`<li><button type="button" class="gallery__pick" data-action="pick" data-name="${meta.name}" aria-pressed="${meta.name === s.current ? 'true' : 'false'}">${meta.name}</button></li>`)}</ul>`)}`,
  delegates: [{ selector: '[data-action="pick"]', eventType: 'click', onEvent: (e) => show(e.target.getAttribute('data-name')) }]
});

// --- the property panel -----------------------------------------------------------------------

/** The editor of one prop, by meta.props.<key>.editor. */
function editor(key, spec, value) {
  const id = 'prop-' + key;
  const shown = value === undefined ? spec.default : value;
  const label = vf.html`<label class="gallery__label" for="${id}">${key}</label>`;
  switch (spec.editor) {
    case 'boolean':
      return vf.html`<div class="gallery__row">${label}<input type="checkbox" id="${id}" data-action="prop" data-key="${key}"${shown ? vf.html` checked` : ''}></div>`;
    case 'number':
      return vf.html`<div class="gallery__row">${label}<input type="number" id="${id}" data-action="prop" data-key="${key}" value="${shown === undefined ? '' : shown}"></div>`;
    case 'select':
      return vf.html`<div class="gallery__row">${label}<select id="${id}" data-action="prop" data-key="${key}"><option value="">(default)</option>${spec.options.map((o) => vf.html`<option value="${o}"${o === value ? vf.html` selected` : ''}>${o}</option>`)}</select></div>`;
    case 'json':
      return vf.html`<div class="gallery__row">${label}<textarea id="${id}" rows="3" data-action="prop" data-key="${key}">${value === undefined ? '' : JSON.stringify(value)}</textarea></div>`;
    case 'code':
      return vf.html`<div class="gallery__row">${label}<input type="text" id="${id}" value="${typeof value === 'function' ? '(function)' : ''}" disabled></div>`;
    default:
      return vf.html`<div class="gallery__row">${label}<input type="text" id="${id}" data-action="prop" data-key="${key}" value="${shown === undefined ? '' : shown}"></div>`;
  }
}

const panel = vf.attach('#panel', {
  state: { meta: null, values: {} },
  render: (s) => (s.meta
    ? vf.html`<h2 class="gallery__heading">Properties</h2>${Object.keys(s.meta.props || {}).map((key) => editor(key, s.meta.props[key], s.values[key]))}`
    : ''),
  delegates: [{
    selector: '[data-action="prop"]',
    eventType: 'change',
    onEvent: (e) => {
      const key = e.target.getAttribute('data-key');
      const spec = current.meta.props[key];
      let value;
      if (spec.type === 'boolean') value = e.target.checked;
      else if (spec.type === 'number') value = e.target.value === '' ? undefined : Number(e.target.value);
      else if (spec.type === 'enum') value = e.target.value === '' ? undefined : (typeof spec.options[0] === 'number' ? Number(e.target.value) : e.target.value);
      else if (spec.type === 'array' || spec.type === 'object') {
        try {
          value = e.target.value === '' ? undefined : JSON.parse(e.target.value);
          e.target.removeAttribute('aria-invalid');
        } catch (error) {
          e.target.setAttribute('aria-invalid', 'true');
          return;
        }
      } else value = e.target.value === '' ? undefined : e.target.value;
      current.values[key] = value;
      instance.setProps({ [key]: value });
      say(current.name + ' ' + key + ' = ' + describe(value));
    }
  }]
});

// --- the methods ------------------------------------------------------------------------------

const methods = vf.attach('#methods', {
  state: { list: [] },
  render: (s) => (s.list.length
    ? vf.html`<h2 class="gallery__heading">Methods</h2><div class="gallery__methods">${s.list.map((name) => vf.html`<button type="button" class="gallery__call" data-action="call" data-name="${name}">${name}()</button>`)}</div>`
    : ''),
  delegates: [{
    selector: '[data-action="call"]',
    eventType: 'click',
    onEvent: (e) => {
      const name = e.target.getAttribute('data-name');
      const result = instance[name]();
      if (result && typeof result.then === 'function') result.then((answer) => say(current.name + ' ' + name + '() -> ' + describe(answer)));
      else say(current.name + ' ' + name + '() -> ' + describe(result));
    }
  }]
});

// --- picking a control ------------------------------------------------------------------------

function show(name) {
  if (instance) instance.destroy();
  const meta = VClass.get(name).meta;
  current = { name, meta, values: Object.assign({}, samples[name]) };
  instance = VClass.create(name, current.values);
  (meta.events || []).forEach((event) => {
    instance.on(event.name, (e) => say(name + ' ' + event.name + ' ' + describe(e.data)));
  });
  document.getElementById('stage-title').textContent = name;
  instance.mount('#stage').then(null, (error) => say(name + ' failed: ' + error.message));
  nav.setState({ current: name });
  panel.setState({ meta, values: current.values });
  // Only the methods that need no argument get a button.
  methods.setState({ list: (meta.methods || []).filter((m) => /^\w+\(\)/.test(m.signature)).map((m) => m.name) });
  say(name + ' ready');
}

if (groups.length) show(groups[0].items[0].name);
