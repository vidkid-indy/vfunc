# SimpleFrontend01

A sample admin site built on vfunc.js layer 3, with a mock server in the page (SQLite compiled to WebAssembly). It is the front end of a pair: SimpleBackend01 will answer the same calls over HTTP. / vfunc.js layer3로 만든 관리자 사이트 예제입니다. 서버는 페이지 안의 모의 서버(WebAssembly로 컴파일한 SQLite)입니다. 짝이 되는 SimpleBackend01이 같은 호출을 HTTP로 받게 됩니다.

> Status / 진행: **S0** (foundation / 기반). Next: S1 shell and login, S2 admin screens, S3 content, S4 system and operations, S5 polish. / 다음: S1 쉘과 로그인, S2 관리 화면, S3 콘텐츠, S4 시스템·운영, S5 마무리.

## Run / 실행

```bash
python -m http.server 8080
```

Open `http://localhost:8080/projects/SimpleFrontend01/` (the repository root is served; `localhost` is a secure context, which the password hashing needs). / 저장소 루트를 서빙하고 위 주소를 엽니다(`localhost`는 보안 컨텍스트라서 비밀번호 해시가 동작합니다).

## What S0 has / S0에 있는 것

- **The API boundary / API 경계** — `js/api/client.js` is the only place that reaches the server; `js/api/routes.js` lists every call with its HTTP method and path. In mock mode the answer comes from `js/mock/`; with `?mode=http` the same calls go to `config.baseUrl` with `fetch` and the session cookie. / 서버에 닿는 곳은 `client.js` 하나이고, `routes.js`가 모든 호출과 HTTP 메서드·경로를 적습니다. 모의 모드는 `js/mock/`이 답하고, `?mode=http`는 같은 호출을 `fetch`와 세션 쿠키로 `config.baseUrl`에 보냅니다.
- **The mock server / 모의 서버** — `js/mock/`: sql.js (SQLite, `sql-wasm.js` from jsDelivr with an exact version and SRI), a schema, a seed written for this sample, and handlers that check who asks. The database is rebuilt on every load; nothing is kept. / sql.js(정확한 버전과 SRI), 스키마, 이 예제용으로 쓴 시드, 요청자를 확인하는 핸들러. 데이터베이스는 로드할 때마다 새로 만들어지고 아무것도 남지 않습니다.
- **Texts / 문구** — fixed texts in `locales/ko.json` and `en.json`; dynamic texts (menu and code names) in the dictionary table, read through `vf.t('dict.…')`. The language follows the saved choice, then the browser. / 고정 문구는 `locales/*.json`, 동적 문구(메뉴·코드 이름)는 사전 테이블에서 `vf.t('dict.…')`로 읽습니다.
- **The first screen / 첫 화면** — `js/forms/CodesForm.js`: a `VSearchGridForm` with a search by group, rows from `codes.list`, names from the dictionary. / 그룹으로 검색하고 `codes.list`의 행을 보여 주는 `VSearchGridForm`.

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
- CSP without `unsafe-inline`; the only other host is jsDelivr (sql.js, with SRI), and `wasm-unsafe-eval` lets the browser compile the WebAssembly. / `unsafe-inline` 없는 CSP, 다른 호스트는 jsDelivr(sql.js, SRI)뿐이고 `wasm-unsafe-eval`은 WebAssembly 컴파일용입니다.
- Statements are prepared and bound, markup is built with `vf.html`, CSS uses the `--vf-*` tokens. / 문장은 준비·바인딩하고, 마크업은 `vf.html`, CSS는 `--vf-*` 토큰만 씁니다.
- Origin: the screens and the data model follow the pilot (`SamplePrototype01`) and are written anew for layer 3. / 화면과 데이터 모델은 파일럿(`SamplePrototype01`)을 따르되 layer3로 새로 썼습니다.

## Test / 시험

```bash
npm run test:examples
```

(`projects/SimpleFrontend01/test/e2e/`, three browsers; it needs the network for sql.js.) / (세 브라우저, sql.js 때문에 네트워크가 필요합니다.)
