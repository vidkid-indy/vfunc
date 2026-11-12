// SPDX-License-Identifier: Apache-2.0
//
// An admin app on the layer 3 classes: the shell (VApplication) with a menu and routes, and one
// class per screen on the closest layout template. The data is in memory; a real app would read it
// from its server in refreshControls(). canEnter() only decides what the screen shows: the server
// must check who may see /admin (README).

(function () {
  var CUSTOMERS = [
    { id: 'c1', name: 'Ada Lovelace', email: 'ada@example.test', status: 'active', orders: 12 },
    { id: 'c2', name: 'Grace Hopper', email: 'grace@example.test', status: 'active', orders: 7 },
    { id: 'c3', name: 'Linus Torvalds', email: 'linus@example.test', status: 'paused', orders: 3 },
    { id: 'c4', name: 'Margaret Hamilton', email: 'margaret@example.test', status: 'active', orders: 21 },
    { id: 'c5', name: 'Dennis Ritchie', email: 'dennis@example.test', status: 'paused', orders: 5 }
  ];

  function delay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function text(content) {
    var p = document.createElement('p');
    p.className = 'admin-note';
    p.textContent = content;
    return p;
  }

  // --- Dashboard: cards in a grid ------------------------------------------------------------

  class Dashboard extends vf.VDashboardForm {
    onInit() { return { title: 'Dashboard', columns: 3 }; }
    makeControls() {
      var cards = [
        new vf.VStatCard({ label: 'Customers', value: CUSTOMERS.length }),
        new vf.VStatCard({ label: 'Open orders', value: 48, delta: 0.08, deltaLabel: 'vs last week' }),
        new vf.VStatCard({ label: 'Revenue', value: 12500, format: { style: 'currency', currency: 'USD' }, delta: -0.02, deltaLabel: 'vs last month' }),
        new vf.VCard({ title: 'Notes', body: 'Everything on this screen is a V* control placed in the place "cards".' })
      ];
      for (var i = 0; i < cards.length; i++) this.add(cards[i], 'cards');
    }
  }

  // --- Customers: a search form -------------------------------------------------------------

  class Customers extends vf.VSearchBodyForm {
    onInit() { return { title: 'Customers' }; }
    makeControls() {
      this.name = new vf.VInput({ label: 'Name', placeholder: 'Part of a name' });
      this.status = new vf.VSelect({ label: 'Status', options: ['any', 'active', 'paused'], value: 'any' });
      this.count = new vf.VBadge({ label: '0 found', variant: 'primary' });
      this.table = new vf.VTable({
        caption: 'Customers',
        columns: [
          { key: 'name', label: 'Name', sortable: false },
          { key: 'email', label: 'Email' },
          { key: 'status', label: 'Status' },
          { key: 'orders', label: 'Orders', align: 'end' }
        ],
        data: [],
        emptyText: 'No customer matches.'
      });
    }
    getSearchFields() {
      var row = new vf.VHBox({ gap: 'sm', align: 'end' });
      row.add(this.name);
      row.add(this.status);
      return row;
    }
    getBodyInfoLayout() { return this.count; }
    getBodyLayout() { return this.table; }
    // The first load and every search: filter, then draw.
    refreshControls() {
      var self = this;
      var query = String(this.name.getValue() || '').toLowerCase();
      var status = this.status.getValue();
      return delay(120).then(function () {
        var rows = CUSTOMERS.filter(function (c) {
          return c.name.toLowerCase().indexOf(query) >= 0 && (status === 'any' || c.status === status);
        });
        self.table.setProps({ data: rows });
        self.count.setProps({ label: rows.length + ' found' });
      });
    }
    onReset() {
      this.name.setValue('');
      this.status.setValue('any');
      this.search();
    }
  }

  // --- Browse: master and detail ------------------------------------------------------------

  class Browse extends vf.VMultiBodyForm {
    onInit() { return { title: 'Browse customers', split: 'horizontal' }; }
    makeControls() {
      var self = this;
      this.list = new vf.VListView({
        label: 'Customers',
        items: CUSTOMERS,
        itemKey: 'id',
        render: function (c) { return vf.html`<span>${c.name}</span>`; },
        selectable: 'single'
      });
      this.detail = new vf.VDescriptions({ columns: 1, title: 'Select a customer', items: [] });
      this.list.on('select', function (e) { self.masterSelected(e.data.value); });
    }
    getBodyLayout() { return this.list; }
    getBody2Layout() { return this.detail; }
    onMasterSelect(id) {
      var c = CUSTOMERS.filter(function (x) { return x.id === id; })[0];
      if (!c) return;
      this.detail.setProps({
        title: c.name,
        items: [{ label: 'Email', value: c.email }, { label: 'Status', value: c.status }, { label: 'Orders', value: String(c.orders) }]
      });
    }
  }

  // --- Settings: tabs ------------------------------------------------------------------------

  class Settings extends vf.VTabFrameForm {
    onInit() {
      return { title: 'Settings', tabs: [{ id: 'profile', label: 'Profile' }, { id: 'alerts', label: 'Alerts' }] };
    }
    makeControls() {
      var self = this;
      var profile = new vf.VVBox({ gap: 'sm' });
      profile.add(new vf.VInput({ label: 'Display name', value: 'Ada' }));
      profile.add(new vf.VSelect({ label: 'Language', options: ['English', 'Korean'], value: 'English' }));
      var save = new vf.VButton({ label: 'Save', variant: 'primary' });
      this.toast = new vf.VToast();
      save.on('click', function () { self.toast.show({ message: 'Settings saved', variant: 'success' }); });
      profile.add(save);
      this.add(profile, 'profile');
      var alerts = new vf.VVBox({ gap: 'sm' });
      alerts.add(new vf.VSwitch({ label: 'Email me about new orders', checked: true }));
      alerts.add(new vf.VSwitch({ label: 'Weekly summary' }));
      this.add(alerts, 'alerts');
      this.add(this.toast, 'footer');
    }
  }

  // --- Not found and denied ------------------------------------------------------------------

  class Missing extends vf.VClass {
    template(state) { return vf.html`<h2>Page not found</h2><p class="admin-note">${state.path}</p>`; }
  }
  class Denied extends vf.VClass {
    template() { return vf.html`<h2>Access denied</h2><p class="admin-note">The menu item is only a link. The server decides who may see /admin.</p>`; }
  }

  // --- The app -------------------------------------------------------------------------------

  class Admin extends vf.VApplication {
    // A convenience for the screen, not access control: the server must refuse the data too.
    canEnter(ctx) { return ctx.path !== '/admin'; }
    makeControls() {
      var help = new vf.VButton({ label: 'Help', variant: 'ghost' });
      var about = new vf.VModal({ title: 'About this example', content: 'A shell, a menu, routes and one class per screen.' });
      help.on('click', function () { about.open(); });
      this.add(help, 'header');
      this.add(about, 'header');
    }
  }

  var app = new Admin({
    title: 'Admin app',
    menu: [
      { id: 'dashboard', label: 'Dashboard', route: '/' },
      { id: 'customers', label: 'Customers', children: [
        { id: 'search', label: 'Search', route: '/customers' },
        { id: 'browse', label: 'Browse', route: '/browse' }
      ] },
      { id: 'settings', label: 'Settings', route: '/settings' },
      { id: 'admin', label: 'Admin only', route: '/admin' }
    ],
    routes: { '/': Dashboard, '/customers': Customers, '/browse': Browse, '/settings': Settings, '/admin': Denied, '/denied': Denied },
    notFound: Missing,
    deniedRoute: '/denied'
  });
  app.mount('#app');
})();
