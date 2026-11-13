// SPDX-License-Identifier: Apache-2.0
//
// The system screens of S4: settings, system messages (terms, privacy), the dictionary, the
// licenses and the API list. Reading is for a signed-in user (the API list: administrator and
// developer); changing is for the administrator (the API list: developer too), checked here on
// every call.

import { ApiError } from '../../api/client.js';
import { now, requireUser, requireRole, settings, log } from './common.js';

const ADMIN = 'R_ADMIN';
const DEV = 'R_DEV';

const text = (value) => (value == null ? '' : String(value).trim());
const marks = (values) => values.map(() => '?').join(',');
const list = (value) => (Array.isArray(value) ? value.map(String) : []);

function required(value, what) {
  if (!text(value)) throw new ApiError('REQUIRED', what + ' is required.', 400);
  return text(value);
}

/** What each setting accepts: the server checks the value, whatever the screen offered. */
const SETTING_RULES = {
  AUTO_APPROVE_USER: { kind: 'bool' },
  LNB_DEFAULT_OPEN: { kind: 'bool' },
  PW_REQUIRE_NUMBER: { kind: 'yn' },
  PW_REQUIRE_UPPER: { kind: 'yn' },
  PW_REQUIRE_SPECIAL: { kind: 'yn' },
  MAX_TABS: { kind: 'int', min: 1, max: 20 },
  LOGIN_FAIL_LIMIT: { kind: 'int', min: 1, max: 20 },
  LOGIN_LOCK_MINUTES: { kind: 'int', min: 1, max: 1440 },
  PW_MIN_LENGTH: { kind: 'int', min: 4, max: 64 },
  TERMS_MSG_KEY: { kind: 'message' },
  PRIVACY_MSG_KEY: { kind: 'message' },
  PRIVACY_OFFICER_EMAIL: { kind: 'email' }
};

