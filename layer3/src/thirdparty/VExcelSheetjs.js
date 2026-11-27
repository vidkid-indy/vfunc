// SPDX-License-Identifier: Apache-2.0
//
// VExcelSheetjs — export rows to an .xlsx file and read rows from one, on SheetJS (Apache-2.0;
// D-051). Not a component: nothing is drawn. Use it as `VExcelSheetjs.exportRows(...)` /
// `VExcelSheetjs.importRows(file)` or make one with a library: `new VExcelSheetjs({ lib: XLSX })`.
// The library is not bundled: load SheetJS (global XLSX) or pass it as `lib`. Spec reference:
// pilot thirdparty/VExcelUtil.js (rewritten: no script is loaded from here, no home-made file
// fallback, text that a spreadsheet would run as a formula is made harmless).

import vf from '../_internal/core.js';
import { metaOf } from '../_internal/catalog.js';

const FORMULA = /^[=+\-@\t\r]/;
// Headers of a file that must not become keys of a row (rule 20).
const UNSAFE_KEY = /^(__proto__|constructor|prototype)$/;

function xlsx(lib) {
  const found = lib || (typeof window !== 'undefined' ? window.XLSX : null);
  if (!found) throw new Error('[vfunc-class-thirdparty] VExcelSheetjs: load SheetJS first (global XLSX) or pass it as `lib`.');
  return found;
}

/** Text that starts like a formula gets a leading apostrophe, so the spreadsheet shows it as text. */
function harmless(value) {
  return typeof value === 'string' && FORMULA.test(value) ? "'" + value : value;
}

/** The rows as the sheet takes them: with `columns` ({ key, label }) the labels are the headers. */
function sheetRows(rows, columns, safe) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const row = {};
    if (columns && columns.length) {
      for (let c = 0; c < columns.length; c++) {
        const value = rows[i][columns[c].key];
        row[columns[c].label == null ? columns[c].key : columns[c].label] = safe ? harmless(value == null ? '' : value) : (value == null ? '' : value);
      }
    } else {
      for (const key in rows[i]) {
        if (Object.prototype.hasOwnProperty.call(rows[i], key)) row[key] = safe ? harmless(rows[i][key]) : rows[i][key];
      }
    }
    out.push(row);
  }
  return out;
}

function bufferOf(file) {
  if (file && typeof file.arrayBuffer === 'function') return file.arrayBuffer();
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () { resolve(reader.result); };
    reader.onerror = function () { reject(reader.error || new Error('The file could not be read.')); };
    reader.readAsArrayBuffer(file);
  });
}

/**
 * @constructor
 * @param {{ lib?: Object }} [props] - lib: SheetJS, instead of the global XLSX
 */
export function VExcelSheetjs(props) {
  this.props = props || {};
}

/**
 * Writes the rows to a file the browser downloads.
 * @param {Object} options
 * @param {Array<Object>} options.rows
 * @param {Array<{ key: string, label?: string }>} [options.columns] - which keys, with which headers (default: every key)
 * @param {string} [options.fileName='export.xlsx']
 * @param {string} [options.sheetName='Sheet1']
 * @param {boolean} [options.safe=true] - a text that starts with = + - @ is written as text, not as a formula
 * @param {Object} [options.lib]
 * @returns {Promise<void>}
 */
VExcelSheetjs.prototype.exportRows = function (options) {
  const o = options || {};
  const self = this;
  return new Promise(function (resolve) {
    if (!Array.isArray(o.rows)) throw new TypeError('[vfunc-class-thirdparty] VExcelSheetjs.exportRows needs `rows` (an array).');
    const X = xlsx(o.lib || self.props.lib);
    const sheet = X.utils.json_to_sheet(sheetRows(o.rows, o.columns, o.safe !== false));
    const book = X.utils.book_new();
    X.utils.book_append_sheet(book, sheet, o.sheetName || 'Sheet1');
    const name = o.fileName || 'export.xlsx';
    X.writeFile(book, /\.xls[xmb]?$/i.test(name) ? name : name + '.xlsx');
    resolve();
  });
};

/**
 * Reads the rows of a sheet from a file (a File or Blob from an <input type="file">).
 * @param {File|Blob} file
 * @param {Object} [options]
 * @param {Object<string, string>} [options.headerMap] - header text → key of the row
 * @param {number|string} [options.sheet=0] - the sheet's index or name
 * @param {Object} [options.lib]
 * @returns {Promise<Array<Object>>} one object per row (empty cells are '')
 */
VExcelSheetjs.prototype.importRows = function (file, options) {
  const o = options || {};
  const self = this;
  return new Promise(function (resolve) {
    if (!file) throw new TypeError('[vfunc-class-thirdparty] VExcelSheetjs.importRows needs a file.');
    resolve(xlsx(o.lib || self.props.lib));
  }).then(function (X) {
    return bufferOf(file).then(function (buffer) {
      const book = X.read(new Uint8Array(buffer), { type: 'array' });
      const name = typeof o.sheet === 'string' ? o.sheet : book.SheetNames[o.sheet || 0];
      if (!book.Sheets[name]) throw new Error('[vfunc-class-thirdparty] VExcelSheetjs: the file has no sheet "' + name + '".');
      const rows = X.utils.sheet_to_json(book.Sheets[name], { defval: '' });
      const map = o.headerMap || {};
      return rows.map(function (row) {
        const mapped = {};
        for (const key in row) {
          if (!Object.prototype.hasOwnProperty.call(row, key)) continue;
          const to = Object.prototype.hasOwnProperty.call(map, key) ? String(map[key]) : key;
          if (!UNSAFE_KEY.test(to)) mapped[to] = row[key];
        }
        return mapped;
      });
    });
  });
};

/** The same as `new VExcelSheetjs().exportRows(options)`. */
VExcelSheetjs.exportRows = function (options) { return new VExcelSheetjs().exportRows(options); };

/** The same as `new VExcelSheetjs().importRows(file, options)`. */
VExcelSheetjs.importRows = function (file, options) { return new VExcelSheetjs().importRows(file, options); };

VExcelSheetjs.meta = metaOf('VExcelSheetjs');
vf.VClass.register(VExcelSheetjs);
