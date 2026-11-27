// SPDX-License-Identifier: Apache-2.0
//
// Two kinds of text: the fixed texts of the screens (locales/ko.json and en.json, loaded when a
// language is first used) and the dynamic texts the server keeps (the dictionary: menu names, code
// names; an administrator edits them). Both are read with vf.t(): the first under their own keys,
// the second under `dict.` + the key of the dictionary. The component texts of layer 2 and 3 come
// with vfunc-ui.locale.ko.js and vfunc-class.locale.ko.js.

import { call } from './api/client.js';

export const LOCALES = [{ value: 'ko', label: '한국어' }, { value: 'en', label: 'English' }];

/** { 'menu.home': 'Home' } → { menu: { home: 'Home' } } */
function nest(flat) {
  const tree = {};
  Object.keys(flat).forEach((key) => {
    const parts = key.split('.');
    let at = tree;
    parts.slice(0, -1).forEach((part) => { at = at[part] = at[part] && typeof at[part] === 'object' ? at[part] : {}; });
    at[parts[parts.length - 1]] = flat[key];
  });
  return tree;
}

/** The dictionary of the language in use, as the server gave it: { 'menu.home': 'Home' }. */
let dictionary = {};

async function loadDictionary(lang) {
  dictionary = await call('dictionary.byLang', { lang });
  vf.i18n.add(lang, { dict: nest(dictionary) });
}

/** Starts the language (the saved one, else the browser's, else English) and reads its dictionary. */
export async function setupI18n() {
  const locale = await vf.i18n.setup({
    fallback: 'en',
    locales: LOCALES.map((l) => l.value),
    persist: 'sf.locale',
    load: (code) => fetch('./locales/' + code + '.json').then((response) => response.json())
  });
  await loadDictionary(locale);
  return locale;
}

/** Reads the dictionary again (an administrator changed a name). */
export async function refreshDictionary() {
  await loadDictionary(vf.i18n.locale());
}

/** Changes the language: its texts and its dictionary are ready when this resolves. */
export async function changeLocale(locale) {
  const now = await vf.i18n.set(locale);
  await loadDictionary(now);
  return now;
}

/**
 * The text of a dictionary key (a menu name, a code name) in the language in use. A name an administrator
 * typed as plain text is not a key: it comes back as it is.
 */
export function label(key) {
  return Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : key;
}
