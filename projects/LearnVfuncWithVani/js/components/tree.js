// SPDX-License-Identifier: Apache-2.0
// The skill tree: the root, then one section per layer with six branch columns and a boss.
// Nodes sit on grid rows from the data (data-r, data-c); CSS places them. The lines between a node
// and its prerequisites are drawn after each render with DOM calls (no markup strings).
import vf from '../vf.js';
import { LAYERS, NODES, rowFor, onPath, nextNode, nodeById } from '../data/tree.js';
import { progress, select } from '../store.js';

const SVG = 'http://www.w3.org/2000/svg';

function nodeButton(n, s, next) {
  const done = s.done.indexOf(n.id) >= 0;
  const title = vf.t('node.' + n.id + '.t');
  const label = [title, vf.t('kind.' + n.kind), vf.t('card.minutes', { n: n.minutes }),
    done ? vf.t('tree.done') : '', n.id === next ? vf.t('tree.next') : ''].filter(Boolean).join(', ');
  const layer = LAYERS[n.layer - 1];
  return vf.html`<button type="button" class="node" id="node-${n.id}" data-action="open" data-id="${n.id}"
      data-kind="${n.kind}" data-r="${rowFor(n.id) + 1}" data-c="${n.branch + 1}" data-state="${done ? 'done' : 'todo'}"
      data-dim="${!onPath(n, s.path)}" data-next="${n.id === next}" aria-pressed="${n.id === s.sel}" aria-label="${label}">
    <i class="node__kind" aria-hidden="true"></i><span class="node__title">${n.kind === 'x' ? vf.t('tree.boss') + ' · ' + title : title}</span>
    ${n.kind === 'x' ? vf.html`<span class="node__reward">${vf.t('tree.reward', { mark: 'vfunc ' + layer.key })}</span>` : ''}
    ${n.id === next ? vf.html`<img class="node__guide" src="assets/vani/vani-guide.svg" alt="">` : ''}
  </button>`;
}

function layerSection(L, s, next) {
  const nodes = NODES.filter((n) => n.layer === L.n);
  const done = nodes.filter((n) => s.done.indexOf(n.id) >= 0).length;
  const pre = L.pre.length ? vf.t('tree.pre', { list: L.pre.map((id) => vf.t('node.' + id + '.t')).join(', ') }) : '';
  return vf.html`
    <div class="tree__link" aria-hidden="true"></div>
    <section class="layer" data-layer="${L.n}" aria-labelledby="layer-${L.n}">
      <div class="layer__head">
        <div class="layer__text">
          <h2 class="layer__title" id="layer-${L.n}">L${L.n} · ${vf.t('layer.' + L.key + '.name')}</h2>
          <p class="layer__con">${vf.t('layer.' + L.key + '.con')}</p>
          ${pre ? vf.html`<p class="layer__pre">${pre}</p>` : ''}
        </div>
        <div class="layer__meter">${vf.vsProgress({ value: done, max: nodes.length, label: vf.t('tree.layerDone', { done: done, total: nodes.length }) })}</div>
      </div>
      <div class="layer__grid" data-ref="grid${L.n}">
        <svg class="layer__edges" data-vf-keep="edges${L.n}" aria-hidden="true" focusable="false"></svg>
        ${L.branches.map((b, i) => vf.html`<p class="layer__branch" data-c="${i + 1}">${vf.t('branch.' + L.key + '.' + b)}</p>${nodes.filter((n) => n.branch === i && n.kind !== 'x').map((n) => nodeButton(n, s, next))}`)}
        ${nodes.filter((n) => n.kind === 'x').map((n) => nodeButton(n, s, next))}
      </div>
    </section>`;
}

/** Draw a curve from each same-layer prerequisite down to the node. A boss gets straight drops. */
function drawEdges(inst) {
  const s = inst.state;
  LAYERS.forEach((L) => {
    const grid = inst.refs['grid' + L.n];
    // The kept svg is swapped in after the refs are read, so look it up by its keep key in the grid.
    const svg = grid ? vf.$('[data-vf-keep="edges' + L.n + '"]', grid) : null;
    if (!grid || !svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (getComputedStyle(svg).display === 'none') return;
    const box = grid.getBoundingClientRect();
    NODES.filter((n) => n.layer === L.n).forEach((n) => {
      const to = inst.ids['node-' + n.id];
      n.reqs.forEach((q) => {
        const from = inst.ids['node-' + q];
        if (!from || !to) return; // a prerequisite in another layer: named in the layer head instead
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - box.left;
        const y1 = a.bottom - box.top;
        const x2 = n.kind === 'x' ? x1 : b.left + b.width / 2 - box.left;
        const y2 = b.top - box.top;
        const dy = Math.max(10, (y2 - y1) / 2);
        const path = document.createElementNS(SVG, 'path');
        path.setAttribute('d', 'M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + (y1 + dy) + ' ' + x2 + ' ' + (y2 - dy) + ' ' + x2 + ' ' + y2);
        const lit = s.done.indexOf(q) >= 0 && s.done.indexOf(n.id) >= 0;
        path.setAttribute('data-state', lit ? 'done' : 'todo');
        path.setAttribute('data-dim', String(!onPath(n, s.path) || !onPath(nodeById(q), s.path)));
        svg.appendChild(path);
      });
    });
  });
}

export function treeView(router) {
  let off = null;
  let resize = null;
  // Draw at once: the DOM is already updated here, and requestAnimationFrame does not run in background tabs.
  const redraw = (inst) => drawEdges(inst);
  const st = progress.get();
  return vf.vfunc({
    tag: 'div',
    opts: { className: 'tree' }, // opts are DOM properties; aria-label is set in onUpdate
    state: { done: st.done, path: st.path, sel: st.sel },
    render: (s) => {
      const next = nextNode(s.done, s.path);
      return vf.html`
        <div class="tree__root"><strong class="tree__rootname">vfunc</strong><span class="tree__rootcon">${vf.t('tree.rootCon')}</span></div>
        ${LAYERS.map((L) => layerSection(L, s, next))}
        <p class="tree__legend">
          <span class="tree__key" data-kind="c"><i class="node__kind" aria-hidden="true"></i>${vf.t('tree.legendConcept')}</span>
          <span class="tree__key" data-kind="p"><i class="node__kind" aria-hidden="true"></i>${vf.t('tree.legendPractice')}</span>
          <span class="tree__key" data-kind="a"><i class="node__kind" aria-hidden="true"></i>${vf.t('tree.legendAi')}</span>
          <span class="tree__key" data-kind="x"><i class="node__kind" aria-hidden="true"></i>${vf.t('tree.legendBoss')}</span>
          <span class="tree__key">${vf.t('tree.legendState')}</span>
        </p>`;
    },
    delegates: [
      { selector: '[data-action="open"]', eventType: 'click',
        onEvent: (e) => {
          const id = e.target.getAttribute('data-id');
          select(id, true);
          router.go('/n/' + id);
        } }
    ],
    onMount: (inst) => {
      off = progress.subscribe((x) => inst.setState({ done: x.done, path: x.path, sel: x.sel }));
      resize = new ResizeObserver(() => redraw(inst));
      resize.observe(inst.$node);
      inst.$node.setAttribute('aria-label', vf.t('tree.label'));
      redraw(inst);
    },
    onUpdate: (inst) => {
      inst.$node.setAttribute('aria-label', vf.t('tree.label'));
      redraw(inst);
    },
    onDestroy: () => {
      if (off) off();
      if (resize) resize.disconnect();
    }
  });
}
