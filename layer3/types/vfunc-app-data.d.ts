// SPDX-License-Identifier: Apache-2.0
//
// vfunc-app-data — the V* controls of the layer 2 data file (VGrid, VChart). Load it after vfunc-app.js
// and vfunc-ui-data.js. Kept in sync with layer3/catalog.json ("file": "data") and the exports of
// layer3/src/data.js (layer3/test/catalog.test.js). In the npm package this file sits next to
// vfunc-app.d.ts in types/.

import type { VControl, VEvent } from './vfunc-app';

export interface VGridProps {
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
}

/** vfGrid as a control. Events: "rowClick", "select", "sort", "page". */
export declare class VGrid extends VControl<VGridProps> {
  constructor(props?: VGridProps);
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
  setQuery(query: string): void;
  setLoading(loading: boolean): void;
  setTotal(total: number): void;
}

export interface VChartProps {
  type?: 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline';
  data?: Record<string, unknown>;
  label?: string;
  height?: number;
  width?: number;
  valueFormat?: Record<string, unknown>;
  legend?: boolean;
  dataTable?: boolean;
}

/** vfChart as a control. Events: "click". */
export declare class VChart extends VControl<VChartProps> {
  constructor(props?: VChartProps);
  on(event: 'click', fn: (e: VEvent<{ series: string | null; index: number; label: string | number; value: number | null }, this>) => void): this;
  getValue(): object;
  /** Never fires an event. */
  setValue(value: object): void;
  setData(data: object): void;
  setType(type: string): void;
  resize(): void;
}

declare const data: {
  readonly VGrid: typeof VGrid;
  readonly VChart: typeof VChart;
};
export default data;

declare module '../../layer1/types/vfunc' {
  interface Vf {
    readonly VGrid: typeof VGrid;
    readonly VChart: typeof VChart;
  }
}
