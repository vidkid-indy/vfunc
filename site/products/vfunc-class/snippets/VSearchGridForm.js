// A search line over a data grid (vfunc-class-data.js): the search button reads the data again.
class Customers extends vf.VSearchGridForm {
  getSearchFields() {
    this.name = new vf.VInput({ label: 'Name' });
    return this.name;
  }
  getGridColumns() {
    return [{ key: 'name', label: 'Name' }, { key: 'city', label: 'City' }];
  }
  getGridData() {
    return fetch('/api/customers?q=' + encodeURIComponent(this.name.getValue() || '')).then((r) => r.json());
  }
}
new Customers({ title: 'Customers' }).mount('#app');
