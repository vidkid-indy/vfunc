-- SPDX-License-Identifier: Apache-2.0
--
-- Sample data of the "demo" profile only (boards, licenses, APIs, logs). The three demo accounts are
-- made by DemoAccounts.java, which hashes their passwords at start. Never loaded in production.

INSERT INTO tb_licenses (library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text) VALUES
  ('vfunc.js', '1.3.0', 'Apache-2.0', 'https://github.com/vidkid-indy/vfunc', 'Everything in the page', 'Copyright vidkid', 'Licensed under the Apache License, Version 2.0.'),
  ('sql.js', '1.13.0', 'MIT', 'https://github.com/sql-js/sql.js', 'The mock database', 'Copyright (c) 2016 Alon Zakai, Ophir Lojkine and contributors', 'Released under the MIT License.'),
  ('suneditor', '2.47.12', 'MIT', 'https://github.com/JiHong88/SunEditor', 'The editor of the board screens', 'Copyright (c) 2017 JiHong Lee', 'Released under the MIT License.'),
  ('xlsx', '0.20.3', 'Apache-2.0', 'https://github.com/SheetJS/sheetjs', 'Excel export and import', 'Copyright (C) 2012-present SheetJS LLC', 'Licensed under the Apache License, Version 2.0.');

INSERT INTO tb_boards (board_type, category, title, content, writer_id, writer_name, is_secret, is_popup, popup_start_date, popup_end_date, created_at) VALUES
  ('NOTICE', 'GENERAL', 'Welcome to SimpleFrontend01', 'This is a sample site built on vfunc.js layer 3. Every list, form and editor here talks to a mock server in the page.', 'admin', 'Ada Admin', 0, 1, NULL, NULL, '2026-11-12 09:00:00'),
  ('NOTICE', 'MAINTENANCE', 'Planned maintenance', 'The mock database is rebuilt on every page load, so nothing you change stays after a reload.', 'admin', 'Ada Admin', 0, 0, NULL, NULL, '2026-11-12 09:00:00'),
  ('FREE', NULL, 'How do I add a screen?', 'Make a class on the closest layout template and add a menu row.', 'user', 'Una User', 0, 0, NULL, NULL, '2026-11-12 09:00:00'),
  ('FREE', NULL, 'Tips for the grid', 'Give each row an id; the grid keeps selections by it.', 'dev', 'Dev Developer', 0, 0, NULL, NULL, '2026-11-12 09:00:00'),
  ('QNA', NULL, 'Can I change my password here?', 'Where is the password form?', 'user', 'Una User', 0, 0, NULL, NULL, '2026-11-12 09:00:00'),
  ('QNA', NULL, 'A private question', 'Only the writer and the administrators see this one.', 'user', 'Una User', 1, 0, NULL, NULL, '2026-11-12 09:00:00'),
  ('FAQ', 'ACCOUNT', 'How do I sign in?', 'Use one of the demo accounts listed in the README of the project.', 'admin', 'Ada Admin', 0, 0, NULL, NULL, '2026-11-12 09:00:00'),
  ('FAQ', 'USAGE', 'Does the page keep my changes?', 'No. The database lives in the page and starts again on every load.', 'admin', 'Ada Admin', 0, 0, NULL, NULL, '2026-11-12 09:00:00');

UPDATE tb_boards SET answer_content = 'Not in this sample: an administrator manages the accounts on the Users screen.', answer_writer_id = 'admin', answer_writer_name = 'Ada Admin' WHERE title = 'Can I change my password here?';

INSERT INTO tb_apis (api_id, api_group, api_name, api_method, api_url, used_in_forms, api_version, api_status, dev_status, developer_id, description, created_at, updated_at) VALUES
  ('API_AUTH_LOGIN', 'auth', 'Sign in', 'POST', '/auth/login', 'LoginForm', 'v1.0', 'ACTIVE', 'DONE', 'dev', 'Checks the account and starts the session.', '2026-11-12 09:00:00', '2026-11-12 09:00:00'),
  ('API_AUTH_ME', 'auth', 'Who am I', 'GET', '/auth/me', 'Application', 'v1.0', 'ACTIVE', 'DONE', 'dev', 'The signed-in user and roles.', '2026-11-12 09:00:00', '2026-11-12 09:00:00'),
  ('API_MENUS_MINE', 'menus', 'My menus', 'GET', '/menus/mine', 'Application', 'v1.0', 'ACTIVE', 'DONE', 'dev', 'The menu tree of the roles of the user.', '2026-11-12 09:00:00', '2026-11-12 09:00:00'),
  ('API_CODES_LIST', 'codes', 'Codes of a group', 'GET', '/codes', 'CodeManageForm', 'v1.0', 'ACTIVE', 'DOING', 'dev', 'The codes of one group.', '2026-11-12 09:00:00', '2026-11-12 09:00:00'),
  ('API_DICTIONARY_BYLANG', 'dictionary', 'Dictionary of a language', 'GET', '/dictionary', 'Application', 'v1.0', 'ACTIVE', 'READY', 'dev', 'Dynamic texts of one language.', '2026-11-12 09:00:00', '2026-11-12 09:00:00');

INSERT INTO tb_api_history (api_id, api_version, change_type, change_log, updated_by, updated_at) VALUES
  ('API_AUTH_LOGIN', 'v1.0', 'INITIAL', 'First version.', 'dev', '2026-11-12 09:00:00'),
  ('API_CODES_LIST', 'v1.0', 'INITIAL', 'First version.', 'dev', '2026-11-12 09:00:00');

INSERT INTO tb_batch_logs (job_key, job_name, status, processed_count, message, executed_at) VALUES
  ('DORMANT_CHECK', 'Dormant account check', 'SUCCESS', 0, 'No account was inactive for a year.', '2026-11-12 09:00:00'),
  ('LOG_CLEANUP', 'Log cleanup', 'SUCCESS', 12, 'Removed logs older than 90 days.', '2026-11-12 09:00:00'),
  ('BACKUP', 'Database backup', 'FAIL', 0, 'The mock database is not backed up.', '2026-11-12 09:00:00');

INSERT INTO tb_access_logs (user_id, user_name, action_type, target_menu, detail_msg, created_at) VALUES
  ('admin', 'Ada Admin', 'LOGIN', NULL, 'Signed in', '2026-11-12 09:00:00'),
  ('user', 'Una User', 'LOGIN', NULL, 'Signed in', '2026-11-12 09:00:00'),
  ('admin', 'Ada Admin', 'PAGE_VIEW', 'dashboard', 'Opened the dashboard', '2026-11-12 09:00:00'),
  ('dev', 'Dev Developer', 'LOGIN', NULL, 'Signed in', '2026-11-12 09:00:00'),
  ('dev', 'Dev Developer', 'API_CALL', 'api', 'Listed the APIs', '2026-11-12 09:00:00');

INSERT INTO tb_access_logs (user_id, user_name, action_type, target_menu, detail_msg, created_at) VALUES
  ('user', 'Una User', 'LOGIN', NULL, 'Signed in', '2025-01-15 10:00:00');

UPDATE tb_boards SET popup_start_date = CURRENT_DATE - 1, popup_end_date = CURRENT_DATE + 90 WHERE is_popup = 1;
