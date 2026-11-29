// SPDX-License-Identifier: Apache-2.0
//
// The class playground of layer 3: every registered class (VClass.list()), not only the controls.
// Pick a class, change its props, call its methods, and read the events, the code that makes it and
// toJSON(). Everything on the page besides the class itself is drawn from VClass.get(name).meta
// (props with their editors, methods, events, hooks, places), so the page doubles as a check that the
// metadata is enough for a form editor.

import { makeSamples } from '../gallery/samples.js';
import { makeFixtures } from './fixtures.js';

const { VClass } = vf;
const samples = makeSamples(vf);
const fixtures = makeFixtures(vf);
const KINDS = ['control', 'container', 'tab', 'template', 'shell', 'base'];
const KIND_LABEL = { control: 'Controls', container: 'Containers', tab: 'Tabs', template: 'Templates', shell: 'Shell', base: 'Base classes' };
const MAX_LOG = 40;

// The built list of the classes (kind and summaries); the live metadata comes from VClass.get(name).
const catalog = await fetch('../../dist/vfunc-class.meta.json').then((response) => response.json());
const entries = {};
catalog.classes.forEach((entry) => { entries[entry.name] = entry; });
const all = catalog.classes.map((entry) => entry.meta).sort((a, b) => (a.name < b.name ? -1 : 1));
const kindOf = (meta) => entries[meta.name].kind;

let token = 0;
let instance = null;
let current = null; // { name, meta, values }
let query = '';
let log = [];

/** One line for the data of an event or a result. */
function describe(data) {
  try {
    const text = JSON.stringify(data);
    if (text === undefined) return String(data);
    return text.length > 120 ? text.slice(0, 117) + '...' : text;
  } catch (error) {
    return '(data)';
  }
}

// --- the finder and the list ------------------------------------------------------------------

const matches = (meta) => {
  if (!query) return true;
  const q = query.toLowerCase();
  const summary = entries[meta.name].summary || {};
  return meta.name.toLowerCase().indexOf(q) >= 0 || (summary.en || '').toLowerCase().indexOf(q) >= 0 || (summary.ko || '').indexOf(query) >= 0;
};

const nav = vf.attach('#nav', {
  state: { current: '', query: '' },
  render: (s) => vf.html`${KINDS.map((kind) => {
    const items = all.filter((meta) => kindOf(meta) === kind && matches(meta));
    return items.length
      ? vf.html`<h3 class="playground__group">${KIND_LABEL[kind]} (${items.length})</h3><ul class="playground__list">${items.map((meta) => vf.html`<li><button type="button" class="playground__pick" data-action="pick" data-name="${meta.name}" aria-pressed="${meta.name === s.current ? 'true' : 'false'}">${meta.name}</button></li>`)}</ul>`
      : '';
  })}`,
  delegates: [{ selector: '[data-action="pick"]', eventType: 'click', onEvent: (e) => show(e.target.getAttribute('data-name')) }]
});

const finder = vf.attach('#finder', {
  state: {},
  render: () => vf.html`<div class="playground__row"><label class="playground__label" for="find">Find <span class="playground__ko">(찾기)</span></label><input type="search" id="find" data-action="find" autocomplete="off"></div>`,
  delegates: [
    { selector: '[data-action="find"]', eventType: 'input', onEvent: (e) => { query = e.target.value.trim(); nav.setState({ query }); } }
  ]
});

// --- the information --------------------------------------------------------------------------

/** Names from the class up to the root: VSideTab > VTab > VVBox > VBox > VClass. */
function chain(name) {
  const names = [];
  let at = name;
  while (at && names.length < 10) {
    names.push(at);
    const cls = VClass.get(at);
    at = cls && cls.meta ? cls.meta.extends : null;
  }
  return names;
}

const info = vf.attach('#info', {
  state: { meta: null },
  render: (s) => {
    if (!s.meta) return '';
    const meta = s.meta;
    const entry = entries[meta.name].summary || {};
    return vf.html`<p class="playground__summary">${entry.en || ''}${entry.ko ? vf.html` <span class="playground__ko">(${entry.ko})</span>` : ''}</p>
      <dl class="playground__facts">
        <dt>extends</dt><dd>${chain(meta.name).join(' › ')}</dd>
        ${meta.layer2 ? vf.html`<dt>layer 2</dt><dd>${meta.layer2}</dd>` : ''}
        ${(meta.regions || []).length ? vf.html`<dt>places</dt><dd>${meta.regions.map((r) => r.name).join(', ')}</dd>` : ''}
        ${meta.regionsFrom ? vf.html`<dt>places from</dt><dd>${meta.regionsFrom}</dd>` : ''}
        ${(meta.hooks || []).length ? vf.html`<dt>hooks</dt><dd>${meta.hooks.map((h) => h.name + ' (' + h.kind + ')').join(', ')}</dd>` : ''}
        ${(meta.events || []).length ? vf.html`<dt>events</dt><dd>${meta.events.map((ev) => ev.name).join(', ')}</dd>` : ''}
      </dl>`;
  }
});
const refreshInfo = () => info.setState({ meta: current ? current.meta : null });

