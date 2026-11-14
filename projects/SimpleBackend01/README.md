# SimpleBackend01

**English / 한국어** — the back end of [SimpleFrontend01](../SimpleFrontend01/README.md), written for this sample (Spring Boot, MyBatis, H2 or MySQL). / [SimpleFrontend01](../SimpleFrontend01/README.md)의 백엔드입니다(Spring Boot, MyBatis, H2 또는 MySQL).

> **Status: stage B0 (skeleton and security base). / 상태: B0(뼈대와 보안 기반).** The 67 calls of the front end exist in the call table and are guarded, but none does its work yet: they answer `501`. The login, the screens and the posts come in the next stages. / 프론트의 호출 67개가 호출표에 있고 보안 문이 막고 있지만, 아직 일은 하지 않고 `501`로 답합니다. 로그인·화면·게시글은 다음 단계에서 붙습니다.

## Run / 실행

You need JDK 17 or later. No database to install: the default **demo** profile uses an in-memory H2 database in MySQL mode and listens on `127.0.0.1` only. / JDK 17 이상이 필요합니다. 기본 **demo** 프로필은 메모리 H2(MySQL 모드)를 쓰고 `127.0.0.1`에서만 듣습니다.

```bash
cd projects/SimpleBackend01
./gradlew bootRun        # http://127.0.0.1:8080/ serves SimpleFrontend01 from the same origin
./gradlew test           # contract, permission matrix, guards, start-up checks
```

Demo accounts (public, demo profile only) / 데모 계정(공개, demo 프로필 전용): `admin` / `Admin!2345`, `user` / `User!2345`, `dev` / `Dev!23456`.

## Production / 운영

```bash
SPRING_PROFILES_ACTIVE=prod
SIMPLEBACKEND_SECRET=<32+ random characters>
SPRING_DATASOURCE_URL=jdbc:mysql://host:3306/db   # or a file H2
SPRING_DATASOURCE_USERNAME=...
SPRING_DATASOURCE_PASSWORD=...
```

The server **refuses to start** when the secret is missing or shorter than 32 characters, when a demo account with its public password still exists, or when the demo profile is asked to listen on a public address. / 비밀값이 없거나 32자 미만이면, 공개된 데모 비밀번호의 데모 계정이 남아 있으면, demo 프로필을 공개 주소로 열면 **시작하지 않습니다**.

## How the security is built / 보안 구조

- **Default deny / 기본 거부.** `api/Calls.java` lists every call with its access level (`PUBLIC`, `USER`, `ADMIN_OR_DEV`, `ADMIN`). A path that is not in it is `404`; a call is refused (`401` signed out, `403` not allowed) before any controller runs. A contract test compares the table with `SimpleFrontend01/js/api/routes.js`. / 호출표에 없는 경로는 `404`, 있는 호출은 컨트롤러 전에 접근 수준으로 막습니다. 계약 테스트가 표를 프론트의 `routes.js`와 대조합니다.
- **Cookie session, not a token in the page / 쿠키 세션.** `HttpOnly`, `SameSite=Strict`, `Secure` (off only in the demo profile), a new session id at login. / 로그인 때 세션 ID를 새로 만듭니다.
- **CSRF / CSRF 방어.** A change needs `X-Requested-With: vfunc`, a JSON body, and an `Origin` of this host (`api/ApiGuardFilter.java`). / 변경 호출은 헤더·JSON·같은 출처를 요구합니다.
- **Headers / 헤더.** CSP without `unsafe-inline` for scripts, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, HSTS. / 
- **Files / 정적 파일.** Only `index.html`, `css/`, `js/`, `locales/`, `vendor/` of the front end and the `dist/` folders of the layers are served; never `README`, `test/`, `internal/`, or source. / 프론트의 화면 파일과 레이어 `dist/`만 내보냅니다.
- **SQL** uses `#{}` binding only (a test fails on `${}`); errors never show internals; no secret in any file.

Libraries and their licenses: [THIRD_PARTY.md](THIRD_PARTY.md). Plan and decisions: D-052 (maintainers).
