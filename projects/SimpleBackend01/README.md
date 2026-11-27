# SimpleBackend01

**English / 한국어** — the back end of [SimpleFrontend01](../SimpleFrontend01/README.md), written for this sample (Spring Boot, MyBatis, H2 or MySQL). / [SimpleFrontend01](../SimpleFrontend01/README.md)의 백엔드입니다(Spring Boot, MyBatis, H2 또는 MySQL).

> **Status: complete for the sample (B5). / 상태: 샘플로서 완성(B5).** All 67 calls of the front end are built and the 49 browser tests of [SimpleFrontend01](../SimpleFrontend01/README.md) pass against the mock server and against this server (Chromium, Firefox and WebKit). The "database move" screen only counts rows. / 프런트의 호출 67개를 모두 구현했고, SimpleFrontend01의 브라우저 시험 49개가 모의 서버와 이 서버에서 통과합니다(Chromium, Firefox, WebKit). "DB 이전" 화면은 행 수만 셉니다.

Version 0.8.0 ([changelog](CHANGELOG.md)), for SimpleFrontend01 0.8.0. / 버전 0.8.0([변경 기록](CHANGELOG.md)), SimpleFrontend01 0.8.0의 백엔드입니다.

## Run / 실행

You need JDK 17 or later. No database to install: the default **demo** profile uses an in-memory H2 database in MySQL mode and listens on `127.0.0.1` only. / JDK 17 이상이 필요합니다. 기본 **demo** 프로필은 메모리 H2(MySQL 모드)를 쓰고 `127.0.0.1`에서만 듣습니다.

```bash
cd projects/SimpleBackend01
./gradlew bootRun        # http://127.0.0.1:8080/ opens SimpleFrontend01 from the same origin, talking to this server (the address is redirected to ...?mode=http)
./gradlew test           # contract, permission matrix, accounts, guards, start-up checks
```

One-time codes are "mailed" to a table and to the console of the server (the demo profile has no mail account): read the six digits in the log line that starts with `MAIL (demo outbox)`. / 인증번호는 표와 서버 콘솔에 "보낸 메일"로 남습니다(demo 프로필에는 메일 계정이 없음): `MAIL (demo outbox)`로 시작하는 줄에서 여섯 자리를 읽으세요.

Browser tests against this server (needs Node and the Playwright browsers of the repository) / 이 서버를 상대로 한 브라우저 시험:

```bash
npm run test:backend                                   # the tests written for this server
VF_BACKEND=1 node --test --test-concurrency=1 "projects/SimpleFrontend01/test/e2e/*.e2e.js"   # the 49 tests of the front end, against this server (PowerShell: $env:VF_BACKEND='1' first)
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
- **Posts / 게시물.** The HTML of a post is cleaned with an allow list (OWASP Java HTML Sanitizer) before it is stored, for administrators as well; no script, style, class, id, event attribute, form, frame, SVG or MathML, a link is http, https or mailto, a picture is a pasted bitmap (a `data:` address; a picture from another site is dropped, as the page's CSP would not show it anyway). A question and an answer are plain text; a list never carries the text of a secret question; a post is changed or deleted only by its writer (a question until it is answered) or an administrator, and a delete of several posts is all or none. / 게시물 HTML은 허용 목록으로 정화한 뒤 저장(관리자 글도 마찬가지), 질문·답변은 일반 텍스트, 목록은 비밀글 본문을 싣지 않고, 수정·삭제는 작성자(질문은 답변 전까지)나 관리자만, 여러 글 삭제는 전부 아니면 전무입니다.
- **System and operations / 시스템·운영.** Every setting is checked for its kind and range on the server; a message the settings use cannot lose its last version; a dictionary key that a menu or a code uses stays; a license address is http or https; the database move counts rows of a fixed list of tables (a name from a request is looked up in the list, never put into SQL) and never lists the tables of the one-time codes or the mail box; the batch job "dormant accounts" skips the administrator who runs it. / 설정은 종류·범위를 서버가 검사하고, 설정이 쓰는 문구의 마지막 버전과 메뉴·코드가 쓰는 사전 키는 지킵니다. DB 이전은 고정된 표 목록의 행 수만 세며 인증번호·메일함 표는 보이지 않습니다.
- **SQL** uses `#{}` binding only (a test fails on `${}`); errors never show internals; no secret in any file.

