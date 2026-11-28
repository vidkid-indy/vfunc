// SPDX-License-Identifier: Apache-2.0
//
// What the playground needs besides the metadata to show a class that is not a single control: props
// that make it show something, and children for the places of a container, a tab container or a
// template. The metadata says which places a class has (meta.regions, meta.regionsFrom); this file
// only decides what goes in them.

const TABS = [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }, { id: 'three', label: 'Three' }];
const MENU = [
  { id: 'home', label: 'Home', route: '/' },
  { id: 'docs', label: 'Docs', children: [{ id: 'guide', label: 'Guide', route: '/guide' }, { id: 'api', label: 'API', route: '/api' }] }
];

/** Places that take a plain child in every class that has them. */
const FILLED = { body: 1, body2: 1, first: 1, second: 1, cards: 3, items: 2 };

/**
 * @param {object} vf - the global vf
 * @returns {{ props: object, build: function }} props: starting props by class name (on top of the
 *   gallery samples); build(name, instance): puts children into the places of the instance
 */
export function makeFixtures(vf) {
  const { VClass } = vf;

  function note(text) {
    return VClass.create('VCard', { title: text, body: 'Placeholder child' });
  }

  /** Screens of the sample application: a class per route. */
  function screen(text) {
    return class extends VClass {
      template() { return vf.html`<h3>${text}</h3><p>Rendered by a class that fills the main area of the shell.</p>`; }
    };
  }

  const props = {
    VNavTree: { label: 'Sections', items: MENU, current: 'home' },
    VTab: { label: 'Settings', tabs: TABS },
    VSideTab: { label: 'Settings', tabs: TABS },
    VTabFrameForm: { title: 'Settings', label: 'Sections', tabs: TABS },
    VLayoutForm: { title: 'Layout form' },
    VSingleBodyForm: { title: 'Single body form' },
    VSearchBodyForm: { title: 'Search form' },
    VMultiBodyForm: { title: 'Master and detail', split: 'horizontal' },
    VSearchGridForm: { title: 'Users', pageSize: 5 },
    VSearchChartForm: { title: 'Sales', chartType: 'bar' },
    VSearchFrameForm: { title: 'Frame', frameTitle: 'Anything' },
    VSearchGridGridForm: { title: 'Master and detail grids' },
    VSearchGridChartForm: { title: 'Grid and chart' },
    VSearchChartGridForm: { title: 'Chart and grid' },
    VSearchChartChartForm: { title: 'Chart and chart', detailChartType: 'line' },
    VSearchGridFrameForm: { title: 'Grid and frame', detailTitle: 'Detail' },
    VSearchChartFrameForm: { title: 'Chart and frame', detailTitle: 'Detail' },
    VTreeMasterForm: { title: 'Tree and detail', expanded: ['docs'], detailTitle: 'Detail' },
    VDashboardForm: { title: 'Dashboard', columns: 3 },
    VSectionForm: { title: 'Member detail' },
    VRecordForm: { columns: 2, fields: [{ key: 'name', label: 'Name', required: true }, { key: 'age', label: 'Age', type: 'number' }, { key: 'memo', label: 'Memo', type: 'textarea', span: 2 }] },
    VErrorForm: { status: 503, reference: 'A1B2' },
    VLoginForm: { title: 'Sign in', auth: { login: () => Promise.reject(new Error('demo')) } },
    VToolbar: { label: 'Rows', items: [{ key: 'add', preset: 'add' }, { key: 'del', preset: 'remove', confirm: true }, { key: 'down', preset: 'excelDownload', align: 'end' }, { key: 'up', preset: 'excelUpload', align: 'end' }] },
    VFrame: { title: 'Frame' },
    VSplitter: { label: 'Resize', ratio: 0.4 },
    VApplication: {
      title: 'Sample app',
      menu: MENU,
      routes: { '/': screen('Home'), '/guide': screen('Guide'), '/api': screen('API') },
      mode: 'hash'
    }
  };

  // The forms of the data file fill their own bodies with panes; what they show comes from hooks.
  // This demo gives every one of them the same data: choosing a master row, a bar or a tree node
  // shows something related in the detail (a subclass that is not registered, so the list of
  // registered classes stays what the metadata says).
  const PEOPLE = [{ id: 'ada', name: 'Ada', age: 36 }, { id: 'linus', name: 'Linus', age: 54 }, { id: 'grace', name: 'Grace', age: 45 }];
  const COLUMNS = [{ key: 'name', label: 'Name' }, { key: 'age', label: 'Age', align: 'end' }];
  const SALES = [{ label: 'Jan', value: 12 }, { label: 'Feb', value: 19 }, { label: 'Mar', value: 15 }];
  const PANE_FORMS = ['VSearchGridForm', 'VSearchChartForm', 'VSearchFrameForm', 'VSearchGridGridForm', 'VSearchGridChartForm', 'VSearchChartGridForm',
    'VSearchChartChartForm', 'VSearchGridFrameForm', 'VSearchChartFrameForm', 'VTreeMasterForm'];

  function choose(form, what) {
    form.chosen = what;
    ['refreshDetailGrid', 'refreshDetailChart', 'refreshDetailFrame', 'refreshDetail'].forEach((method) => {
      if (typeof form[method] === 'function') form[method]();
    });
  }

  const DEMO = {
    getGridColumns() { return COLUMNS; },
    getMasterGridColumns() { return COLUMNS; },
    getDetailGridColumns() { return COLUMNS; },
    getGridData() { return PEOPLE; },
    getMasterGridData() { return PEOPLE; },
    getDetailGridData() { return this.chosen ? PEOPLE.filter((p) => p.id !== this.chosen) : []; },
    getChartData() { return SALES; },
    getMasterChartData() { return SALES; },
    getDetailChartData() { return this.chosen ? SALES.slice().reverse() : []; },
    getFrameLayout() { return note('Frame content'); },
    getDetailFrameLayout() { return note(this.chosen ? 'Chosen: ' + this.chosen : 'Choose something in the master'); },
    getTreeData() { return MENU; },
    getDetailLayout() { return note(this.chosen ? 'Chosen: ' + this.chosen : 'Choose a node'); },
    onGridRowClick(row) { this.chosen = row.id; },
    onMasterRowClick(row) { choose(this, row.id); },
    onMasterChartClick(point) { choose(this, point.label); },
    onTreeNodeClick(node) { choose(this, node.label); }
  };

  /** The instance of a class: the forms of the data file get the demo hooks. */
  function create(name, values) {
    if (PANE_FORMS.indexOf(name) >= 0) {
      const Demo = VClass.get(name).extend(DEMO);
      return new Demo(values);
    }
    if (name === 'VSectionForm') {
      const Demo = VClass.get(name).extend({
        getSections() {
          return [
            { id: 'basic', title: 'Basic', body: new vf.VDescriptions({ columns: 2, items: [{ label: 'Name', value: 'Ada' }, { label: 'Age', value: '36' }] }) },
            { id: 'career', title: 'Career', buttons: new vf.VButton({ label: 'Add' }), body: new vf.VTable({ columns: COLUMNS, caption: 'Career' }),
              load: () => Promise.resolve(PEOPLE), show: (table, rows) => table.setProps({ data: rows }) },
            { id: 'memo', title: 'Memo', body: note('Anything can be the body of a section') }
          ];
        }
      });
      return new Demo(values);
    }
    return VClass.create(name, values);
  }

  function build(name, instance) {
    const meta = VClass.get(name).meta;
    if (name === 'VApplication' || name === 'VContainer' || PANE_FORMS.indexOf(name) >= 0) return;
    // Tab containers and the tab form: a child per tab, the places are the tab ids.
    if (meta.regionsFrom === 'tabs') {
      ((instance.getProp && instance.getProp('tabs')) || TABS).forEach((tab) => instance.add(note('Panel ' + tab.label), tab.id));
      return;
    }
    const regions = (meta.regions || []).map((r) => r.name);
    regions.forEach((region) => {
      for (let i = 0; i < (FILLED[region] || 0); i += 1) {
        instance.add(note(region + (FILLED[region] > 1 ? ' ' + (i + 1) : '')), region);
      }
    });
  }

  /** After the mount: VContainer shows the form you load into it. */
  function afterMount(name, instance) {
    if (name === 'VContainer') return instance.load('VSingleBodyForm', { title: 'Loaded into the container' });
    return undefined;
  }

  return { props, create, build, afterMount };
}
