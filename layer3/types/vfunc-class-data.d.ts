// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class-data — the V* controls of the layer 2 data file (VGrid, VChart, VTree, VTransfer) and the
// forms with a grid, a chart, a frame or a tree in their body (D-051). Load it after vfunc-class.js
// and vfunc-ui-data.js. Kept in sync with layer3/catalog.json ("file": "data") and the exports of
// layer3/src/data.js (layer3/test/catalog.test.js). In the npm package this file sits next to
// vfunc-class.d.ts in types/.

import type { VControl, VEvent, VFrame, VLayoutChild, VLayoutFormProps, VMultiBodyFormProps, VSearchBodyForm, VMultiBodyForm } from './vfunc-class';

/** A column: key, label, align, sortable, render, and `format` ('number', 'date' or 'datetime': shown for the locale). */
export interface VGridColumn {
  key: string;
  label: unknown;
  align?: 'start' | 'center' | 'end';
  sortable?: boolean;
  render?: (row: any, index: number) => unknown;
  format?: 'number' | 'date' | 'datetime';
}

export interface VGridProps {
  columns?: VGridColumn[];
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

export interface VTreeProps {
  items?: unknown[];
  expanded?: unknown[];
  /** A check box for each item instead of a selected item. */
  checkable?: boolean;
  /** Ids of the checked items; with `cascade` a parent id stands for the items below it. */
  checked?: string[];
  /** A parent shows the state of the items below it (all, some, none) and checking it checks them. Default true. */
  cascade?: boolean;
  selected?: string;
  active?: string;
  label?: string;
}

/** vfTree as a control. Events: "select", "toggle", "check" (a checkable tree). */
export declare class VTree extends VControl<VTreeProps> {
  constructor(props?: VTreeProps);
  on(event: 'select', fn: (e: VEvent<{ id: string; item: unknown }, this>) => void): this;
  on(event: 'toggle', fn: (e: VEvent<{ id: string; open: boolean; expanded: string[] }, this>) => void): this;
  on(event: 'check', fn: (e: VEvent<{ id: string; checked: boolean; value: string[] }, this>) => void): this;
  /** The selected id, or null; a checkable tree: the checked ids. */
  getValue(): string | null;
  /** Never fires an event. */
  setValue(value: string | null): void;
  /** Every checked id (a checkable tree; with cascade the fully checked parents too). */
  getChecked(): string[];
  /** Never fires an event. */
  setChecked(ids: string[]): void;
  checkAll(): void;
  uncheckAll(): void;
  expand(id: string): void;
  collapse(id: string): void;
  toggle(id: string): void;
  expandAll(): void;
  collapseAll(): void;
  setItems(items: unknown[]): void;
}

export interface VTransferProps {
  /** Two more buttons move every item of a list at once. */
  allButtons?: boolean;
  items?: unknown[];
  value?: unknown[];
  checked?: unknown[];
  sourceTitle?: string;
  targetTitle?: string;
  label?: string;
}

/** vfTransfer as a control: two lists, the second one is the value. Events: "change". */
export declare class VTransfer extends VControl<VTransferProps> {
  constructor(props?: VTransferProps);
  on(event: 'change', fn: (e: VEvent<{ value: string[]; moved: string[]; to: "target" | "source" }, this>) => void): this;
  /** The keys in the chosen list. */
  getValue(): string[];
  /** Never fires an event. */
  setValue(value: string[]): void;
  getChecked(): string[];
  moveAll(to?: "target" | "source"): void;
  setItems(items: unknown[]): void;
}

// ---------------------------------------------------------------------------------------------
// Forms with a grid, a chart, a frame or a tree in their body (D-051)
//
// Each body is a pane made when the form builds its layout and kept in a field: grid, chart, frame
// (one body) or masterGrid, detailGrid, masterChart, detailChart, detailFrame (master and detail),
// tree. The class of a pane is a static of the form (Grid, Chart, Tree): set it to use another grid
// or chart class. A hook that gives data may return a promise; refreshControls() loads every pane
// (the search calls it again).
// ---------------------------------------------------------------------------------------------

export type VChartType = 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline';
/** What a chart takes ({ labels, series }), or a list of { label, value }. */
export type VChartRows = { labels: Array<string | number>; series: Array<{ name: string; data: number[] }> } | Array<{ label: string | number; value: number }>;
/** The point of a chart that was clicked. */
export interface VChartPoint { series: string | null; index: number; label: string | number; value: number | null }

export interface VSearchGridFormProps extends VLayoutFormProps {
  /** A small label above the body. */
  bodyTitle?: string;
  /** Rows per page of the grid. Default 10. */
  pageSize?: number;
  /** Rows can be selected (check boxes or radios): `form.grid.getSelection()` gives them. Default none. */
  selectable?: 'none' | 'single' | 'multiple';
}

/** A search form whose body is a grid. */
export declare class VSearchGridForm extends VSearchBodyForm {
  constructor(props?: VSearchGridFormProps);
  /** The class of the grid. Default VGrid. */
  static Grid: typeof VGrid;
  grid: VGrid | null;
  getGridColumns(): unknown[];
  getGridData(): unknown[] | Promise<unknown[]>;
  /** A row was clicked. */
  onGridRowClick(row: unknown, index: number, event: Event | null): void;
  /** The rows chosen with the check boxes or radios changed (see `selectable`). */
  onGridSelect(rows: unknown[], keys: string[], event: Event | null): void;
  refreshGrid(): Promise<void>;
}

export interface VSearchChartFormProps extends VLayoutFormProps {
  /** A small label above the body. */
  bodyTitle?: string;
  chartType?: VChartType;
}

/** A search form whose body is a chart. */
export declare class VSearchChartForm extends VSearchBodyForm {
  constructor(props?: VSearchChartFormProps);
  /** The class of the chart. Default VChart. */
  static Chart: typeof VChart;
  chart: VChart | null;
  getChartData(): VChartRows | Promise<VChartRows>;
  onChartClick(point: VChartPoint, event: Event | null): void;
  refreshChart(): Promise<void>;
}

export interface VSearchFrameFormProps extends VLayoutFormProps {
  /** A small label above the body. */
  bodyTitle?: string;
  /** A title on the frame. */
  frameTitle?: string;
}

/** A search form whose body is a frame for anything. */
export declare class VSearchFrameForm extends VSearchBodyForm {
  constructor(props?: VSearchFrameFormProps);
  frame: VFrame | null;
  /** What the frame shows (a VClass, instance or node). */
  getFrameLayout(): VLayoutChild;
}

export interface VSearchMasterDetailFormProps extends VMultiBodyFormProps {
  /** A small label above the body. */
  bodyTitle?: string;
  /** A small label above the second body. */
  body2Title?: string;
  /** Rows per page of the grids. Default 10. */
  pageSize?: number;
  /** The chart type of the master chart and, unless detailChartType is given, of the detail chart. */
  chartType?: VChartType;
  detailChartType?: VChartType;
  /** A title on the detail frame. */
  detailTitle?: string;
  /** Rows of the (master) grid can be selected. Default none. */
  selectable?: 'none' | 'single' | 'multiple';
  /** The same for the detail grid. */
  detailSelectable?: 'none' | 'single' | 'multiple';
}

/** A master grid and a detail grid. */
export declare class VSearchGridGridForm extends VMultiBodyForm {
  constructor(props?: VSearchMasterDetailFormProps);
  static Grid: typeof VGrid;
  masterGrid: VGrid | null;
  detailGrid: VGrid | null;
  getMasterGridColumns(): unknown[];
  getMasterGridData(): unknown[] | Promise<unknown[]>;
  getDetailGridColumns(): unknown[];
  /** Read what onMasterRowClick() kept. */
  getDetailGridData(): unknown[] | Promise<unknown[]>;
  onMasterRowClick(row: unknown, index: number, event: Event | null): void;
  /** The rows chosen with the check boxes or radios changed (see `selectable`). */
  onMasterGridSelect(rows: unknown[], keys: string[], event: Event | null): void;
  onDetailRowClick(row: unknown, index: number, event: Event | null): void;
  /** The rows chosen with the check boxes or radios changed (see `selectable`). */
  onDetailGridSelect(rows: unknown[], keys: string[], event: Event | null): void;
  refreshMasterGrid(): Promise<void>;
  refreshDetailGrid(): Promise<void>;
}

/** A master grid and a detail chart. */
export declare class VSearchGridChartForm extends VMultiBodyForm {
  constructor(props?: VSearchMasterDetailFormProps);
  static Grid: typeof VGrid;
  static Chart: typeof VChart;
  masterGrid: VGrid | null;
  detailChart: VChart | null;
  getMasterGridColumns(): unknown[];
  getMasterGridData(): unknown[] | Promise<unknown[]>;
  getDetailChartData(): VChartRows | Promise<VChartRows>;
  onMasterRowClick(row: unknown, index: number, event: Event | null): void;
  /** The rows chosen with the check boxes or radios changed (see `selectable`). */
  onMasterGridSelect(rows: unknown[], keys: string[], event: Event | null): void;
  onDetailChartClick(point: VChartPoint, event: Event | null): void;
  refreshMasterGrid(): Promise<void>;
  refreshDetailChart(): Promise<void>;
}

/** A master chart and a detail grid. */
export declare class VSearchChartGridForm extends VMultiBodyForm {
  constructor(props?: VSearchMasterDetailFormProps);
  static Grid: typeof VGrid;
  static Chart: typeof VChart;
  masterChart: VChart | null;
  detailGrid: VGrid | null;
  getMasterChartData(): VChartRows | Promise<VChartRows>;
  getDetailGridColumns(): unknown[];
  getDetailGridData(): unknown[] | Promise<unknown[]>;
  onMasterChartClick(point: VChartPoint, event: Event | null): void;
  onDetailRowClick(row: unknown, index: number, event: Event | null): void;
  /** The rows chosen with the check boxes or radios changed (see `selectable`). */
  onDetailGridSelect(rows: unknown[], keys: string[], event: Event | null): void;
  refreshMasterChart(): Promise<void>;
  refreshDetailGrid(): Promise<void>;
}

/** A master chart and a detail chart. */
export declare class VSearchChartChartForm extends VMultiBodyForm {
  constructor(props?: VSearchMasterDetailFormProps);
  static Chart: typeof VChart;
  masterChart: VChart | null;
  detailChart: VChart | null;
  getMasterChartData(): VChartRows | Promise<VChartRows>;
  getDetailChartData(): VChartRows | Promise<VChartRows>;
  onMasterChartClick(point: VChartPoint, event: Event | null): void;
  onDetailChartClick(point: VChartPoint, event: Event | null): void;
  refreshMasterChart(): Promise<void>;
  refreshDetailChart(): Promise<void>;
}

/** A master grid and a detail frame. */
export declare class VSearchGridFrameForm extends VMultiBodyForm {
  constructor(props?: VSearchMasterDetailFormProps);
  static Grid: typeof VGrid;
  masterGrid: VGrid | null;
  detailFrame: VFrame | null;
  getMasterGridColumns(): unknown[];
  getMasterGridData(): unknown[] | Promise<unknown[]>;
  /** What the detail frame shows; call refreshDetailFrame() to show it again. */
  getDetailFrameLayout(): VLayoutChild;
  onMasterRowClick(row: unknown, index: number, event: Event | null): void;
  /** The rows chosen with the check boxes or radios changed (see `selectable`). */
  onMasterGridSelect(rows: unknown[], keys: string[], event: Event | null): void;
  refreshMasterGrid(): Promise<void>;
  refreshDetailFrame(): void;
}

/** A master chart and a detail frame (the two bodies stacked by default). */
export declare class VSearchChartFrameForm extends VMultiBodyForm {
  constructor(props?: VSearchMasterDetailFormProps);
  static Chart: typeof VChart;
  masterChart: VChart | null;
  detailFrame: VFrame | null;
  getMasterChartData(): VChartRows | Promise<VChartRows>;
  getDetailFrameLayout(): VLayoutChild;
  onMasterChartClick(point: VChartPoint, event: Event | null): void;
  refreshMasterChart(): Promise<void>;
  refreshDetailFrame(): void;
}

export interface VTreeMasterFormProps extends VMultiBodyFormProps {
  /** A small label above the body. */
  bodyTitle?: string;
  /** A small label above the second body. */
  body2Title?: string;
  /** Ids of the open parents of the tree. */
  expanded?: unknown[];
  detailTitle?: string;
}

/** A tree in the body and its detail in the second body. */
export declare class VTreeMasterForm extends VMultiBodyForm {
  constructor(props?: VTreeMasterFormProps);
  /** The class of the tree. Default VTree. */
  static Tree: typeof VTree;
  tree: VTree | null;
  detailFrame: VFrame | null;
  /** The node that was chosen last. */
  selectedNode: unknown;
  /** Nested nodes: [{ id, label, children?, disabled? }]. */
  getTreeData(): unknown[] | Promise<unknown[]>;
  /** What the detail shows; call refreshDetail() to show it again. */
  getDetailLayout(): VLayoutChild;
  onTreeNodeClick(node: unknown, event: Event | null): void;
  refreshTree(): Promise<void>;
  refreshDetail(): void;
}

declare const data: {
  readonly VGrid: typeof VGrid;
  readonly VChart: typeof VChart;
  readonly VTree: typeof VTree;
  readonly VTransfer: typeof VTransfer;
  readonly VSearchGridForm: typeof VSearchGridForm;
  readonly VSearchChartForm: typeof VSearchChartForm;
  readonly VSearchFrameForm: typeof VSearchFrameForm;
  readonly VSearchGridGridForm: typeof VSearchGridGridForm;
  readonly VSearchGridChartForm: typeof VSearchGridChartForm;
  readonly VSearchChartGridForm: typeof VSearchChartGridForm;
  readonly VSearchChartChartForm: typeof VSearchChartChartForm;
  readonly VSearchGridFrameForm: typeof VSearchGridFrameForm;
  readonly VSearchChartFrameForm: typeof VSearchChartFrameForm;
  readonly VTreeMasterForm: typeof VTreeMasterForm;
};
export default data;

declare module '../../layer1/types/vfunc' {
  interface Vf {
    readonly VGrid: typeof VGrid;
    readonly VChart: typeof VChart;
    readonly VTree: typeof VTree;
    readonly VTransfer: typeof VTransfer;
    readonly VSearchGridForm: typeof VSearchGridForm;
    readonly VSearchChartForm: typeof VSearchChartForm;
    readonly VSearchFrameForm: typeof VSearchFrameForm;
    readonly VSearchGridGridForm: typeof VSearchGridGridForm;
    readonly VSearchGridChartForm: typeof VSearchGridChartForm;
    readonly VSearchChartGridForm: typeof VSearchChartGridForm;
    readonly VSearchChartChartForm: typeof VSearchChartChartForm;
    readonly VSearchGridFrameForm: typeof VSearchGridFrameForm;
    readonly VSearchChartFrameForm: typeof VSearchChartFrameForm;
    readonly VTreeMasterForm: typeof VTreeMasterForm;
  }
}
