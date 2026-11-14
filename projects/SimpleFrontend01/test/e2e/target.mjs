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
  return /\/api\//.test(url) && [400, 401, 403, 404, 409, 410, 423, 429].indexOf(status) >= 0;
}

/** The console line a browser writes for such an answer. */
export function expectedHttpConsole(text) {
  return HTTP && /Failed to load resource: the server responded with a status of (400|401|403|404|409|410|423|429)/.test(text);
}

/**
 * Makes `window.__mailedCode(email)` exist in every page: the six digits of the newest mail to an address, read from the
 * "sent mail box" of the e2e profile. Tests that call the API from inside the page use it where the mock server
 * hands the code back (`mockCode`): `sent.mockCode || await window.__mailedCode(email)`. (It runs through the
 * browser's own channel, not as a script of the page, so the page's CSP is untouched.)
 */
export async function installHelpers(page) {
  await page.addInitScript(() => {
    window.__mailedCode = async (email) => {
      for (let i = 0; i < 40; i += 1) {
        const mails = await (await fetch('/e2e/mailbox?to=' + encodeURIComponent(email))).json();
        const found = mails.length ? /Your code is (\d{6})/.exec(mails[0].body) : null;
        if (found) return found[1];
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return null;
    };
  });
}

/** The code of the one-time dialog that is open: the mock shows it on the screen, the real server mails it. */
export async function otpCode(page, target, email) {
  await page.getByLabel('Code').waitFor();
  if (target.http) return target.code(email);
  const banner = page.locator('[data-ref="mock"]:has-text("the code is")');
  await banner.waitFor();
  return /the code is (\d{6})/.exec(await banner.innerText())[1];
}

/**
 * Presses a button that makes a sign-in call and waits for its answer. A real server hashes passwords slowly, so
 * the next press must wait; the mock answers within milliseconds.
 */
export async function pressAndSettle(page, locator) {
  if (!HTTP) {
    await locator.click();
    await page.waitForTimeout(40);
    return;
  }
  const answered = page.waitForResponse((res) => res.url().endsWith('/api/auth/login'));
  await locator.click();
  await answered;
}
