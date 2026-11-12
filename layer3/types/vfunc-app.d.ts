// SPDX-License-Identifier: Apache-2.0
//
// vfunc-app — layer 3 of vfunc.js. The public API boundary of layer 3 (as types/vfunc.d.ts is for
// layer 1): PascalCase classes on top of the engine and layer 2. Kept in sync with
// layer3/catalog.json and the exports of layer3/src/index.js (layer3/test/catalog.test.js).
// In the npm package this file sits next to vfunc.d.ts in types/.

import type { SafeHtml, VfuncInstance } from '../../layer1/types/vfunc';

// ---------------------------------------------------------------------------------------------
// Metadata: what a form editor reads about a class (D-049 9)
// ---------------------------------------------------------------------------------------------

/** Types a property can have. */
export type VPropType = 'string' | 'number' | 'boolean' | 'enum' | 'array' | 'object' | 'function';

/** Property-panel widgets of a form editor. */
export type VPropEditor = 'text' | 'number' | 'boolean' | 'select' | 'date' | 'color' | 'json' | 'code';

/** What a hook is for. Only 'event' hooks react to the user. */
export type VHookKind = 'lifecycle' | 'render' | 'data' | 'event';

export interface VPropSpec {
  type: VPropType;
  /** Widget of the property panel. Default: chosen from `type`. */
  editor?: VPropEditor;
  default?: unknown;
  /** Allowed values, for `type: 'enum'` only. */
  options?: ReadonlyArray<string | number>;
}

export interface VMethodSpec {
  /** lowerCamelCase. */
  name: string;
  /** One line, for example `open(): void`. */
  signature?: string;
}

export interface VEventSpec {
  /** lowerCamelCase; the name `on()` takes. */
  name: string;
  /** Shape of `e.data`, for example `{ value: string }`. */
  data?: string;
}

export interface VHookSpec {
  name: string;
  kind: VHookKind;
}

/** A place of a container or template where an editor can put child components. */
export interface VRegionSpec {
  name: string;
}

/**
 * What a form editor reads about a class: its name, properties, methods, events, hooks and regions.
 * Descriptions are messages (`meta.<Class>.<key>`), not part of this object.
 */
export interface VClassMeta {
  /** PascalCase, optionally with the `ext.` prefix for classes of the app. A registered name is never replaced. */
  name: string;
  /** Name of the parent class. */
  extends?: string | null;
  category?: string;
  /** The layer 2 function this class wraps, for example `vfDatePicker`. */
  layer2?: string;
  /** True for classes that have getValue()/setValue(). */
  value?: boolean;
  props?: { [name: string]: VPropSpec };
  methods?: VMethodSpec[];
  events?: VEventSpec[];
  hooks?: VHookSpec[];
  regions?: VRegionSpec[];
}

/** A class with static metadata of its own. */
export interface VClassWithMeta {
  new (props?: any): any;
  readonly meta: VClassMeta;
}

// ---------------------------------------------------------------------------------------------
// VClass
// ---------------------------------------------------------------------------------------------

/** What a method named in delegates() receives. */
export interface VDelegateEvent<I = VClass> {
  sender: I;
  event: Event;
  eventType: string;
  /** The root (a bare event type) or the element with the data-action. */
  target: Element;
  id: string;
  data: Record<string, unknown>;
}

/** What an event handler of a control receives (the same shape as the layer 2 callbacks). `event` is null for changes made from code. */
export interface VEvent<D = Record<string, unknown>, I = VControl> {
  sender: I;
  event: Event | null;
  data: D;
}

/**
 * The base of layer 3: a thin class on top of vf.vfunc. Make a subclass with `class Foo extends
 * VClass` or, in ES5, `VClass.extend(members, { meta })`.
 *
 * Lifecycle: onInit → first draw (template) → makeControls → makeLayout → refreshControls → `ready`.
 * Each hook after onInit may return a promise; a hook that throws goes to onError and `ready` rejects.
 */
export declare class VClass<S extends object = Record<string, any>> {
  /** `props` becomes the state (functions are left out). */
  constructor(props?: Record<string, any>);

