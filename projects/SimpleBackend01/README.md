# SimpleBackend01

**English / 한국어** — the back end of [SimpleFrontend01](../SimpleFrontend01/README.md), written for this sample (Spring Boot, MyBatis, H2 or MySQL). / [SimpleFrontend01](../SimpleFrontend01/README.md)의 백엔드입니다(Spring Boot, MyBatis, H2 또는 MySQL).

> **Status: stage B4, every call is built. / 상태: B4, 호출 67개를 모두 구현.** Sign-in, accounts and one-time codes (B1), administration (B2), posts (B3), and the system and operations screens (B4): settings, system messages, the dictionary, licenses, the API list, batch jobs, the audit log, the table counts of the "database move" (it only counts rows; it never writes to another database), the access log and the menu log. What is left is the final review and the documentation (B5). / B1~B4가 끝났습니다. "DB 이전"은 행 수만 세고 다른 DB에 쓰지 않습니다. 남은 것은 마지막 점검과 문서(B5)입니다.

## Run / 실행

You need JDK 17 or later. No database to install: the default **demo** profile uses an in-memory H2 database in MySQL mode and listens on `127.0.0.1` only. / JDK 17 이상이 필요합니다. 기본 **demo** 프로필은 메모리 H2(MySQL 모드)를 쓰고 `127.0.0.1`에서만 듣습니다.

```bash
cd projects/SimpleBackend01
./gradlew bootRun        # http://127.0.0.1:8080/ serves SimpleFrontend01 from the same origin
./gradlew test           # contract, permission matrix, accounts, guards, start-up checks
```

One-time codes are "mailed" to a table and to the console of the server (the demo profile has no mail account): read the six digits in the log line that starts with `MAIL (demo outbox)`. / 인증번호는 표와 서버 콘솔에 "보낸 메일"로 남습니다(demo 프로필에는 메일 계정이 없음): `MAIL (demo outbox)`로 시작하는 줄에서 여섯 자리를 읽으세요.

Browser tests against this server (needs Node and the Playwright browsers of the repository) / 이 서버를 상대로 한 브라우저 시험:

```bash
npm run test:backend                                   # the tests written for this server
VF_BACKEND=1 node --test projects/SimpleFrontend01/test/e2e/s2.e2e.js projects/SimpleFrontend01/test/e2e/s3.e2e.js projects/SimpleFrontend01/test/e2e/s4.e2e.js   # a test file of the front end, against this server (PowerShell: $env:VF_BACKEND='1')
```

Demo accounts (public, demo profile only) / 데모 계정(공개, demo 프로필 전용): `admin` / `Admin!2345`, `user` / `User!2345`, `dev` / `Dev!23456`.

## Production / 운영

```bash
SPRING_PROFILES_ACTIVE=prod
SIMPLEBACKEND_SECRET=<32+ random characters>
SPRING_DATASOURCE_URL=jdbc:mysql://host:3306/db   # or a file H2
SPRING_DATASOURCE_USERNAME=...
SPRING_DATASOURCE_PASSWORD=...
SPRING_MAIL_HOST=smtp.example.com        # SMTP for the one-time codes (also _PORT, _USERNAME, _PASSWORD)
```

Mail goes out through SMTP in production (`simplebackend.mail.mode` is `smtp`); the table-and-log mode `outbox` is refused outside the demo profile. The SMTP path is written but not yet tried against a real mail server. / 운영에서 메일은 SMTP로 나갑니다. 표와 로그에 남기는 `outbox` 모드는 demo 밖에서 거부됩니다. SMTP 경로는 짜 두었지만 실제 메일 서버로는 아직 시험하지 못했습니다.

The server **refuses to start** when the secret is missing or shorter than 32 characters, when a demo account with its public password still exists, or when the demo profile is asked to listen on a public address. / 비밀값이 없거나 32자 미만이면, 공개된 데모 비밀번호의 데모 계정이 남아 있으면, demo 프로필을 공개 주소로 열면 **시작하지 않습니다**.

## How the security is built / 보안 구조

