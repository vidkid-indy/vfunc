// SPDX-License-Identifier: Apache-2.0
// The progress line in the intro: nodes done and the vfunc marks earned by beating layer bosses.
import vf from '../vf.js';
import { NODES, LAYERS } from '../data/tree.js';
import { progress } from '../store.js';

export function overall() {
  let off = null;
  return vf.attach('#overall', {
    state: { done: progress.get('done') },
    render: (s) => {
      const marks = LAYERS.filter((L) => s.done.indexOf('l' + L.n + '-boss') >= 0);
      return vf.html`
        ${vf.vsProgress({ value: s.done.length, max: NODES.length, label: vf.t('intro.done', { done: s.done.length, total: NODES.length }) })}
        <p class="overall__marks"><span class="overall__label">${vf.t('intro.marks')}</span>
          ${marks.length ? marks.map((L) => vf.vsMark(L.key)) : vf.html`<span class="overall__none">${vf.t('intro.noMarks')}</span>`}</p>`;
    },
    onMount: (inst) => { off = progress.subscribe((st) => inst.setState({ done: st.done })); },
    onDestroy: () => { if (off) off(); }
  });
}
