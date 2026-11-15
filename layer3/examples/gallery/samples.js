// SPDX-License-Identifier: Apache-2.0
//
// Props that make each V* control show something. The gallery starts a control with these, and
// layer3/test/controls-all.test.js uses them too. A control without an entry starts with its
// defaults.

const OPTIONS = ['small', 'medium', 'large'];
const COLUMNS = [{ key: 'name', label: 'Name', sortable: true }, { key: 'age', label: 'Age', align: 'end' }];
const ROWS = [{ id: 'a', name: 'Ada', age: 36 }, { id: 'b', name: 'Linus', age: 54 }, { id: 'c', name: 'Grace', age: 45 }];

/** @param {object} vf - the global vf (for vf.html in the props that take markup) */
export function makeSamples(vf) {
  return {
    VTabBar: { label: 'Sections', tabs: [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }, { id: 'three', label: 'Three', disabled: true }] },
    VHTabBar: { label: 'Sections', tabs: [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }] },
    VVTabBar: { label: 'Sections', tabs: [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }] },
    VButton: { label: 'Save', variant: 'primary' },
    VRating: { value: 2, label: 'Quality' },
    VFileInput: { label: 'Attachment', hint: 'A spreadsheet, 1 MB at most', accept: '.xlsx', maxSize: 1048576 },
    VField: { label: 'Color', hint: 'Pick one', control: (a) => vf.html`<input type="color" id="${a.id}" aria-describedby="${a.describedBy}">` },
    VInput: { label: 'Name', name: 'name', value: 'Ada', placeholder: 'Your name' },
    VTextarea: { label: 'Memo', name: 'memo', value: 'Hello', rows: 3 },
    VSelect: { label: 'Size', name: 'size', options: OPTIONS, value: 'medium' },
    VCheckbox: { label: 'I agree', name: 'agree', checked: true },
    VRadioGroup: { label: 'Plan', name: 'plan', options: ['free', 'pro'], value: 'free' },
    VSwitch: { label: 'Notifications', name: 'notify', checked: true },
    VSlider: { label: 'Volume', name: 'volume', value: 30 },
    VProgress: { label: 'Upload', value: 42, showValue: true },
    VNumberInput: { label: 'Quantity', value: 1, min: 0, max: 9 },
    VSearchInput: { placeholder: 'Search', debounce: 100 },
    VPasswordInput: { label: 'Password', name: 'password' },
    VChipsInput: { label: 'Tags', value: ['ui'], max: 5 },
    VSelectButton: { ariaLabel: 'Period', options: ['day', 'week', 'month'], value: 'week' },
    VMaskedInput: { label: 'Phone', mask: '000-0000-0000', value: '0101234567' },
    VDatePicker: { label: 'Due date', value: '2026-11-12' },
    VTimePicker: { label: 'Time', value: '09:30', step: 900 },
    VDateRangePicker: { label: 'Period', start: '2026-11-01', end: '2026-11-30' },
    VButtonGroup: { label: 'View', attached: true, buttons: [{ label: 'List', action: 'list' }, { label: 'Grid', action: 'grid' }] },
    VBadge: { label: 'Active', variant: 'success', dot: true },
    VTag: { label: 'urgent', value: 'urgent', removable: true },
    VAvatar: { name: 'Ada Lovelace' },
    VAlert: { variant: 'warning', title: 'Check', message: 'Unsaved changes', dismissible: true },
    VCard: { title: 'Sales', subtitle: 'This month', body: 'Up 12 percent', footer: 'Updated now' },
    VDescriptions: { columns: 2, items: [{ label: 'Name', value: 'Ada' }, { label: 'Email', value: 'ada@example.test' }] },
    VStatCard: { label: 'Revenue', value: 1250000, delta: 0.125, deltaLabel: 'vs last month' },
    VTimeline: { items: [{ title: 'Order placed', time: '2026-11-01', variant: 'success' }, { title: 'Shipped', time: '2026-11-03' }] },
    VEmptyState: { description: 'Try another keyword' },
    VSkeleton: { lines: 3 },
    VSpinner: { size: 'sm' },
    VTooltip: { text: 'Copy link', trigger: vf.html`<button type="button">Copy</button>` },
    VListView: { label: 'Users', items: ['Ada', 'Linus', 'Grace'], selectable: 'single' },
    VCarousel: { label: 'News', items: [{ content: 'First slide' }, { content: 'Second slide' }] },
    VBreadcrumb: { items: [{ label: 'Home', href: '#/' }, { label: 'Users', href: '#/users' }, { label: 'Ada' }] },
    VPagination: { total: 230, pageSize: 20, page: 3 },
    VTabs: { label: 'Settings', tabs: [{ id: 'profile', label: 'Profile', content: 'Profile text' }, { id: 'security', label: 'Security', content: 'Security text' }] },
    VAccordion: { items: [{ id: 'one', title: 'One', content: 'First answer' }, { id: 'two', title: 'Two', content: 'Second answer' }] },
    VStepper: { steps: ['Cart', 'Shipping', 'Payment'], active: 1 },
    VSplitButton: { label: 'Save', variant: 'primary', items: [{ label: 'Save as draft', action: 'draft' }] },
    VModal: { title: 'Edit user', content: 'Change the name.', footer: 'Footer text' },
    VDrawer: { title: 'Filters', content: 'Choose filters.', side: 'end' },
    VConfirm: { title: 'Delete 3 items?', variant: 'danger', confirmLabel: 'Delete' },
    VToast: {},
    VDropdown: { trigger: { label: 'Actions' }, items: [{ label: 'Rename', action: 'rename' }, { separator: true }, { label: 'Delete', action: 'delete', danger: true }] },
    VPopover: { trigger: { label: 'Help' }, title: 'Shortcuts', content: 'Press / to search.' },
    VTable: { caption: 'Users', columns: COLUMNS, data: ROWS },
    VSparkline: { data: [3, 5, 4, 8, 7], type: 'line' },
    VGrid: { columns: COLUMNS, data: ROWS, pageSize: 2, selectable: 'multiple' },
    VChart: { type: 'bar', label: 'Monthly sales', data: { labels: ['Jan', 'Feb', 'Mar'], series: [{ name: '2026', data: [12, 19, 15] }] } },
    VTree: { label: 'Menu', items: [{ id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'Alpha one' }, { id: 'a2', label: 'Alpha two' }] }, { id: 'b', label: 'Beta' }], expanded: ['a'], selected: 'a1' },
    VTransfer: { label: 'Roles', items: [{ key: 'admin', label: 'Admin' }, { key: 'editor', label: 'Editor' }, { key: 'guest', label: 'Guest' }], value: ['editor'] }
  };
}
