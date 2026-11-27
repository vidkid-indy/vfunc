// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class-thirdparty — layer 3 on the official third-party adapters of layer 2 (D-051). Load
// vfunc.js and vfunc-class.js, the vendor's library, the adapter file of layer 2 (vfunc-grid-ag.js …)
// and then vfunc-class-thirdparty.js; ES modules: import 'vfunc-class/thirdparty'. The vendor libraries
// are not part of any file (rule 23). Kept in sync with layer3/catalog.json ("file": "thirdparty")
// and the exports of layer3/src/thirdparty.js (layer3/test/catalog.test.js).

import type { VControl, VEvent } from './vfunc-class';

/** The vendor library of a wrapper is given to the constructor as `lib` (else the vendor's global). */
export interface VThirdPartyOptions {
  /** The vendor library (AG Grid, Tabulator, ECharts, Chart.js, SunEditor); default its global. */
  lib?: unknown;
}

export interface VGridAgProps {
  columns?: unknown[];
  data?: unknown[];
  pageSize?: number;
  selectable?: 'none' | 'single' | 'multiple';
  height?: string;
  rowKey?: string;
  mode?: 'client' | 'server';
  total?: number;
  query?: string;
  sort?: Record<string, unknown>;
  loading?: boolean;
  caption?: string;
  emptyText?: string;
  /** AG Grid options, merged over the adapter's. */
  options?: Record<string, unknown>;
}

/** vfGridAg as a control (AG Grid). The same events and methods as VGrid's grid contract. */
export declare class VGridAg extends VControl<VGridAgProps> {
  constructor(props?: VGridAgProps & VThirdPartyOptions);
  on(event: 'rowClick', fn: (e: VEvent<{ row: unknown; key: string; index: number }, this>) => void): this;
  on(event: 'select', fn: (e: VEvent<{ keys: string[]; rows: unknown[] }, this>) => void): this;
  on(event: 'sort', fn: (e: VEvent<{ key: string; dir: "asc" | "desc" }, this>) => void): this;
  on(event: 'page', fn: (e: VEvent<{ page: number }, this>) => void): this;
  getValue(): string[];
  /** Never fires an event. */
  setValue(value: string[]): void;
  setData(data: unknown[]): void;
  getData(): unknown[];
  setColumns(columns: unknown[]): void;
  getSelection(): unknown[];
  clearSelection(): void;
  setPage(page: number): void;
}

export interface VGridTabulatorProps {
  columns?: unknown[];
  data?: unknown[];
  pageSize?: number;
  selectable?: 'none' | 'single' | 'multiple';
  height?: string;
  rowKey?: string;
  mode?: 'client' | 'server';
  total?: number;
  query?: string;
  sort?: Record<string, unknown>;
  loading?: boolean;
  caption?: string;
  emptyText?: string;
  /** Tabulator options, merged over the adapter's. */
  options?: Record<string, unknown>;
}

/** vfGridTabulator as a control (Tabulator). The same events and methods as VGrid's grid contract. */
export declare class VGridTabulator extends VControl<VGridTabulatorProps> {
  constructor(props?: VGridTabulatorProps & VThirdPartyOptions);
  on(event: 'rowClick', fn: (e: VEvent<{ row: unknown; key: string; index: number }, this>) => void): this;
  on(event: 'select', fn: (e: VEvent<{ keys: string[]; rows: unknown[] }, this>) => void): this;
  on(event: 'sort', fn: (e: VEvent<{ key: string; dir: "asc" | "desc" }, this>) => void): this;
  on(event: 'page', fn: (e: VEvent<{ page: number }, this>) => void): this;
  getValue(): string[];
  /** Never fires an event. */
  setValue(value: string[]): void;
  setData(data: unknown[]): void;
  getData(): unknown[];
  setColumns(columns: unknown[]): void;
  getSelection(): unknown[];
  clearSelection(): void;
  setPage(page: number): void;
}

export interface VChartEchartsProps {
  type?: 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline';
  data?: Record<string, unknown>;
  label?: string;
  height?: number;
  width?: number;
  valueFormat?: Record<string, unknown>;
  legend?: boolean;
  dataTable?: boolean;
  /** ECharts options, merged over the adapter's. */
  options?: Record<string, unknown>;
}

