// SPDX-License-Identifier: Apache-2.0
// The node card: see, touch, ask, judge. Beside the tree on wide screens, a bottom sheet on phones.
import vf from '../vf.js';
import { LAYERS, nodeById, reqsOf } from '../data/tree.js';
import { extrasOf } from '../data/extras.js';
import { progress, select, toggleDone, closeSheet } from '../store.js';
import { notify, copyText } from '../ui.js';
import { greeter } from './greeter.js';
import { coreRange, classRange } from '../versions.js';

const nt = (id, key, params) => vf.t('node.' + id + '.' + key, params);
const xt = (id, key, params) => vf.t('ex.' + id + '.' + key, params);

function askText(n) {
  const core = coreRange();
  return vf.t('card.askTpl', {
    lib: n.layer === 3 ? vf.t('card.lib3', { core: core, cls: classRange() }) : vf.t('card.lib1', { core: core }),
    kit: vf.t('card.kit' + n.layer),
    mission: nt(n.id, 'm')
  });
}

function tutorText(n) {
  return vf.t('card.tutorTpl', { title: nt(n.id, 't'), concept: nt(n.id, 'c'), mission: nt(n.id, 'm') });
}

function seeStep(n, ex) {
  if (ex.bugs) return vf.html`<p>${xt(n.id, 'intro')}</p>`;
  if (ex.demo) {
    return vf.html`<div class="card__demo" data-vf-keep="demo"><div class="card__greeter" data-ref="demo1"></div><div class="card__greeter" data-ref="demo2"></div></div>
      <p class="card__note">${vf.t('card.demoNote')}</p>`;
  }
  const lang = vf.i18n.locale() === 'ko' ? 'ko' : 'en';
  return vf.html`<p>${vf.t('card.source', { s: nt(n.id, 's') })}</p>
    ${ex.link ? vf.html`<p><a class="card__link" href="../../${lang}/${ex.link}.html" data-ref="lesson-link">${vf.t('card.openTutorial')}</a></p>` : ''}
    ${ex.code ? '' : vf.html`<p class="card__note">${vf.t('card.pending')}</p>`}`;
}

function codeStep(ex, lang) {
  if (!ex.code) return '';
  const lines = ex.code[lang] || ex.code.en;
  return vf.html`<section class="card__step"><h3 class="card__h">${vf.t(ex.label || 'card.code')}</h3>
    <pre class="card__code"><code>${lines.map((l) => vf.html`<span class="card__line" data-diff="${l[0] === '+' ? 'add' : l[0] === '-' ? 'del' : 'same'}">${(l[0] === ' ' ? '  ' : l[0] + ' ') + l[1]}</span>`)}</code></pre></section>`;
}

function touchStep(n, ex, s) {
  if (!ex.bugs) return vf.html`<section class="card__step"><h3 class="card__h">${vf.t('card.touch')}</h3><p>${nt(n.id, 'm')}</p></section>`;
  const bugCount = ex.bugs.filter((b) => b[1]).length;
  const hit = ex.bugs.filter((b, i) => b[1] && s.picks.indexOf(i) >= 0).length;
  const wrong = ex.bugs.filter((b, i) => !b[1] && s.picks.indexOf(i) >= 0).length;
  const grade = (b, i) => {
    if (!s.graded) return 'none';
    const picked = s.picks.indexOf(i) >= 0;
    if (b[1]) return picked ? 'hit' : 'miss';
    return picked ? 'wrong' : 'none';
  };
  return vf.html`<section class="card__step"><h3 class="card__h">${vf.t('card.pick')}</h3>
    <div class="card__bugs">${ex.bugs.map((b, i) => vf.html`<button type="button" class="card__bug" id="bug-${i}" data-action="pick" data-i="${i}" aria-pressed="${s.picks.indexOf(i) >= 0}" data-grade="${grade(b, i)}"><span class="card__bugno">${i + 1}</span>${b[0]}</button>`)}</div>
    ${vf.vsButton({ label: vf.t('card.grade'), action: 'grade', id: 'card-grade' })}
    ${s.graded ? vf.html`<div class="card__result" role="status">
      <p><strong>${vf.t('card.graded', { hit: hit, total: bugCount })}</strong>${wrong ? ' ' + vf.t('card.gradedWrong', { wrong: wrong }) : ''}</p>
      <ul class="card__list">${ex.bugs.map((b, i) => (b[1] ? vf.html`<li>${vf.t('card.line', { n: i + 1 })}: ${xt(n.id, b[1])}</li>` : ''))}</ul>
    </div>` : ''}
  </section>`;
}

