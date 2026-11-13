# SimpleFrontend01

A sample admin site built on vfunc.js layer 3, with a mock server in the page (SQLite compiled to WebAssembly). It is the front end of a pair: SimpleBackend01 will answer the same calls over HTTP. / vfunc.js layer3로 만든 관리자 사이트 예제입니다. 서버는 페이지 안의 모의 서버(WebAssembly로 컴파일한 SQLite)입니다. 짝이 되는 SimpleBackend01이 같은 호출을 HTTP로 받게 됩니다.

> Status / 진행: **S4** (system and operations / 시스템·운영). Next: S5 polish. / 다음: S5 마무리.

## Run / 실행

```bash
python -m http.server 8080
```

Open `http://localhost:8080/projects/SimpleFrontend01/` (the repository root is served; `localhost` is a secure context, which the password hashing needs). / 저장소 루트를 서빙하고 위 주소를 엽니다(`localhost`는 보안 컨텍스트라서 비밀번호 해시가 동작합니다).

## What there is so far / 지금까지 있는 것

- **The API boundary / API 경계** — `js/api/client.js` is the only place that reaches the server; `js/api/routes.js` lists every call with its HTTP method and path. In mock mode the answer comes from `js/mock/`; with `?mode=http` the same calls go to `config.baseUrl` with `fetch` and the session cookie. / 서버에 닿는 곳은 `client.js` 하나이고, `routes.js`가 모든 호출과 HTTP 메서드·경로를 적습니다. 모의 모드는 `js/mock/`이 답하고, `?mode=http`는 같은 호출을 `fetch`와 세션 쿠키로 `config.baseUrl`에 보냅니다.
- **The mock server / 모의 서버** — `js/mock/`: sql.js (SQLite compiled to WebAssembly, a copy in `vendor/sql.js/`), a schema, a seed written for this sample, and handlers that check who asks. The database is rebuilt on every load; nothing is kept. / sql.js(`vendor/sql.js/`의 사본), 스키마, 이 예제용으로 쓴 시드, 요청자를 확인하는 핸들러. 데이터베이스는 로드할 때마다 새로 만들어지고 아무것도 남지 않습니다.
- **Texts / 문구** — fixed texts in `locales/ko.json` and `en.json`; dynamic texts (menu and code names) in the dictionary table, read through `vf.t('dict.…')`. The language follows the saved choice, then the browser. / 고정 문구는 `locales/*.json`, 동적 문구(메뉴·코드 이름)는 사전 테이블에서 `vf.t('dict.…')`로 읽습니다.
- **The login page / 로그인 화면** — `js/forms/LoginPage.js`: the form, the latest notices and questions, the demo accounts (mock mode), the terms. Dialogs in `js/dialogs/` (a layer 3 `VModal` around a class of its own): register (the password rules follow your typing; the server checks them again), the one-time code (OTP, a countdown, 5 tries), the forgotten password (code check, then a temporary password), the system messages. / 폼, 최신 공지·FAQ, 데모 계정(모의 모드), 약관. 대화상자는 `js/dialogs/`에 있습니다(`VModal`이 감싸는 내 클래스): 회원가입(입력하는 동안 비밀번호 규칙이 따라가고 서버가 다시 검사), 일회용 인증번호(카운트다운, 5회), 비밀번호 찾기(인증 후 임시 비밀번호), 시스템 문구.
- **The shell / 쉘** — `js/app/SfApplication.js` (`VApplication`): header with who is signed in, the language and the way out; the sidebar menu is what `menus.mine` gives this user (the server decides), one class per screen. A path the menu of the role does not have is "not found". The notice marked as a popup opens once after the sign-in ("do not show again today" is a browser preference). / 헤더(로그인한 사람, 언어, 로그아웃), 사이드바 메뉴는 서버가 `menus.mine`으로 준 것, 화면마다 클래스 하나. 그 역할의 메뉴에 없는 경로는 "없는 화면"입니다. 팝업으로 지정한 공지는 로그인 뒤 한 번 열리고 "오늘 하루 보지 않기"는 브라우저 설정입니다.
- **Screens / 화면** — the dashboard (`VDashboardForm`: cards by role, a chart of posts, the newest notices) and the five administration screens of S2 (administrator only; the server refuses anybody else): **common codes** (`VSearchGridGridForm`: groups and the codes of the chosen group), **users** (`VSearchGridForm` with check boxes: search, add, change, approve, unlock, delete), **roles** (a form with a `VTransfer` of the menus), **what a role may open** (`VMultiBodyForm`: roles and a `VTransfer`), **menus** (`VTreeMasterForm`: the tree and the form of a menu; the names go to the dictionary; order with up and down buttons). The other menu items open a short page that says which step builds them. / 대시보드와 S2의 관리 화면 5개(관리자 전용이고 다른 사람은 서버가 거부): 공통 코드(그룹과 코드), 사용자(체크박스 그리드: 검색·추가·수정·승인·잠금 해제·삭제), 역할(메뉴 `VTransfer`가 있는 폼), 역할별 메뉴(역할 목록과 `VTransfer`), 메뉴(트리와 메뉴 폼, 이름은 사전에 저장, 순서는 위·아래 버튼). 나머지 메뉴는 어느 단계에서 만드는지 알려 주는 짧은 화면이 열립니다.
- **Posts / 게시물 (S3)** — **notices** (administrators write; category, optional popup after sign-in with dates and a target role), the **board** (any user writes; own posts changed and deleted), the **FAQ** (`VSearchBodyForm` with a `VAccordion`), **questions** (secret ones are read by the writer and the administrators; an administrator answers in the dialog; the writer changes a question until it is answered). The text is written in the HTML editor `VEditorSun` (SunEditor, a copy in `vendor/suneditor/`; layer 2 `vfEditorSun` and `vfunc-app-thirdparty.js`), cleaned by the server with an allow list and again before it is shown (`js/common/sanitize.js`; a real backend needs its own cleaning). Questions are plain text. / 공지사항(관리자 작성, 구분, 로그인 후 팝업과 기간·대상), 게시판(누구나 작성, 본인 글만 수정·삭제), FAQ(`VSearchBodyForm` + `VAccordion`), 질문과 답변(비밀글은 작성자와 관리자만, 답변은 관리자, 답변 전까지 작성자 수정). 본문은 HTML 에디터 `VEditorSun`(SunEditor, `vendor/suneditor/`의 사본)으로 쓰고 서버가 허용 목록으로 걸러내며 보여 줄 때 다시 거릅니다(실제 백엔드는 자기 정화가 필요). 질문은 일반 글자입니다.
- **System and operations / 시스템·운영 (S4, administrator only; the API list also for developers)** — **settings** (each value is checked by its kind), **system messages** (terms and privacy policy: a version for each language; the newest is shown on the login page), the **dictionary** (menu, code and group names; a key in use stays), **licenses**, the **API list** (`VSearchGridGridForm`: the APIs and the history of the chosen one; a new version needs a change note; "add the routes of the front end" lists the contract of `js/api/routes.js`), **batch jobs** (run now; the run log; the audit of what administrators did to the personal data of users), **database migration** (tables in the order a real database takes them; the mock server only counts the rows, a real backend writes them), the **access log** (search by period, user and action) and the **menu log** (`VSearchGridChartForm`: how often each menu was opened, fed by the shell). Excel files go through the layer 3 class `VExcelSheetjs` (licenses, API list and access log export; the API list also imports). SheetJS 0.19.3 (a copy in `vendor/xlsx/`) is loaded with SRI the first time a screen needs it; it has the fix for the weakness of 0.18.5 with files made to harm. / 설정(종류별 값 검사), 시스템 문구(약관·개인정보 처리방침, 언어별 버전), 다국어 사전(사용 중인 키는 삭제 불가), 라이선스, API 관리(API 목록과 이력, 버전을 바꾸면 변경 내용 필수, "프런트의 라우트 추가"는 `js/api/routes.js` 계약을 목록으로), 배치 작업(즉시 실행, 실행 이력, 관리자가 사용자 개인정보에 한 일의 감사 기록), DB 이전(실제 DB가 받는 순서; 모의 서버는 행 수만 세고 실제 백엔드가 씁니다), 접속 로그(기간·사용자·작업 검색), 메뉴 로그(메뉴별 열린 횟수, 쉘이 기록). 엑셀은 layer 3 `VExcelSheetjs`로 처리합니다(라이선스·API·접속 로그 내보내기, API 가져오기). SheetJS 0.19.3(`vendor/xlsx/`의 사본)은 화면이 처음 필요로 할 때 SRI로 불러오며, 0.18.5의 악의적인 파일 약점이 고쳐진 버전입니다.
- **Shared pieces / 공통 부품** — `js/dialogs/RecordBody.js`: a form for one record described by its fields (text, password, number, select, check box, transfer), in a dialog or inline; `js/common/confirm.js` (VConfirm), `toolbar.js` (a row of buttons), `errors.js` (the words for the error codes of the server). / `RecordBody`는 필드 목록으로 한 레코드의 폼을 만들고(대화상자 또는 인라인), `confirm`·`toolbar`·`errors`가 확인·버튼 줄·오류 문구를 맡습니다.

