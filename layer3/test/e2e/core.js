// SPDX-License-Identifier: Apache-2.0
// The page for layer3/test/e2e/core.e2e.js: a toolbar (VHBox with controls), a splitter with
// two frames, and a container that loads a form. window.demo gives the test its instances.

(function () {
  var log = document.getElementById('log');
  function say(text) { log.textContent = text; }

  var toolbar = new vf.VHBox({ gap: 'sm', align: 'center' });
  var save = new vf.VButton({ label: 'Save', variant: 'primary' });
  var rating = new vf.VRating({ value: 2, label: 'Quality' });
  save.on('click', function () { say('click'); });
  rating.on('change', function (e) { say('rating ' + e.data.value); });
  toolbar.add(save);
  toolbar.add(rating);

  var left = new vf.VFrame({ title: 'Left' });
  var right = new vf.VFrame({ title: 'Right' });
  var split = new vf.VSplitter({ label: 'Resize panes' });
  split.add(left, 'first');
  split.add(right, 'second');

  var stage = new vf.VVBox({ fill: true });
  stage.add(toolbar);
  stage.add(split);

  var container = new vf.VContainer();
  var Form = vf.VClass.extend({
    template: function (s) { return vf.html`<p id="form-text">${s.text}</p>`; }
  }, { meta: { name: 'VPageForm' } });

  var root = document.getElementById('app');
  var holder = document.createElement('div');
  holder.id = 'stage';
  root.appendChild(holder);
  var holder2 = document.createElement('div');
  holder2.id = 'container';
  root.appendChild(holder2);
  stage.mount(holder);
  container.mount(holder2).then(function () { return container.load(Form, { text: 'form one' }); });

  window.demo = { toolbar: toolbar, save: save, rating: rating, split: split, stage: stage, container: container, Form: Form };
})();
