// SPDX-License-Identifier: Apache-2.0
//
// Column `format` for the grids (built-in vfGrid and the vendor adapters share it).

import vf from './vf.js';
import { extend } from './common.js';

const DATETIME = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
const DATE_ONLY = { year: 'numeric', month: '2-digit', day: '2-digit' };

/** A column with `format` gets a render that formats the value for the locale (an empty value stays empty, text that is no date stays as it is). */
export function formatted(col) {
  if (!col.format || col.render) return col;
  const kind = col.format;
  return extend({}, col, {
    align: col.align || (kind === 'number' ? 'end' : undefined),
    render: function (row) {
      const value = row[col.key];
      if (value == null || value === '') return '';
      if (kind === 'number') return typeof value === 'number' ? vf.fmt.number(value) : String(value);
      const when = new Date(typeof value === 'string' ? value.replace(' ', 'T') : value);
      if (isNaN(when.getTime())) return String(value);
      return vf.fmt.date(when, kind === 'datetime' ? DATETIME : DATE_ONLY);
    }
  });
}
