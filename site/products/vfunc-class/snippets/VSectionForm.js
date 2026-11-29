// Sections one under the other, each loaded on its own; a slow section does not hold back the others.
class MemberDetail extends vf.VSectionForm {
  getSections() {
    return [
      { id: 'basic', title: 'Basic', body: new vf.VDescriptions({ columns: 2 }),
        load: () => fetch('/api/members/' + this.state.memberId).then((r) => r.json()),
        show: (view, member) => view.setProps({ items: [{ label: 'Name', value: member.name }, { label: 'Email', value: member.email }] }) },
      { id: 'memo', title: 'Memo', body: new vf.VTextarea({ label: 'Memo' }) }
    ];
  }
}
new MemberDetail({ title: 'Member', memberId: 7 }).mount('#app');