  /** What this class says about itself. A subclass must set its own before it is registered. */
  static readonly meta: VClassMeta;
  /** A subclass written without the class keyword. */
  static extend(members?: object, statics?: { meta?: VClassMeta; [name: string]: unknown }): VClassWithMeta & typeof VClass;
  /** Adds the class under `Class.meta.name`, freezes its metadata and returns the class. Throws when the name is taken. */
  static register<C extends VClassWithMeta>(Class: C): C;
  /** The class registered under `name`. */
  static get(name: string): VClassWithMeta | undefined;
  /** Metadata of the registered classes in registration order. */
  static list(filter?: { category?: string }): ReadonlyArray<VClassMeta>;
  /** `new Class(props)` for the class registered under `name`. Throws for an unknown name. */
  static create(name: string, props?: object): any;

  readonly props: Record<string, any>;
  /** The engine instance this class owns. */
  readonly vfunc: VfuncInstance;
  readonly $node: HTMLElement;
  readonly state: S;
  readonly refs: Record<string, HTMLElement>;
  readonly ids: Record<string, HTMLElement>;
  /** Settles after makeControls, makeLayout and refreshControls. Rejects when a hook threw. */
  readonly ready: Promise<this>;

  /** First hook, before anything is drawn. Return an object (or a promise of one) with more initial state. */
  onInit(props: Record<string, any>): void | Partial<S> | Promise<Partial<S>>;
  /** The markup for the current state, built with vf.html. Leave it out for a class that builds its DOM by hand. */
  template(state: S): SafeHtml | string;
  /** Event map: 'click save' is a click on [data-action="save"] and calls the method onSave; a bare 'click' listens on the root. */
  delegates(): { [key: string]: string | ((e: VDelegateEvent<this>) => void) };
  /** Tag of the root element. Default 'div'. */
  rootTag(): string;
  /** Attributes of the root for the current state; null or false removes one. */
  rootAttrs(state: S): { [name: string]: string | boolean | null | undefined };
  makeControls(): void | Promise<void>;
  makeLayout(): void | Promise<void>;
  refreshControls(): void | Promise<void>;
  /** The instance is in the page (after its children's onMount). */
  onMount(): void;
  /** After every draw. */
  onUpdate(): void;
  /** In destroy(), after the owned children are destroyed, while the root is still in the page. */
  onDestroy(): void;
  /** A hook threw. The default reports it on the console. */
  onError(err: unknown): void;

  /** The placeholder of a place for children; put it in template(). Kept, with its children, when the template is drawn again. */
  slot(ref: string, className?: string): SafeHtml;
  /**
   * Puts a child (a VClass or vfunc instance, or a DOM node) into the place `ref` (the root when left out).
   * Owned by default: destroyed with this instance or by remove(). `{ keep: true }` borrows it: it is
   * only taken out of the page, so you can mount it again. A DOM node is always borrowed.
   */
  add<C extends VClass | VfuncInstance | Node>(child: C, ref?: string, options?: { keep?: boolean }): C;
  /** Takes a child out: an owned child is destroyed, a borrowed one only removed. False when it is not a child. */
  remove(child: VClass | VfuncInstance | Node): boolean;
  children(): Array<VClass | VfuncInstance | Node>;
  setState(patch: Partial<S> | ((state: S) => Partial<S>)): void;
  refresh(): void;
  /** Adds a listener outside the root (document, window); destroy() removes it. Returns a function that removes it now. */
  listen(target: EventTarget, type: string, fn: (e: any) => void, options?: boolean | AddEventListenerOptions): () => void;
  /** Appends the root to a parent once `ready` has settled. */
  mount(parent: Element | string): Promise<this>;
  /** Destroys the owned children, calls onDestroy, releases the listeners and removes the root. Safe to call twice. */
  destroy(): void;
  /** The instance as data: `{ name, props, regions }`. */
  toJSON(): { name: string; props: Record<string, unknown>; regions: { [region: string]: unknown[] } };
}

// ---------------------------------------------------------------------------------------------
// VControl and the V* controls
// ---------------------------------------------------------------------------------------------

/** A VClass with props that can be read and changed, events and the disabled / readonly state. */
export declare class VControl<S extends object = Record<string, any>> extends VClass<S> {
  getProp(name: string): unknown;
  setProp(name: string, value: unknown): void;
  setProps(patch: Partial<S>): void;
  /** Puts changed props to work. The default sets the state; a wrapper also tells the instance inside. */
  applyProps(patch: Partial<S>): void;
  /** Calls `fn` when the control fires the event (a name from meta.events). */
  on(event: string, fn: (e: VEvent<any, this>) => void): this;
  /** Removes a handler given to on(); without `fn`, every handler of the event. */
  off(event: string, fn?: (e: VEvent<any, this>) => void): this;
  /** Fires an event. Controls call it; so can a subclass. */
  emit(event: string, domEvent?: Event | null, data?: Record<string, unknown>): void;
  isDisabled(): boolean;
  setDisabled(disabled: boolean): void;
  isReadonly(): boolean;
  setReadonly(readonly: boolean): void;
  getValue(): unknown;
  /** Never fires an event. */
  setValue(value: unknown): void;
}

