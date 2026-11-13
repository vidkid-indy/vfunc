// SPDX-License-Identifier: Apache-2.0
//
// The sample data of the mock server, written for this sample (not copied from the pilot): three
// accounts, the menu of the 19 screens, two languages of dictionary, codes, boards and logs. The
// demo passwords below belong to the mock database only; they are listed in the README so you can
// sign in, and mean nothing anywhere else.

import { hashPassword, newSalt } from './crypto.js';

const NOW = '2026-11-12 09:00:00';

/** The demo accounts: user id, demo password, name, e-mail, role. */
const USERS = [
  ['admin', 'Admin!2345', 'Ada Admin', 'admin@example.test', 'R_ADMIN'],
  ['user', 'User!2345', 'Una User', 'user@example.test', 'R_USER'],
  ['dev', 'Dev!23456', 'Dev Developer', 'dev@example.test', 'R_DEV']
];

const ROLES = [
  ['R_ADMIN', 'System administrator', 'Every screen and every action.'],
  ['R_USER', 'User', 'The content screens.'],
  ['R_DEV', 'Developer', 'The content screens and the operations screens that help to build the backend.']
];

/** menu id, parent, dictionary key of the name, the class of the screen (null for a group). */
const MENUS = [
  ['home', null, 'menu.home', null],
  ['dashboard', 'home', 'menu.dashboard', 'DashboardForm'],
  ['admin', null, 'menu.admin', null],
  ['user', 'admin', 'menu.user', 'UserManageForm'],
  ['role', 'admin', 'menu.role', 'RoleManageForm'],
  ['rolemenu', 'admin', 'menu.rolemenu', 'RoleMenuMapForm'],
  ['menu', 'admin', 'menu.menu', 'MenuManageForm'],
  ['content', null, 'menu.content', null],
  ['notice', 'content', 'menu.notice', 'NoticeForm'],
  ['board', 'content', 'menu.board', 'BoardForm'],
  ['faq', 'content', 'menu.faq', 'FaqForm'],
  ['qna', 'content', 'menu.qna', 'QnaForm'],
  ['system', null, 'menu.system', null],
  ['code', 'system', 'menu.code', 'CodeManageForm'],
  ['settings', 'system', 'menu.settings', 'SettingsForm'],
  ['sysmessage', 'system', 'menu.sysmessage', 'SysMessageForm'],
  ['dictionary', 'system', 'menu.dictionary', 'DictionaryForm'],
  ['license', 'system', 'menu.license', 'LicenseManageForm'],
  ['ops', null, 'menu.ops', null],
  ['api', 'ops', 'menu.api', 'ApiManageForm'],
  ['batch', 'ops', 'menu.batch', 'BatchManageForm'],
  ['dbmigration', 'ops', 'menu.dbmigration', 'DbMigrationForm'],
  ['accesslog', 'ops', 'menu.accesslog', 'AccessLogForm'],
  ['menulog', 'ops', 'menu.menulog', 'MenuLogForm']
];

/** What each role may open: the ids of its menus (a group is listed for the screens inside it). */
const USER_MENUS = ['home', 'dashboard', 'content', 'notice', 'board', 'faq', 'qna'];
const ROLE_MENUS = {
  R_ADMIN: MENUS.map((m) => m[0]),
  R_USER: USER_MENUS,
  R_DEV: USER_MENUS.concat(['ops', 'api', 'batch', 'accesslog'])
};

