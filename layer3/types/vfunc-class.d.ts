// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class — layer 3 of vfunc.js. The public API boundary of layer 3 (as types/vfunc.d.ts is for
// layer 1): PascalCase classes on top of the engine and layer 2. Kept in sync with
// layer3/catalog.json and the exports of layer3/src/index.js (layer3/test/catalog.test.js).
// In the npm package this file sits next to vfunc.d.ts in types/.

import type { SafeHtml, VfuncInstance, Router, RouteContext } from '../../layer1/types/vfunc';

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
  /** The prop whose items (each with an `id`) name more places, one per item: the tabs of a tab container. */
  regionsFrom?: string;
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
  /** The version of vfunc-class (vf.version is the version of vfunc). */
  static version: string;
  /** A subclass written without the class keyword. */
  static extend(members?: object, statics?: { meta?: VClassMeta; [name: string]: unknown }): VClassWithMeta & typeof VClass;
  /** Adds the class under `Class.meta.name`, freezes its metadata and returns the class. Throws when the name is taken. */
  static register<C extends VClassWithMeta>(Class: C): C;
  /** The class registered under `name`. */
  static get(name: string): VClassWithMeta | undefined;
  /** Metadata of the registered classes in registration order: objects `{ name, … }`, not names. */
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
  /**
   * The instance as data: `{ name, props, regions }`. The values are those of the state, not copies:
   * functions in them (the classes in `routes`) are still there, and JSON.stringify drops them.
   */
  toJSON(): { name: string; props: Record<string, unknown>; regions: { [region: string]: unknown[] } };
}

// ---------------------------------------------------------------------------------------------
// VControl and the V* controls
// ---------------------------------------------------------------------------------------------

/** A VClass with props that can be read and changed, events and the disabled / readonly state. */
/** What VControl.define takes: how a control wraps a layer 2 function (the same description the V* controls of this package use). */
export interface VControlSpec {
  /** A catalog.json entry of this package; for your own control give `meta`. */
  name?: string;
  /** The metadata; `meta.layer2` names the wrapped function, `meta.props` the props passed to it. */
  meta?: VClassMeta;
  /** 'S': the function returns markup (vs*). 'P': it returns an instance (vf*, also the ones without a vs*). */
  tier: 'S' | 'P';
  /** Tier S: props the control sets itself. */
  force?: Record<string, unknown>;
  /** Tier S: control events from DOM events. `read` returns the data (or null to skip); `sync` writes keys of it back to the state. */
  events?: Array<{ event: string; dom: string; action?: string; read?: (e: VDelegateEvent) => Record<string, unknown> | null; sync?: string[] }>;
  /** Tier P: control event → the callback prop of the layer 2 function. */
  callbacks?: Record<string, string>;
  /** Tier P: a method of the control → the method of the instance it calls, when the names differ. */
  alias?: Record<string, string>;
  /** Tier P: the instance puts itself in document.body when it opens (dialogs, the toast region). */
  detached?: boolean;
  /** The state key of getValue/setValue. Default 'value'. */
  valueProp?: string;
}

export declare class VControl<S extends object = Record<string, any>> extends VClass<S> {
  /** Makes and registers a control around a layer 2 function. */
  static define(spec: VControlSpec): VClassWithMeta;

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

// <generated:controls>
// <generated:controls>
// <generated:controls>
// <generated:controls>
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

/** vsButton as a control. Events: "click". */
export declare class VButton extends VControl<VButtonProps> {
  constructor(props?: VButtonProps);
  on(event: 'click', fn: (e: VEvent<{}, this>) => void): this;
}

export interface VFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  control?: (args: { id: string; describedBy: string | null; invalid: boolean; required: boolean }) => SafeHtml;
}

/** vsField as a control. */
export declare class VField extends VControl<VFieldProps> {
  constructor(props?: VFieldProps);
}

