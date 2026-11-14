// SPDX-License-Identifier: Apache-2.0
//
// Where the browser tests of SimpleFrontend01 run: against the mock server in the page (default), or
// against the real SimpleBackend01 when VF_BACKEND=1 (set VF_BACKEND=1 before `node --test projects/SimpleFrontend01/test/e2e/s2.e2e.js`; needs a JDK 17+ and a built jar).
// The same test files serve both, so the two servers are held to the same calls and the same answers.
//   const target = await startTarget();
//   target.origin     where to open the page      target.query   '' or '?mode=http'
//   target.http       true for the real back end  target.reset() fresh data (a no-op for the mock: a page load is fresh)
//   target.code(email) the one-time code (real back end: from its mail box; mock: read it from the screen)

import { startServer } from '../../../../layer1/test/e2e/serve.mjs';

export const HTTP = process.env.VF_BACKEND === '1';

export async function startTarget() {
  if (!HTTP) {
    const server = await startServer();
    return { http: false, origin: server.origin, query: '', reset: async () => {}, close: () => server.close() };
  }
  const { startBackend } = await import('../../../SimpleBackend01/test/e2e/backend.mjs');
  const backend = await startBackend();
  return {
    http: true,
    origin: backend.origin,
    query: '?mode=http',
    reset: () => backend.reset(),
    code: (email) => backend.mailedCode(email),
    close: () => backend.close()
  };
}

/** True for the answers a fresh page gets from a real server and a browser logs as errors (nobody is signed in yet). */
export function expectedHttpNoise(url, status) {
  if (!HTTP) return false;
  // The screens show a refusal of the server (a taken id, a role in use) as a message, so a real server's 4xx is expected.
  return /\/api\//.test(url) && [400, 401, 403, 404, 409, 423].indexOf(status) >= 0;
}

/** The console line a browser writes for such an answer. */
export function expectedHttpConsole(text) {
  return HTTP && /Failed to load resource: the server responded with a status of (400|401|403|404|409|423)/.test(text);
}
