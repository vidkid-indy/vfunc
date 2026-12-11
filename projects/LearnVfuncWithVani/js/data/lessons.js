// SPDX-License-Identifier: Apache-2.0
// The lessons of the first-timer path. A code line starts with two characters: "+ " added since the
// node before, "- " removed, "  " unchanged. `run` is the HTML the code needs: the test runs every
// lesson that has it (the lines without "- ") with the repository's vfunc, so the code shown works.
// `quiz` is the index of the right choice; the texts are in locales/<lang>.json under ex.<id>.

const lines = (list) => list.map((l) => [l[0], l.slice(2)]);
const both = (build) => ({
  ko: lines(build({
    hello: '안녕하세요,', vani: '바니', bold: '<b>굵게</b>', add: '추가', item: '새 항목', milk: '우유', bread: '빵'
  })),
  en: lines(build({
    hello: 'Hello,', vani: 'vani', bold: '<b>bold</b>', add: 'Add', item: 'new item', milk: 'milk', bread: 'bread'
  }))
});

export const LESSONS = {
  'l1-mount': {
    run: '<div id="app"></div>',
    code: both((t) => [
      '  // index.html: <div id="app"></div>',
      '+ const hello = vf.vfunc({',
      "+   state: { name: 'vfunc' },",
      '+   render: (s) => vf.html`<p>' + t.hello + ' <strong>${s.name}</strong>!</p>`',
      '+ });',
      "+ hello.mount('#app');"
    ]),
    quiz: 2
  },
  'l1-state': {
    run: '<div id="app"></div>',
    code: both((t) => [
      '  const hello = vf.vfunc({',
      "    state: { name: 'vfunc' },",
      '    render: (s) => vf.html`<p>' + t.hello + ' <strong>${s.name}</strong>!</p>`',
      '  });',
      "  hello.mount('#app');",
      "+ hello.name = '" + t.vani + "';",
      "+ hello.setState({ name: '" + t.vani + "' });"
    ]),
    quiz: 0
  },
  'l1-events': {
    run: '<div id="app"></div>',
    code: both(() => [
      '  const counter = vf.vfunc({',
      '    state: { count: 0 },',
      '-   render: (s) => vf.html`<p>${s.count}</p>`',
      '+   render: (s) => vf.html`<p>${s.count}</p>',
      '+     <button type="button" data-action="add">+1</button>`,',
      "+   delegates: [{ selector: '[data-action=\"add\"]', eventType: 'click',",
      '+                 onEvent: (e) => { e.sender.count++; } }]',
      '  });',
      "  counter.mount('#app');"
    ]),
    quiz: 1
  },
  'l1-safe': {
    run: '<div id="app"></div>',
    code: both((t) => [
      '  const hello = vf.vfunc({',
      "    state: { name: '" + t.bold + "' },",
      '-   render: (s) => `<p>${s.name}</p>`',
      '+   render: (s) => vf.html`<p>${s.name}</p>`',
      '  });',
      "  hello.mount('#app');"
    ]),
    quiz: 2
  },
  'l1-two': {
    run: '<div id="list"></div><div id="button"></div>',
    code: both((t) => [
      '  const list = vf.vfunc({',
      '    state: { items: [] },',
      '    render: (s) => vf.html`<ul>${s.items.map((x) => vf.html`<li>${x}</li>`)}</ul>`,',
      '+   methods: { add(text) { this.items = this.items.concat(text); } }',
      '  });',
      '+ const button = vf.vfunc({',
      '+   render: () => vf.html`<button type="button" data-action="send">' + t.add + '</button>`,',
      "+   delegates: [{ selector: '[data-action=\"send\"]', eventType: 'click',",
      "+                 onEvent: () => list.add('" + t.item + "') }]",
      '+ });',
      "  list.mount('#list');",
      "+ button.mount('#button');"
    ]),
    quiz: 0
  },
  'l1-module': {
    // Two files: the test serves greeter.js and app.js as ES modules.
    run: '<div id="demo1"></div><div id="demo2"></div>',
    modules: true,
    code: both((t) => [
      '  // greeter.js',
      "+ import vf from './lib/vfunc.esm.min.js';",
      '+ export function greeter(name) {',
      '    return vf.vfunc({',
      '      state: { name: name },',
      '      render: (s) => vf.html`<p>' + t.hello + ' ${s.name}!</p>`',
      '    });',
      '+ }',
      '  // app.js',
      "+ import { greeter } from './greeter.js';",
      "  greeter('vfunc').mount('#demo1');",
      "  greeter('" + t.vani + "').mount('#demo2');"
    ]),
    quiz: 1
  },
  'l1-list': {
    run: '<div id="app"></div>',
    code: both((t) => [
      '  const todo = vf.vfunc({',
      "    state: { items: [{ id: 1, text: '" + t.milk + "', done: false },",
      "                     { id: 2, text: '" + t.bread + "', done: false }] },",
      '    render: (s) => vf.html`<ul>${s.items.map((it) => vf.html`',
      '+     <li data-id="${it.id}"><label>',
      "+       <input type=\"checkbox\" data-action=\"toggle\" ${it.done ? 'checked' : ''}>",
      '+       ${it.text}</label></li>`)}</ul>`,',
      "+   delegates: [{ selector: '[data-action=\"toggle\"]', eventType: 'change',",
      '+     onEvent: (e) => {',
      "+       const id = Number(e.target.closest('[data-id]').dataset.id);",
      '+       e.sender.items = e.sender.items.map((it) =>',
      '+         it.id === id ? { ...it, done: !it.done } : it);',
      '+     } }]',
      '  });',
      "  todo.mount('#app');"
    ]),
    quiz: 2
  },
  'l1-refs': {
    run: '<div id="app"></div>',
    code: both((t) => [
      '  const todo = vf.vfunc({',
      '    state: { items: [] },',
      '    render: (s) => vf.html`<form data-action="add">',
      '+       <input name="text" data-ref="input"><button>' + t.add + '</button></form>',
      '      <ul>${s.items.map((x) => vf.html`<li>${x}</li>`)}</ul>`,',
      '+   methods: {',
      '+     add() {',
      '+       const text = this.refs.input.value;',
      "+       this.refs.input.value = '';",
      '+       this.items = this.items.concat(text);',
      '+     }',
      '+   },',
      "    delegates: [{ selector: '[data-action=\"add\"]', eventType: 'submit',",
      '      onEvent: (e) => { e.event.preventDefault(); e.sender.add(); } }]',
      '  });',
      "  todo.mount('#app');"
    ]),
    quiz: 1
  },
  'l1-life': {
    run: '<div id="app"></div>',
    code: both(() => [
      '  const memo = vf.vfunc({',
      "    state: { text: '' },",
      '    render: (s) => vf.html`<input name="memo" value="${s.text}" data-action="type">`,',
      "    delegates: [{ selector: '[data-action=\"type\"]', eventType: 'input',",
      '      onEvent: (e) => { e.sender.text = e.target.value; } }],',
      "+   onMount: (inst) => { inst.text = localStorage.getItem('memo') || ''; },",
      "+   onUpdate: (inst) => { localStorage.setItem('memo', inst.text); }",
      '  });',
      "  memo.mount('#app');"
    ]),
    quiz: 0
  },
  'l1-ai-rules': {
    label: 'card.files',
    code: {
      ko: lines(['  my-app/', '    index.html', '    app.js', '+   AGENTS.md     (사이트의 ai/ko/AGENTS.template.md)', '+   llms.txt      (사이트의 llms.ko.txt)']),
      en: lines(['  my-app/', '    index.html', '    app.js', '+   AGENTS.md     (the site\'s ai/en/AGENTS.template.md)', '+   llms.txt      (the site\'s llms.txt)'])
    },
    quiz: 1
  },
  'l1-ai-ask': {
    label: 'card.request',
    code: {
      ko: lines([
        '- 할 일 앱 만들어 줘.',
        '+ vfunc로 빌드 없이 할 일 화면을 만들어 줘.',
        '+ 화면: 입력창과 추가 버튼, 목록, 항목마다 완료 체크와 삭제.',
        '+ 데이터: { id, text, done } 배열. localStorage에 저장.',
        '+ 제약: index.html과 app.js를 나누고 인라인 script는 쓰지 마.',
        '+ 첨부한 AGENTS.md와 llms.txt를 따라 줘.'
      ]),
      en: lines([
        '- Make me a to-do app.',
        '+ Make a to-do screen with vfunc and no build step.',
        '+ Screen: an input with an Add button, a list, a done box and a delete button per item.',
        '+ Data: an array of { id, text, done }, saved to localStorage.',
        '+ Limits: keep index.html and app.js separate, no inline script.',
        '+ Follow the attached AGENTS.md and llms.txt.'
      ])
    },
    quiz: 2
  },
  'l1-boss': {
    label: 'card.steps',
    link: 'tutorial',
    code: {
      ko: lines(['  1. 첫 화면: state와 render', '  2. 할 일 추가: 폼과 delegates', '  3. 완료와 삭제: 행마다 data-id', '  4. 저장: onUpdate와 localStorage', '  5. 컴포넌트: vsButton, vfToast, vfConfirm', '+ 6. 인터넷에 올리기: min 파일과 integrity']),
      en: lines(['  1. First screen: state and render', '  2. Add to-dos: a form and delegates', '  3. Done and delete: data-id on each row', '  4. Save: onUpdate and localStorage', '  5. Components: vsButton, vfToast, vfConfirm', '+ 6. Put it online: min files with integrity'])
    },
    quiz: 0
  }
};

/** The AI review node already has its checklist; it gets code to judge and a question. */
export const REVIEW = {
  label: 'card.judgeCode',
  code: both(() => [
    "-   render: (s) => `<button onclick=\"add()\">${s.label}</button>`",
    '+   render: (s) => vf.html`<button type="button" data-action="add">${s.label}</button>`'
  ]),
  quiz: 1
};
