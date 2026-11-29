// A title and a grid of cards: KPI cards (VStatCard props) and widgets ({ title, body, span }).
class Home extends vf.VDashboardForm {
  getKpiCards() {
    return [{ label: 'Orders', value: 128 }, { label: 'Revenue', value: 1250000, format: { style: 'currency', currency: 'KRW' } }];
  }
  getWidgets() {
    return [{ title: 'Notes', body: new vf.VTextarea({ label: 'Notes' }), span: 2 }];
  }
}
new Home({ title: 'Dashboard', columns: 3 }).mount('#app');
