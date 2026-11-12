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
    VDashboardForm: { title: 'Dashboard', columns: 3 },
    VFrame: { title: 'Frame' },
    VSplitter: { label: 'Resize', ratio: 0.4 },
    VApplication: {
      title: 'Sample app',
      menu: MENU,
      routes: { '/': screen('Home'), '/guide': screen('Guide'), '/api': screen('API') },
      mode: 'hash'
    }
  };

  function build(name, instance) {
    const meta = VClass.get(name).meta;
    if (name === 'VApplication' || name === 'VContainer') return;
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

  return { props, build, afterMount };
}
