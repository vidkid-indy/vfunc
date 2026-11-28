// SPDX-License-Identifier: Apache-2.0
//
// Types of vfunc-class-auth: the sign-in screen. Load vfunc.js, vfunc-ui.js and vfunc-class.js, then
// vfunc-class-auth.js; ES modules: import 'vfunc-class/auth'.

import type { VClass } from './vfunc-class';

/** The functions of the app that talk to its server. */
export interface VAuth {
  login(credentials: { userId: string; password: string }): unknown;
  verifyCode?(given: { userId: string; code: string; [name: string]: unknown }): unknown;
  sendCode?(pending: { userId: string; [name: string]: unknown }): unknown;
  register?(): void;
  forgotPassword?(): void;
  providers?: Array<{ id: string; label: string }>;
  providerLogin?(id: string): unknown;
}

export interface VLoginFormProps {
  title?: string;
  lead?: string;
  userIdLabel?: string;
  auth?: VAuth;
  onSignedIn?(user: any): void;
}

/** The sign-in screen. */
export declare class VLoginForm extends VClass<VLoginFormProps> {
  constructor(props?: VLoginFormProps);
  getAuth(): VAuth;
  onSignedIn(user: unknown): void;
  onFailed(err: unknown): void;
  submit(): Promise<boolean>;
  reset(): void;
}

declare const auth: {
  readonly VLoginForm: typeof VLoginForm;
};
export default auth;

declare module '../../layer1/types/vfunc' {
  interface Vf {
    readonly VLoginForm: typeof VLoginForm;
  }
}
