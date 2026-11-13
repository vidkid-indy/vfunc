// SPDX-License-Identifier: Apache-2.0
//
// Excel files through the layer 3 class VExcelSheetjs. SheetJS 0.20.3 (a big library, a copy in
// vendor/xlsx/) is loaded the first time a screen needs it, as a script with SRI, and handed to the
// class as `lib`; nothing else of this sample waits for it.

const SRC = new URL('../../vendor/xlsx/xlsx.full.min.js', import.meta.url).href;
const SRI = 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT';

let loading = null;

/** @returns {Promise<Object>} SheetJS (the global XLSX) */
export function loadSheetJs() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SRC;
      script.integrity = SRI;
      script.onload = () => resolve(window.XLSX);
      script.onerror = () => { loading = null; script.remove(); reject(new Error('SheetJS could not be loaded.')); };
      document.head.appendChild(script);
    });
  }
  return loading;
}

/**
 * Downloads rows as an .xlsx file.
 * @param {{ rows: Array<Object>, columns: Array<{ key: string, label: string }>, fileName: string, sheetName?: string }} options
 */
export async function exportRows(options) {
  const lib = await loadSheetJs();
  await new vf.VExcelSheetjs({ lib }).exportRows(options);
}

/** @param {File} file @param {Object<string, string>} [headerMap] header text → key @returns {Promise<Array<Object>>} */
export async function importRows(file, headerMap) {
  const lib = await loadSheetJs();
  return new vf.VExcelSheetjs({ lib }).importRows(file, { headerMap });
}
