// SPDX-License-Identifier: Apache-2.0
//
// The tables of the mock server (SQLite in the page). Written for this sample from the needs of its
// screens; a real server keeps its own tables and only has to answer the calls of api/routes.js.
// Passwords are never stored: only a salted hash (a real server uses a slow one such as argon2).

export const schema = `
CREATE TABLE tb_users (
  user_id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  user_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  email TEXT,
  login_fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE tb_user_agreements (
  agree_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES tb_users(user_id),
  agree_type TEXT NOT NULL,
  agree_yn TEXT NOT NULL DEFAULT 'Y',
  agree_version TEXT NOT NULL,
  agreed_at TEXT NOT NULL
);

CREATE TABLE tb_dormant_users (
  user_id TEXT PRIMARY KEY,
  user_name TEXT NOT NULL,
  email TEXT,
  last_login_at TEXT,
  moved_at TEXT NOT NULL
);

CREATE TABLE tb_roles (
  role_id TEXT PRIMARY KEY,
  role_name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE tb_user_roles (
  user_id TEXT NOT NULL REFERENCES tb_users(user_id),
  role_id TEXT NOT NULL REFERENCES tb_roles(role_id),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE tb_menus (
  menu_id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES tb_menus(menu_id),
  menu_name TEXT NOT NULL,
  program_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_role_menus (
  role_id TEXT NOT NULL REFERENCES tb_roles(role_id),
  menu_id TEXT NOT NULL REFERENCES tb_menus(menu_id),
  can_read INTEGER NOT NULL DEFAULT 1,
  can_write INTEGER NOT NULL DEFAULT 0,
  can_delete INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, menu_id)
);

CREATE TABLE tb_common_code_groups (
  group_id TEXT PRIMARY KEY,
  group_name TEXT NOT NULL,
  description TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_common_codes (
  group_id TEXT NOT NULL REFERENCES tb_common_code_groups(group_id),
  code_id TEXT NOT NULL,
  code_name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (group_id, code_id)
);

CREATE TABLE tb_dictionaries (
  dict_key TEXT NOT NULL,
  lang_code TEXT NOT NULL,
  dict_value TEXT NOT NULL,
  PRIMARY KEY (dict_key, lang_code)
);

CREATE TABLE tb_config (
  config_key TEXT PRIMARY KEY,
  config_value TEXT NOT NULL,
  description TEXT
);

CREATE TABLE tb_boards (
  board_id INTEGER PRIMARY KEY AUTOINCREMENT,
  board_type TEXT NOT NULL,
  category TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  writer_id TEXT NOT NULL,
  writer_name TEXT NOT NULL,
  is_secret INTEGER NOT NULL DEFAULT 0,
  answer_content TEXT,
  answer_writer_id TEXT,
  answer_writer_name TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  is_popup INTEGER NOT NULL DEFAULT 0,
  popup_start_date TEXT,
  popup_end_date TEXT,
  popup_target TEXT NOT NULL DEFAULT 'ALL',
  created_at TEXT NOT NULL
);

CREATE TABLE tb_sys_messages (
  msg_key TEXT NOT NULL,
  version TEXT NOT NULL,
  lang_code TEXT NOT NULL,
  title TEXT,
  content TEXT,
  apply_date TEXT,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  PRIMARY KEY (msg_key, version, lang_code)
);

CREATE TABLE tb_licenses (
  license_id INTEGER PRIMARY KEY AUTOINCREMENT,
  library_name TEXT NOT NULL,
  version TEXT,
  license_type TEXT NOT NULL,
  homepage_url TEXT,
  used_scope TEXT,
  copyright_notice TEXT,
  license_text TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE tb_apis (
  api_id TEXT PRIMARY KEY,
  api_group TEXT NOT NULL,
  api_name TEXT NOT NULL,
  api_method TEXT NOT NULL DEFAULT 'GET',
  api_url TEXT NOT NULL,
  used_in_forms TEXT,
  api_version TEXT NOT NULL DEFAULT 'v1.0',
  api_status TEXT NOT NULL DEFAULT 'ACTIVE',
  dev_status TEXT NOT NULL DEFAULT 'READY',
  developer_id TEXT,
  description TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE tb_api_history (
  history_id INTEGER PRIMARY KEY AUTOINCREMENT,
  api_id TEXT NOT NULL REFERENCES tb_apis(api_id),
  api_version TEXT NOT NULL,
  change_type TEXT NOT NULL DEFAULT 'PARAM_CHANGED',
  change_log TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE tb_batch_logs (
  batch_id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_key TEXT NOT NULL,
  job_name TEXT NOT NULL,
  status TEXT NOT NULL,
  processed_count INTEGER NOT NULL DEFAULT 0,
  message TEXT,
  executed_at TEXT NOT NULL
);

CREATE TABLE tb_access_logs (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  user_name TEXT,
  client_ip TEXT NOT NULL DEFAULT '127.0.0.1',
  action_type TEXT NOT NULL DEFAULT 'LOGIN',
  target_menu TEXT,
  detail_msg TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE tb_privacy_access_logs (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  operator_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  action_reason TEXT,
  action_at TEXT NOT NULL
);
`;