## Demo accounts / 데모 계정

They exist only in the mock database (the passwords are stored as salted hashes, never as text). / 모의 데이터베이스에만 있는 계정입니다(비밀번호는 솔트가 붙은 해시로만 저장).

| User id | Password | Role |
|---|---|---|
| `admin` | `Admin!2345` | administrator, every screen / 관리자, 모든 화면 |
| `user` | `User!2345` | content screens / 콘텐츠 화면 |
| `dev` | `Dev!23456` | content and some operations screens / 콘텐츠와 일부 운영 화면 |

Five wrong passwords lock an account for ten minutes (`LOGIN_FAIL_LIMIT`, `LOGIN_LOCK_MINUTES` in `tb_config`). / 비밀번호를 5번 틀리면 10분 잠깁니다.

## Rules this sample follows / 이 예제가 지키는 규칙

- No login is stored by the page: the mock session is in memory (a reload signs you out); a real server keeps it in an HttpOnly cookie. The server decides who may see what; a hidden menu is only manners. / 페이지는 로그인을 저장하지 않습니다. 모의 세션은 메모리에만 있고, 실제 서버는 HttpOnly 쿠키에 둡니다. 무엇을 볼 수 있는지는 서버가 정합니다.
- CSP without `unsafe-inline` for scripts and style elements; no other host (the third-party code is in `vendor/`), `wasm-unsafe-eval` lets the browser compile the WebAssembly, and `style-src-attr 'unsafe-inline'` is what SunEditor needs for style attributes. / 스크립트와 `<style>`에는 `unsafe-inline` 없는 CSP, 다른 호스트는 없고(서드파티 코드는 `vendor/`에 있음) `wasm-unsafe-eval`은 WebAssembly 컴파일용, `style-src-attr 'unsafe-inline'`은 SunEditor의 style 속성용입니다.
- Statements are prepared and bound, markup is built with `vf.html`, CSS uses the `--vf-*` tokens. / 문장은 준비·바인딩하고, 마크업은 `vf.html`, CSS는 `--vf-*` 토큰만 씁니다.
- Origin: the screens and the data model follow the pilot (`SamplePrototype01`) and are written anew for layer 3. / 화면과 데이터 모델은 파일럿(`SamplePrototype01`)을 따르되 layer3로 새로 썼습니다.

## Test / 시험

```bash
npm run test:examples
```

(`projects/SimpleFrontend01/test/e2e/`, three browsers; no network is needed: every test fails on a request to another host.) / (세 브라우저, 네트워크가 필요 없고 다른 호스트로 가는 요청이 있으면 모든 시험이 실패합니다.)
