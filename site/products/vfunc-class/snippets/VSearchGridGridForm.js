// Master and detail: choosing a master row loads the detail grid (vfunc-class-data.js).
class Orders extends vf.VSearchGridGridForm {
  getMasterGridColumns() {
    return [{ key: 'no', label: 'Order' }];
  }
  getMasterGridData() {
    return fetch('/api/orders').then((r) => r.json());
  }
  getDetailGridColumns() {
    return [{ key: 'item', label: 'Item' }, { key: 'qty', label: 'Qty' }];
  }
  getDetailGridData() {
    return this.orderNo ? fetch('/api/orders/' + this.orderNo + '/lines').then((r) => r.json()) : [];
  }
  onMasterRowClick(row) {
    this.orderNo = row.no;
    return this.refreshDetailGrid();
  }
}
new Orders({ title: 'Orders' }).mount('#app');