function askStep(n, ex) {
  const checks = ex.checks ? Array.from({ length: ex.checks }, (v, i) => xt(n.id, 'k' + i)) : [0, 1, 2].map((i) => vf.t('card.check' + i));
  return vf.html`<section class="card__step"><h3 class="card__h">${vf.t('card.ask')}</h3>
    <p class="card__ask" data-ref="ask">${askText(n)}</p>
    ${vf.vsButton({ label: vf.t('card.copyAsk'), action: 'copyask', size: 'sm', id: 'card-copyask' })}
    <p class="card__sub">${vf.t('card.checks')}</p>
    <ul class="card__list">${checks.map((c) => vf.html`<li>${c}</li>`)}</ul></section>`;
}

function judgeStep(n, ex, s) {
  if (ex.quiz === undefined) return vf.html`<section class="card__step"><h3 class="card__h">${vf.t('card.judge')}</h3><p class="card__note">${vf.t('card.quizTodo')}</p></section>`;
  const right = s.answer === ex.quiz;
  return vf.html`<section class="card__step"><h3 class="card__h">${vf.t('card.judge')}</h3>
    <fieldset class="card__quiz"><legend class="card__q">${xt(n.id, 'q')}</legend>
      ${[0, 1, 2].map((i) => vf.html`<label class="card__opt"><input type="radio" name="quiz" id="quiz-${i}" value="${i}" data-action="answer" ${s.answer === i ? 'checked' : ''}><span>${xt(n.id, 'o' + i)}</span></label>`)}
    </fieldset>
    ${s.answer === null ? '' : vf.html`<p class="card__feedback" data-state="${right ? 'right' : 'wrong'}" role="status">${vf.t(right ? 'card.correct' : 'card.wrong', { why: xt(n.id, 'w' + s.answer) })}</p>`}
  </section>`;
}

function bossBlock(n, L, done) {
  if (n.kind !== 'x') return '';
  return vf.html`<div class="card__reward" data-state="${done ? 'done' : 'todo'}">
    ${done ? vf.html`<img class="card__cheer" src="assets/vani/vani-cheer.svg" alt="${vf.t('card.cheer')}">` : ''}
    <p><span class="card__sub">${vf.t('card.reward')}</span> ${vf.vsMark(L.key)}</p>
    <p>${done ? vf.t('card.bossDone', { mark: 'vfunc ' + L.key }) : vf.t('card.bossTodo')}</p>
  </div>`;
}

