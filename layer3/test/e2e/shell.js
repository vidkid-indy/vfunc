// SPDX-License-Identifier: Apache-2.0
// The page for layer3/test/e2e/shell.e2e.js: an app with a menu, three routes, a refused route and
// a not-found form. The app and its forms use the class keyword.

(function () {
  var log = document.getElementById('log');
  function say(text) { log.textContent = text; }

  class Home extends vf.VClass {
    template() { return vf.html`<h2>Home page</h2>`; }
  }
  class Users extends vf.VClass {
    template(s) { return vf.html`<h2>Users page</h2><p id="who">user ${s.params.id}</p>`; }
  }
  class Missing extends vf.VClass {
    template(s) { return vf.html`<h2>No page</h2><p>${s.path}</p>`; }
  }

  class Demo extends vf.VApplication {
    canEnter(ctx) { return ctx.path !== '/secret'; }
    onDenied(ctx) { say('denied ' + ctx.path); this.container.clear(); }
    onRoute(ctx) { say('route ' + ctx.path); }
  }

  var app = new Demo({
    title: 'Demo app',
    menu: [
      { id: 'home', label: 'Home', route: '/' },
      { id: 'people', label: 'People', children: [
        { id: 'u7', label: 'User 7', route: '/users/7' },
        { id: 'u8', label: 'User 8', route: '/users/8' }
      ] },
      { id: 'secret', label: 'Secret', route: '/secret' }
    ],
    routes: { '/': Home, '/users/:id': Users, '/secret': Home },
    notFound: Missing
  });
  app.mount('#root');
  window.demo = { app: app };
})();