Libraries and their licenses: [THIRD_PARTY.md](THIRD_PARTY.md). Plan and decisions: D-052 (maintainers).

## Limits you should know / 알아 둘 한계

- **One process. / 프로세스 하나.** Sessions, the request limits and the locks of ids that do not exist live in the memory of the process: a restart signs everybody out, and two servers behind a balancer do not share them. A cluster needs a shared session store and a shared limiter. / 세션, 요청 제한, 없는 아이디의 잠금은 프로세스 메모리에 있습니다. 재시작하면 모두 로그아웃되고, 서버를 여러 대 두려면 세션 저장소와 제한기를 공유해야 합니다.
- **Behind a proxy. / 프록시 뒤.** The client address is the address of the connection. Behind a reverse proxy set `server.forward-headers-strategy=framework` only if you control the proxy, or every request looks like it comes from the proxy and shares one limit; set `simplebackend.allowed-origins` for the public origin. / 연결 주소를 클라이언트 주소로 씁니다. 프록시 뒤에서는 프록시를 직접 관리할 때만 `server.forward-headers-strategy=framework`를 켜고, 공개 출처는 `simplebackend.allowed-origins`에 적습니다.
- **Locks can be used against someone. / 잠금은 남을 괴롭히는 데 쓰일 수 있습니다.** Five wrong passwords lock an account for ten minutes (settings `LOGIN_FAIL_LIMIT`, `LOGIN_LOCK_MINUTES`), so a stranger can keep a known id locked. The trade-off is the usual one; an administrator can unlock. / 틀린 비밀번호 5번이면 10분 잠기므로 남의 아이디를 계속 잠글 수 있습니다. 관리자가 풀 수 있습니다.
- **Mail. / 메일.** The SMTP path is tested against a small SMTP server of the tests, not against a real provider (TLS, login). Try it with your provider before you rely on it. / SMTP 경로는 시험용 작은 SMTP 서버로만 확인했고 실제 업체(TLS, 로그인)로는 확인하지 못했습니다.
- **Backups and the move. / 백업과 이전.** The backup job says it does not back up, and the "database move" only counts rows. Use the backup and migration tools of your database. / 백업 작업은 백업하지 않는다고 답하고, "DB 이전"은 행 수만 셉니다. DB의 백업·이전 도구를 쓰세요.
- **Size. / 크기.** A request body is at most 8 MB, the text of a post 1,000,000 letters. / 요청 본문은 최대 8MB, 게시물 본문은 1,000,000자입니다.
- **View counts. / 조회수.** Every read of a post adds one view; the same reader reloading counts again, and the count is not de-duplicated per person. / 게시물을 읽을 때마다 조회수가 1 늘어납니다. 같은 사람이 새로 고쳐도 다시 세며, 사람별로 중복을 걸러 내지 않습니다.
- **Limiter memory. / 제한기 메모리.** The request limiter forgets all its counters once it holds 20,000 keys, so a flood of different addresses can reset the limit. Use a proxy or a gateway for real rate limiting. / 요청 제한기는 키가 20,000개에 이르면 모든 카운터를 비웁니다. 서로 다른 주소로 몰려들면 제한이 풀릴 수 있으니, 실제 요청 제한은 프록시나 게이트웨이에서 거세요.
- **The mock server is not a security boundary. / 모의 서버는 보안 경계가 아닙니다.** The in-page mock server of SimpleFrontend01 only imitates the answers (sign-in, roles, cleaning of posts) so the screens can be tried; the browser user can change anything in it. Real checks run only in this backend. / SimpleFrontend01의 페이지 안 모의 서버는 화면을 써 보도록 응답을 흉내 낼 뿐이고, 브라우저 사용자가 얼마든지 바꿀 수 있습니다. 실제 검사는 이 백엔드에서만 이루어집니다.
