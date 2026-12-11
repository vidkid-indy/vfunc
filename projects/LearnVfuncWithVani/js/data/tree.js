// SPDX-License-Identifier: Apache-2.0
// The skill tree's language-free data and the pure functions that read it.
// Texts (title, concept, mission, source) live in locales/<lang>.json under node.<id>.

/** The three layers. `pre` names nodes of an earlier layer that are worth doing first. */
export const LAYERS = [
  { n: 1, key: 'core', branches: ['first', 'data', 'attach', 'spa', 'design', 'ai'], pre: [] },
  { n: 2, key: 'ui', branches: ['basic', 'form', 'layout', 'data', 'look', 'ai'], pre: ['l1-safe'] },
  { n: 3, key: 'class', branches: ['basic', 'controls', 'forms', 'shell', 'real', 'ai'], pre: ['l1-control', 'l2-vf'] }
];

/** Recommended paths: f first-timer, u publisher, s SPA, e business apps, a fast with AI. */
export const PATHS = ['all', 'f', 'u', 's', 'e', 'a'];

/** Node kinds: c concept, p practice, a AI mission, x boss (gives the layer's vfunc mark). */
export const KINDS = ['c', 'p', 'a', 'x'];

// [id, layer, branch, kind, minutes, prerequisites, paths]
// A node's prerequisites are what to see first; nothing is locked.
// The vfunc version a node's feature first came in, for nodes newer than 1.0.0 (CHANGELOG.md).
// Only these numbers are written by hand: they never change once a feature has shipped.
const SINCE = { 'l1-biglist': '1.1.0', 'l2-mark': '1.3.0' };
const RAW = [
  ['l1-html', 1, 0, 'p', 3, '', 'fusea'],
  ['l1-mount', 1, 0, 'p', 4, 'l1-html', 'fusea'],
  ['l1-state', 1, 0, 'c', 3, 'l1-mount', 'fuse'],
  ['l1-events', 1, 0, 'p', 4, 'l1-state', 'fusea'],
  ['l1-safe', 1, 0, 'c', 3, 'l1-events', 'fusea'],
  ['l1-reuse', 1, 0, 'p', 4, 'l1-safe', 'fse'],
  ['l1-two', 1, 0, 'p', 5, 'l1-reuse', 'fse'],
  ['l1-module', 1, 0, 'p', 4, 'l1-two', 'fse'],
  ['l1-control', 1, 0, 'p', 5, 'l1-module', 'fse'],
  ['l1-list', 1, 1, 'p', 5, 'l1-events', 'fse'],
  ['l1-refs', 1, 1, 'c', 3, 'l1-list', 'fse'],
  ['l1-life', 1, 1, 'p', 5, 'l1-refs', 'fse'],
  ['l1-fetch', 1, 1, 'p', 5, 'l1-life', 'se'],
  ['l1-keep', 1, 1, 'p', 5, 'l1-fetch', 's'],
  ['l1-biglist', 1, 1, 'c', 4, 'l1-keep', 's'],
  ['l1-attach', 1, 2, 'p', 5, 'l1-events', 'ue'],
  ['l1-attach-render', 1, 2, 'p', 4, 'l1-attach', 'u'],
  ['l1-form', 1, 2, 'p', 4, 'l1-attach-render', 'ue'],
  ['l1-convert', 1, 2, 'p', 6, 'l1-form', 'u'],
  ['l1-csslib', 1, 2, 'c', 4, 'l1-convert', 'u'],
  ['l1-router', 1, 3, 'p', 5, 'l1-module', 's'],
  ['l1-store', 1, 3, 'p', 5, 'l1-router', 's'],
  ['l1-i18n', 1, 3, 'p', 4, 'l1-store', 's'],
  ['l1-starter', 1, 3, 'p', 6, 'l1-i18n', 'sa'],
  ['l1-tokens', 1, 4, 'p', 3, 'l1-mount', 'us'],
  ['l1-split', 1, 4, 'c', 3, 'l1-tokens', 'u'],
  ['l1-designmd', 1, 4, 'p', 5, 'l1-split', 'u'],
  ['l1-deploy', 1, 4, 'p', 6, 'l1-designmd', 'usa'],
  ['l1-cache', 1, 4, 'c', 4, 'l1-deploy', 's'],
  ['l1-plugin', 1, 4, 'p', 5, 'l1-cache', ''],
  ['l1-legacy', 1, 4, 'c', 4, 'l1-plugin', ''],
  ['l1-ai-rules', 1, 5, 'a', 3, 'l1-mount', 'fuea'],
  ['l1-ai-ask', 1, 5, 'a', 5, 'l1-ai-rules', 'fa'],
  ['l1-ai-review', 1, 5, 'a', 4, 'l1-ai-ask', 'fua'],
  ['l1-ai-spot', 1, 5, 'a', 4, 'l1-ai-review', 'a'],
  ['l1-ai-convert', 1, 5, 'a', 5, 'l1-ai-spot', 'a'],
  ['l1-ai-debug', 1, 5, 'a', 4, 'l1-ai-convert', 'a'],
  ['l1-boss', 1, 0, 'x', 45, 'l1-control l1-life l1-ai-review', 'fus'],
  ['l2-load', 2, 0, 'p', 3, '', 'usea'],
  ['l2-vs', 2, 0, 'p', 4, 'l2-load', 'usea'],
  ['l2-vf', 2, 0, 'p', 4, 'l2-vs', 'sea'],
  ['l2-tier', 2, 0, 'c', 3, 'l2-vf', 'se'],
  ['l2-await', 2, 0, 'p', 4, 'l2-tier', 'se'],
  ['l2-fields', 2, 1, 'p', 5, 'l2-vs', 'se'],
  ['l2-pickers', 2, 1, 'p', 5, 'l2-fields', 'e'],
  ['l2-settings', 2, 1, 'p', 6, 'l2-pickers', 'se'],
  ['l2-nav', 2, 2, 'p', 4, 'l2-vf', 'se'],
  ['l2-overlay', 2, 2, 'p', 5, 'l2-nav', 'se'],
  ['l2-slots', 2, 2, 'c', 4, 'l2-overlay', 'e'],
  ['l2-grid', 2, 3, 'p', 5, 'l2-vf', 'se'],
  ['l2-chart', 2, 3, 'p', 5, 'l2-grid', 'se'],
  ['l2-tree', 2, 3, 'p', 4, 'l2-chart', 'e'],
  ['l2-adapter', 2, 3, 'p', 6, 'l2-tree', 'e'],
  ['l2-i18n', 2, 4, 'c', 3, 'l2-vf', 's'],
  ['l2-theme', 2, 4, 'p', 4, 'l2-i18n', 'us'],
  ['l2-mark', 2, 4, 'c', 2, 'l2-theme', ''],
  ['l2-custom', 2, 4, 'p', 7, 'l2-mark', 'e'],
  ['l2-ai-list', 2, 5, 'a', 4, 'l2-vf', 'a'],
  ['l2-ai-spot', 2, 5, 'a', 4, 'l2-ai-list', 'a'],
  ['l2-boss', 2, 0, 'x', 40, 'l2-await l2-chart', 's'],
  ['l3-why', 3, 0, 'c', 3, '', 'ea'],
  ['l3-first', 3, 0, 'p', 5, 'l3-why', 'ea'],
  ['l3-hooks', 3, 0, 'c', 4, 'l3-first', 'e'],
  ['l3-own', 3, 0, 'p', 4, 'l3-hooks', 'e'],
  ['l3-names', 3, 0, 'c', 2, 'l3-own', 'e'],
  ['l3-controls', 3, 1, 'p', 4, 'l3-first', 'e'],
  ['l3-boxes', 3, 1, 'p', 4, 'l3-controls', 'e'],
  ['l3-tabs', 3, 1, 'p', 4, 'l3-boxes', 'e'],
  ['l3-layout', 3, 2, 'c', 4, 'l3-own', 'e'],
  ['l3-searchgrid', 3, 2, 'p', 6, 'l3-layout', 'e'],
  ['l3-master', 3, 2, 'p', 6, 'l3-searchgrid', 'e'],
  ['l3-record', 3, 2, 'p', 6, 'l3-master', 'e'],
  ['l3-section', 3, 2, 'p', 5, 'l3-record', 'e'],
  ['l3-app', 3, 3, 'p', 5, 'l3-tabs', 'e'],
  ['l3-login', 3, 3, 'p', 4, 'l3-app', 'e'],
  ['l3-error', 3, 3, 'c', 3, 'l3-login', 'e'],
  ['l3-meta', 3, 3, 'c', 3, 'l3-error', ''],
  ['l3-api', 3, 4, 'p', 5, 'l3-searchgrid', 'e'],
  ['l3-vendor', 3, 4, 'p', 6, 'l3-api', 'e'],
  ['l3-backend', 3, 4, 'p', 10, 'l3-vendor', 'e'],
  ['l3-ai-build', 3, 5, 'a', 5, 'l3-first', 'ea'],
  ['l3-ai-port', 3, 5, 'a', 6, 'l3-ai-build', 'ea'],
  ['l3-boss', 3, 0, 'x', 60, 'l3-record l3-app l3-api', 'e']
];

