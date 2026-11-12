// SPDX-License-Identifier: Apache-2.0
//
// What the signed-out and signed-in pages read: menus of a role, codes, settings, the dictionary,
// system messages (terms, privacy), posts for the login page and the notice popup.

import { policyOf } from '../../common/passwordPolicy.js';
import { settings, requireUser } from './common.js';

const today = () => new Date().toISOString().slice(0, 10);

export const content = {
  /** The menu tree the roles of the user may open: a group shows when one of its screens does. */
  async 'menus.mine'(db, params, session) {
    const user = requireUser(session);
    const marks = user.roles.map(() => '?').join(',');
    const granted = {};
    db.query('SELECT DISTINCT menu_id FROM tb_role_menus WHERE can_read = 1 AND role_id IN (' + marks + ')', user.roles)
      .forEach((r) => { granted[r.menu_id] = true; });
    const rows = db.query('SELECT menu_id, parent_id, menu_name, program_id FROM tb_menus WHERE is_active = 1 AND is_deleted = 0 ORDER BY sort_order');
    const byId = {};
    rows.forEach((m) => { byId[m.menu_id] = { id: m.menu_id, name: m.menu_name, program: m.program_id, children: [] }; });
    const roots = [];
    rows.forEach((m) => {
      if (!granted[m.menu_id]) return;
      if (m.parent_id && byId[m.parent_id]) byId[m.parent_id].children.push(byId[m.menu_id]);
      else if (!m.parent_id) roots.push(byId[m.menu_id]);
    });
    return roots.filter((root) => root.program || root.children.length);
  },

  async 'codes.groups'(db) {
    return db.query('SELECT group_id, group_name, description FROM tb_common_code_groups WHERE is_deleted = 0 ORDER BY group_id');
  },

  /** The codes of a group (all groups when none is given). */
  async 'codes.list'(db, { groupId }) {
    const where = groupId ? ' AND group_id = ?' : '';
    return db.query('SELECT group_id, code_id, code_name, sort_order, is_active FROM tb_common_codes WHERE is_deleted = 0' + where + ' ORDER BY group_id, sort_order, code_id', groupId ? [String(groupId)] : []);
  },

  async 'config.all'(db, params, session) {
    requireUser(session);
    return db.query('SELECT config_key, config_value, description FROM tb_config ORDER BY config_key');
  },

  /** The settings a signed-out page may know: the password rules and whether a new account waits. */
  async 'config.public'(db) {
    const all = settings(db);
    return {
      passwordPolicy: policyOf(all),
      autoApprove: all.AUTO_APPROVE_USER === 'true',
      termsKey: all.TERMS_MSG_KEY || 'MSG_TERMS',
      privacyKey: all.PRIVACY_MSG_KEY || 'MSG_PRIVACY',
      privacyOfficerEmail: all.PRIVACY_OFFICER_EMAIL || ''
    };
  },

  /** The dynamic texts of a language: { key: text }. Public: the login screen needs them too. */
  async 'dictionary.byLang'(db, { lang }) {
    const out = {};
    db.query('SELECT dict_key, dict_value FROM tb_dictionaries WHERE lang_code = ?', [String(lang || 'en')])
      .forEach((r) => { out[r.dict_key] = r.dict_value; });
    return out;
  },

  /** The newest version of a system message in a language (terms, privacy policy). Public. */
  async 'sysmessages.active'(db, { key, lang }) {
    const row = db.one('SELECT msg_key, version, lang_code, title, content, apply_date FROM tb_sys_messages WHERE msg_key = ? AND lang_code = ? AND is_deleted = 0 ORDER BY version DESC, apply_date DESC LIMIT 1',
      [String(key || ''), String(lang || 'en')])
      || db.one('SELECT msg_key, version, lang_code, title, content, apply_date FROM tb_sys_messages WHERE msg_key = ? AND lang_code = ? AND is_deleted = 0 ORDER BY version DESC LIMIT 1', [String(key || ''), 'en']);
    return row;
  },

  /** The newest posts of a kind (notices, FAQ) for the login page: public, the secret ones left out. */
  async 'boards.latest'(db, { type, limit }) {
    const kind = String(type);
    if (['NOTICE', 'FAQ', 'FREE'].indexOf(kind) < 0) return []; // the questions are not public
    return db.query('SELECT board_id, board_type, category, title, writer_name, created_at FROM tb_boards WHERE board_type = ? AND is_deleted = 0 AND is_secret = 0 ORDER BY board_id DESC LIMIT ?',
      [kind, Math.max(1, Math.min(20, Number(limit) || 5))]);
  },

  /** The notices to show in a popup today to this user (their date window and target). */
  async 'boards.popups'(db, params, session) {
    const user = requireUser(session);
    const rows = db.query('SELECT board_id, title, content, popup_target FROM tb_boards WHERE board_type = ? AND is_popup = 1 AND is_deleted = 0 AND (popup_start_date IS NULL OR popup_start_date <= ?) AND (popup_end_date IS NULL OR popup_end_date >= ?) ORDER BY board_id DESC',
      ['NOTICE', today(), today()]);
    return rows.filter((r) => r.popup_target === 'ALL' || user.roles.indexOf(r.popup_target) >= 0)
      .map((r) => ({ board_id: r.board_id, title: r.title, content: r.content }));
  }
};