- **Default deny / 기본 거부.** `api/Calls.java` lists every call with its access level (`PUBLIC`, `USER`, `ADMIN_OR_DEV`, `ADMIN`). A path that is not in it is `404`; a call is refused (`401` signed out, `403` not allowed) before any controller runs. A contract test compares the table with `SimpleFrontend01/js/api/routes.js`. / 호출표에 없는 경로는 `404`, 있는 호출은 컨트롤러 전에 접근 수준으로 막습니다. 계약 테스트가 표를 프론트의 `routes.js`와 대조합니다.
- **Cookie session, not a token in the page / 쿠키 세션.** `HttpOnly`, `SameSite=Strict`, `Secure` (off only in the demo profile), a new session id at login. / 로그인 때 세션 ID를 새로 만듭니다.
- **CSRF / CSRF 방어.** A change needs `X-Requested-With: vfunc`, a JSON body, and an `Origin` of this host (`api/ApiGuardFilter.java`). / 변경 호출은 헤더·JSON·같은 출처를 요구합니다.
- **Headers / 헤더.** CSP without `unsafe-inline` for scripts, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, HSTS. / 
- **Files / 정적 파일.** Only `index.html`, `css/`, `js/`, `locales/`, `vendor/` of the front end and the `dist/` folders of the layers are served; never `README`, `test/`, `internal/`, or source. / 프론트의 화면 파일과 레이어 `dist/`만 내보냅니다.
- **Sign-in / 로그인.** bcrypt (cost 12); a wrong id and a wrong password answer the same and take the same time; an unknown id is locked like a real one; a locked account stays locked for the right password; the state of an account (waiting for approval) is told only after the right password; a changed or reset password ends the other sessions. / 틀린 아이디와 틀린 비밀번호는 같은 답·같은 시간, 없는 아이디도 똑같이 잠기고, 잠긴 계정은 맞는 비밀번호도 거부하며, 비밀번호가 바뀌면 다른 세션이 끝납니다.
- **One-time codes / 인증번호.** six digits, 3 minutes, 5 tries, only a keyed hash is stored, the answer is the same for an id that does not exist, the ticket works once and only for its user; the lost-password flow lets the user type the new password (no password is ever mailed). / 6자리·3분·5회, 키 해시만 저장, 없는 아이디도 같은 답, 티켓은 한 번·본인에게만, 새 비밀번호는 사용자가 직접 입력합니다.
- **Administration / 관리.** Every change is for the administrator, checked by the gate and again in the controller. Nobody locks, demotes or deletes themselves, and one active administrator always stays; a user whose roles, status or existence changes loses their sessions; every change is in the access log and a change of a user is in the privacy audit trail; texts longer than their columns are a `400`, not a `500`. / 모든 변경은 관리자 전용(문과 컨트롤러에서 두 번 확인). 자기 자신을 잠그거나 내리거나 지울 수 없고 활성 관리자는 항상 한 명 이상 남으며, 역할·상태가 바뀌거나 지워진 사용자는 세션을 잃고, 변경은 접속 로그와 개인정보 감사 기록에 남습니다.
- **Posts / 게시물.** The HTML of a post is cleaned with an allow list (OWASP Java HTML Sanitizer) before it is stored, for administrators as well; no script, style, class, id, event attribute, form, frame, SVG or MathML, a link is http, https or mailto, a picture is a bitmap `data:` address or http(s). A question and an answer are plain text; a list never carries the text of a secret question; a post is changed or deleted only by its writer (a question until it is answered) or an administrator, and a delete of several posts is all or none. / 게시물 HTML은 허용 목록으로 정화한 뒤 저장(관리자 글도 마찬가지), 질문·답변은 일반 텍스트, 목록은 비밀글 본문을 싣지 않고, 수정·삭제는 작성자(질문은 답변 전까지)나 관리자만, 여러 글 삭제는 전부 아니면 전무입니다.
- **System and operations / 시스템·운영.** Every setting is checked for its kind and range on the server; a message the settings use cannot lose its last version; a dictionary key that a menu or a code uses stays; a license address is http or https; the database move counts rows of a fixed list of tables (a name from a request is looked up in the list, never put into SQL) and never lists the tables of the one-time codes or the mail box; the batch job "dormant accounts" skips the administrator who runs it. / 설정은 종류·범위를 서버가 검사하고, 설정이 쓰는 문구의 마지막 버전과 메뉴·코드가 쓰는 사전 키는 지킵니다. DB 이전은 고정된 표 목록의 행 수만 세며 인증번호·메일함 표는 보이지 않습니다.
- **SQL** uses `#{}` binding only (a test fails on `${}`); errors never show internals; no secret in any file.

Libraries and their licenses: [THIRD_PARTY.md](THIRD_PARTY.md). Plan and decisions: D-052 (maintainers).
