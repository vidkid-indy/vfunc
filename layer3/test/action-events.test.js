// SPDX-License-Identifier: Apache-2.0
// The V* controls follow the layer 2 rule: a method that does what the user can do fires the
// control's event (event null); setValue never does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flush } from '../../layer1/test/setup-dom.js';
import vf from '../../layer1/src/vfunc.js';
import * as core from '../src/index.js';

const TABS = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];

test('VTabs, VTabBar, VHTabBar, VVTabBar: select() fires change, setValue() does not', async () => {
  assert.ok(vf);
  for (const name of ['VTabs', 'VTabBar', 'VHTabBar', 'VVTabBar']) {
    const control = new core[name]({ tabs: TABS });
    const log = [];
    control.on('change', (e) => log.push([e.sender === control, e.event, e.data.id]));
    document.body.appendChild(control.$node);
    await control.ready;
    await flush();
    control.setValue('b');
    assert.deepEqual(log, [], name);
    control.select('a');
    assert.deepEqual(log, [[true, null, 'a']], name);
    control.destroy();
  }
});

test('VTab: a tab chosen from code calls onSelect once (the bar stays quiet)', async () => {
  const chosen = [];
  const box = new core.VTab({ tabs: TABS });
  box.onSelect = (id) => chosen.push(id);
  document.body.appendChild(box.$node);
  await box.ready;
  await flush();
  box.select('b');
  await flush();
  assert.deepEqual(chosen, ['b']);
  box.destroy();
});