function checkSetting(db, key, raw) {
  const rule = SETTING_RULES[key] || { kind: 'text' };
  const value = text(raw);
  const bad = () => new ApiError('BAD_VALUE', 'That value is not allowed for ' + key + '.', 400);
  if (rule.kind === 'bool' && value !== 'true' && value !== 'false') throw bad();
  if (rule.kind === 'yn' && value !== 'Y' && value !== 'N') throw bad();
  if (rule.kind === 'int') {
    if (!/^\d{1,5}$/.test(value) || Number(value) < rule.min || Number(value) > rule.max) throw bad();
  }
  if (rule.kind === 'message' && !db.one('SELECT 1 AS x FROM tb_sys_messages WHERE msg_key = ? AND is_deleted = 0', [value])) throw bad();
  if (rule.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw bad();
  if (rule.kind === 'text' && value.length > 200) throw bad();
  return value;
}

const VERSION = /^\d{1,3}\.\d{1,3}$/;
const LANGS = ['en', 'ko'];
const KEY = /^[a-z][a-z0-9_.]{1,60}$/;
const API_ID = /^[A-Z][A-Z0-9_]{2,60}$/;
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const API_STATUSES = ['ACTIVE', 'DEPRECATED', 'STOPPED'];
const DEV_STATUSES = ['READY', 'DOING', 'DONE'];
const CHANGES = ['INITIAL', 'PARAM_CHANGED', 'URL_CHANGED', 'DEPRECATED', 'FIX'];

/** The API list is for the administrator and the developer. */
const requireApiUser = (session) => requireRole(session, ADMIN, DEV);

function apiRow(input, existing) {
  const out = {
    api_id: text(input.apiId),
    api_group: required(input.group, 'The group'),
    api_name: required(input.name, 'The name'),
    api_method: text(input.method).toUpperCase() || 'GET',
    api_url: required(input.url, 'The path'),
    used_in_forms: text(input.usedInForms) || null,
    api_version: text(input.version) || (existing ? existing.api_version : 'v1.0'),
    api_status: text(input.status) || 'ACTIVE',
    dev_status: text(input.devStatus) || 'READY',
    developer_id: text(input.developerId) || null,
    description: text(input.description) || null
  };
  if (!API_ID.test(out.api_id)) throw new ApiError('BAD_ID', 'The id is capital letters, digits and _.', 400);
  if (METHODS.indexOf(out.api_method) < 0) throw new ApiError('BAD_VALUE', 'The method is unknown.', 400);
  if (API_STATUSES.indexOf(out.api_status) < 0 || DEV_STATUSES.indexOf(out.dev_status) < 0) throw new ApiError('BAD_STATUS', 'The status is unknown.', 400);
  if (out.api_url.charAt(0) !== '/') throw new ApiError('BAD_VALUE', 'The path starts with /.', 400);
  if (!/^v\d{1,3}(\.\d{1,3}){0,2}$/.test(out.api_version)) throw new ApiError('BAD_VALUE', 'The version looks like v1.0.', 400);
  return out;
}

export const system = {
  // --- settings --------------------------------------------------------------------------------

  async 'config.save'(db, { key, value }, session) {
    const user = requireRole(session, ADMIN);
    const id = required(key, 'The key');
    if (!db.one('SELECT 1 AS x FROM tb_config WHERE config_key = ?', [id])) throw new ApiError('NOT_FOUND', 'There is no such setting.', 404);
    db.run('UPDATE tb_config SET config_value = ? WHERE config_key = ?', [checkSetting(db, id, value), id]);
    log(db, user, 'CONFIG_SAVE', 'settings', id);
    return { key: id };
  },

  // --- system messages -------------------------------------------------------------------------

  async 'sysmessages.list'(db, { key, lang }, session) {
    requireRole(session, ADMIN);
    const where = ['is_deleted = 0'];
    const args = [];
    if (text(key)) { where.push('msg_key LIKE ?'); args.push('%' + text(key) + '%'); }
    if (text(lang)) { where.push('lang_code = ?'); args.push(text(lang)); }
    return db.query('SELECT msg_key, version, lang_code, title, content, apply_date FROM tb_sys_messages WHERE ' + where.join(' AND ') + ' ORDER BY msg_key, lang_code, version DESC', args);
  },

  /** Adds a version of a message, or changes one (the key, version and language name it). */
  async 'sysmessages.save'(db, params, session) {
    const user = requireRole(session, ADMIN);
    const key = required(params.key, 'The key');
    const version = required(params.version, 'The version');
    const lang = text(params.lang);
    if (!/^[A-Z][A-Z0-9_]{2,40}$/.test(key)) throw new ApiError('BAD_ID', 'The key is capital letters, digits and _.', 400);
    if (!VERSION.test(version)) throw new ApiError('BAD_VALUE', 'The version looks like 1.0.', 400);
    if (LANGS.indexOf(lang) < 0) throw new ApiError('BAD_VALUE', 'The language is unknown.', 400);
    const title = required(params.title, 'The title');
    const content = required(params.content, 'The text');
    const applyDate = text(params.applyDate) || now().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(applyDate)) throw new ApiError('BAD_DATE', 'The date is not right.', 400);
    const old = db.one('SELECT is_deleted FROM tb_sys_messages WHERE msg_key = ? AND version = ? AND lang_code = ?', [key, version, lang]);
    if (params.isNew && old && !old.is_deleted) throw new ApiError('DUPLICATE', 'That version is already there.', 409);
    if (!params.isNew && !old) throw new ApiError('NOT_FOUND', 'There is no such message.', 404);
    if (old) {
      db.run('UPDATE tb_sys_messages SET title = ?, content = ?, apply_date = ?, is_deleted = 0 WHERE msg_key = ? AND version = ? AND lang_code = ?', [title, content, applyDate, key, version, lang]);
    } else {
      db.run('INSERT INTO tb_sys_messages (msg_key, version, lang_code, title, content, apply_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [key, version, lang, title, content, applyDate, now()]);
    }
    log(db, user, 'SYSMESSAGE_SAVE', 'sysmessage', key + ' ' + version + ' ' + lang);
    return { key, version, lang };
  },

  /** A version is deleted (marked); the last one of a message the settings use stays. */
  async 'sysmessages.delete'(db, { key, version, lang }, session) {
    const user = requireRole(session, ADMIN);
    const row = db.one('SELECT 1 AS x FROM tb_sys_messages WHERE msg_key = ? AND version = ? AND lang_code = ? AND is_deleted = 0', [text(key), text(version), text(lang)]);
    if (!row) throw new ApiError('NOT_FOUND', 'There is no such message.', 404);
    const left = db.one('SELECT COUNT(*) AS n FROM tb_sys_messages WHERE msg_key = ? AND lang_code = ? AND is_deleted = 0', [text(key), text(lang)]).n;
    const used = settings(db);
    if (left <= 1 && (used.TERMS_MSG_KEY === text(key) || used.PRIVACY_MSG_KEY === text(key))) throw new ApiError('IN_USE', 'The settings use this message.', 409);
    db.run('UPDATE tb_sys_messages SET is_deleted = 1 WHERE msg_key = ? AND version = ? AND lang_code = ?', [text(key), text(version), text(lang)]);
    log(db, user, 'SYSMESSAGE_DELETE', 'sysmessage', text(key) + ' ' + text(version) + ' ' + text(lang));
    return { deleted: 1 };
  },

  // --- the dictionary --------------------------------------------------------------------------

  /** The dictionary as rows of { key, en, ko }. */
  async 'dictionary.list'(db, { q }, session) {
    requireRole(session, ADMIN);
    const rows = {};
    db.query('SELECT dict_key, lang_code, dict_value FROM tb_dictionaries ORDER BY dict_key').forEach((r) => {
      (rows[r.dict_key] = rows[r.dict_key] || { key: r.dict_key, en: '', ko: '' })[r.lang_code] = r.dict_value;
    });
    const needle = text(q).toLowerCase();
    return Object.keys(rows).map((k) => rows[k])
      .filter((r) => !needle || (r.key + ' ' + r.en + ' ' + r.ko).toLowerCase().indexOf(needle) >= 0);
  },

  async 'dictionary.save'(db, params, session) {
    const user = requireRole(session, ADMIN);
    const key = required(params.key, 'The key');
    if (!KEY.test(key)) throw new ApiError('BAD_ID', 'The key is lower case letters, digits, _ and .', 400);
    const en = required(params.en, 'The English text');
    const ko = required(params.ko, 'The Korean text');
    const there = db.one('SELECT 1 AS x FROM tb_dictionaries WHERE dict_key = ?', [key]);
    if (params.isNew && there) throw new ApiError('DUPLICATE', 'That key is already there.', 409);
    if (!params.isNew && !there) throw new ApiError('NOT_FOUND', 'There is no such key.', 404);
    [['en', en], ['ko', ko]].forEach((pair) => {
      db.run('DELETE FROM tb_dictionaries WHERE dict_key = ? AND lang_code = ?', [key, pair[0]]);
      db.run('INSERT INTO tb_dictionaries (dict_key, lang_code, dict_value) VALUES (?, ?, ?)', [key, pair[0], pair[1]]);
    });
    log(db, user, 'DICTIONARY_SAVE', 'dictionary', key);
    return { key };
  },

  /** A key a menu, a code or a group names stays: the screens would show the key itself. */
  async 'dictionary.delete'(db, { keys }, session) {
    const user = requireRole(session, ADMIN);
    const ids = list(keys);
    if (!ids.length) throw new ApiError('REQUIRED', 'Choose a key.', 400);
    ids.forEach((key) => {
      const used = db.one('SELECT (SELECT COUNT(*) FROM tb_menus WHERE menu_name = ?) + (SELECT COUNT(*) FROM tb_common_codes WHERE code_name = ?) + (SELECT COUNT(*) FROM tb_common_code_groups WHERE group_name = ?) AS n', [key, key, key]).n;
      if (used) throw new ApiError('IN_USE', 'A menu or a code uses ' + key + '.', 409);
    });
    ids.forEach((key) => db.run('DELETE FROM tb_dictionaries WHERE dict_key = ?', [key]));
    log(db, user, 'DICTIONARY_DELETE', 'dictionary', ids.join(','));
    return { deleted: ids.length };
  },

  // --- licenses --------------------------------------------------------------------------------

  async 'licenses.list'(db, { q, type }, session) {
    requireUser(session);
    const where = ['1 = 1'];
    const args = [];
    if (text(q)) { where.push('(library_name LIKE ? OR used_scope LIKE ?)'); args.push('%' + text(q) + '%', '%' + text(q) + '%'); }
    if (text(type)) { where.push('license_type = ?'); args.push(text(type)); }
    return db.query('SELECT license_id, library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text, is_active FROM tb_licenses WHERE ' + where.join(' AND ') + ' ORDER BY library_name', args);
  },

  async 'licenses.save'(db, params, session) {
    const user = requireRole(session, ADMIN);
    const name = required(params.libraryName, 'The library');
    const type = required(params.licenseType, 'The license');
    const url = text(params.homepageUrl);
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) throw new ApiError('BAD_VALUE', 'The address is http or https.', 400);
    const values = [name, text(params.version) || null, type, url || null, text(params.usedScope) || null, text(params.copyrightNotice) || null, text(params.licenseText) || null, params.isActive === false ? 0 : 1];
    if (params.id) {
      if (!db.one('SELECT 1 AS x FROM tb_licenses WHERE license_id = ?', [Number(params.id)])) throw new ApiError('NOT_FOUND', 'There is no such license.', 404);
      db.run('UPDATE tb_licenses SET library_name = ?, version = ?, license_type = ?, homepage_url = ?, used_scope = ?, copyright_notice = ?, license_text = ?, is_active = ? WHERE license_id = ?', values.concat([Number(params.id)]));
    } else {
      db.run('INSERT INTO tb_licenses (library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', values);
    }
    log(db, user, 'LICENSE_SAVE', 'license', name);
    return { name };
  },

  async 'licenses.delete'(db, { ids }, session) {
    const user = requireRole(session, ADMIN);
    const numbers = list(ids).map(Number).filter((n) => n > 0);
    if (!numbers.length) throw new ApiError('REQUIRED', 'Choose a license.', 400);
    db.run('DELETE FROM tb_licenses WHERE license_id IN (' + marks(numbers) + ')', numbers);
    log(db, user, 'LICENSE_DELETE', 'license', numbers.join(','));
    return { deleted: numbers.length };
  },

  // --- the API list ----------------------------------------------------------------------------

  async 'apis.search'(db, { q, group, status }, session) {
    requireApiUser(session);
    const where = ['1 = 1'];
    const args = [];
    if (text(q)) { where.push('(api_id LIKE ? OR api_name LIKE ? OR api_url LIKE ?)'); const like = '%' + text(q) + '%'; args.push(like, like, like); }
    if (text(group)) { where.push('api_group = ?'); args.push(text(group)); }
    if (text(status)) { where.push('api_status = ?'); args.push(text(status)); }
    return db.query('SELECT * FROM tb_apis WHERE ' + where.join(' AND ') + ' ORDER BY api_group, api_id', args);
  },

  async 'apis.groups'(db, params, session) {
    requireApiUser(session);
    return db.query('SELECT DISTINCT api_group FROM tb_apis ORDER BY api_group').map((r) => r.api_group);
  },

  async 'apis.history'(db, { apiId }, session) {
    requireApiUser(session);
    return db.query('SELECT history_id, api_id, api_version, change_type, change_log, updated_by, updated_at FROM tb_api_history WHERE api_id = ? ORDER BY history_id DESC', [text(apiId)]);
  },

  /** Adds an API, or changes one; a change of the version or a change note goes to its history. */
  async 'apis.save'(db, params, session) {
    const user = requireApiUser(session);
    const existing = db.one('SELECT * FROM tb_apis WHERE api_id = ?', [text(params.apiId)]);
    if (params.isNew && existing) throw new ApiError('DUPLICATE', 'That id is already there.', 409);
    if (!params.isNew && !existing) throw new ApiError('NOT_FOUND', 'There is no such API.', 404);
    const row = apiRow(params, existing);
    const type = text(params.changeType) || (existing ? 'PARAM_CHANGED' : 'INITIAL');
    if (CHANGES.indexOf(type) < 0) throw new ApiError('BAD_VALUE', 'The kind of change is unknown.', 400);
    const note = text(params.changeLog);
    if (existing && row.api_version !== existing.api_version && !note) throw new ApiError('REQUIRED', 'A new version needs a change note.', 400);
    const stamp = now();
    if (existing) {
      db.run('UPDATE tb_apis SET api_group = ?, api_name = ?, api_method = ?, api_url = ?, used_in_forms = ?, api_version = ?, api_status = ?, dev_status = ?, developer_id = ?, description = ?, updated_at = ? WHERE api_id = ?',
        [row.api_group, row.api_name, row.api_method, row.api_url, row.used_in_forms, row.api_version, row.api_status, row.dev_status, row.developer_id, row.description, stamp, row.api_id]);
    } else {
      db.run('INSERT INTO tb_apis (api_id, api_group, api_name, api_method, api_url, used_in_forms, api_version, api_status, dev_status, developer_id, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [row.api_id, row.api_group, row.api_name, row.api_method, row.api_url, row.used_in_forms, row.api_version, row.api_status, row.dev_status, row.developer_id, row.description, stamp, stamp]);
    }
    if (!existing || note) {
      db.run('INSERT INTO tb_api_history (api_id, api_version, change_type, change_log, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [row.api_id, row.api_version, type, note || 'First version.', user.id, stamp]);
    }
    log(db, user, 'API_SAVE', 'api', row.api_id);
    return { apiId: row.api_id };
  },

  /** Deleting an API is for the administrator; its history goes with it. */
  async 'apis.delete'(db, { apiIds }, session) {
    const user = requireRole(session, ADMIN);
    const ids = list(apiIds);
    if (!ids.length) throw new ApiError('REQUIRED', 'Choose an API.', 400);
    db.run('DELETE FROM tb_api_history WHERE api_id IN (' + marks(ids) + ')', ids);
    db.run('DELETE FROM tb_apis WHERE api_id IN (' + marks(ids) + ')', ids);
    log(db, user, 'API_DELETE', 'api', ids.join(','));
    return { deleted: ids.length };
  },

  /**
   * Adds many APIs at once (from a spreadsheet or from the list of routes of the front end): new ids
   * are added, known ids are left as they are. Each row is checked like a single save; the rows that
   * fail are named, the others still go in.
   */
  async 'apis.import'(db, { rows }, session) {
    const user = requireApiUser(session);
    if (!Array.isArray(rows) || !rows.length) throw new ApiError('REQUIRED', 'There are no rows.', 400);
    if (rows.length > 500) throw new ApiError('BAD_VALUE', 'At most 500 rows at a time.', 400);
    const out = { created: 0, skipped: 0, errors: [] };
    rows.forEach((input, index) => {
      try {
        const row = apiRow(input || {}, null);
        if (db.one('SELECT 1 AS x FROM tb_apis WHERE api_id = ?', [row.api_id])) { out.skipped += 1; return; }
        const stamp = now();
        db.run('INSERT INTO tb_apis (api_id, api_group, api_name, api_method, api_url, used_in_forms, api_version, api_status, dev_status, developer_id, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [row.api_id, row.api_group, row.api_name, row.api_method, row.api_url, row.used_in_forms, row.api_version, row.api_status, row.dev_status, row.developer_id, row.description, stamp, stamp]);
        db.run('INSERT INTO tb_api_history (api_id, api_version, change_type, change_log, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [row.api_id, row.api_version, 'INITIAL', 'Imported.', user.id, stamp]);
        out.created += 1;
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        out.errors.push({ row: index + 1, code: error.code });
      }
    });
    log(db, user, 'API_IMPORT', 'api', out.created + ' new, ' + out.skipped + ' known, ' + out.errors.length + ' refused');
    return out;
  }
};