// --- the property panel -----------------------------------------------------------------------

/** The editor of one prop, by meta.props.<key>.editor. */
function editor(key, spec, value) {
  const id = 'prop-' + key;
  const shown = value === undefined ? spec.default : value;
  const label = vf.html`<label class="playground__label" for="${id}">${key}</label>`;
  switch (spec.editor) {
    case 'boolean':
      return vf.html`<div class="playground__row">${label}<input type="checkbox" id="${id}" data-action="prop" data-key="${key}"${shown ? vf.html` checked` : ''}></div>`;
    case 'number':
      return vf.html`<div class="playground__row">${label}<input type="number" id="${id}" step="any" data-action="prop" data-key="${key}" value="${shown === undefined ? '' : shown}"></div>`;
    case 'select':
      return vf.html`<div class="playground__row">${label}<select id="${id}" data-action="prop" data-key="${key}"><option value="">(default)</option>${spec.options.map((o) => vf.html`<option value="${o}"${o === value ? vf.html` selected` : ''}>${o}</option>`)}</select></div>`;
    case 'json':
      return vf.html`<div class="playground__row">${label}<textarea id="${id}" rows="3" data-action="prop" data-key="${key}">${value === undefined ? '' : JSON.stringify(value)}</textarea></div>`;
    case 'code':
      return vf.html`<div class="playground__row">${label}<input type="text" id="${id}" value="${typeof value === 'function' ? '(function)' : ''}" disabled></div>`;
    default:
      return vf.html`<div class="playground__row">${label}<input type="text" id="${id}" data-action="prop" data-key="${key}" value="${shown === undefined ? '' : shown}"></div>`;
  }
}

/** The value a property editor gives back (undefined when emptied, null when the JSON is bad). */
function read(spec, target) {
  if (spec.type === 'boolean') return target.checked;
  if (target.value === '') return undefined;
  if (spec.type === 'number') return Number(target.value);
  if (spec.type === 'enum') return typeof spec.options[0] === 'number' ? Number(target.value) : target.value;
  if (spec.type === 'array' || spec.type === 'object') {
    try {
      const parsed = JSON.parse(target.value);
      target.removeAttribute('aria-invalid');
      return parsed;
    } catch (error) {
      target.setAttribute('aria-invalid', 'true');
      return null;
    }
  }
  return target.value;
}

const panel = vf.attach('#panel', {
  state: { meta: null, values: {}, count: 0 },
  render: (s) => {
    if (!s.meta) return '';
    const keys = Object.keys(s.meta.props || {});
    return vf.html`<h2 class="playground__heading">Properties</h2>
      ${keys.length ? keys.map((key) => editor(key, s.meta.props[key], s.values[key])) : vf.html`<p class="playground__empty">This class has no props.</p>`}
      <button type="button" class="playground__call" data-action="reset">Reset <span class="playground__ko">(처음으로)</span></button>`;
  },
  delegates: [
    {
      selector: '[data-action="prop"]',
      eventType: 'change',
      onEvent: (e) => {
        const key = e.target.getAttribute('data-key');
        const value = read(current.meta.props[key], e.target);
        if (value === null) return;
        current.values[key] = value;
        if (instance) instance.setProps({ [key]: value });
        say(current.name + ' ' + key + ' = ' + describe(value));
        refreshOutputs();
      }
    },
    { selector: '[data-action="reset"]', eventType: 'click', onEvent: () => show(current.name) }
  ]
});

// --- the methods ------------------------------------------------------------------------------

/** "setRatio(ratio: number): void" -> { name: 'setRatio', params: 'ratio: number' } */
function split(signature) {
  const m = /^(\w+)\((.*?)\)/.exec(signature);
  return m ? { name: m[1], params: m[2] } : null;
}

const methods = vf.attach('#methods', {
  state: { list: [] },
  render: (s) => (s.list.length
    ? vf.html`<h2 class="playground__heading">Methods</h2>
      <ul class="playground__methods">${s.list.map((m) => vf.html`<li class="playground__method">
        <button type="button" class="playground__call" data-action="call" data-name="${m.name}">${m.name}()</button>
        ${m.params ? vf.html`<label class="playground__arglabel" for="arg-${m.name}">${m.params}</label><input type="text" id="arg-${m.name}" class="playground__arg" placeholder="[ ] JSON" data-arg="${m.name}">` : ''}
      </li>`)}</ul>`
    : ''),
  delegates: [{
    selector: '[data-action="call"]',
    eventType: 'click',
    onEvent: (e) => {
      const name = e.target.getAttribute('data-name');
      const field = document.getElementById('arg-' + name);
      let args = [];
      if (field && field.value.trim() !== '') {
        try {
          const parsed = JSON.parse(field.value);
          args = Array.isArray(parsed) ? parsed : [parsed];
          field.removeAttribute('aria-invalid');
        } catch (error) {
          field.setAttribute('aria-invalid', 'true');
          say(name + ': the arguments must be JSON, for example 0.3 or ["a", 1]');
          return;
        }
      }
      try {
        const result = instance[name].apply(instance, args);
        if (result && typeof result.then === 'function') {
          result.then((answer) => { say(current.name + ' ' + name + '() -> ' + describe(answer)); refreshOutputs(); },
            (error) => say(current.name + ' ' + name + '() failed: ' + error.message));
        } else {
          say(current.name + ' ' + name + '() -> ' + describe(result));
          refreshOutputs();
        }
      } catch (error) {
        say(current.name + ' ' + name + '() failed: ' + error.message);
      }
    }
  }]
});

