// SPDX-License-Identifier: Apache-2.0
//
// Starts SimpleBackend01 for a browser test: the built jar (it is built when missing) with the profiles
// demo + e2e on a free port, in-memory H2, and serves SimpleFrontend01 from the same origin. The tests of
// SimpleFrontend01 use it when VF_BACKEND=1 is set (see SimpleFrontend01/test/e2e/target.mjs); the
// tests of this folder use it always.
//   const backend = await startBackend();   // { origin, reset(), close() }

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const PROJECT = fileURLToPath(new URL('../../', import.meta.url));
const REPO = fileURLToPath(new URL('../../../../', import.meta.url));

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
    probe.on('error', reject);
  });
}

function jarPath() {
  const dir = PROJECT + 'build/libs/';
  if (!existsSync(dir)) return null;
  const jar = readdirSync(dir).find((f) => f.endsWith('.jar') && !f.endsWith('-plain.jar'));
  return jar ? dir + jar : null;
}

export async function startBackend() {
  let jar = jarPath();
  if (!jar) {
    const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
    const built = spawnSync(gradlew, ['bootJar', '--console=plain'], { cwd: PROJECT, stdio: 'inherit', shell: process.platform === 'win32' });
    if (built.status !== 0) throw new Error('gradlew bootJar failed');
    jar = jarPath();
  }
  const port = await freePort();
  const origin = 'http://127.0.0.1:' + port;
  const child = spawn('java', ['-jar', jar, '--server.port=' + port, '--simplebackend.static-root=' + REPO], {
    cwd: PROJECT,
    env: Object.assign({}, process.env, { SPRING_PROFILES_ACTIVE: 'demo,e2e' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const until = Date.now() + 90000;
  for (;;) {
    try {
      const r = await fetch(origin + '/e2e/mailbox?to=nobody');
      if (r.ok) break;
    } catch (error) { /* not up yet */ }
    if (child.exitCode !== null) throw new Error('the server stopped:\n' + log.slice(-3000));
    if (Date.now() > until) { child.kill(); throw new Error('the server did not start in time:\n' + log.slice(-3000)); }
    await new Promise((r) => setTimeout(r, 300));
  }
  return {
    origin,
    /** Empties the database and fills it again, clears locks and limits. */
    async reset() {
      const r = await fetch(origin + '/e2e/reset', { method: 'POST' });
      if (r.status !== 200) throw new Error('reset failed: ' + r.status);
    },
    /** The six-digit code of the newest mail to an address. */
    async mailedCode(email) {
      for (let i = 0; i < 40; i += 1) {
        const mails = await (await fetch(origin + '/e2e/mailbox?to=' + encodeURIComponent(email))).json();
        const found = mails.length ? /Your code is (\d{6})/.exec(mails[0].body) : null;
        if (found) return found[1];
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error('no mail for ' + email);
    },
    async close() {
      child.kill();
    }
  };
}