/** key, English, Korean. Menus and code names are dictionary keys: the screens translate them. */
const DICTIONARY = [
  ['menu.home', 'Home', '홈'],
  ['menu.dashboard', 'Dashboard', '대시보드'],
  ['menu.admin', 'Users and access', '사용자와 권한'],
  ['menu.user', 'Users', '사용자'],
  ['menu.role', 'Roles', '역할'],
  ['menu.rolemenu', 'Role and menu', '역할별 메뉴'],
  ['menu.menu', 'Menus', '메뉴'],
  ['menu.content', 'Content', '콘텐츠'],
  ['menu.notice', 'Notices', '공지사항'],
  ['menu.board', 'Board', '게시판'],
  ['menu.faq', 'FAQ', '자주 묻는 질문'],
  ['menu.qna', 'Questions', '질문과 답변'],
  ['menu.system', 'System', '시스템'],
  ['menu.code', 'Common codes', '공통 코드'],
  ['menu.settings', 'Settings', '환경 설정'],
  ['menu.sysmessage', 'System messages', '시스템 문구'],
  ['menu.dictionary', 'Dictionary', '다국어 사전'],
  ['menu.license', 'Licenses', '라이선스'],
  ['menu.ops', 'Operations', '운영'],
  ['menu.api', 'APIs', 'API 관리'],
  ['menu.batch', 'Batch jobs', '배치 작업'],
  ['menu.dbmigration', 'Database migration', 'DB 이전'],
  ['menu.accesslog', 'Access log', '접속 로그'],
  ['menu.menulog', 'Menu log', '메뉴 로그'],
  ['code.user_status.active', 'Active', '정상'],
  ['code.user_status.pending', 'Waiting for approval', '승인 대기'],
  ['code.user_status.dormant', 'Dormant', '휴면'],
  ['code.user_status.withdrawn', 'Withdrawn', '탈퇴'],
  ['code.faq_cat.account', 'Account and access', '계정과 권한'],
  ['code.faq_cat.usage', 'How to use', '사용법'],
  ['code.faq_cat.error', 'Errors', '오류'],
  ['code.faq_cat.etc', 'Other', '기타'],
  ['code.notice_cat.general', 'General', '일반'],
  ['code.notice_cat.urgent', 'Urgent', '긴급'],
  ['code.notice_cat.maintenance', 'Maintenance', '점검'],
  ['code.board_type.notice', 'Notice', '공지'],
  ['code.board_type.free', 'Free board', '자유 게시판'],
  ['code.board_type.qna', 'Question', '질문'],
  ['code.board_type.faq', 'FAQ', '자주 묻는 질문'],
  ['group.user_status', 'User status', '회원 상태'],
  ['group.faq_cat', 'FAQ category', 'FAQ 분류'],
  ['group.notice_cat', 'Notice category', '공지 구분'],
  ['group.board_type', 'Board type', '게시판 종류']
];

const CODE_GROUPS = [
  ['USER_STATUS', 'group.user_status', 'The state of an account.'],
  ['FAQ_CAT', 'group.faq_cat', 'The categories of the FAQ.'],
  ['NOTICE_CAT', 'group.notice_cat', 'The categories of the notices.'],
  ['BOARD_TYPE', 'group.board_type', 'The kinds of post.']
];

const CODES = [
  ['USER_STATUS', 'ACTIVE', 'code.user_status.active'],
  ['USER_STATUS', 'PENDING', 'code.user_status.pending'],
  ['USER_STATUS', 'DORMANT', 'code.user_status.dormant'],
  ['USER_STATUS', 'WITHDRAWN', 'code.user_status.withdrawn'],
  ['NOTICE_CAT', 'GENERAL', 'code.notice_cat.general'],
  ['NOTICE_CAT', 'URGENT', 'code.notice_cat.urgent'],
  ['NOTICE_CAT', 'MAINTENANCE', 'code.notice_cat.maintenance'],
  ['FAQ_CAT', 'ACCOUNT', 'code.faq_cat.account'],
  ['FAQ_CAT', 'USAGE', 'code.faq_cat.usage'],
  ['FAQ_CAT', 'ERROR', 'code.faq_cat.error'],
  ['FAQ_CAT', 'ETC', 'code.faq_cat.etc'],
  ['BOARD_TYPE', 'NOTICE', 'code.board_type.notice'],
  ['BOARD_TYPE', 'FREE', 'code.board_type.free'],
  ['BOARD_TYPE', 'QNA', 'code.board_type.qna'],
  ['BOARD_TYPE', 'FAQ', 'code.board_type.faq']
];

const CONFIG = [
  ['AUTO_APPROVE_USER', 'false', 'Approve a new account at once (false: it waits for an administrator).'],
  ['MAX_TABS', '5', 'The most screens open at the same time.'],
  ['LNB_DEFAULT_OPEN', 'true', 'Whether the side menu starts open.'],
  ['LOGIN_FAIL_LIMIT', '5', 'Failed logins before an account is locked.'],
  ['LOGIN_LOCK_MINUTES', '10', 'Minutes an account stays locked.'],
  ['PW_MIN_LENGTH', '8', 'The shortest password.'],
  ['PW_REQUIRE_NUMBER', 'Y', 'A password needs a number.'],
  ['PW_REQUIRE_UPPER', 'Y', 'A password needs a capital letter.'],
  ['PW_REQUIRE_SPECIAL', 'Y', 'A password needs a special character.'],
  ['TERMS_MSG_KEY', 'MSG_TERMS', 'The system message with the terms of use.'],
  ['PRIVACY_MSG_KEY', 'MSG_PRIVACY', 'The system message with the privacy policy.'],
  ['PRIVACY_OFFICER_EMAIL', 'privacy@example.test', 'Who answers privacy questions.']
];

const MESSAGES = [
  ['MSG_TERMS', '1.0', 'en', 'Terms of use', 'These are sample terms for the SimpleFrontend01 demo. Replace them with your own.', '2026-11-01'],
  ['MSG_TERMS', '1.0', 'ko', '이용약관', 'SimpleFrontend01 데모용 약관 예시입니다. 서비스에 맞게 바꿔 쓰세요.', '2026-11-01'],
  ['MSG_PRIVACY', '1.0', 'en', 'Privacy policy', 'This is a sample privacy policy for the demo. Replace it with your own.', '2026-11-01'],
  ['MSG_PRIVACY', '1.0', 'ko', '개인정보 처리방침', '데모용 개인정보 처리방침 예시입니다. 서비스에 맞게 바꿔 쓰세요.', '2026-11-01']
];

