// SPDX-License-Identifier: Apache-2.0
//
// Visible text of the classes (rule 22). index.js registers the English messages as defaults of the
// engine's i18n, below the app's messages, so the priority is: a prop > the app's messages (vf.t) >
// a built-in locale bundle (vfunc-class.locale.ko.js) > en. This module only reads them.

import vf from './vf.js';

/** The text for a message key, or the class's own prop when one was given (null, undefined, '' do not). */
export function msg(key, override, params) {
  if (override != null && override !== '') return override;
  return vf.t(key, params);
}
