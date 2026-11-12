// SPDX-License-Identifier: Apache-2.0
//
// Types of vfunc-app (layer 3 of vfunc.js). Phase 0 (D-049) declares the metadata format and the
// class registry; the classes (VClass, VControl, V* controls, containers, templates, VApplication)
// are added from Phase 1. Layer 3 uses only the public API of layers 1 and 2.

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

/** A slot of a container or template where an editor can put child components. */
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

/** A class with static metadata. */
export interface VClassWithMeta {
  new (props?: any): any;
  readonly meta: VClassMeta;
}

export interface VClassRegistry {
  /** Adds the class under `Class.meta.name`, freezes its metadata and returns the class. Throws when the name is taken. */
  register<C extends VClassWithMeta>(Class: C): C;
  /** The class registered under `name`. */
  get(name: string): VClassWithMeta | undefined;
  /** Metadata of the registered classes in registration order. */
  list(filter?: { category?: string }): ReadonlyArray<VClassMeta>;
  /** `new Class(props)` for the class registered under `name`. Throws for an unknown name. */
  create(name: string, props?: object): any;
}

/** The registry of this package. Phase 1 mounts it on VClass (vf.VClass.register and so on). */
export declare const registry: VClassRegistry;

declare const app: { registry: VClassRegistry };
export default app;
