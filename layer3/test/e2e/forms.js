// SPDX-License-Identifier: Apache-2.0
// The page for layer3/test/e2e/forms.e2e.js: a side tab, a tab frame form and a master-detail form,
// the last two written with the class keyword (a class extends the constructor function VClass).

(function () {
  var log = document.getElementById('log');
  function say(text) { log.textContent = text; }
  function p(text) { var el = document.createElement('p'); el.textContent = text; return el; }

  var side = new vf.VSideTab({ label: 'Sections', tabs: [
    { id: 'one', label: 'One' }, { id: 'two', label: 'Two' }, { id: 'three', label: 'Three', disabled: true }
  ] });
  side.add(p('first panel'), 'one');
  side.add(p('second panel'), 'two');
  side.onSelect = function (id) { say('side ' + id); };

  class Frame extends vf.VTabFrameForm {
    makeControls() {
      this.add(p('profile body'), 'profile');
      this.add(p('security body'), 'security');
    }
    onTabSelect(id) { say('frame ' + id); }
  }
  var frame = new Frame({ title: 'User', tabs: [{ id: 'profile', label: 'Profile' }, { id: 'security', label: 'Security' }] });

  class Multi extends vf.VMultiBodyForm {
    getSearchFields() {
      var input = document.createElement('input');
      input.id = 'query';
      input.setAttribute('aria-label', 'Query');
      return input;
    }
    getBodyLayout() { return p('master list'); }
    getBody2Layout() { return p('detail view'); }
    refreshControls() { say('load'); }
    onSearch() { say('search'); }
  }
  var multi = new Multi({ title: 'Customers', split: 'horizontal' });

  // A dashboard of charts: each chart measures itself when its box changes size (the columns change).
  class Dash extends vf.VDashboardForm {
    getWidgets() {
      return [1, 2, 3].map(function (i) {
        return { title: 'Chart ' + i, body: new vf.VChart({ type: 'bar', label: 'Chart ' + i, data: { labels: ['a', 'b'], series: [{ name: 's', data: [1, 2] }] } }) };
      });
    }
  }
  var dash = new Dash({ columns: 3 });

  side.mount('#side');
  frame.mount('#frame');
  multi.mount('#multi');
  dash.mount('#dash');
  window.demo = { side: side, frame: frame, multi: multi, dash: dash };
})();
