// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class-auth — the sign-in screen VLoginForm (D-060), a file of its own: only an app that signs
// people in loads it. Load vfunc.js, vfunc-ui.js and vfunc-class.js first. It adds VLoginForm to the
// same `vf` object, read-only and without replacing an existing member, and registers it. Its
// messages (English and Korean) come with it.

import vf from './_internal/core.js';
import en from './locales/auth.en.js';
import ko from './locales/auth.ko.js';
import { VLoginForm } from './auth/VLoginForm.js';

vf.i18n.add('en', en, { defaults: true });
vf.i18n.add('ko', ko, { defaults: true });

const members = { VLoginForm };

const hasOwn = Object.prototype.hasOwnProperty;
for (const key in members) {
  if (!hasOwn.call(members, key) || hasOwn.call(vf, key)) continue; // an existing member is kept
  Object.defineProperty(vf, key, { value: members[key], enumerable: true, writable: false, configurable: false });
}

export { VLoginForm };
export default members;
