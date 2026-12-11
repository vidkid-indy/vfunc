// SPDX-License-Identifier: Apache-2.0
// Shared state and the only functions that change it. Progress is kept in this browser only.
import vf from './vf.js';
import { NODES, PATHS, nodeById } from './data/tree.js';

const KEY = 'learn-vfunc-with-vani.v1';
const OLD_KEY = 'vani-skilltree.v1'; // the name before 0.1.0 (Vani Skill Tree): read once, so progress is kept

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return {};
    const done = Array.isArray(saved.done) ? saved.done.filter((id) => typeof id === 'string' && nodeById(id)) : [];
    const path = PATHS.indexOf(saved.path) >= 0 ? saved.path : 'f';
    return { done: done, path: path };
  } catch (e) {
    return {}; // storage blocked or broken JSON: start fresh
  }
}

/** done: finished node ids, path: the chosen path, sel: the open node, sheet: the card is open on a phone. */
export const progress = vf.store(Object.assign({ done: [], path: 'f', sel: NODES[0].id, sheet: false }, load()));

progress.subscribe((s) => {
  try { localStorage.setItem(KEY, JSON.stringify({ done: s.done, path: s.path })); } catch (e) { /* storage blocked */ }
});

export const isDone = (id) => progress.get('done').indexOf(id) >= 0;

export function toggleDone(id) {
  progress.set((s) => ({ done: s.done.indexOf(id) >= 0 ? s.done.filter((d) => d !== id) : s.done.concat(id) }));
}

export function setPath(path) {
  if (PATHS.indexOf(path) >= 0) progress.set({ path: path });
}

export function select(id, openSheet) {
  if (!nodeById(id)) return;
  progress.set(openSheet === undefined ? { sel: id } : { sel: id, sheet: !!openSheet });
}

export const closeSheet = () => progress.set({ sheet: false });
export const resetProgress = () => progress.set({ done: [] });