// --- the outputs: code, toJSON and the event log ---------------------------------------------

/** The code that makes the instance with the props the user changed (no functions). */
function codeFor(name, values) {
  const clean = {};
  Object.keys(values).forEach((key) => {
    if (values[key] !== undefined && typeof values[key] !== 'function') clean[key] = values[key];
  });
  return 'const view = vf.VClass.create(\'' + name + '\', ' + JSON.stringify(clean, null, 2) + ');\nawait view.mount(\'#app\');';
}

function jsonFor() {
  try {
    return JSON.stringify(instance.toJSON(), null, 2);
  } catch (error) {
    return '(toJSON failed: ' + error.message + ')';
  }
}

const outputs = vf.attach('#outputs', {
  state: { code: '', json: '', log: [] },
  render: (s) => (s.code
    ? vf.html`<div class="playground__outputs">
      <section><h2 class="playground__heading">Code</h2><pre class="playground__pre" data-ref="code">${s.code}</pre></section>
      <section><h2 class="playground__heading">toJSON()</h2><pre class="playground__pre" data-ref="json">${s.json}</pre></section>
      <section><h2 class="playground__heading">Events and calls</h2>
        <ol class="playground__log" role="log" aria-live="polite" data-ref="log">${s.log.map((line) => vf.html`<li>${line}</li>`)}</ol></section>
    </div>`
    : '')
});

function refreshOutputs() {
  if (!current || !instance) return;
  outputs.setState({ code: codeFor(current.name, current.values), json: jsonFor(), log });
}

/** Adds a line to the log (newest first). */
function say(text) {
  log = [text].concat(log).slice(0, MAX_LOG);
  if (current) outputs.setState({ log });
}

// --- picking a class --------------------------------------------------------------------------

async function show(name) {
  const mine = ++token;
  if (instance) {
    instance.destroy();
    instance = null;
  }
  const meta = VClass.get(name).meta;
  current = { name, meta, values: Object.assign({}, samples[name], fixtures.props[name]) };
  log = [];
  document.getElementById('stage-title').textContent = name;
  nav.setState({ current: name });
  panel.setState({ meta, values: current.values });
  refreshInfo();
  const kind = kindOf(meta);
  const callable = (meta.methods || []).map((m) => split(m.signature)).filter(Boolean);
  methods.setState({ list: kind === 'base' ? [] : callable });
  // What cannot be drawn here: a base class, a helper without a screen, a wrapper whose adapter is not loaded.
  const missing = meta.layer2 && typeof vf[meta.layer2] !== 'function';
  if (kind === 'base' || missing) {
    outputs.setState({ code: '', json: '', log: [] });
    methods.setState({ list: [] });
    document.getElementById('stage').textContent = missing
      ? name + ' needs ' + meta.layer2 + ': load the vendor library and the layer 2 adapter file (vfunc-*.js) before vfunc-class-thirdparty.js. The playground loads neither.'
      : name === 'VClass' || name === 'VControl'
        ? name + ' is a base class: extend it (class X extends vf.' + name + '), it is not drawn by itself.'
        : name + ' draws nothing: it is a helper, see its methods in the list of classes.';
    return;
  }
  document.getElementById('stage').textContent = '';
  try {
    const made = fixtures.create(name, current.values);
    instance = made;
    (meta.events || []).forEach((event) => {
      if (typeof made.on === 'function') made.on(event.name, (e) => say(name + ' ' + event.name + ' ' + describe(e.data)));
    });
    fixtures.build(name, made);
    await made.mount('#stage');
    if (mine !== token) return; // another class was picked meanwhile
    await fixtures.afterMount(name, made);
    say(name + ' ready');
  } catch (error) {
    say(name + ' failed: ' + error.message);
  }
  refreshOutputs();
}

// ?class=VSectionForm opens that class (the website's page of vfunc-class links to it); an unknown name opens VButton.
const wanted = new URLSearchParams(window.location.search).get('class');
show(wanted && Object.prototype.hasOwnProperty.call(entries, wanted) ? wanted : 'VButton');
