# Changelog — SimpleFrontend01

This sample has its own version (not published to npm). It runs against the `dist/` files of the repository.

## [Unreleased]

### Fixed
- The HTML editor of the record forms no longer gets a `name` prop, which `VEditorSun` does not have: it was ignored, and the development file of vfunc-class now warns about it.

## [0.8.0] - 2026-11-29

The first version. Uses vfunc 1.3.0 and vfunc-class 0.8.0.

### Added
- a complete sample admin site on layer 3 (sign-in, registration, one-time codes, a dashboard, users, roles, menus, common codes, posts with an HTML editor, FAQ and questions, settings, system messages, dictionary, licenses, API list, batch jobs, database migration, access and menu logs, Excel export and import) with a mock server in the page (SQLite compiled to WebAssembly). The third-party code it uses (sql.js, SunEditor, SheetJS 0.20.3) is in its `vendor/` with the licenses, so it runs without a network. Its back end, SimpleBackend01, answers the same calls (`js/api/routes.js`).
- The vfunc mark `vfunc class` beside the app title says the app is built on layer 3. It is `mark: true` on the `VApplication` of the sample (optional for apps, D-062; see the vfunc mark section of the site's first page).
- The sign-in form, the button rows, the record forms and the 403 / 404 screens are the layer 3 classes `VLoginForm`, `VToolbar`, `VRecordForm` and `VErrorForm` (needs `vfunc-class-auth.js`). The password field is cleared after a refused sign-in, required fields are checked on the screen before a record is sent, and a password is never trimmed.

