// SPDX-License-Identifier: Apache-2.0
//
// One-time codes (OTP) for a user id: a 6-digit code that is good for three minutes, checked once,
// and a one-time ticket for the step that follows. A real server sends the code by e-mail or SMS and
// never puts it in an answer; this mock hands it back as `mockCode` so the sample can show it.

import { ApiError } from '../../api/client.js';

const LIFETIME = 3 * 60 * 1000;
const codes = {}; // target → { code, until, tries }
const issued = {}; // target → { ticket, until }

/** The tickets of a verified code: `take` uses one up. */
export const tickets = {
  take(target, ticket) {
    const found = issued[target];
    delete issued[target];
    return !!found && !!ticket && found.ticket === ticket && found.until > Date.now();
  }
};

function random(count) {
  const bytes = crypto.getRandomValues(new Uint8Array(count));
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, count * 2);
}

export const otp = {
  async 'otp.send'(db, { target }) {
    const id = String(target || '');
    if (!id) throw new ApiError('TARGET_REQUIRED', 'Say whose code this is.', 400);
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    codes[id] = { code, until: Date.now() + LIFETIME, tries: 0 };
    return { expiresIn: LIFETIME / 1000, mockCode: code };
  },

  /** Right code within three minutes and five tries: answers with a ticket (once). */
  async 'otp.verify'(db, { target, code }) {
    const id = String(target || '');
    const entry = codes[id];
    if (!entry || entry.until < Date.now()) throw new ApiError('OTP_EXPIRED', 'The code has expired: ask for a new one.', 410);
    entry.tries += 1;
    if (entry.tries > 5) {
      delete codes[id];
      throw new ApiError('OTP_TOO_MANY', 'Too many wrong codes: ask for a new one.', 429);
    }
    if (String(code || '') !== entry.code) throw new ApiError('OTP_WRONG', 'The code is wrong.', 400);
    delete codes[id];
    const ticket = random(12);
    issued[id] = { ticket, until: Date.now() + LIFETIME };
    return { ticket };
  }
};