export interface VButtonProps {
  label?: string;
  variant?: 'secondary' | 'primary' | 'danger' | 'ghost';
  size?: 'md' | 'sm' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  action?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  ariaLabel?: string;
}

/** vsButton as a control. Event: "click". */
export declare class VButton extends VControl<VButtonProps> {
  constructor(props?: VButtonProps);
  on(event: 'click', fn: (e: VEvent<{}, this>) => void): this;
}

export interface VRatingProps {
  value?: number;
  max?: number;
  readonly?: boolean;
  label?: string;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  hint?: string;
  error?: string;
}

/** vfRating as a control. Event: "change". */
export declare class VRating extends VControl<VRatingProps> {
  constructor(props?: VRatingProps);
  getValue(): number;
  setValue(value: number): void;
  on(event: 'change', fn: (e: VEvent<{ value: number }, this>) => void): this;
}

// ---------------------------------------------------------------------------------------------
// Containers
// ---------------------------------------------------------------------------------------------

export interface VBoxProps {
  gap?: 'none' | 'sm' | 'md' | 'lg';
  align?: 'stretch' | 'start' | 'center' | 'end';
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
  fill?: boolean;
}

/** The base of the boxes: gap, alignment, wrapping and filling. Use VVBox or VHBox. */
export declare class VBox<S extends VBoxProps = VBoxProps> extends VClass<S> {
  constructor(props?: VBoxProps);
  /** 'column' or 'row'; the subclass sets it. */
  static direction: 'column' | 'row';
}

/** Children in a column. */
export declare class VVBox extends VBox {}

/** Children in a row. */
export declare class VHBox extends VBox {}

export interface VFrameProps {
  title?: string;
  /** The body scrolls on its own. Default true. */
  scroll?: boolean;
}

/** One area with an optional title and a body (the place "body"). */
export declare class VFrame extends VClass<VFrameProps> {
  constructor(props?: VFrameProps);
}

export interface VSplitterProps {
  orientation?: 'horizontal' | 'vertical';
  /** The share of the first area, 0 to 1. Default 0.5. */
  ratio?: number;
  /** The smallest share of either area. Default 0.1. */
  min?: number;
  /** The accessible name of the bar. */
  label?: string;
}

/** Two areas ("first", "second") with a bar that moves by drag or arrow keys. */
export declare class VSplitter extends VClass<Required<Pick<VSplitterProps, 'orientation' | 'ratio' | 'min'>> & VSplitterProps> {
  constructor(props?: VSplitterProps);
  setRatio(ratio: number): void;
}

/** The area of a screen where forms are exchanged (the place "main"). */
export declare class VContainer extends VClass {
  /** Destroys the form that is in and puts the new one in. Resolves once the new form is ready. */
  load<C extends VClass = VClass>(Form: (new (props?: any) => C) | string, props?: Record<string, any>): Promise<C>;
  current(): VClass | null;
  clear(): void;
}

// ---------------------------------------------------------------------------------------------
// The package
// ---------------------------------------------------------------------------------------------

declare const app: {
  readonly VClass: typeof VClass;
  readonly VControl: typeof VControl;
  readonly VBox: typeof VBox;
  readonly VVBox: typeof VVBox;
  readonly VHBox: typeof VHBox;
  readonly VFrame: typeof VFrame;
  readonly VSplitter: typeof VSplitter;
  readonly VContainer: typeof VContainer;
  readonly VButton: typeof VButton;
  readonly VRating: typeof VRating;
};
export default app;

declare module '../../layer1/types/vfunc' {
  interface Vf {
    readonly VClass: typeof VClass;
    readonly VControl: typeof VControl;
    readonly VBox: typeof VBox;
    readonly VVBox: typeof VVBox;
    readonly VHBox: typeof VHBox;
    readonly VFrame: typeof VFrame;
    readonly VSplitter: typeof VSplitter;
    readonly VContainer: typeof VContainer;
    readonly VButton: typeof VButton;
    readonly VRating: typeof VRating;
  }
}
