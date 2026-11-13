// SPDX-License-Identifier: Apache-2.0
//
// vfEditorSun — the G-3 editor contract on SunEditor (MIT; load suneditor 2.x yourself).
//   <script>: vfunc.js, the SunEditor script and CSS, then vfunc-editor-sun.js
//   ES modules: import { vfEditorSun } from 'vfunc/adapters/editor-sun'
// The value is HTML typed by the user: clean it on the server before you show it to anyone.

import type { VfuncInstance } from '../../../layer1/types/vfunc';
import type { VfUiEvent } from '../vfunc-ui';

/** The editor contract (G-3): any editor adapter takes these props and has these methods. */
export interface VfEditorProps {
  /** The HTML. Default ''. */
  value?: string;
  /** Default 300px (a number is px). */
  height?: number | string;
  readonly?: boolean;
  placeholder?: string;
  /** The editor's accessible name. Default: the `editor.label` message. */
  label?: string;
  /** Called when the user changes the content (not when you call setValue). */
  onChange?: (e: VfUiEvent<{ value: string }>) => void;
  /** The vendor library; default the vendor's global. */
  lib?: unknown;
  /** Vendor options, merged over the adapter's. */
  options?: Record<string, unknown>;
  id?: string;
  ref?: string;
  className?: string;
}

export interface VfEditorMethods {
  getValue(): string;
  /** The text without the tags. */
  getText(): string;
  /** True when nothing is written (a picture, a table or a rule counts as written). */
  isEmpty(): boolean;
  /** Never fires onChange. */
  setValue(html: string): void;
  focus(): void;
  setReadonly(readonly: boolean): void;
  /** The vendor object after mount; null before and after. */
  readonly instance: unknown;
}

export interface VfEditorSunProps extends VfEditorProps {
  /** SunEditor's button list; default the toolbar of the pilot. */
  buttons?: string[][];
}

export declare function vfEditorSun(props?: VfEditorSunProps): VfuncInstance & VfEditorMethods;
export default vfEditorSun;

declare module '../../../layer1/types/vfunc' {
  interface Vf {
    readonly vfEditorSun: typeof vfEditorSun;
  }
}
