// Tabs, each with its own panel; getTabContent(id) is called when a tab is first shown.
class UserDetail extends vf.VTabFrameForm {
  getTabContent(id) {
    return id === 'profile'
      ? new vf.VInput({ label: 'Name' })
      : new vf.VInput({ label: 'New password', type: 'password' });
  }
}
new UserDetail({
  title: 'User',
  tabs: [{ id: 'profile', label: 'Profile' }, { id: 'security', label: 'Security' }]
}).mount('#app');
