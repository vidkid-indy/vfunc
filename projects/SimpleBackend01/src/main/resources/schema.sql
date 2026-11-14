-- SPDX-License-Identifier: Apache-2.0
--
-- The tables of SimpleBackend01. They follow the 19 tables of the mock server of SimpleFrontend01
-- (js/mock/schema.js), written for H2 in MySQL mode so the same statements run on MySQL 8:
-- no AUTOINCREMENT, no vendor types. Passwords are stored as a bcrypt hash only (the salt is in it).
-- tb_otp and tb_mail_outbox are new here: the mock keeps them in memory.

CREATE TABLE IF NOT EXISTS tb_users (
  user_id VARCHAR(50) PRIMARY KEY,
  password_hash VARCHAR(100) NOT NULL,
  user_name VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  email VARCHAR(200),
  login_fail_count INT NOT NULL DEFAULT 0,
  locked_until DATETIME,
  last_login_at DATETIME,
  created_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_user_agreements (
  agree_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  agree_type VARCHAR(20) NOT NULL,
  agree_yn CHAR(1) NOT NULL DEFAULT 'Y',
  agree_version VARCHAR(20) NOT NULL,
  agreed_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES tb_users(user_id)
);

CREATE TABLE IF NOT EXISTS tb_dormant_users (
  user_id VARCHAR(50) PRIMARY KEY,
  user_name VARCHAR(100) NOT NULL,
  email VARCHAR(200),
  last_login_at DATETIME,
  moved_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_roles (
  role_id VARCHAR(30) PRIMARY KEY,
  role_name VARCHAR(100) NOT NULL,
  description VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS tb_user_roles (
  user_id VARCHAR(50) NOT NULL,
  role_id VARCHAR(30) NOT NULL,
  PRIMARY KEY (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES tb_users(user_id),
  FOREIGN KEY (role_id) REFERENCES tb_roles(role_id)
);

CREATE TABLE IF NOT EXISTS tb_menus (
  menu_id VARCHAR(50) PRIMARY KEY,
  parent_id VARCHAR(50),
  menu_name VARCHAR(100) NOT NULL,
  program_id VARCHAR(100),
  sort_order INT NOT NULL DEFAULT 1,
  is_active TINYINT NOT NULL DEFAULT 1,
  is_deleted TINYINT NOT NULL DEFAULT 0,
  FOREIGN KEY (parent_id) REFERENCES tb_menus(menu_id)
);

CREATE TABLE IF NOT EXISTS tb_role_menus (
  role_id VARCHAR(30) NOT NULL,
  menu_id VARCHAR(50) NOT NULL,
  can_read TINYINT NOT NULL DEFAULT 1,
  can_write TINYINT NOT NULL DEFAULT 0,
  can_delete TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, menu_id),
  FOREIGN KEY (role_id) REFERENCES tb_roles(role_id),
  FOREIGN KEY (menu_id) REFERENCES tb_menus(menu_id)
);

CREATE TABLE IF NOT EXISTS tb_common_code_groups (
  group_id VARCHAR(50) PRIMARY KEY,
  group_name VARCHAR(100) NOT NULL,
  description VARCHAR(500),
  is_deleted TINYINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tb_common_codes (
  group_id VARCHAR(50) NOT NULL,
  code_id VARCHAR(50) NOT NULL,
  code_name VARCHAR(100) NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  is_active TINYINT NOT NULL DEFAULT 1,
  is_deleted TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (group_id, code_id),
  FOREIGN KEY (group_id) REFERENCES tb_common_code_groups(group_id)
);

CREATE TABLE IF NOT EXISTS tb_dictionaries (
  dict_key VARCHAR(100) NOT NULL,
  lang_code VARCHAR(10) NOT NULL,
  dict_value VARCHAR(1000) NOT NULL,
  PRIMARY KEY (dict_key, lang_code)
);

CREATE TABLE IF NOT EXISTS tb_config (
  config_key VARCHAR(100) PRIMARY KEY,
  config_value VARCHAR(1000) NOT NULL,
  description VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS tb_boards (
  board_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  board_type VARCHAR(20) NOT NULL,
  category VARCHAR(50),
  title VARCHAR(300) NOT NULL,
  content MEDIUMTEXT NOT NULL,
  writer_id VARCHAR(50) NOT NULL,
  writer_name VARCHAR(100) NOT NULL,
  is_secret TINYINT NOT NULL DEFAULT 0,
  answer_content MEDIUMTEXT,
  answer_writer_id VARCHAR(50),
  answer_writer_name VARCHAR(100),
  view_count INT NOT NULL DEFAULT 0,
  is_deleted TINYINT NOT NULL DEFAULT 0,
  is_popup TINYINT NOT NULL DEFAULT 0,
  popup_start_date DATE,
  popup_end_date DATE,
  popup_target VARCHAR(20) NOT NULL DEFAULT 'ALL',
  created_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_sys_messages (
  msg_key VARCHAR(100) NOT NULL,
  version VARCHAR(20) NOT NULL,
  lang_code VARCHAR(10) NOT NULL,
  title VARCHAR(300),
  content MEDIUMTEXT,
  apply_date DATE,
  is_deleted TINYINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (msg_key, version, lang_code)
);

CREATE TABLE IF NOT EXISTS tb_licenses (
  license_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  library_name VARCHAR(200) NOT NULL,
  version VARCHAR(50),
  license_type VARCHAR(50) NOT NULL,
  homepage_url VARCHAR(500),
  used_scope VARCHAR(500),
  copyright_notice VARCHAR(1000),
  license_text MEDIUMTEXT,
  is_active TINYINT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS tb_apis (
  api_id VARCHAR(100) PRIMARY KEY,
  api_group VARCHAR(50) NOT NULL,
  api_name VARCHAR(200) NOT NULL,
  api_method VARCHAR(10) NOT NULL DEFAULT 'GET',
  api_url VARCHAR(300) NOT NULL,
  used_in_forms VARCHAR(500),
  api_version VARCHAR(20) NOT NULL DEFAULT 'v1.0',
  api_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  dev_status VARCHAR(20) NOT NULL DEFAULT 'READY',
  developer_id VARCHAR(50),
  description VARCHAR(1000),
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_api_history (
  history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  api_id VARCHAR(100) NOT NULL,
  api_version VARCHAR(20) NOT NULL,
  change_type VARCHAR(30) NOT NULL DEFAULT 'PARAM_CHANGED',
  change_log VARCHAR(1000) NOT NULL,
  updated_by VARCHAR(50),
  updated_at DATETIME NOT NULL,
  FOREIGN KEY (api_id) REFERENCES tb_apis(api_id)
);

CREATE TABLE IF NOT EXISTS tb_batch_logs (
  batch_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  job_key VARCHAR(50) NOT NULL,
  job_name VARCHAR(200) NOT NULL,
  status VARCHAR(20) NOT NULL,
  processed_count INT NOT NULL DEFAULT 0,
  message VARCHAR(1000),
  executed_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_access_logs (
  log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(50),
  user_name VARCHAR(100),
  client_ip VARCHAR(45) NOT NULL DEFAULT '127.0.0.1',
  action_type VARCHAR(30) NOT NULL DEFAULT 'LOGIN',
  target_menu VARCHAR(50),
  detail_msg VARCHAR(1000),
  created_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_privacy_access_logs (
  log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  operator_id VARCHAR(50) NOT NULL,
  target_user_id VARCHAR(50) NOT NULL,
  action_type VARCHAR(30) NOT NULL,
  action_reason VARCHAR(500),
  action_at DATETIME NOT NULL
);

-- One-time codes: only a keyed hash of the code is stored, never the code. Five tries, three minutes.
CREATE TABLE IF NOT EXISTS tb_otp (
  otp_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  purpose VARCHAR(20) NOT NULL,
  target VARCHAR(200) NOT NULL,
  code_hash VARCHAR(100) NOT NULL,
  try_count INT NOT NULL DEFAULT 0,
  verified TINYINT NOT NULL DEFAULT 0,
  ticket_hash VARCHAR(100),
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL
);

-- The "sent mail box" of the dev and test profiles: what a real SMTP server would have sent.
CREATE TABLE IF NOT EXISTS tb_mail_outbox (
  mail_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  mail_to VARCHAR(200) NOT NULL,
  subject VARCHAR(300) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  created_at DATETIME NOT NULL
);
