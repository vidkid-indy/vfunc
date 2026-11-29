// A form made from a list of fields; save() may fail, and the form keeps what was typed.
class MemberEdit extends vf.VRecordForm {
  getFields() {
    return [
      { key: 'name', label: 'Name', required: true },
      { key: 'age', label: 'Age', type: 'number' },
      { key: 'role', label: 'Role', type: 'select', options: ['admin', 'user'] }
    ];
  }
  save(values) {
    return fetch('/api/members', { method: 'POST', body: JSON.stringify(values) });
  }
}
const result = await vf.VModal.open(MemberEdit, { values: { name: 'Ada' } }, { title: 'Edit member' });
