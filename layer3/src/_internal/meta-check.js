// SPDX-License-Identifier: Apache-2.0
//
// Development-only check of a class's metadata (D-049 9). `checkMeta` returns a list of problems;
// callers decide what to do (the registry warns, tests assert). The build replaces this module with
// an empty check for minified and legacy files, so its messages never reach them (the engine's rule
// for development warnings; `keepNames` would otherwise keep the unused functions).

import { PROP_TYPES, EDITORS, HOOK_KINDS } from './meta.js';
import { warn } from './dev.js';

const NAME = /^(?:ext\.)?[A-Z][A-Za-z0-9]*$/;
const MEMBER = /^[a-z][A-Za-z0-9]*$/;
const REGION = /^[a-z][A-Za-z0-9]*$/;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function duplicates(names) {
  const seen = {};
  const dup = [];
  for (let i = 0; i < names.length; i++) {
    if (seen[names[i]] && dup.indexOf(names[i]) < 0) dup.push(names[i]);
    seen[names[i]] = true;
  }
  return dup;
}

function checkProps(props, problems) {
  if (props === undefined) return;
  if (!isObject(props)) { problems.push('props must be an object'); return; }
  Object.keys(props).forEach((key) => {
    const spec = props[key];
    const at = 'props.' + key;
    if (!MEMBER.test(key)) problems.push(at + ' is not a lowerCamelCase name');
    if (!isObject(spec)) { problems.push(at + ' must be an object'); return; }
    if (PROP_TYPES.indexOf(spec.type) < 0) problems.push(at + '.type "' + spec.type + '" is not one of ' + PROP_TYPES.join(', '));
    if (spec.editor !== undefined && EDITORS.indexOf(spec.editor) < 0) problems.push(at + '.editor "' + spec.editor + '" is not one of ' + EDITORS.join(', '));
    if (spec.type === 'enum') {
      if (!Array.isArray(spec.options) || spec.options.length === 0) problems.push(at + ' is an enum and needs a non-empty options list');
    } else if (spec.options !== undefined) {
      problems.push(at + '.options is only for enum properties');
    }
    if (spec.editor === 'select' && spec.type !== 'enum') problems.push(at + ' uses the select editor and must be an enum');
  });
}

function checkList(list, label, problems, check) {
  if (list === undefined) return;
  if (!Array.isArray(list)) { problems.push(label + ' must be a list'); return; }
  const names = [];
  list.forEach((item, i) => {
    const at = label + '[' + i + ']';
    if (!isObject(item) || typeof item.name !== 'string') { problems.push(at + ' needs a name'); return; }
    names.push(item.name);
    check(item, at);
  });
  duplicates(names).forEach((name) => problems.push(label + ' has "' + name + '" twice'));
}

/** Returns the problems of a metadata object; an empty list means it is well formed. */
export function checkMeta(meta) {
  const problems = [];
  if (!isObject(meta)) return ['meta must be an object'];
  if (typeof meta.name !== 'string' || !NAME.test(meta.name)) problems.push('name "' + meta.name + '" must be PascalCase, optionally with the ext. prefix');
  if (meta.extends !== undefined && meta.extends !== null && (typeof meta.extends !== 'string' || !NAME.test(meta.extends))) problems.push('extends must be a class name');
  if (meta.category !== undefined && typeof meta.category !== 'string') problems.push('category must be a string');
  if (meta.layer2 !== undefined && !/^v[sf][A-Z]/.test(meta.layer2)) problems.push('layer2 "' + meta.layer2 + '" is not a vs*/vf* name');
  if (meta.value !== undefined && typeof meta.value !== 'boolean') problems.push('value must be true or false');
  if (meta.regionsFrom !== undefined && !(meta.props && meta.props[meta.regionsFrom])) problems.push('regionsFrom "' + meta.regionsFrom + '" is not in props');
  checkProps(meta.props, problems);
  checkList(meta.methods, 'methods', problems, (item, at) => {
    if (!MEMBER.test(item.name)) problems.push(at + ' name is not lowerCamelCase');
    if (item.signature !== undefined && typeof item.signature !== 'string') problems.push(at + '.signature must be a string');
  });
  checkList(meta.events, 'events', problems, (item, at) => {
    if (!MEMBER.test(item.name)) problems.push(at + ' name is not lowerCamelCase');
    if (item.data !== undefined && typeof item.data !== 'string') problems.push(at + '.data must be a string');
  });
  checkList(meta.hooks, 'hooks', problems, (item, at) => {
    if (HOOK_KINDS.indexOf(item.kind) < 0) problems.push(at + '.kind "' + item.kind + '" is not one of ' + HOOK_KINDS.join(', '));
  });
  checkList(meta.regions, 'regions', problems, (item, at) => {
    if (!REGION.test(item.name)) problems.push(at + ' name is not lowerCamelCase');
  });
  return problems;
}

/** Warns once about a malformed metadata object (the registry calls it for every class it adds). */
export function warnMeta(meta) {
  const problems = checkMeta(meta);
  if (problems.length) warn(meta.name + ' metadata: ' + problems.join('; '));
}
