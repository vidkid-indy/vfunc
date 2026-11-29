// What to show when a screen cannot be shown: here, a screen that does not exist.
new vf.VErrorForm({
  status: 404,
  message: 'This screen does not exist.',
  home: () => { location.hash = '#/'; }
}).mount('#app');
