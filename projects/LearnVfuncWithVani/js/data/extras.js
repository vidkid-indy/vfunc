// SPDX-License-Identifier: Apache-2.0
// Written-out content for the sample nodes: code with the changed lines marked, the quiz answer,
// the bug hunt. Each line is [mark, text]: '+' added, '-' removed, ' ' unchanged.
// The explanations, questions and choices live in locales/<lang>.json under ex.<id>.
// The rest of the first-timer path is in lessons.js.
import { LESSONS, REVIEW } from './lessons.js';

const reuse = (hello, clicks, second) => [
  ['-', 'const demo = vf.vfunc({'],
  ['+', 'const greeter = (name) => vf.vfunc({'],
  ['-', "  state: { name: 'vfunc', count: 0 },"],
  ['+', '  state: { name: name, count: 0 },'],
  [' ', '  render: (s) => vf.html`'],
  ['-', '    <input id="demo-name" value="${s.name}" data-action="name">'],
  ['+', '    <input name="name" value="${s.name}" data-action="name">'],
  [' ', '    <p>' + hello + ' <strong>${s.name}</strong>!</p>'],
  [' ', '    <button type="button" data-action="add">+1</button> ${s.count} ' + clicks + '`,'],
  [' ', '  delegates: [ /* ... */ ]'],
  [' ', '});'],
  ['+', "greeter('vfunc').mount('#demo1');"],
  ['+', "greeter('" + second + "').mount('#demo2');"]
];

const control = (second) => [
  [' ', "const greeter1 = greeter('vfunc');"],
  [' ', "const greeter2 = greeter('" + second + "');"],
  [' ', 'vf.vfunc({'],
  [' ', "  state: { layout: 'column' },"],
  [' ', '  render: (s) => vf.html`'],
  [' ', '    <div class="greeters" data-layout="${s.layout}">'],
  ['+', '      <div id="slot1"></div>'],
  ['+', '      <div id="slot2"></div>'],
  [' ', '    </div>`,'],
  ['+', '  childs: ['],
  ['+', "    { targetId: 'slot1', component: greeter1 },"],
  ['+', "    { targetId: 'slot2', component: greeter2 }"],
  ['+', '  ],'],
  [' ', '  delegates: [ /* radio buttons change layout */ ]'],
  [' ', "}).mount('#demo');"]
];

const html = (name, hello, clicks) => [
  [' ', '<label>' + name + ' <input value="vfunc"></label>'],
  [' ', '<p>' + hello + ' <strong>vfunc</strong>!</p>'],
  [' ', '<button type="button">+1</button> 0 ' + clicks]
];

export const EXTRAS = {
  ...LESSONS,
  'l1-html': {
    code: { ko: html('이름', '안녕하세요,', '번 눌렀습니다'), en: html('Name', 'Hello,', 'clicks') },
    quiz: 1
  },
  'l1-reuse': {
    demo: true,
    code: { ko: reuse('안녕하세요,', '번 눌렀습니다', '바니'), en: reuse('Hello,', 'clicks', 'vani') },
    quiz: 1
  },
  'l1-control': {
    code: { ko: control('바니'), en: control('vani') },
    quiz: 1
  },
  'l1-ai-review': Object.assign({ checks: 5 }, REVIEW),
  'l1-ai-spot': {
    // The code an AI might write without the rule files. Lines with a key are the four bugs.
    bugs: [
      // A range address with no integrity (unpkg here, so build/versions.test.js, which checks every
      // npm/vfunc@ address in the repository, does not take this deliberate mistake for an example to fix).
      ['<script src="https://unpkg.com/vfunc@1/dist/vfunc.min.js"></script>', 'b0'],
      ['<script src="app.js"></script>', ''],
      ['// app.js', ''],
      ['const list = vf.vfunc({', ''],
      ['  state: { items: [] },', ''],
      ["  render: (s) => `<ul>${s.items.map((t) => `<li>${t}</li>`).join('')}</ul>", 'b5'],
      ['    <button class="btn-add" onclick="add()">+</button>`,', 'b6'],
      ["  delegates: [{ selector: '.btn-add', eventType: 'click',", 'b7'], // design-check-ignore: the wrong line this node teaches
      ["    onEvent: (e) => { e.sender.items = e.sender.items.concat('new'); } }]", ''],
      ['});', ''],
      ["list.mount('#app');", '']
    ]
  }
};

export const extrasOf = (id) => EXTRAS[id] || null;
