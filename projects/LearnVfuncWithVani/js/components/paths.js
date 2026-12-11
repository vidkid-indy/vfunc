// SPDX-License-Identifier: Apache-2.0
// The path picker: published slot #paths, drawn from the shared progress store.
import vf from '../vf.js';
import { PATHS, pathNodes, minutesOf, nextNode } from '../data/tree.js';
import { progress, setPath, resetProgress } from '../store.js';
import { ask, notify } from '../ui.js';

export function pathBar() {
  let off = null;
  return vf.attach('#paths', {
    state: { path: progress.get('path'), done: progress.get('done') },
    render: (s) => {
      const nodes = pathNodes(s.path);
      const left = nodes.filter((n) => s.done.indexOf(n.id) < 0);
      const next = nextNode(s.done, s.path);
      const summary = vf.t('paths.summary', {
        path: vf.t('path.' + s.path), total: nodes.length, done: nodes.length - left.length, left: minutesOf(left)
      });
      return vf.html`
        <h2 class="paths__label" id="paths-label">${vf.t('paths.label')}</h2>
        <div class="paths__chips" role="group" aria-labelledby="paths-label">
          ${PATHS.map((p) => vf.html`<button type="button" class="paths__chip" id="path-${p}" data-action="path" data-path="${p}" aria-pressed="${p === s.path}">${vf.t('path.' + p)}<span class="paths__count">${vf.t('paths.count', { count: pathNodes(p).length })}</span></button>`)}
        </div>
        <div class="paths__foot">
          <p class="paths__summary">${summary}. ${next ? vf.t('paths.next', { title: vf.t('node.' + next + '.t') }) : vf.t('paths.allDone')}</p>
          ${vf.vsButton({ label: vf.t('paths.reset'), action: 'reset', variant: 'ghost', size: 'sm', id: 'paths-reset' })}
        </div>`;
    },
    delegates: [
      { selector: '[data-action="path"]', eventType: 'click',
        onEvent: (e) => setPath(e.target.getAttribute('data-path')) },
      { selector: '[data-action="reset"]', eventType: 'click',
        onEvent: async () => {
          const ok = await ask({ title: vf.t('reset.title'), message: vf.t('reset.message'), confirmLabel: vf.t('reset.ok'), variant: 'danger' });
          if (!ok) return;
          resetProgress();
          notify(vf.t('reset.done'), 'info');
        } }
    ],
    onMount: (inst) => { off = progress.subscribe((st) => inst.setState({ path: st.path, done: st.done })); },
    onDestroy: () => { if (off) off(); }
  });
}
