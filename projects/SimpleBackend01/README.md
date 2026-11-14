# SimpleBackend01

**English / 한국어** — the back end of [SimpleFrontend01](../SimpleFrontend01/README.md), written for this sample (Spring Boot, MyBatis, H2 or MySQL). / [SimpleFrontend01](../SimpleFrontend01/README.md)의 백엔드입니다(Spring Boot, MyBatis, H2 또는 MySQL).

> **Status: stage B1 (sign-in, accounts, one-time codes, public calls). / 상태: B1(로그인·계정·인증번호·공개 호출).** Done: `auth.login/logout/me/register/resetPassword`, `otp.send/verify`, `me.save`, and the reads the login page and the shell need (`config`, `dictionary`, `sysmessages`, `licenses.public`, `boards.latest/popups`, `menus.mine`, `logs.visit`). The other calls are guarded but still answer `501`. / 끝난 것: 위 호출들. 나머지 호출은 막혀 있고 아직 `501`로 답합니다.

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
npm run test:backend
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
- **SQL** uses `#{}` binding only (a test fails on `${}`); errors never show internals; no secret in any file.

Libraries and their licenses: [THIRD_PARTY.md](THIRD_PARTY.md). Plan and decisions: D-052 (maintainers).