export interface VInputProps {
  type?: 'text' | 'email' | 'tel' | 'url' | 'number' | 'search' | 'password' | 'date' | 'time' | 'datetime-local' | 'month' | 'week';
  value?: string;
  placeholder?: string;
  autocomplete?: string;
  inputmode?: string;
  pattern?: string;
  min?: string;
  max?: string;
  step?: string;
  minlength?: number;
  maxlength?: number;
  size?: 'md' | 'sm' | 'lg';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsInput as a control. Events: "input", "change". */
export declare class VInput extends VControl<VInputProps> {
  constructor(props?: VInputProps);
  on(event: 'input', fn: (e: VEvent<{ value: string }, this>) => void): this;
  on(event: 'change', fn: (e: VEvent<{ value: string }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
}

export interface VTextareaProps {
  value?: string;
  rows?: number;
  placeholder?: string;
  minlength?: number;
  maxlength?: number;
  size?: 'md' | 'sm' | 'lg';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsTextarea as a control. Events: "input", "change". */
export declare class VTextarea extends VControl<VTextareaProps> {
  constructor(props?: VTextareaProps);
  on(event: 'input', fn: (e: VEvent<{ value: string }, this>) => void): this;
  on(event: 'change', fn: (e: VEvent<{ value: string }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
}

export interface VSelectProps {
  options?: unknown[];
  value?: string | string[];
  placeholder?: string;
  multiple?: boolean;
  size?: 'md' | 'sm' | 'lg';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsSelect as a control. Events: "change". */
export declare class VSelect extends VControl<VSelectProps> {
  constructor(props?: VSelectProps);
  on(event: 'change', fn: (e: VEvent<{ value: string | string[] }, this>) => void): this;
  getValue(): string | string[];
  /** Never fires an event. */
  setValue(value: string | string[]): void;
}

export interface VCheckboxProps {
  checked?: boolean;
  value?: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsCheckbox as a control. Events: "change". */
export declare class VCheckbox extends VControl<VCheckboxProps> {
  constructor(props?: VCheckboxProps);
  on(event: 'change', fn: (e: VEvent<{ checked: boolean; value: string }, this>) => void): this;
  getValue(): boolean;
  /** Never fires an event. */
  setValue(value: boolean): void;
}

export interface VRadioGroupProps {
  options?: unknown[];
  value?: string;
  direction?: 'vertical' | 'horizontal';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsRadioGroup as a control. Events: "change". */
export declare class VRadioGroup extends VControl<VRadioGroupProps> {
  constructor(props?: VRadioGroupProps);
  on(event: 'change', fn: (e: VEvent<{ value: string }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
}

export interface VSwitchProps {
  checked?: boolean;
  value?: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsSwitch as a control. Events: "change". */
export declare class VSwitch extends VControl<VSwitchProps> {
  constructor(props?: VSwitchProps);
  on(event: 'change', fn: (e: VEvent<{ checked: boolean; value: string }, this>) => void): this;
  getValue(): boolean;
  /** Never fires an event. */
  setValue(value: boolean): void;
}

export interface VSliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vsSlider as a control. Events: "input", "change". */
export declare class VSlider extends VControl<VSliderProps> {
  constructor(props?: VSliderProps);
  on(event: 'input', fn: (e: VEvent<{ value: number }, this>) => void): this;
  on(event: 'change', fn: (e: VEvent<{ value: number }, this>) => void): this;
  getValue(): number;
  /** Never fires an event. */
  setValue(value: number): void;
}

export interface VProgressProps {
  value?: number;
  max?: number;
  label?: string;
  hint?: string;
  showValue?: boolean;
}

/** vsProgress as a control. */
export declare class VProgress extends VControl<VProgressProps> {
  constructor(props?: VProgressProps);
}

export interface VButtonGroupProps {
  buttons?: unknown[];
  label?: string;
  size?: 'md' | 'sm' | 'lg';
  attached?: boolean;
}

/** vsButtonGroup as a control. Events: "click". */
export declare class VButtonGroup extends VControl<VButtonGroupProps> {
  constructor(props?: VButtonGroupProps);
  on(event: 'click', fn: (e: VEvent<{ action: string }, this>) => void): this;
}

export interface VBadgeProps {
  label?: string;
  variant?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  dot?: boolean;
}

/** vsBadge as a control. */
export declare class VBadge extends VControl<VBadgeProps> {
  constructor(props?: VBadgeProps);
}

export interface VTagProps {
  label?: string;
  variant?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  value?: string;
  removable?: boolean;
  removeLabel?: string;
  disabled?: boolean;
}

/** vsTag as a control. Events: "remove". */
export declare class VTag extends VControl<VTagProps> {
  constructor(props?: VTagProps);
  on(event: 'remove', fn: (e: VEvent<{ value: string }, this>) => void): this;
}

export interface VAvatarProps {
  name?: string;
  src?: string;
  alt?: string;
  size?: 'md' | 'sm' | 'lg';
}

/** vsAvatar as a control. */
export declare class VAvatar extends VControl<VAvatarProps> {
  constructor(props?: VAvatarProps);
}

export interface VAlertProps {
  message?: string;
  title?: string;
  variant?: 'info' | 'success' | 'warning' | 'danger';
  dismissible?: boolean;
  dismissLabel?: string;
}

/** vsAlert as a control. Events: "dismiss". */
export declare class VAlert extends VControl<VAlertProps> {
  constructor(props?: VAlertProps);
  on(event: 'dismiss', fn: (e: VEvent<{}, this>) => void): this;
}

export interface VCardProps {
  title?: string;
  subtitle?: string;
  actions?: string;
  body?: string;
  footer?: string;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/** vsCard as a control. */
export declare class VCard extends VControl<VCardProps> {
  constructor(props?: VCardProps);
}

export interface VDescriptionsProps {
  items?: unknown[];
  columns?: 1 | 2 | 3 | 4;
  title?: string;
}

/** vsDescriptions as a control. */
export declare class VDescriptions extends VControl<VDescriptionsProps> {
  constructor(props?: VDescriptionsProps);
}

export interface VStatCardProps {
  label?: string;
  value?: string;
  format?: Record<string, unknown>;
  delta?: number;
  deltaLabel?: string;
  description?: string;
  icon?: string;
}

/** vsStatCard as a control. */
export declare class VStatCard extends VControl<VStatCardProps> {
  constructor(props?: VStatCardProps);
}

export interface VTimelineProps {
  items?: unknown[];
  timeFormat?: Record<string, unknown>;
}

/** vsTimeline as a control. */
export declare class VTimeline extends VControl<VTimelineProps> {
  constructor(props?: VTimelineProps);
}

export interface VEmptyStateProps {
  title?: string;
  description?: string;
  icon?: string;
  action?: string;
}

/** vsEmptyState as a control. */
export declare class VEmptyState extends VControl<VEmptyStateProps> {
  constructor(props?: VEmptyStateProps);
}

export interface VSkeletonProps {
  variant?: 'text' | 'rect' | 'circle';
  lines?: number;
}

/** vsSkeleton as a control. */
export declare class VSkeleton extends VControl<VSkeletonProps> {
  constructor(props?: VSkeletonProps);
}

export interface VSpinnerProps {
  label?: string;
  size?: 'md' | 'sm' | 'lg';
}

/** vsSpinner as a control. */
export declare class VSpinner extends VControl<VSpinnerProps> {
  constructor(props?: VSpinnerProps);
}

export interface VTooltipProps {
  text?: string;
  trigger?: SafeHtml | ((args: { describedBy: string }) => SafeHtml);
  placement?: 'top' | 'bottom' | 'start' | 'end';
}

/** vsTooltip as a control. */
export declare class VTooltip extends VControl<VTooltipProps> {
  constructor(props?: VTooltipProps);
}

export interface VNumberInputProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  size?: 'md' | 'sm' | 'lg';
  decrementLabel?: string;
  incrementLabel?: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfNumberInput as a control. Events: "change". */
export declare class VNumberInput extends VControl<VNumberInputProps> {
  constructor(props?: VNumberInputProps);
  on(event: 'change', fn: (e: VEvent<{ value: number | null }, this>) => void): this;
  getValue(): number | null;
  /** Never fires an event. */
  setValue(value: number | null): void;
}

export interface VSearchInputProps {
  value?: string;
  placeholder?: string;
  ariaLabel?: string;
  clearLabel?: string;
  size?: 'md' | 'sm' | 'lg';
  debounce?: number;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfSearchInput as a control. Events: "search", "clear". */
export declare class VSearchInput extends VControl<VSearchInputProps> {
  constructor(props?: VSearchInputProps);
  on(event: 'search', fn: (e: VEvent<{ value: string }, this>) => void): this;
  on(event: 'clear', fn: (e: VEvent<{}, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
  clear(): void;
  focus(): void;
}

export interface VPasswordInputProps {
  value?: string;
  visible?: boolean;
  autocomplete?: string;
  placeholder?: string;
  minlength?: number;
  maxlength?: number;
  size?: 'md' | 'sm' | 'lg';
  showLabel?: string;
  hideLabel?: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfPasswordInput as a control. Events: "change", "toggle". */
export declare class VPasswordInput extends VControl<VPasswordInputProps> {
  constructor(props?: VPasswordInputProps);
  on(event: 'input', fn: (e: VEvent<{ value: string }, this>) => void): this;
  on(event: 'change', fn: (e: VEvent<{ value: string }, this>) => void): this;
  on(event: 'toggle', fn: (e: VEvent<{ visible: boolean }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
  toggle(visible?: boolean): void;
}

export interface VChipsInputProps {
  value?: unknown[];
  placeholder?: string;
  max?: number;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfChipsInput as a control. Events: "change". */
export declare class VChipsInput extends VControl<VChipsInputProps> {
  constructor(props?: VChipsInputProps);
  on(event: 'change', fn: (e: VEvent<{ value: string[] }, this>) => void): this;
  getValue(): string[];
  /** Never fires an event. */
  setValue(value: string[]): void;
  addChip(text: string): boolean;
  removeChip(text: string): void;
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

/** vfRating as a control. Events: "change". */
export declare class VRating extends VControl<VRatingProps> {
  constructor(props?: VRatingProps);
  on(event: 'change', fn: (e: VEvent<{ value: number }, this>) => void): this;
  getValue(): number;
  /** Never fires an event. */
  setValue(value: number): void;
}

export interface VFileInputProps {
  /** The chosen files. */
  value?: File[];
  label?: string;
  hint?: string;
  error?: string;
  /** What the file dialog offers and what is taken: ".xlsx,image/*,application/pdf". Every file when absent. */
  accept?: string;
  multiple?: boolean;
  /** The biggest file in bytes. */
  maxSize?: number;
  /** The most files when `multiple`. */
  maxFiles?: number;
  required?: boolean;
  name?: string;
  buttonLabel?: string;
  emptyText?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/**
 * Choose one file or several: a button opens the file dialog, the area around it takes dropped files, and the
 * chosen ones are listed with a button to remove each. It checks `accept`, `maxSize` and `maxFiles`, reads and sends
 * nothing: use the File objects of `getValue()`. Events: "change", "remove", "reject".
 */
export declare class VFileInput extends VControl<VFileInputProps> {
  constructor(props?: VFileInputProps);
  on(event: 'change', fn: (e: VEvent<{ files: File[] }, this>) => void): this;
  on(event: 'remove', fn: (e: VEvent<{ file: File }, this>) => void): this;
  on(event: 'reject', fn: (e: VEvent<{ file: File; reason: 'type' | 'size' | 'count'; message: string }, this>) => void): this;
  getValue(): File[];
  /** Never fires an event. Takes File objects, one File, or null (nothing). */
  setValue(value: File[] | File | null): void;
  /** Opens the file dialog. */
  open(): void;
  /** Removes every chosen file (fires "change"). */
  clear(): void;
  focus(): void;
}

export interface VSelectButtonProps {
  options?: unknown[];
  value?: string;
  multiple?: boolean;
  label?: string;
  ariaLabel?: string;
  name?: string;
  disabled?: boolean;
  hint?: string;
  error?: string;
  size?: 'md' | 'sm' | 'lg';
}

/** vfSelectButton as a control. Events: "change". */
export declare class VSelectButton extends VControl<VSelectButtonProps> {
  constructor(props?: VSelectButtonProps);
  on(event: 'change', fn: (e: VEvent<{ value: string | string[] }, this>) => void): this;
  getValue(): string | number | Array<string | number>;
  /** Never fires an event. */
  setValue(value: string | number | Array<string | number>): void;
}

export interface VMaskedInputProps {
  mask?: string;
  value?: string;
  placeholder?: string;
  autocomplete?: string;
  size?: 'md' | 'sm' | 'lg';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfMaskedInput as a control. Events: "input", "change". */
export declare class VMaskedInput extends VControl<VMaskedInputProps> {
  constructor(props?: VMaskedInputProps);
  on(event: 'input', fn: (e: VEvent<{ value: string; raw: string }, this>) => void): this;
  on(event: 'change', fn: (e: VEvent<{ value: string; raw: string }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
  getRawValue(): string;
}

export interface VDatePickerProps {
  value?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  size?: 'md' | 'sm' | 'lg';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfDatePicker as a control. Events: "change". */
export declare class VDatePicker extends VControl<VDatePickerProps> {
  constructor(props?: VDatePickerProps);
  on(event: 'change', fn: (e: VEvent<{ value: string; date: Date | null }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
  getDate(): Date | null;
}

export interface VTimePickerProps {
  value?: string;
  min?: string;
  max?: string;
  step?: number;
  placeholder?: string;
  size?: 'md' | 'sm' | 'lg';
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  readonly?: boolean;
}

/** vfTimePicker as a control. Events: "change". */
export declare class VTimePicker extends VControl<VTimePickerProps> {
  constructor(props?: VTimePickerProps);
  on(event: 'change', fn: (e: VEvent<{ value: string }, this>) => void): this;
  getValue(): string;
  /** Never fires an event. */
  setValue(value: string): void;
}

export interface VDateRangePickerProps {
  start?: string;
  end?: string;
  min?: string;
  max?: string;
  names?: unknown[];
  label?: string;
  startLabel?: string;
  endLabel?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  hint?: string;
  error?: string;
}

/** vfDateRangePicker as a control. Events: "change". */
export declare class VDateRangePicker extends VControl<VDateRangePickerProps> {
  constructor(props?: VDateRangePickerProps);
  on(event: 'change', fn: (e: VEvent<{ start: string; end: string; startDate: Date | null; endDate: Date | null }, this>) => void): this;
  getValue(): { start: string; end: string };
  /** Never fires an event. */
  setValue(value: { start: string; end: string }): void;
}

export interface VListViewProps {
  items?: unknown[];
  /** Markup inside one row. Do not return the `<li>`: it is drawn around your markup. */
  render?: (item: any, index: number) => SafeHtml;
  /** Default 'id'; an item without it has its index as the key ('0'). "select" gives the key as `value`. */
  itemKey?: string;
  selectable?: 'none' | 'single' | 'multiple';
  selected?: string;
  label?: string;
  emptyText?: string;
}

/** vfListView as a control. Events: "select". */
export declare class VListView extends VControl<VListViewProps> {
  constructor(props?: VListViewProps);
  on(event: 'select', fn: (e: VEvent<{ value: string | string[]; items: unknown[] }, this>) => void): this;
  getValue(): string | string[] | null;
  /** Never fires an event. */
  setValue(value: string | string[] | null): void;
  setItems(items: unknown[]): void;
}

export interface VCarouselProps {
  items?: unknown[];
  label?: string;
  index?: number;
  loop?: boolean;
  autoplay?: number;
  showDots?: boolean;
}

/** vfCarousel as a control. Events: "change". */
export declare class VCarousel extends VControl<VCarouselProps> {
  constructor(props?: VCarouselProps);
  on(event: 'change', fn: (e: VEvent<{ index: number }, this>) => void): this;
  getValue(): number;
  /** Never fires an event. */
  setValue(value: number): void;
  next(): void;
  prev(): void;
  goTo(index: number): void;
  play(): void;
  pause(): void;
}

export interface VBreadcrumbProps {
  items?: unknown[];
  label?: string;
}

/** vsBreadcrumb as a control. */
export declare class VBreadcrumb extends VControl<VBreadcrumbProps> {
  constructor(props?: VBreadcrumbProps);
}

export interface VPaginationProps {
  total?: number;
  page?: number;
  pageSize?: number;
  siblings?: number;
  label?: string;
}

/** vfPagination as a control. Events: "change". */
export declare class VPagination extends VControl<VPaginationProps> {
  constructor(props?: VPaginationProps);
  on(event: 'change', fn: (e: VEvent<{ page: number }, this>) => void): this;
  getValue(): number;
  /** Never fires an event. */
  setValue(value: number): void;
  setTotal(total: number): void;
}

export interface VTabsProps {
  tabs?: unknown[];
  active?: string;
  label?: string;
}

/** vfTabs as a control. Events: "change". */
export declare class VTabs extends VControl<VTabsProps> {
  constructor(props?: VTabsProps);
  on(event: 'change', fn: (e: VEvent<{ id: string; index: number }, this>) => void): this;
  getValue(): string | null;
  /** Never fires an event. */
  setValue(value: string | null): void;
  /** Like a click on the tab: fires "change" when the tab changes (setValue never does). */
  select(id: string): void;
}

export interface VAccordionProps {
  items?: unknown[];
  open?: unknown[];
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  multiple?: boolean;
}

/** vfAccordion as a control. Events: "toggle". */
export declare class VAccordion extends VControl<VAccordionProps> {
  constructor(props?: VAccordionProps);
  on(event: 'toggle', fn: (e: VEvent<{ id: string; open: boolean; openIds: string[] }, this>) => void): this;
  getValue(): string[];
  /** Never fires an event. */
  setValue(value: string[]): void;
  open(id: string): void;
  close(id: string): void;
  toggle(id: string): void;
}

export interface VStepperProps {
  steps?: unknown[];
  active?: number;
  clickable?: boolean;
  label?: string;
}

/** vfStepper as a control. Events: "change". */
export declare class VStepper extends VControl<VStepperProps> {
  constructor(props?: VStepperProps);
  on(event: 'change', fn: (e: VEvent<{ index: number }, this>) => void): this;
  getValue(): number;
  /** Never fires an event. */
  setValue(value: number): void;
  next(): void;
  prev(): void;
  goTo(index: number): void;
}

export interface VModalProps {
  title?: string;
  label?: string;
  /** Text, markup (vf.html) or an instance; for a VClass give its `vfunc`. */
  content?: string | SafeHtml | VfuncInstance;
  footer?: string | SafeHtml | VfuncInstance;
  size?: 'md' | 'sm' | 'lg';
  dismissible?: boolean;
  initialFocus?: string;
  closeLabel?: string;
}

/** vfModal as a control. Events: "open", "close", "action". */
export declare class VModal extends VControl<VModalProps> {
  constructor(props?: VModalProps);
  on(event: 'open', fn: (e: VEvent<{}, this>) => void): this;
  on(event: 'close', fn: (e: VEvent<{ reason: string }, this>) => void): this;
  on(event: 'action', fn: (e: VEvent<{ action: string }, this>) => void): this;
  open(): void;
  close(reason?: string): void;
  isOpen(): boolean;
  /**
   * Opens a VClass in a modal and resolves with what it gives to `finish(value)` (its props get `finish`), or
   * undefined when the dialog was dismissed. Modal and class are destroyed after the closing.
   */
  static open<R = unknown>(Content: new (props: any) => VClass<any>, props?: object, options?: { title?: string; size?: 'sm' | 'md' | 'lg'; dismissible?: boolean }): Promise<R | undefined>;
}

export interface VDrawerProps {
  title?: string;
  label?: string;
  /** Text, markup (vf.html) or an instance; for a VClass give its `vfunc`. */
  content?: string | SafeHtml | VfuncInstance;
  footer?: string | SafeHtml | VfuncInstance;
  size?: 'md' | 'sm' | 'lg';
  dismissible?: boolean;
  initialFocus?: string;
  closeLabel?: string;
  side?: 'end' | 'start' | 'bottom';
}

/** vfDrawer as a control. Events: "open", "close", "action". */
export declare class VDrawer extends VControl<VDrawerProps> {
  constructor(props?: VDrawerProps);
  on(event: 'open', fn: (e: VEvent<{}, this>) => void): this;
  on(event: 'close', fn: (e: VEvent<{ reason: string }, this>) => void): this;
  on(event: 'action', fn: (e: VEvent<{ action: string }, this>) => void): this;
  open(): void;
  close(reason?: string): void;
  isOpen(): boolean;
}

export interface VConfirmProps {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
}

/** vfConfirm as a control. */
export declare class VConfirm extends VControl<VConfirmProps> {
  constructor(props?: VConfirmProps);
  open(): Promise<boolean>;
  close(reason?: string): void;
  isOpen(): boolean;
}

export interface VToastProps {
  position?: 'bottom-end' | 'bottom-start' | 'bottom-center' | 'top-end' | 'top-start' | 'top-center';
  duration?: number;
  max?: number;
  label?: string;
}

/** vfToast as a control. */
export declare class VToast extends VControl<VToastProps> {
  constructor(props?: VToastProps);
  show(options: object): string;
  dismiss(id: string): void;
  clear(): void;
  /**
   * A short message that goes away by itself, in one region for the whole app (made on the first call).
   * variant: 'info' (default), 'success', 'warning', 'danger'. Plain text only.
   */
  static notify(message: string, variant?: 'info' | 'success' | 'warning' | 'danger', options?: { duration?: number; position?: string }): Promise<unknown>;
}

export interface VDropdownProps {
  trigger?: Record<string, unknown>;
  items?: unknown[];
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
  label?: string;
}

/** vfDropdown as a control. Events: "select". */
export declare class VDropdown extends VControl<VDropdownProps> {
  constructor(props?: VDropdownProps);
  on(event: 'select', fn: (e: VEvent<{ action: string | undefined; item: unknown }, this>) => void): this;
  open(): void;
  close(): void;
  isOpen(): boolean;
}

export interface VPopoverProps {
  trigger?: Record<string, unknown>;
  content?: string;
  title?: string;
  label?: string;
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
}

/** vfPopover as a control. Events: "open", "close". */
export declare class VPopover extends VControl<VPopoverProps> {
  constructor(props?: VPopoverProps);
  on(event: 'open', fn: (e: VEvent<{}, this>) => void): this;
  on(event: 'close', fn: (e: VEvent<{ reason: string }, this>) => void): this;
  open(): void;
  close(): void;
  isOpen(): boolean;
}

export interface VSplitButtonProps {
  label?: string;
  action?: string;
  items?: unknown[];
  variant?: 'secondary' | 'primary' | 'danger' | 'ghost';
  size?: 'md' | 'sm' | 'lg';
  disabled?: boolean;
  menuLabel?: string;
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
}

/** vfSplitButton as a control. Events: "click", "select". */
export declare class VSplitButton extends VControl<VSplitButtonProps> {
  constructor(props?: VSplitButtonProps);
  on(event: 'click', fn: (e: VEvent<{ action: string | undefined }, this>) => void): this;
  on(event: 'select', fn: (e: VEvent<{ action: string | undefined; item: unknown }, this>) => void): this;
  open(): void;
  close(): void;
  isOpen(): boolean;
}

export interface VTableProps {
  columns?: unknown[];
  data?: unknown[];
  sort?: Record<string, unknown>;
  rowKey?: string;
  selected?: unknown[];
  caption?: string;
  emptyText?: string;
  loading?: boolean;
  indexBase?: number;
}

/** vsTable as a control. Events: "sort", "rowClick". */
export declare class VTable extends VControl<VTableProps> {
  constructor(props?: VTableProps);
  on(event: 'sort', fn: (e: VEvent<{ key: string }, this>) => void): this;
  on(event: 'rowClick', fn: (e: VEvent<{ key: string }, this>) => void): this;
}

export interface VSparklineProps {
  data?: unknown[];
  type?: 'line' | 'bar';
  label?: string;
  format?: Record<string, unknown>;
}

/** vsSparkline as a control. */
export declare class VSparkline extends VControl<VSparklineProps> {
  constructor(props?: VSparklineProps);
}
// </generated:controls>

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
// Tabs
// ---------------------------------------------------------------------------------------------

export interface VTabItem {
  id: string;
  label: string;
  disabled?: boolean;
}

export interface VTabBarProps {
  /** Base of the tab ids (a tab container uses it to link its panels); generated when absent. */
  id?: string;
  tabs?: VTabItem[];
  active?: string;
  label?: string;
}

/** The tabs without panels, as a row. Wraps vfTabs with panels: false. Event: "change". */
export declare class VTabBar extends VControl<VTabBarProps> {
  constructor(props?: VTabBarProps);
  on(event: 'change', fn: (e: VEvent<{ id: string; index: number }, this>) => void): this;
  getValue(): string | null;
  setValue(value: string | null): void;
  /** Like a click on the tab: fires "change" when the tab changes (setValue never does). */
  select(id: string): void;
}

/** A row of tabs; left and right arrow keys. */
export declare class VHTabBar extends VTabBar {}

/** A column of tabs; up and down arrow keys. */
export declare class VVTabBar extends VTabBar {}

export interface VTabProps extends VBoxProps {
  tabs?: VTabItem[];
  active?: string;
  label?: string;
}

/**
 * A tab bar above one panel per tab. The places are the ids of the tabs: add(child, 'profile') puts
 * the child in that tab's panel, and it stays alive while the tab is hidden. `static TabBar` is the
 * bar class (VHTabBar).
 */
export declare class VTab extends VVBox {
  constructor(props?: VTabProps);
  static TabBar: typeof VTabBar;
  /** Shows the panel of a tab and calls onSelect (the hook runs for select() and for the user alike). */
  select(id: string): void;
  /** The id of the tab that is shown. */
  getValue(): string | null;
  /** A tab was chosen, by the bar or by select(). */
  onSelect(id: string, index: number): void;
}

/** VTab with the bar at the side (VVTabBar). */
export declare class VSideTab extends VTab {}

// ---------------------------------------------------------------------------------------------
// Layout templates
// ---------------------------------------------------------------------------------------------

/** What a place hook returns: something to put in the place, or nothing. */
export type VLayoutChild = VClass | VfuncInstance | Node | null | void;

export interface VLayoutFormProps {
  /** A heading above the place "title". */
  title?: string;
}

/**
 * A screen of places (title, search, bodyInfo, bodyInfoButtons, body, bodyButtons, body2Info,
 * body2InfoButtons, body2, body2Buttons, globalButtons, footer). A subclass makes its controls in
 * makeControls() and returns them from the hook of each place. makeLayout() is sealed: it draws the
 * places and puts what the hooks return in them; do not override it.
 */
export declare class VLayoutForm<S extends object = VLayoutFormProps> extends VClass<S> {
  constructor(props?: VLayoutFormProps);
  /** The places this class has, in order. */
  static areas: ReadonlyArray<string>;
  getTitleLayout(): VLayoutChild;
  getSearchLayout(): VLayoutChild;
  getBodyInfoLayout(): VLayoutChild;
  getBodyInfoButtonsLayout(): VLayoutChild;
  getBodyLayout(): VLayoutChild;
  getBodyButtonsLayout(): VLayoutChild;
  getBody2InfoLayout(): VLayoutChild;
  getBody2InfoButtonsLayout(): VLayoutChild;
  getBody2Layout(): VLayoutChild;
  getBody2ButtonsLayout(): VLayoutChild;
  getGlobalButtonsLayout(): VLayoutChild;
  getFooterLayout(): VLayoutChild;
}

/** Title, one body with its info line and buttons, global buttons and a footer. */
export declare class VSingleBodyForm extends VLayoutForm {}

/**
 * VSingleBodyForm with a search bar: getSearchFields() gives the fields, the bar adds a Search and a
 * Reset button (messages layoutForm.search, layoutForm.reset), and Search or Enter in a field calls
 * onSearch(), which loads the data again with refreshControls() by default.
 */
export declare class VSearchBodyForm extends VSingleBodyForm {
  /** true: no search bar when getSearchFields() gives nothing. */
  static searchOptional?: boolean;
  /** The fields of the search bar. */
  getSearchFields(): VLayoutChild;
  /** Runs the search; the Search button shows it is busy. Resolves when onSearch() is done. */
  search(): Promise<void>;
  /** What a search does. May return a promise. */
  onSearch(): void | Promise<unknown>;
  /** The Reset button was pressed. Empty by default: clear the fields and call search(). */
  onReset(): void;
}

export interface VMultiBodyFormProps extends VLayoutFormProps {
  /** 'horizontal': the two bodies side by side. Default: stacked. */
  split?: 'horizontal' | 'vertical';
}

/** A master-detail screen: the master in the body, the detail in the second body. */
export declare class VMultiBodyForm extends VSearchBodyForm {
  constructor(props?: VMultiBodyFormProps);
  /** The item of the master that is chosen, set by masterSelected(). */
  master: unknown;
  /** Call it when the user chooses an item of the master. */
  masterSelected(item: unknown): unknown;
  /** An item of the master was chosen: load and show its detail. */
  onMasterSelect(item: unknown): void | Promise<unknown>;
}

export interface VDashboardFormProps extends VLayoutFormProps {
  /** Cards per row, 1 to 4. Default 3. */
  columns?: 1 | 2 | 3 | 4;
}

/** A title and a grid of cards (the place "cards"). */
export declare class VDashboardForm extends VLayoutForm<VDashboardFormProps> {
  getKpiCards(): object[] | Promise<object[]>;
  getWidgets(): VWidget[] | Promise<VWidget[]>;
  refreshDashboard(): Promise<void>;
  constructor(props?: VDashboardFormProps);
  getCardsLayout(): VLayoutChild;
}

/** One section of a VSectionForm. */
export interface VSectionSpec<B = any, D = any> {
  /** Letters, digits, "_" and "-"; the place of the body. */
  id: string;
  title?: string;
  /** A table, a grid, a chart, a form … (a VClass or vfunc instance or a DOM node). */
  body?: B;
  /** Buttons at the right of the heading (one instance or node). */
  buttons?: VLayoutChild;
  /** Loads the section; may return a promise. */
  load?(body: B, form: VSectionForm): D | Promise<D> | void | Promise<void>;
  /** Gets what load() resolved with, only when no later load of the section has started. */
  show?(body: B, data: D): void;
  visible?: boolean;
}

/** A title and any number of sections one under the other, each loaded on its own. */
export declare class VSectionForm extends VLayoutForm<VLayoutFormProps> {
  constructor(props?: VLayoutFormProps);
  getSections(): VSectionSpec[];
  reload(id?: string): Promise<void>;
  section(id: string): any;
  addSection(spec: VSectionSpec): void;
  removeSection(id: string): boolean;
  showSection(id: string, visible?: boolean): void;
  scrollToSection(id: string): void;
  onSectionError(id: string, err: unknown): void;
}

/** A box of a VDashboardForm. */
export interface VWidget {
  title?: string;
  body?: VLayoutChild;
  /** How many columns it takes. */
  span?: number;
}

export interface VToolbarItem {
  key: string;
  label?: string;
  preset?: 'add' | 'remove' | 'save' | 'refresh' | 'excelDownload' | 'excelUpload';
  variant?: string;
  size?: 'sm' | 'md' | 'lg';
  align?: 'start' | 'center' | 'end';
  disabled?: boolean;
  hidden?: boolean;
  confirm?: boolean | string;
  /** The button opens the file dialog and gives the file to onClick. */
  upload?: boolean;
  /** false: no busy look while onClick's promise runs (it still does not run twice). */
  busy?: boolean;
  accept?: string;
  onClick?(file: File | undefined, key: string): unknown;
}

export interface VToolbarProps {
  label?: string;
  items?: VToolbarItem[];
}

/** A row of buttons with start, center and end places. */
export declare class VToolbar extends VClass<VToolbarProps> {
  constructor(props?: VToolbarProps);
  onAction(key: string, file?: File): unknown;
  button(key: string): VButton | null;
  setDisabled(key: string, disabled?: boolean): void;
  setHidden(key: string, hidden?: boolean): void;
}

export interface VRecordField {
  key: string;
  label?: string;
  type?: 'text' | 'email' | 'number' | 'tel' | 'url' | 'date' | 'password' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'switch';
  options?: unknown[];
  value?: unknown;
  required?: boolean;
  readonly?: boolean;
  hint?: string;
  placeholder?: string;
  maxlength?: number;
  rows?: number;
  span?: 1 | 2;
  validate?(value: any, values: Record<string, any>): string | void;
  /** An instance with getValue() and setValue(), instead of a type. */
  control?: any;
}

export interface VRecordFormProps {
  fields?: VRecordField[];
  values?: Record<string, unknown>;
  columns?: 1 | 2;
  saveLabel?: string;
  cancelLabel?: string;
  cancelable?: boolean;
  save?(values: Record<string, any>): unknown;
  /** Given by VModal.open: closes the dialog. */
  finish?(value?: unknown): void;
}

/** A form that adds or changes one record. */
export declare class VRecordForm extends VClass<VRecordFormProps> {
  constructor(props?: VRecordFormProps);
  getFields(): VRecordField[];
  save(values: Record<string, any>): unknown;
  onSaved(result: unknown, values: Record<string, any>): void;
  onSaveError(err: unknown): void;
  errorMessage(err: unknown): string;
  onCancel(): void;
  submit(): Promise<boolean>;
  getValues(): Record<string, unknown>;
  setValues(values: Record<string, unknown>): void;
  field(key: string): any;
  showErrors(fields?: Record<string, string>, message?: string): void;
}

export interface VErrorFormProps {
  /** 403, 404, 500, 503, 0 for the network. */
  status?: number;
  title?: string;
  message?: string;
  reference?: string;
  className?: string;
  retry?(): void;
  home?(): void;
  back?(): void;
  signIn?(): void;
}

/** What is shown when a screen cannot be shown. */
export declare class VErrorForm extends VClass<VErrorFormProps> {
  constructor(props?: VErrorFormProps);
  textFor(status?: number): [string, string];
}

export interface VTabFrameFormProps extends VLayoutFormProps {
  tabs?: VTabItem[];
  active?: string;
  label?: string;
}

/** A title and tabs; the places of the tabs are their ids. `static Tab` is VTab (VSideTab for a side bar). */
export declare class VTabFrameForm extends VLayoutForm<VTabFrameFormProps> {
  /** The tabs; the default is the prop `tabs`. */
  getTabPanels(): VTabItem[];
  /** What a tab shows, made when the tab is first shown. */
  getTabContent(id: string): VLayoutChild;
  refreshTab(id?: string): void;
  constructor(props?: VTabFrameFormProps);
  static Tab: typeof VTab;
  select(id: string): void;
  /** A tab was chosen: its id and position. */
  onTabSelect(id: string, index: number): void;
}

// ---------------------------------------------------------------------------------------------
// The shell
// ---------------------------------------------------------------------------------------------

export interface VNavItem {
  id: string;
  label: string;
  /** An app path or URL; a leaf with an href is a link, without it a button. */
  href?: string;
  disabled?: boolean;
  children?: VNavItem[];
}

export interface VNavTreeProps {
  items?: VNavItem[];
  /** The id of the current item (aria-current="page"); its groups are opened when it is set. */
  current?: string;
  /** The ids of the open groups. */
  expanded?: string[];
  /** The accessible name of the menu. */
  label?: string;
}

/**
 * The menu as a tree of links: a <nav> with lists, links for leaves and buttons with aria-expanded
 * for groups. One item is in the tab order; arrow keys move between the visible items (right opens
 * or goes in, left closes or goes to the parent). Event: "select".
 */
export declare class VNavTree extends VControl<VNavTreeProps> {
  constructor(props?: VNavTreeProps);
  on(event: 'select', fn: (e: VEvent<{ id: string; href: string | null }, this>) => void): this;
  /** The id of the current item. */
  getValue(): string | undefined;
  /** Makes this item current (its groups open); no "select" event. */
  setValue(id: string): void;
  expand(id: string): void;
  collapse(id: string): void;
  toggle(id: string, open?: boolean): void;
}

export interface VMenuItem {
  id: string;
  label: string;
  /** An app path of `routes`; becomes a link the router follows. */
  route?: string;
  disabled?: boolean;
  children?: VMenuItem[];
}

/** A form class, or the name of a registered class. */
export type VRouteTarget = (new (props?: any) => VClass) | string;

export interface VApplicationProps {
  /** The text in the header. */
  title?: string;
  menu?: VMenuItem[];
  /** { pattern: form }, patterns as in vf.router ('/users/:id'). Kept from the constructor, since classes are not state. */
  routes?: Record<string, VRouteTarget>;
  /** The form for any other path. */
  notFound?: VRouteTarget;
  /** 'hash' (any static server, IE) or 'history'. Default 'hash'. */
  mode?: 'hash' | 'history';
  base?: string;
  /** Where canEnter's refusal goes (unless it is the path that was refused). */
  deniedRoute?: string;
  /** The sidebar starts closed. */
  collapsed?: boolean;
  /** Show the vfunc mark (`vf.vsMark('class')`, layer 2) after the title: the app says it is built on layer 3. Default false. */
  mark?: boolean;
}

/** What a form of a route gets as props. */
export interface VRouteProps {
  params: Record<string, string>;
  query: Record<string, string>;
  path: string;
  route: string | null;
}

/**
 * The shell of an app: a header (title, menu button, the place "header"), a sidebar (the menu and the
 * place "sidebar"), the main area (a VContainer) and a footer. It owns a vf.router; each route's form
 * is loaded by the container with VRouteProps. makeLayout() is sealed: put your controls in the
 * places in makeControls(). A client-side check is never access control: authorize on the server.
 */
export declare class VApplication extends VClass<VApplicationProps> {
  /** The error form of the app. */
  static ErrorForm: typeof VErrorForm;
  onUnauthorized(ctx: RouteContext, err: unknown): boolean;
  showError(err?: unknown, options?: VErrorFormProps): VErrorForm;
  constructor(props?: VApplicationProps);
  readonly router: Router;
  readonly container: VContainer;
  readonly nav: VNavTree;
  /**
   * Before a form is loaded: true to go on, false to refuse, a path to go to instead. May return a promise.
   * Asked for a path of `routes`, and for any other path only when `notFound` is given: a path in neither
   * loads nothing and is not asked about, so put a path to refuse in `routes` too.
   */
  canEnter(ctx: RouteContext): boolean | string | void | Promise<boolean | string | void>;
  /** canEnter refused. The default empties the main area and goes to `deniedRoute`. */
  onDenied(ctx: RouteContext): void;
  /**
   * A form could not be loaded (rejected by its own makeControls or hooks, for example by a 403). The default shows a
   * message with a "Try again" button instead of the half-drawn form; override it to do something else.
   */
  onLoadError(err: unknown, ctx: RouteContext, target: unknown): void | Promise<unknown>;
  /** The form of a route is loaded and ready. */
  onRoute(ctx: RouteContext, form: VClass): void | Promise<unknown>;
  go(path: string): void;
  toggleMenu(collapsed?: boolean): void;
  current(): RouteContext;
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
  readonly VTabBar: typeof VTabBar;
  readonly VHTabBar: typeof VHTabBar;
  readonly VVTabBar: typeof VVTabBar;
  readonly VTab: typeof VTab;
  readonly VSideTab: typeof VSideTab;
  readonly VLayoutForm: typeof VLayoutForm;
  readonly VSingleBodyForm: typeof VSingleBodyForm;
  readonly VSearchBodyForm: typeof VSearchBodyForm;
  readonly VMultiBodyForm: typeof VMultiBodyForm;
  readonly VDashboardForm: typeof VDashboardForm;
  readonly VTabFrameForm: typeof VTabFrameForm;
  readonly VSectionForm: typeof VSectionForm;
  readonly VRecordForm: typeof VRecordForm;
  readonly VErrorForm: typeof VErrorForm;
  readonly VToolbar: typeof VToolbar;
  readonly VNavTree: typeof VNavTree;
  readonly VApplication: typeof VApplication;
  readonly VButton: typeof VButton;
  readonly VField: typeof VField;
  readonly VInput: typeof VInput;
  readonly VTextarea: typeof VTextarea;
  readonly VSelect: typeof VSelect;
  readonly VCheckbox: typeof VCheckbox;
  readonly VRadioGroup: typeof VRadioGroup;
  readonly VSwitch: typeof VSwitch;
  readonly VSlider: typeof VSlider;
  readonly VProgress: typeof VProgress;
  readonly VButtonGroup: typeof VButtonGroup;
  readonly VBadge: typeof VBadge;
  readonly VTag: typeof VTag;
  readonly VAvatar: typeof VAvatar;
  readonly VAlert: typeof VAlert;
  readonly VCard: typeof VCard;
  readonly VDescriptions: typeof VDescriptions;
  readonly VStatCard: typeof VStatCard;
  readonly VTimeline: typeof VTimeline;
  readonly VEmptyState: typeof VEmptyState;
  readonly VSkeleton: typeof VSkeleton;
  readonly VSpinner: typeof VSpinner;
  readonly VTooltip: typeof VTooltip;
  readonly VNumberInput: typeof VNumberInput;
  readonly VSearchInput: typeof VSearchInput;
  readonly VPasswordInput: typeof VPasswordInput;
  readonly VChipsInput: typeof VChipsInput;
  readonly VRating: typeof VRating;
  readonly VFileInput: typeof VFileInput;
  readonly VSelectButton: typeof VSelectButton;
  readonly VMaskedInput: typeof VMaskedInput;
  readonly VDatePicker: typeof VDatePicker;
  readonly VTimePicker: typeof VTimePicker;
  readonly VDateRangePicker: typeof VDateRangePicker;
  readonly VListView: typeof VListView;
  readonly VCarousel: typeof VCarousel;
  readonly VBreadcrumb: typeof VBreadcrumb;
  readonly VPagination: typeof VPagination;
  readonly VTabs: typeof VTabs;
  readonly VAccordion: typeof VAccordion;
  readonly VStepper: typeof VStepper;
  readonly VModal: typeof VModal;
  readonly VDrawer: typeof VDrawer;
  readonly VConfirm: typeof VConfirm;
  readonly VToast: typeof VToast;
  readonly VDropdown: typeof VDropdown;
  readonly VPopover: typeof VPopover;
  readonly VSplitButton: typeof VSplitButton;
  readonly VTable: typeof VTable;
  readonly VSparkline: typeof VSparkline;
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
    readonly VTabBar: typeof VTabBar;
    readonly VHTabBar: typeof VHTabBar;
    readonly VVTabBar: typeof VVTabBar;
    readonly VTab: typeof VTab;
    readonly VSideTab: typeof VSideTab;
    readonly VLayoutForm: typeof VLayoutForm;
    readonly VSingleBodyForm: typeof VSingleBodyForm;
    readonly VSearchBodyForm: typeof VSearchBodyForm;
    readonly VMultiBodyForm: typeof VMultiBodyForm;
    readonly VDashboardForm: typeof VDashboardForm;
    readonly VTabFrameForm: typeof VTabFrameForm;
    readonly VSectionForm: typeof VSectionForm;
    readonly VRecordForm: typeof VRecordForm;
    readonly VErrorForm: typeof VErrorForm;
    readonly VToolbar: typeof VToolbar;
    readonly VNavTree: typeof VNavTree;
    readonly VApplication: typeof VApplication;
    readonly VButton: typeof VButton;
    readonly VField: typeof VField;
    readonly VInput: typeof VInput;
    readonly VTextarea: typeof VTextarea;
    readonly VSelect: typeof VSelect;
    readonly VCheckbox: typeof VCheckbox;
    readonly VRadioGroup: typeof VRadioGroup;
    readonly VSwitch: typeof VSwitch;
    readonly VSlider: typeof VSlider;
    readonly VProgress: typeof VProgress;
    readonly VButtonGroup: typeof VButtonGroup;
    readonly VBadge: typeof VBadge;
    readonly VTag: typeof VTag;
    readonly VAvatar: typeof VAvatar;
    readonly VAlert: typeof VAlert;
    readonly VCard: typeof VCard;
    readonly VDescriptions: typeof VDescriptions;
    readonly VStatCard: typeof VStatCard;
    readonly VTimeline: typeof VTimeline;
    readonly VEmptyState: typeof VEmptyState;
    readonly VSkeleton: typeof VSkeleton;
    readonly VSpinner: typeof VSpinner;
    readonly VTooltip: typeof VTooltip;
    readonly VNumberInput: typeof VNumberInput;
    readonly VSearchInput: typeof VSearchInput;
    readonly VPasswordInput: typeof VPasswordInput;
    readonly VChipsInput: typeof VChipsInput;
    readonly VRating: typeof VRating;
    readonly VFileInput: typeof VFileInput;
    readonly VSelectButton: typeof VSelectButton;
    readonly VMaskedInput: typeof VMaskedInput;
    readonly VDatePicker: typeof VDatePicker;
    readonly VTimePicker: typeof VTimePicker;
    readonly VDateRangePicker: typeof VDateRangePicker;
    readonly VListView: typeof VListView;
    readonly VCarousel: typeof VCarousel;
    readonly VBreadcrumb: typeof VBreadcrumb;
    readonly VPagination: typeof VPagination;
    readonly VTabs: typeof VTabs;
    readonly VAccordion: typeof VAccordion;
    readonly VStepper: typeof VStepper;
    readonly VModal: typeof VModal;
    readonly VDrawer: typeof VDrawer;
    readonly VConfirm: typeof VConfirm;
    readonly VToast: typeof VToast;
    readonly VDropdown: typeof VDropdown;
    readonly VPopover: typeof VPopover;
    readonly VSplitButton: typeof VSplitButton;
    readonly VTable: typeof VTable;
    readonly VSparkline: typeof VSparkline;
  }
}
