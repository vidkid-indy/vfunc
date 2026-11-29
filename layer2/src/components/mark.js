// SPDX-License-Identifier: Apache-2.0
//
// vfunc mark — Tier S (vsMark only, D-062). An optional pill an app puts beside its title to say which
// vfunc layer it is built on: "vfunc core", "vfunc ui" or "vfunc class". The label is a product name and is
// not translated; the tooltip is a message.

import vf from '../_internal/vf.js';
import { attrs } from '../_internal/attrs.js';
import { oneOf } from '../_internal/props.js';
import { msg } from '../_internal/messages.js';
import { cls } from '../_internal/common.js';

const html = vf.html;

// Layers 1, 2 and 3 in this order; the first is the default.
const LAYERS = ['core', 'ui', 'class'];

/**
 * The vfunc mark: a link to the project, naming the highest layer the app uses.
 * @param {'core'|'ui'|'class'} [layer='core'] - layer 1, 2 or 3 (`data-layer`); another value warns in development and gives 'core'
 * @param {Object} [options]
 * @param {string} [options.href] - the address (vf.safeUrl); default the project's page
 * @param {string} [options.title] - the tooltip; default the message `mark.builtWith`
 *   Also: id, ref, className
 * @returns {SafeHtml}
 */
export function vsMark(layer, options) {
  const o = options || {};
  const name = oneOf('vsMark layer', layer, LAYERS);
  return html`<a ${attrs({
    class: cls('vf-mark', o.className),
    id: o.id,
    'data-ref': o.ref,
    'data-layer': name,
    href: o.href || 'https://github.com/vidkid-indy/vfunc',
    title: msg('mark.builtWith', o.title, { name: name, n: LAYERS.indexOf(name) + 1 })
  })} rel="noopener">vfunc ${name}</a>`;
}
