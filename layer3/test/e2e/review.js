// SPDX-License-Identifier: Apache-2.0
// The page for layer3/test/e2e/review.e2e.js: an app whose root has NO height, a master-detail form,
// a form that is refused by its "server", a search form with a slow and a fast search.

(function () {
  // The place hooks give a DOM node, a VClass or a vfunc instance (not markup).
  function el(markup) { var d = document.createElement('div'); d.innerHTML = markup; return d.firstChild; }
  var searchLog = [];
  var calls = 0;

  class Split extends vf.VMultiBodyForm {
    getSearchFields() { return new vf.VInput({ label: 'Name', name: 'name' }); }
    getBodyLayout() { return el('<div id="master" style="block-size: 120px">master</div>'); }
    getBody2Layout() { return el('<div id="detail" style="block-size: 120px">detail</div>'); }
    getTitleLayout() { return el('<h2>Split</h2>'); }
    onInit() { return { split: 'horizontal' }; }
  }

  class Refused extends vf.VClass {
    makeControls() { return Promise.reject(Object.assign(new Error('Your roles may not do this.'), { status: 403 })); }
    template() { return vf.html`<h2>Half drawn</h2>`; }
  }

  var attempts = 0;
  class Flaky extends vf.VClass {
    makeControls() { attempts += 1; if (attempts < 2) return Promise.reject(Object.assign(new Error('x'), { status: 500 })); return undefined; }
    template() { return vf.html`<h2 id="flaky">Flaky page loaded</h2>`; }
  }

  class Search extends vf.VSearchBodyForm {
    getSearchFields() {
      var box = new vf.VHBox({ gap: 'sm', wrap: true });
      ['One', 'Two', 'Three', 'Four'].forEach(function (label) { box.add(new vf.VInput({ label: label, name: label.toLowerCase() })); });
      return box;
    }
    getTitleLayout() { return el('<h2>Search</h2>'); }
    onSearch() {
      calls += 1;
      var n = calls;
      searchLog.push('start ' + n);
      var wait = n === 1 ? 50 : 600; // the first search answers (long) before the second: the button must stay busy for the second
      return new Promise(function (resolve) { setTimeout(function () { searchLog.push('end ' + n); resolve(); }, wait); });
    }
  }

  // A long detail screen: sections one under the other, one of them fails at first (VSectionForm).
  var scoreTries = 0;
  var COLUMNS = ['name', 'company', 'from', 'to', 'role'].map(function (key) { return { key: key, label: key }; });
  class Sections extends vf.VSectionForm {
    getSections() {
      var rows = [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return { name: 'row ' + n, company: 'A long company name', from: '2020-01-01', to: '2021-01-01', role: 'developer' }; });
      return [
        { id: 'basic', title: 'Basic', body: el('<div style="block-size: 300px">basic</div>') },
        { id: 'career', title: 'Career', buttons: new vf.VButton({ label: 'Add' }), body: new vf.VTable({ columns: COLUMNS }),
          load: function () { return Promise.resolve(rows); }, show: function (table, data) { table.setProps({ data: data }); } },
        { id: 'score', title: 'Score', body: el('<div style="block-size: 300px">score</div>'),
          load: function () { scoreTries += 1; return scoreTries < 2 ? Promise.reject(new Error('down')) : Promise.resolve(); } },
        { id: 'memo', title: 'Memo', body: el('<div id="memo" style="block-size: 300px">memo</div>') }
      ];
    }
    onSectionError() {}
  }

  class Home extends vf.VClass {
    template() { return vf.html`<h2>Home</h2>`; }
  }

  var app = new vf.VApplication({
    title: 'Review app',
    menu: [
      { id: 'home', label: 'Home', route: '/' },
      { id: 'split', label: 'Split', route: '/split' },
      { id: 'refused', label: 'Refused', route: '/refused' },
      { id: 'flaky', label: 'Flaky', route: '/flaky' },
      { id: 'search', label: 'Search', route: '/search' },
      { id: 'sections', label: 'Sections', route: '/sections' }
    ],
    routes: { '/': Home, '/split': Split, '/refused': Refused, '/flaky': Flaky, '/search': Search, '/sections': Sections }
  });
  app.mount('#root');
  window.review = { app: app, searchLog: searchLog, Sections: Sections };
})();
