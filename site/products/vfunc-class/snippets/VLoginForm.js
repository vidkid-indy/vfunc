// The sign-in screen (vfunc-class-auth.js). The app gives the functions that talk to its server.
new vf.VLoginForm({
  auth: {
    login: ({ userId, password }) =>
      fetch('/api/login', { method: 'POST', body: JSON.stringify({ userId, password }) }).then((r) => r.json())
  },
  onSignedIn: (user) => { location.hash = '#/'; }
}).mount('#app');
