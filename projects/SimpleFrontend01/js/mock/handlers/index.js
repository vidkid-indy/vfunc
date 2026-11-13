// SPDX-License-Identifier: Apache-2.0
//
// What the mock server answers, per call of api/routes.js: (db, params, session) → data. Each handler
// checks who may ask (the server decides, never the screen) and throws an ApiError the way a real
// server answers with a status. More handlers come with the screens that need them.

import { auth } from './auth.js';
import { otp } from './otp.js';
import { content } from './content.js';
import { dashboard } from './dashboard.js';
import { admin } from './admin.js';
import { boards } from './boards.js';
import { system } from './system.js';
import { ops } from './ops.js';
import { profile } from './profile.js';

export const handlers = Object.assign({}, auth, otp, content, dashboard, admin, boards, system, ops, profile);