const LICENSES = [
  ['vfunc.js', '1.3.0', 'Apache-2.0', 'https://github.com/vidkid-indy/vfunc', 'Everything in the page', 'Copyright vidkid','Licensed under the Apache License, Version 2.0.'],
  ['sql.js', '1.13.0', 'MIT', 'https://github.com/sql-js/sql.js', 'The mock database', 'Copyright (c) 2016 Alon Zakai, Ophir Lojkine and contributors', 'Released under the MIT License.'],
  ['suneditor', '2.47.12', 'MIT', 'https://github.com/JiHong88/SunEditor', 'The editor of the board screens', 'Copyright (c) 2017 JiHong Lee', 'Released under the MIT License.'],
  ['xlsx', '0.20.3', 'Apache-2.0', 'https://github.com/SheetJS/sheetjs', 'Excel export and import', 'Copyright (C) 2012-present SheetJS LLC', 'Licensed under the Apache License, Version 2.0.']
];

/** A day, as a date text, some days from today (the popup notice is always in its window). */
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const BOARDS = [
  ['NOTICE', 'GENERAL', 'Welcome to SimpleFrontend01', 'This is a sample site built on vfunc.js layer 3. Every list, form and editor here talks to a mock server in the page.', 'admin', 'Ada Admin', 0, 1, day(-1), day(90)],
  ['NOTICE', 'MAINTENANCE', 'Planned maintenance', 'The mock database is rebuilt on every page load, so nothing you change stays after a reload.', 'admin', 'Ada Admin', 0, 0, null, null],
  ['FREE', null, 'How do I add a screen?', 'Make a class on the closest layout template and add a menu row.', 'user', 'Una User', 0, 0, null, null],
  ['FREE', null, 'Tips for the grid', 'Give each row an id; the grid keeps selections by it.', 'dev', 'Dev Developer', 0, 0, null, null],
  ['QNA', null, 'Can I change my password here?', 'Where is the password form?', 'user', 'Una User', 0, 0, null, null],
  ['QNA', null, 'A private question', 'Only the writer and the administrators see this one.', 'user', 'Una User', 1, 0, null, null],
  ['FAQ', 'ACCOUNT', 'How do I sign in?', 'Use one of the demo accounts listed in the README of the project.', 'admin', 'Ada Admin', 0, 0, null, null],
  ['FAQ', 'USAGE', 'Does the page keep my changes?', 'No. The database lives in the page and starts again on every load.', 'admin', 'Ada Admin', 0, 0, null, null]
];

const APIS = [
  ['API_AUTH_LOGIN', 'auth', 'Sign in', 'POST', '/auth/login', 'LoginForm', 'v1.0', 'ACTIVE', 'DONE', 'dev', 'Checks the account and starts the session.'],
  ['API_AUTH_ME', 'auth', 'Who am I', 'GET', '/auth/me', 'Application', 'v1.0', 'ACTIVE', 'DONE', 'dev', 'The signed-in user and roles.'],
  ['API_MENUS_MINE', 'menus', 'My menus', 'GET', '/menus/mine', 'Application', 'v1.0', 'ACTIVE', 'DONE', 'dev', 'The menu tree of the roles of the user.'],
  ['API_CODES_LIST', 'codes', 'Codes of a group', 'GET', '/codes', 'CodeManageForm', 'v1.0', 'ACTIVE', 'DOING', 'dev', 'The codes of one group.'],
  ['API_DICTIONARY_BYLANG', 'dictionary', 'Dictionary of a language', 'GET', '/dictionary', 'Application', 'v1.0', 'ACTIVE', 'READY', 'dev', 'Dynamic texts of one language.']
];

const API_HISTORY = [
  ['API_AUTH_LOGIN', 'v1.0', 'INITIAL', 'First version.', 'dev'],
  ['API_CODES_LIST', 'v1.0', 'INITIAL', 'First version.', 'dev']
];

const BATCH_LOGS = [
  ['DORMANT_CHECK', 'Dormant account check', 'SUCCESS', 0, 'No account was inactive for a year.'],
  ['LOG_CLEANUP', 'Log cleanup', 'SUCCESS', 12, 'Removed logs older than 90 days.'],
  ['BACKUP', 'Database backup', 'FAIL', 0, 'The mock database is not backed up.']
];

