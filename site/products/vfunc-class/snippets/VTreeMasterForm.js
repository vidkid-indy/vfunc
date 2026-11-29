// A tree on one side and its detail on the other (vfunc-class-data.js).
class Menus extends vf.VTreeMasterForm {
  getTreeData() {
    return fetch('/api/menus').then((r) => r.json());   // [{ id, label, children? }]
  }
  getDetailLayout() {
    return new vf.VCard({ title: this.node ? this.node.label : 'Choose a menu' });
  }
  onTreeNodeClick(node) {
    this.node = node;
    this.refreshDetail();
  }
}
new Menus({ title: 'Menus', expanded: ['admin'] }).mount('#app');