/** vfChartEcharts as a control (ECharts). The same events and methods as VChart's chart contract. */
export declare class VChartEcharts extends VControl<VChartEchartsProps> {
  constructor(props?: VChartEchartsProps & VThirdPartyOptions);
  on(event: 'click', fn: (e: VEvent<{ series: string | null; index: number; label: string | number; value: number | null }, this>) => void): this;
  getValue(): object;
  /** Never fires an event. */
  setValue(value: object): void;
  setData(data: object): void;
  setType(type: string): void;
  resize(): void;
}

export interface VChartChartjsProps {
  type?: 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline';
  data?: Record<string, unknown>;
  label?: string;
  height?: number;
  width?: number;
  valueFormat?: Record<string, unknown>;
  legend?: boolean;
  dataTable?: boolean;
  /** Chart.js options, merged over the adapter's. */
  options?: Record<string, unknown>;
}

/** vfChartChartjs as a control (Chart.js). The same events and methods as VChart's chart contract. */
export declare class VChartChartjs extends VControl<VChartChartjsProps> {
  constructor(props?: VChartChartjsProps & VThirdPartyOptions);
  on(event: 'click', fn: (e: VEvent<{ series: string | null; index: number; label: string | number; value: number | null }, this>) => void): this;
  getValue(): object;
  /** Never fires an event. */
  setValue(value: object): void;
  setData(data: object): void;
  setType(type: string): void;
  resize(): void;
}

export interface VEditorSunProps {
  /** The HTML. */
  value?: string;
  /** Default 300px (a number is px). */
  height?: string;
  readonly?: boolean;
  placeholder?: string;
  /** The editor's accessible name. */
  label?: string;
  /** SunEditor's button list. */
  buttons?: unknown[];
  /** SunEditor options, merged over the adapter's. */
  options?: Record<string, unknown>;
}

/**
 * vfEditorSun as a control (SunEditor). The value is HTML typed by the user: clean it on the server
 * before you show it to anyone. Events: "change".
 */
export declare class VEditorSun extends VControl<VEditorSunProps> {
  constructor(props?: VEditorSunProps & VThirdPartyOptions);
  on(event: 'change', fn: (e: VEvent<{ value: string }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
  /** The text without the tags. */
  getText(): string;
  /** True when nothing is written (a picture, a table or a rule counts as written): a required field can ask this. */
  isEmpty(): boolean;
  focus(): void;
}

/** Export rows to an .xlsx file and read rows from one (SheetJS). Nothing is drawn. */
export declare class VExcelSheetjs {
  constructor(props?: VThirdPartyOptions);
  /**
   * Writes the rows to a file the browser downloads. `columns` picks the keys and gives the
   * headers; with `safe` (default) a text that starts with = + - @ is written as text.
   */
  exportRows(options: {
    rows: object[];
    columns?: Array<{ key: string; label?: string }>;
    fileName?: string;
    sheetName?: string;
    safe?: boolean;
    lib?: unknown;
  }): Promise<void>;
  /** The rows of a sheet (one object per row, empty cells are ''); `headerMap` renames the headers. */
  importRows(file: Blob, options?: { headerMap?: Record<string, string>; sheet?: number | string; lib?: unknown }): Promise<object[]>;
  static exportRows(options: Parameters<VExcelSheetjs['exportRows']>[0]): Promise<void>;
  static importRows(file: Blob, options?: Parameters<VExcelSheetjs['importRows']>[1]): Promise<object[]>;
}

declare const thirdparty: {
  readonly VGridAg: typeof VGridAg;
  readonly VGridTabulator: typeof VGridTabulator;
  readonly VChartEcharts: typeof VChartEcharts;
  readonly VChartChartjs: typeof VChartChartjs;
  readonly VEditorSun: typeof VEditorSun;
  readonly VExcelSheetjs: typeof VExcelSheetjs;
};
export default thirdparty;

declare module '../../layer1/types/vfunc' {
  interface Vf {
    readonly VGridAg: typeof VGridAg;
    readonly VGridTabulator: typeof VGridTabulator;
    readonly VChartEcharts: typeof VChartEcharts;
    readonly VChartChartjs: typeof VChartChartjs;
    readonly VEditorSun: typeof VEditorSun;
    readonly VExcelSheetjs: typeof VExcelSheetjs;
  }
}