const ACCESS_LOGS = [
  ['admin', 'Ada Admin', 'LOGIN', null, 'Signed in'],
  ['user', 'Una User', 'LOGIN', null, 'Signed in'],
  ['admin', 'Ada Admin', 'PAGE_VIEW', 'dashboard', 'Opened the dashboard'],
  ['dev', 'Dev Developer', 'LOGIN', null, 'Signed in'],
  ['dev', 'Dev Developer', 'API_CALL', 'api', 'Listed the APIs']
];

/** Fills an empty database. Statements are prepared and bound: no value is put into SQL text. */
export async function seed(db) {
  const run = (sql, rows) => {
    const stmt = db.prepare(sql);
    rows.forEach((row) => { stmt.run(row); });
    stmt.free();
  };

  run('INSERT INTO tb_roles (role_id, role_name, description) VALUES (?, ?, ?)', ROLES);

  const users = [];
  for (const [id, password, name, email] of USERS) {
    const salt = newSalt();
    users.push([id, await hashPassword(password, salt), salt, name, 'ACTIVE', email, NOW]);
  }
  run('INSERT INTO tb_users (user_id, password_hash, password_salt, user_name, status, email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', users);
  run('INSERT INTO tb_user_roles (user_id, role_id) VALUES (?, ?)', USERS.map((u) => [u[0], u[4]]));
  run('INSERT INTO tb_user_agreements (user_id, agree_type, agree_version, agreed_at) VALUES (?, ?, ?, ?)',
    USERS.reduce((all, u) => all.concat([[u[0], 'TERMS', '1.0', NOW], [u[0], 'PRIVACY', '1.0', NOW]]), []));

  run('INSERT INTO tb_menus (menu_id, parent_id, menu_name, program_id, sort_order) VALUES (?, ?, ?, ?, ?)',
    MENUS.map((m, i) => [m[0], m[1], m[2], m[3], i + 1]));
  const grants = [];
  Object.keys(ROLE_MENUS).forEach((role) => {
    ROLE_MENUS[role].forEach((menu) => grants.push([role, menu, 1, role === 'R_ADMIN' ? 1 : 0, role === 'R_ADMIN' ? 1 : 0]));
  });
  run('INSERT INTO tb_role_menus (role_id, menu_id, can_read, can_write, can_delete) VALUES (?, ?, ?, ?, ?)', grants);

  run('INSERT INTO tb_dictionaries (dict_key, lang_code, dict_value) VALUES (?, ?, ?)',
    DICTIONARY.reduce((all, d) => all.concat([[d[0], 'en', d[1]], [d[0], 'ko', d[2]]]), []));
  run('INSERT INTO tb_common_code_groups (group_id, group_name, description) VALUES (?, ?, ?)', CODE_GROUPS);
  run('INSERT INTO tb_common_codes (group_id, code_id, code_name, sort_order) VALUES (?, ?, ?, ?)',
    CODES.map((c, i) => [c[0], c[1], c[2], (i % 4) + 1]));
  run('INSERT INTO tb_config (config_key, config_value, description) VALUES (?, ?, ?)', CONFIG);
  run('INSERT INTO tb_sys_messages (msg_key, version, lang_code, title, content, apply_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    MESSAGES.map((m) => m.concat([NOW])));
  run('INSERT INTO tb_licenses (library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text) VALUES (?, ?, ?, ?, ?, ?, ?)', LICENSES);
  run('INSERT INTO tb_boards (board_type, category, title, content, writer_id, writer_name, is_secret, is_popup, popup_start_date, popup_end_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    BOARDS.map((b) => b.concat([NOW])));
  run('UPDATE tb_boards SET answer_content = ?, answer_writer_id = ?, answer_writer_name = ? WHERE title = ?',
    [['Not in this sample: an administrator manages the accounts on the Users screen.', 'admin', 'Ada Admin', 'Can I change my password here?']]);
  run('INSERT INTO tb_apis (api_id, api_group, api_name, api_method, api_url, used_in_forms, api_version, api_status, dev_status, developer_id, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    APIS.map((a) => a.concat([NOW, NOW])));
  run('INSERT INTO tb_api_history (api_id, api_version, change_type, change_log, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    API_HISTORY.map((h) => h.concat([NOW])));
  run('INSERT INTO tb_batch_logs (job_key, job_name, status, processed_count, message, executed_at) VALUES (?, ?, ?, ?, ?, ?)',
    BATCH_LOGS.map((b) => b.concat([NOW])));
  run('INSERT INTO tb_access_logs (user_id, user_name, action_type, target_menu, detail_msg, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ACCESS_LOGS.map((l) => l.concat([NOW])));
  // A log from long ago, so that the log cleanup job has something to remove.
  run('INSERT INTO tb_access_logs (user_id, user_name, action_type, target_menu, detail_msg, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [['user', 'Una User', 'LOGIN', null, 'Signed in', '2025-01-15 10:00:00']]);
}