export function nodeCard(router) {
  let off = null;
  let demos = [];
  let demoHost = null;
  let demoLang = '';
  let lastSheet = false;

  // The two live greeters of the "Reuse a vfunc" node sit in a data-vf-keep slot, so other redraws keep them.
  const syncDemo = (inst) => {
    // The kept slot is swapped in after the refs are read, so look it up in the live DOM.
    const slot1 = vf.$('[data-ref="demo1"]', inst.$node);
    const slot2 = vf.$('[data-ref="demo2"]', inst.$node);
    const lang = vf.i18n.locale();
    if (slot1 && slot1 === demoHost && lang === demoLang) return;
    demos.forEach((d) => d.destroy());
    demos = [];
    demoHost = null;
    if (!slot1) return;
    demos = [greeter('vfunc'), greeter(lang === 'ko' ? '바니' : 'vani')];
    demos[0].mount(slot1);
    demos[1].mount(slot2);
    demoHost = slot1;
    demoLang = lang;
  };

  const st = progress.get();
  return vf.vfunc({
    tag: 'aside',
    opts: { className: 'card' }, // opts are DOM properties; aria attributes are set in onMount
    state: { sel: st.sel, done: st.done, sheet: st.sheet, answer: null, picks: [], graded: false },
    render: (s) => {
      const n = nodeById(s.sel);
      const L = LAYERS[n.layer - 1];
      const ex = extrasOf(n.id) || {};
      const lang = vf.i18n.locale() === 'ko' ? 'ko' : 'en';
      const done = s.done.indexOf(n.id) >= 0;
      const reqs = reqsOf(n);
      return vf.html`
        <div class="card__top"><span class="card__where">L${n.layer} · ${vf.t('branch.' + L.key + '.' + L.branches[n.branch])} · ${vf.t('kind.' + n.kind)}</span>
          <span class="card__min">${vf.t('card.minutes', { n: n.minutes })}</span></div>
        <h2 class="card__title" id="card-title" tabindex="-1">${nt(n.id, 't')}</h2>
        ${n.since ? vf.html`<p class="card__since">${vf.t('card.since', { version: n.since })}</p>` : ''}
        <p class="card__concept">${nt(n.id, 'c')}</p>
        ${extrasOf(n.id) ? vf.html`<p class="card__why">${xt(n.id, 'why')}</p>` : ''}
        ${reqs.length ? vf.html`<div class="card__reqs"><span class="card__sub">${vf.t('card.pre')}</span>${reqs.map((q) => vf.html`<button type="button" class="card__req" id="req-${q}" data-action="open" data-id="${q}">${nt(q, 't')}</button>`)}</div>` : ''}
        ${bossBlock(n, L, done)}
        <section class="card__step"><h3 class="card__h">${vf.t('card.see')}</h3>${seeStep(n, ex)}</section>
        ${codeStep(ex, lang)}
        ${touchStep(n, ex, s)}
        ${askStep(n, ex)}
        ${judgeStep(n, ex, s)}
        <div class="card__acts">
          ${vf.vsButton({ label: vf.t(done ? 'card.unmark' : 'card.markDone'), variant: 'primary', action: 'done', id: 'card-done' })}
          ${vf.vsButton({ label: vf.t('card.tutor'), action: 'tutor', id: 'card-tutor' })}
          ${vf.vsButton({ label: vf.t('card.close'), action: 'close', variant: 'ghost', id: 'card-close', className: 'card__close' })}
        </div>`;
    },
    delegates: [
      { selector: '[data-action="open"]', eventType: 'click',
        onEvent: (e) => { const id = e.target.getAttribute('data-id'); select(id); router.go('/n/' + id); } },
      { selector: '[data-action="done"]', eventType: 'click',
        onEvent: (e) => {
          const n = nodeById(e.sender.sel);
          const wasDone = e.sender.done.indexOf(n.id) >= 0;
          toggleDone(n.id);
          if (wasDone) return;
          if (n.kind === 'x') notify(vf.t('toast.mark', { mark: 'vfunc ' + LAYERS[n.layer - 1].key }), 'success');
          else notify(vf.t('toast.done', { title: nt(n.id, 't') }), 'success');
        } },
      { selector: '[data-action="copyask"]', eventType: 'click', onEvent: (e) => copyText(askText(nodeById(e.sender.sel))) },
      { selector: '[data-action="tutor"]', eventType: 'click', onEvent: (e) => copyText(tutorText(nodeById(e.sender.sel))) },
      { selector: '[data-action="close"]', eventType: 'click', onEvent: () => closeSheet() },
      { selector: '[data-action="answer"]', eventType: 'change', onEvent: (e) => e.sender.setState({ answer: Number(e.target.value) }) },
      { selector: '[data-action="pick"]', eventType: 'click',
        onEvent: (e) => {
          const i = Number(e.target.getAttribute('data-i'));
          const picks = e.sender.picks;
          e.sender.setState({ picks: picks.indexOf(i) >= 0 ? picks.filter((p) => p !== i) : picks.concat(i), graded: false });
        } },
      { selector: '[data-action="grade"]', eventType: 'click', onEvent: (e) => e.sender.setState({ graded: true }) }
    ],
    onMount: (inst) => {
      inst.$node.setAttribute('aria-labelledby', 'card-title');
      inst.$node.setAttribute('data-sheet', 'closed');
      off = progress.subscribe((x) => {
        const patch = { done: x.done, sheet: x.sheet };
        if (x.sel !== inst.state.sel) Object.assign(patch, { sel: x.sel, answer: null, picks: [], graded: false });
        inst.setState(patch);
      });
      syncDemo(inst);
    },
    onUpdate: (inst) => {
      inst.$node.setAttribute('data-sheet', inst.state.sheet ? 'open' : 'closed');
      inst.$node.setAttribute('data-layer', String(nodeById(inst.state.sel).layer));
      syncDemo(inst);
      // On a phone the card opens as a sheet: move focus into it so keyboard and screen reader follow.
      if (inst.state.sheet && !lastSheet && inst.ids['card-title']) inst.ids['card-title'].focus();
      lastSheet = inst.state.sheet;
    },
    onDestroy: () => {
      if (off) off();
      demos.forEach((d) => d.destroy());
    }
  });
}
