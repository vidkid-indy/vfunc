// SPDX-License-Identifier: Apache-2.0
// Version wording with no number written by hand (plan 2026-12-11 §5, D-064):
// - vfunc: the version actually running (vf.version), said as "<version> or later (<major>.x)".
// - vfunc-class: read from the repository's layer3/dist/vfunc-class.meta.json (the site copies it too),
//   said as "<major>.<minor>.x (<version> or later)" because a 0.x MINOR release may change the API.
// Code addresses (CDN with integrity) are not made here: they stay exact and the build fills them.
import vf from './vf.js';

let classVersion = '';

export function coreRange() {
  return vf.t('version.core', { version: vf.version, major: vf.version.split('.')[0] });
}

export function classRange() {
  if (!classVersion) return '';
  const parts = classVersion.split('.');
  return vf.t('version.class', { version: classVersion, line: parts[0] + '.' + parts[1] });
}

/** Reads the vfunc-class version once. Resolves true when it changed what classRange() says. */
export async function loadClassVersion() {
  try {
    const res = await fetch(new URL('../../../layer3/dist/vfunc-class.meta.json', import.meta.url));
    if (!res.ok) return false;
    const meta = await res.json();
    if (typeof meta.version !== 'string' || !/^\d+\.\d+\.\d+/.test(meta.version)) return false;
    classVersion = meta.version;
    return true;
  } catch (e) {
    return false; // offline or not served: the request text names vfunc-class without a version
  }
}