export const NODES = RAW.map((r) => ({
  id: r[0], layer: r[1], branch: r[2], kind: r[3], minutes: r[4],
  reqs: r[5] ? r[5].split(' ') : [], paths: r[6], since: SINCE[r[0]] || ''
}));

const BY_ID = new Map(NODES.map((n) => [n.id, n]));
export const nodeById = (id) => BY_ID.get(id) || null;

/** Prerequisites to show: the node's own, or for a layer's first nodes the layer's earlier-layer ones. */
export function reqsOf(node) {
  if (node.reqs.length) return node.reqs;
  return LAYERS[node.layer - 1].pre;
}

export const onPath = (node, path) => path === 'all' || node.paths.indexOf(path) >= 0;

/** The first node on the path that is not done and whose on-path prerequisites are done. */
export function nextNode(done, path) {
  const isDone = (id) => done.indexOf(id) >= 0;
  const n = NODES.find((x) => onPath(x, path) && !isDone(x.id) &&
    reqsOf(x).every((q) => isDone(q) || !onPath(nodeById(q), path)));
  return n ? n.id : null;
}

// Grid rows: one below the deepest same-layer prerequisite; a boss sits under everything in its layer.
const ROWS = new Map();
function rowOf(node) {
  if (ROWS.has(node.id)) return ROWS.get(node.id);
  let r = 1;
  node.reqs.forEach((q) => {
    const m = nodeById(q);
    if (m && m.layer === node.layer && m.kind !== 'x') r = Math.max(r, rowOf(m) + 1);
  });
  ROWS.set(node.id, r);
  return r;
}
NODES.filter((n) => n.kind !== 'x').forEach(rowOf);
LAYERS.forEach((L) => {
  const inLayer = NODES.filter((n) => n.layer === L.n);
  const last = Math.max.apply(null, inLayer.filter((n) => n.kind !== 'x').map(rowOf));
  inLayer.filter((n) => n.kind === 'x').forEach((n) => ROWS.set(n.id, last + 1));
});
export const rowFor = (id) => ROWS.get(id);

export const pathNodes = (path) => NODES.filter((n) => onPath(n, path));
export const minutesOf = (nodes) => nodes.reduce((s, n) => s + n.minutes, 0);
