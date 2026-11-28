// SPDX-License-Identifier: Apache-2.0
//
// "My page": the name and the e-mail of the signed-in user, and a new password. The password needs
// the current one and the proof of a one-time code (OtpBody); the rules are the ones of the settings
// (the server checks them again). The form is a RecordForm in a dialog.

import { call } from '../api/client.js';
import { editRecord } from './RecordForm.js';
import { verifyOtp } from './OtpBody.js';

/** @param {{ id: string, name: string, email?: string }} user @returns {Promise<boolean>} true when something was saved */
export async function editProfile(user) {
  const policy = (await call('config.public')).passwordPolicy;
  const rules = [vf.t('profile.ruleLength', { count: policy.minLength })];
  if (policy.number) rules.push(vf.t('profile.ruleNumber'));
  if (policy.upper) rules.push(vf.t('profile.ruleUpper'));
  if (policy.special) rules.push(vf.t('profile.ruleSpecial'));
  const done = await editRecord({
    title: vf.t('profile.title'),
    fields: [
      { key: 'userId', label: vf.t('profile.userId'), readonly: true },
      { key: 'name', label: vf.t('profile.name'), required: true, maxlength: 50 },
      { key: 'email', label: vf.t('profile.email'), type: 'email' },
      { key: 'currentPassword', label: vf.t('profile.currentPassword'), type: 'password', hint: vf.t('profile.passwordHint') },
      { key: 'newPassword', label: vf.t('profile.newPassword'), type: 'password', hint: rules.join(' · ') },
      { key: 'passwordConfirm', label: vf.t('profile.passwordConfirm'), type: 'password' }
    ],
    values: { userId: user.id, name: user.name, email: user.email },
    save: async (v) => {
      const changing = !!(v.currentPassword || v.newPassword || v.passwordConfirm);
      if (changing && !(v.currentPassword && v.newPassword)) throw { code: 'REQUIRED' };
      if (changing && v.newPassword !== v.passwordConfirm) throw { code: 'MISMATCH' };
      let ticket;
      if (changing) {
        ticket = await verifyOtp(user.id);
        if (!ticket) throw { code: 'OTP_CANCELLED' };
      }
      return call('me.save', { name: v.name, email: v.email, currentPassword: v.currentPassword, newPassword: v.newPassword, passwordConfirm: v.passwordConfirm, ticket });
    }
  });
  return !!done;
}
