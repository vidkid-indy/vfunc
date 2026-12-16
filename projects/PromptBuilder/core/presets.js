(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../../../package.json').version);
  } else {
    root.VFuncPromptPresets = factory(root.vf && root.vf.version);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (VERSION) {
  'use strict';

  var PRESETS = [
    // =========================================================================
    // A. 브라우저 단독 (Zero-Backend / Client-Only) — 5종
    // =========================================================================
    {
      id: 'A1',
      slug: 'A1-memory-static',
      category: 'A',
      tier: 'P1',
      title: '기본 정적 웹 (메모리형)',
      subtitle: 'Zero-Build 기준선 · 백엔드 없음',
      summary: '정적 HTTP 서버만으로 즉시 실행되는 가장 단순한 vfunc layer2 기준 앱. UI와 메모리 저장소(repo.js)를 분리해 향후 백엔드 교체에 대비합니다.',
      runtime: '정적 HTTP 서버 (python -m http.server)',
      tags: ['기본', 'Zero-Build', '메모리', '정적 웹'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'memory',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-static/',
        '├─ index.html              # 엄격한 CSP + vfunc/vfunc-ui 로드',
        '├─ style.css               # --vf-* 디자인 토큰 기반 스타일',
        '├─ repo.js                 # 인메모리 데이터 어댑터 (초기 샘플 3건, CRUD API)',
        '├─ app.js                  # vfunc layer2 UI 컴포넌트·이벤트 위임·토스트/확인',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 실행 명령 및 확인 체크리스트'
      ],
      apiOrDataSpec: [
        '데이터 어댑터(`repo.js`) 인터페이스: `list(filter)`, `create(payload)`, `update(id, patch)`, `toggle(id)`, `remove(id)`, `clearCompleted()`.',
        '모든 메서드는 추후 IndexedDB·SQLite·REST API로 교체하기 쉽도록 `Promise`를 반환하도록 통일한다.',
        '초기 로딩 시 우선순위·마감일이 서로 다른 샘플 항목 3건을 제공해 필터/검색 동작을 바로 확인할 수 있게 한다.'
      ],
      runChecklist: [
        '`python -m http.server 8080` 실행 후 브라우저에서 `http://localhost:8080/` 열기',
        '항목 추가·수정·완료 토글·검색·우선순위 필터·삭제 확인(`vfConfirm`)·토스트(`vfToast`) 동작 확인',
        '입력값에 `<img src=x onerror=alert(1)>`를 넣었을 때 실행되지 않고 일반 텍스트로만 표시되는지 확인',
        '브라우저 DevTools 콘솔 오류/경고 및 CSP 위반 0건 확인'
      ],
      pitfalls: [
        '컴포넌트 상태 안에 저장소 로직을 직접 섞지 말고 `repo.js` 어댑터로 분리해야 이후 저장소 교체 시 UI 수정이 최소화됩니다.',
        '`vfConfirm` 호출 전 트리거 버튼에 포커스를 두고, 닫힌 뒤 `dialog.destroy()`를 호출해 DOM 누수를 방지하세요.',
        '동적 HTML 문자열 조합 대신 반드시 `vf.html` 태그드 템플릿을 사용해 XSS를 차단하세요.'
      ],
      followUps: [
        '이 앱의 UI 코드는 건드리지 말고 `repo.js`만 IndexedDB 버전으로 교체해 줘.',
        '여기에 `vfunc.tokens.css` 기반 라이트/다크 테마 전환과 `vf.i18n` 한/영 전환을 추가해 줘.',
        '브랜드 색상만 바꾸는 별도 `brand.css` 스킨을 JS 수정 0줄로 추가해 줘.'
      ]
    },
    {
      id: 'A2',
      slug: 'A2-indexeddb-offline',
      category: 'A',
      tier: 'P1',
      title: '브라우저 영속형 (IndexedDB)',
      subtitle: '새로고침 유지 · 오프라인 비동기 저장소',
      summary: '백엔드 없이 IndexedDB에 데이터를 영속 저장하고 스키마 버전 관리, JSON 백업/복원, 오류 복구 UI까지 갖춘 브라우저 단독 앱입니다.',
      runtime: '정적 HTTP 서버 (모던 브라우저 IndexedDB)',
      tags: ['IndexedDB', '오프라인', '영속화', 'JSON 백업'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'indexeddb',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-indexeddb/',
        '├─ index.html              # 엄격한 CSP + vfunc/vfunc-ui 로드',
        '├─ style.css               # --vf-* 토큰 스타일',
        '├─ db.js                   # IndexedDB 오픈/업그레이드(v1)/트랜잭션 래퍼',
        '├─ repo.js                 # Promise 기반 Todo CRUD + JSON 내보내기/가져오기 검증',
        '├─ app.js                  # 로딩/오류/준비 상태 관리 + vfunc layer2 UI',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 실행법, IndexedDB 스키마, JSON 백업 안내'
      ],
      apiOrDataSpec: [
        'IndexedDB DB명 `vfunc_app_db` (version 1), ObjectStore `items`(keyPath: `id`, 인덱스: `by_status`, `by_priority`, `by_createdAt`).',
        '앱 시작 시 `status: "loading"` → IndexedDB 조회 완료 후 `"ready"`, IndexedDB 차단(프라이빗 모드 등) 시 `"error"` 상태와 메모리 폴백 안내를 표시한다.',
        'JSON 내보내기(`Blob` 다운로드) 및 JSON 가져오기(파일 스키마 검증·악성 필드 필터링 후 일괄 upsert)를 포함한다.'
      ],
      runChecklist: [
        '항목 추가·수정·완료 후 페이지를 새로고침(F5)해도 데이터가 그대로 복원되는지 확인',
        'JSON 내보내기 후 전체 삭제 → JSON 가져오기로 데이터 복원 및 잘못된 JSON 업로드 시 오류 토스트 확인',
        '콘솔 오류·미처리 Promise 거부(unhandledrejection)·CSP 위반 0건 확인'
      ],
      pitfalls: [
        'IndexedDB는 비동기이므로 초기 로드 전에 빈 목록이 깜빡이지 않게 `status` 상태(`loading` → `ready`)를 명시적으로 관리하세요.',
        'JSON 가져오기 시 외부 파일 내용을 신뢰하지 말고 허용된 필드와 타입만 추출해 저장하세요.',
        '민감한 인증 토큰이나 개인정보는 브라우저 저장소에 보관하지 않는 것이 vfunc 보안 원칙입니다.'
      ],
      followUps: [
        '같은 브라우저의 다른 탭에서 변경 시 즉시 반영되도록 `BroadcastChannel` 동기화를 추가해 줘.',
        'Service Worker와 `manifest.json`을 추가해 오프라인 설치 가능한 PWA로 확장해 줘.'
      ]
    },
    {
      id: 'A3',
      slug: 'A3-sqlite-wasm-opfs',
      category: 'A',
      tier: 'P1',
      title: '로컬 SQLite WASM + OPFS형',
      subtitle: '브라우저 내 RDBMS · Web Worker · SQL 쿼리',
      summary: '브라우저 안에서 SQLite WASM 엔진을 Web Worker로 구동하고 OPFS에 영속 저장합니다. 복잡한 SQL 필터·정렬과 .sqlite3 파일 덤프를 지원합니다.',
      runtime: 'COOP/COEP 헤더 포함 로컬 HTTP 서버 (serve.mjs)',
      tags: ['SQLite WASM', 'OPFS', 'Web Worker', 'RDBMS'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'sqlite-wasm',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-sqlite-wasm/',
        '├─ index.html              # worker-src/wasm-unsafe-eval 최소 허용 CSP + 사유 주석',
        '├─ style.css               # --vf-* 토큰 스타일',
        '├─ db-worker.js            # SQLite WASM 초기화(OPFS 우선, 미지원 시 메모리 폴백) + SQL 실행',
        '├─ repo.js                 # Worker postMessage RPC 래퍼 (요청 ID 매칭 + destroy 정리)',
        '├─ app.js                  # vfunc layer2 UI + DB 저장 모드 배지(OPFS/메모리) + .sqlite3 백업',
        '├─ serve.mjs               # COOP(same-origin) + COEP(require-corp) 헤더 포함 Node 정적 서버',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui + sqlite-wasm 로컬 사본',
        '└─ README.md               # COOP/COEP 필요 이유, SQLite 스키마, 실행 방법'
      ],
      apiOrDataSpec: [
        '테이블 `todos(id TEXT PRIMARY KEY, title TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0, priority TEXT NOT NULL, due_date TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`.',
        '모든 SQL은 반드시 파라미터 바인딩(`?` / `$param`)만 사용하여 SQL 인젝션을 원천 차단한다.',
        'UI 상단에 현재 SQLite 백엔드 상태 배지(`OPFS 영속` vs `메모리 폴백`)와 `.sqlite3` 바이너리 백업 다운로드 버튼을 제공한다.'
      ],
      runChecklist: [
        '`node serve.mjs` 실행 후 `http://localhost:8080/` 접속 (응답 헤더에 `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp` 확인)',
        '항목 CRUD 및 우선순위/마감일 SQL 정렬·검색 후 새로고침 시 OPFS 영속 유지 확인',
        '`.sqlite3` 백업 파일 다운로드 및 컴포넌트 파괴(`onDestroy`) 시 `worker.terminate()` 호출 확인'
      ],
      pitfalls: [
        'OPFS 동기 접근 핸들은 `SharedArrayBuffer`/격리 컨텍스트(COOP+COEP)와 Web Worker가 필요하므로 일반 `python -m http.server`에서는 OPFS가 비활성화됩니다. 전용 `serve.mjs`를 함께 생성하세요.',
        'WASM 실행을 위해 CSP `script-src`에 `\'wasm-unsafe-eval\'`이 필요할 수 있으나, 일반 `\'unsafe-eval\'`이나 `\'unsafe-inline\'`은 절대 열지 마세요.',
        'SQL 쿼리 문자열을 템플릿 리터럴로 조합하지 말고 반드시 Prepared Statement 파라미터 바인딩을 사용하세요.'
      ],
      followUps: [
        '`.sqlite3` 파일을 업로드해 현재 OPFS DB를 복원하는 가져오기 기능과 확인 모달(`vfConfirm`)을 추가해 줘.',
        '카테고리/태그 테이블(`tags`, `todo_tags`)을 정규화하고 SQL `JOIN` 기반 태그 필터를 추가해 줘.'
      ]
    },
    {
      id: 'A4',
      slug: 'A4-standalone-file',
      category: 'A',
      tier: 'P1',
      title: '완전 독립 실행형 (file:// 단독)',
      subtitle: '서버·설치 0 · index.html 더블클릭 실행',
      summary: '웹서버나 Node 설치 없이 폴더 압축을 풀고 index.html을 더블클릭하면 즉시 동작합니다. IIFE 로드와 로컬 파일 저장(JSON/FS API)으로 완전한 휴대성을 제공합니다.',
      runtime: '브라우저 직접 열기 (file:// 더블클릭 · 인터넷 불필요)',
      tags: ['독립 실행', 'file://', '오프라인', '포터블'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'standalone-file',
        storage: 'local-file',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-standalone/',
        '├─ index.html              # 클래식 <script> 로드 (type="module" 금지), CDN 0개, 엄격한 CSP',
        '├─ style.css               # --vf-* 디자인 토큰 스타일',
        '├─ repo.js                 # localStorage 자동 저장 + File System Access API(.json 열기/저장) + 폴백 다운로드',
        '├─ app.js                  # IIFE 모듈 패턴 + vfunc layer2 UI + 저장 상태 표시',
        '├─ vendor/                 # vfunc.js, vfunc-ui.js, vfunc-ui.locale.ko.js, tokens.css, vfunc-ui.css',
        '└─ README.md               # 더블클릭 실행 가이드 및 브라우저별 파일 저장 지원 안내'
      ],
      apiOrDataSpec: [
        '`file://` 프로토콜에서 ES Module(`type="module"`)은 CORS 오류로 차단되므로 모든 스크립트를 클래식 `<script src="./...">` + IIFE 네임스페이스로 구성한다.',
        '기본 자동 저장은 `localStorage`(버전 키 `vfunc_standalone_todo_v1`)로 수행하고, File System Access API(`showOpenFilePicker`/`showSaveFilePicker`) 지원 브라우저에서는 로컬 `.json` 파일에 직접 덮어쓰기 저장을 제공한다.',
        'File System Access API 미지원 브라우저(Firefox/Safari 등)에서는 자동으로 `<input type="file">` 가져오기 + `Blob` 다운로드 내보내기로 우아하게 폴백한다.'
      ],
      runChecklist: [
        '로컬 탐색기에서 `index.html`을 직접 더블클릭(`file:///...`)해 오류 없이 렌더링되는지 확인',
        '네트워크를 완전히 끊은(오프라인) 상태에서 모든 UI 컴포넌트와 스타일이 정상 동작하는지 확인',
        'JSON 파일 저장/불러오기 및 콘솔 CORS/CSP 오류 0건 확인'
      ],
      pitfalls: [
        '`<script type="module">`이나 `fetch("./data.json")`은 `file://` 프로토콜에서 브라우저 CORS 정책으로 실패합니다. 반드시 클래식 `<script>`와 File API를 사용하세요.',
        '단일 HTML에 스크립트와 스타일을 인라인으로 합치면 vfunc의 엄격한 CSP(`unsafe-inline` 금지)를 위반하게 되므로, **단일 독립 폴더 + 외부 JS/CSS 파일** 구조를 유지하는 것이 안전합니다.'
      ],
      followUps: [
        '현재 폴더를 그대로 압축 배포할 수 있도록 데이터 초기화 및 자동 백업 알림 배너를 추가해 줘.',
        '동일한 UI를 Tauri v2 데스크톱 `.exe` 설치 파일로 패키징하는 설정을 추가해 줘.'
      ]
    },
    {
      id: 'A5',
      slug: 'A5-pwa-offline',
      category: 'A',
      tier: 'P2',
      title: 'PWA 설치형 오프라인 앱',
      subtitle: 'Service Worker + Manifest + IndexedDB',
      summary: 'Web App Manifest와 Service Worker 캐시로 데스크톱·모바일 홈 화면에 설치할 수 있고, 비행기 모드에서도 100% 동작하는 오프라인 PWA 앱입니다.',
      runtime: 'HTTPS 또는 localhost 정적 서버',
      tags: ['PWA', 'Service Worker', '오프라인', '설치형'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'pwa',
        storage: 'indexeddb',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-pwa/',
        '├─ index.html              # manifest 링크 + worker-src/manifest-src 포함 엄격 CSP',
        '├─ manifest.webmanifest    # 앱 이름, icons(SVG/PNG), display: standalone, start_url',
        '├─ sw.js                   # 버전별 앱 셸 프리캐시 + Cache-First 정적 자산 + 구캐시 정리',
        '├─ style.css               # --vf-* 토큰 스타일 + 오프라인 배지',
        '├─ repo.js                 # IndexedDB 영속 저장소',
        '├─ app.js                  # SW 등록, 새 버전 감지 토스트, online/offline 상태 표시',
        '├─ icons/                  # icon-192.svg, icon-512.svg',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 로컬 실행, 오프라인 테스트, 설치 확인 절차'
      ],
      apiOrDataSpec: [
        'Service Worker(`sw.js`)는 `CACHE_VERSION = "vfunc-todo-v1"`을 사용해 `index.html`, `style.css`, `app.js`, `repo.js`, `vendor/*`를 install 단계에서 프리캐시한다.',
        '새 SW가 `waiting` 상태에 진입하면 `vfToast`로 "새 버전이 준비되었습니다" 알림과 새로고침 동작을 제공한다.',
        '`navigator.onLine` 및 `online`/`offline` 이벤트로 상단 상태 배지(`온라인`/`오프라인 모드`)를 실시간 갱신한다.'
      ],
      runChecklist: [
        '`http://localhost:8080` 접속 후 DevTools → Application → Manifest/Service Workers 정상 등록 확인',
        'DevTools Network 탭에서 Offline 체크 후 새로고침(F5)해도 앱이 완전히 뜨고 CRUD가 동작하는지 확인',
        '콘솔 오류·미캐시 404·CSP 위반 0건 확인'
      ],
      pitfalls: [
        'Service Worker는 보안 컨텍스트(HTTPS 또는 `localhost`)에서만 등록됩니다. `file://`에서는 동작하지 않으므로 로컬 테스트 시 HTTP 서버를 쓰세요.',
        '캐시 키를 바꾸지 않고 정적 파일을 수정하면 구버전이 남으므로 `CACHE_VERSION` 정책과 `activate` 구캐시 삭제를 반드시 포함하세요.'
      ],
      followUps: [
        '설치 프롬프트(`beforeinstallprompt`)를 가로채 헤더에 "앱 설치" `vsButton`을 조건부로 표시해 줘.',
        'Web Share Target API를 `manifest.webmanifest`에 추가해 모바일에서 공유받은 텍스트를 할 일로 바로 등록하게 해 줘.'
      ]
    },

    // =========================================================================
    // B. 전통적 서버 · REST API 분리형 (Client-Server) — 4종
    // =========================================================================
    {
      id: 'B1',
      slug: 'B1-spring-boot-rest',
      category: 'B',
      tier: 'P1',
      title: 'Spring Boot 3.x REST API 연동형',
      subtitle: 'Java 17+ JPA 백엔드 + Zero-Build vfunc 프론트',
      summary: 'Spring Boot 3 REST API(JPA·H2·Validation·CORS)와 vfunc layer2 프론트엔드를 깔끔하게 분리 연동합니다. 4상태 로딩 처리와 서버 검증 오류 매핑을 포함합니다.',
      runtime: 'JDK 17+ (Gradle/Maven) + 정적 프론트 서버(또는 Spring static)',
      tags: ['Spring Boot', 'REST API', 'Java', 'JPA', 'CORS'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'spring-rest',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-spring-rest/',
        '├─ backend/                # Spring Boot 3.x (Java 17+, Web, Data JPA, Validation, H2)',
        '│  ├─ build.gradle         # 또는 pom.xml',
        '│  └─ src/main/java/com/example/todo/',
        '│     ├─ TodoApplication.java',
        '│     ├─ config/WebCorsConfig.java     # 허용 출처·메서드·헤더 명시',
        '│     ├─ domain/TodoEntity.java',
        '│     ├─ repository/TodoRepository.java',
        '│     ├─ service/TodoService.java',
        '│     └─ web/TodoController.java, TodoDto.java, GlobalExceptionHandler.java',
        '├─ frontend/               # Zero-Build vfunc layer2 정적 프론트엔드',
        '│  ├─ index.html           # connect-src 허용 CSP + vfunc/vfunc-ui 로드',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ api.js               # fetch 래퍼 (AbortController, 타임아웃, 표준 에러 파싱)',
        '│  ├─ app.js               # idle/loading/error/ready 4상태 + 폼 error prop 매핑',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 백엔드/프론트 실행법, API 명세, CORS/CSP 안내'
      ],
      apiOrDataSpec: [
        'REST 엔드포인트: `GET /api/todos?status=all|active|completed&priority=&q=`, `POST /api/todos`, `PATCH /api/todos/{id}`, `DELETE /api/todos/{id}`, `DELETE /api/todos/completed`.',
        '표준 검증 오류 응답(HTTP 400): `{ "code": "VALIDATION_ERROR", "message": "입력값을 확인하세요.", "fieldErrors": { "title": "제목은 1~120자여야 합니다." } }` → 프론트엔드 `vsInput`/`vsSelect`의 `error` prop과 `aria-invalid`에 직접 연결한다.',
        '네트워크 실패·HTTP 5xx 시 `vsAlert` 오류 배너 + "다시 시도" 버튼을 표시하고, 서버 응답 문자열도 반드시 `vf.html`로 이스케이프한다.'
      ],
      runChecklist: [
        '`cd backend && ./gradlew bootRun` (포트 8080) 및 `cd frontend && python -m http.server 3000` 실행',
        'CORS 프리플라이트(`OPTIONS`) 포함 CRUD 전체 동작 및 DB 영속성 확인',
        '백엔드 중단 상태에서 프론트 요청 시 오류 상태 표시 → 서버 재시작 후 "다시 시도" 복구 확인',
        '제목 공백 또는 길이 초과 전송 시 Spring Bean Validation 400 응답이 폼 필드 오류로 표시되는지 확인'
      ],
      pitfalls: [
        '프론트엔드(3000)와 백엔드(8080) 포트가 다르면 `index.html`의 CSP `connect-src`에 백엔드 오리진(`http://localhost:8080`)을 명시해야 차단되지 않습니다.',
        'Spring `WebCorsConfig`에서 `allowedOrigins("*")` + `allowCredentials(true)` 조합은 브라우저에서 거부되므로 명시적 출처 목록을 사용하세요.',
        '운영 배포 시 `frontend/` 파일을 `backend/src/main/resources/static/`에 그대로 복사하면 동일 오리진 서빙으로 CORS를 제거할 수 있습니다.'
      ],
      followUps: [
        '여기에 Spring Security + `HttpOnly` 세션 쿠키 로그인과 CSRF 토큰 헤더(`X-XSRF-TOKEN`)를 추가해 줘.',
        '목록이 100건 이상일 때를 대비해 Spring `Pageable`과 `vfunc-ui`의 `vsPagination` 연동을 추가해 줘.'
      ]
    },
    {
      id: 'B2',
      slug: 'B2-fastapi-rest',
      category: 'B',
      tier: 'P2',
      title: 'Python FastAPI REST API 연동형',
      subtitle: 'FastAPI + Pydantic v2 + SQLite + OpenAPI',
      summary: 'Python FastAPI와 SQLAlchemy/SQLite 백엔드에 vfunc layer2 프론트엔드를 연동합니다. Pydantic 422 검증 에러를 vfunc 폼 필드 오류에 정확히 매핑합니다.',
      runtime: 'Python 3.11+ (uvicorn) + 정적 프론트 서버',
      tags: ['Python', 'FastAPI', 'Pydantic', 'OpenAPI', 'SQLite'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'fastapi',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-fastapi/',
        '├─ backend/',
        '│  ├─ main.py              # FastAPI 앱, CORSMiddleware, /api/todos 라우터',
        '│  ├─ models.py            # SQLAlchemy / SQLModel Todo 테이블 정의',
        '│  ├─ schemas.py           # Pydantic v2 요청/응답 스키마 + 필드 제약',
        '│  ├─ database.py          # SQLite 엔진 및 세션 의존성',
        '│  └─ requirements.txt',
        '├─ frontend/',
        '│  ├─ index.html           # connect-src http://localhost:8000 허용 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ api.js               # fetch 래퍼 + FastAPI 422 detail[] → fieldErrors 정규화',
        '│  ├─ app.js               # vfunc layer2 UI + 4상태 관리',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # uvicorn 실행, /docs OpenAPI 확인, 프론트 실행법'
      ],
      apiOrDataSpec: [
        'FastAPI 엔드포인트: `GET/POST /api/todos`, `PATCH/DELETE /api/todos/{todo_id}` + 자동 생성 OpenAPI(`/docs`).',
        'FastAPI가 반환하는 422 Validation 응답(`{ "detail": [{ "loc": ["body", "title"], "msg": "..." }] }`)을 `api.js`에서 `{ title: "..." }` 형태로 변환해 vfunc `vsInput` `error` prop에 바인딩한다.',
        '프론트엔드는 요청 진행 중 중복 제출을 막기 위해 `vsButton`의 `loading: true` 상태를 활용한다.'
      ],
      runChecklist: [
        '`uvicorn main:app --reload --port 8000` 실행 및 `http://localhost:8000/docs` 확인',
        '프론트엔드(`http://localhost:3000`)에서 CRUD, 검색, 우선순위 필터 및 SQLite 파일 영속화 확인',
        '잘못된 마감일/공백 제목 전송 시 422 오류가 해당 입력 필드 아래에 표시되는지 확인'
      ],
      pitfalls: [
        'FastAPI `CORSMiddleware`에서 `PATCH`/`DELETE` 메서드와 `Content-Type` 헤더를 명시적으로 허용하세요.',
        '운영에서는 FastAPI `StaticFiles`로 `frontend/`를 동일 오리진에 마운트해 CORS 설정과 CSP 예외를 없앨 수 있습니다.'
      ],
      followUps: [
        'FastAPI `StaticFiles`로 프론트엔드를 같은 포트(8000)에서 서빙하도록 단일 실행 모드를 추가해 줘.',
        '`pytest` + `httpx.AsyncClient` 백엔드 API 테스트 스위트를 추가해 줘.'
      ]
    },
    {
      id: 'B3',
      slug: 'B3-node-hono-sqlite',
      category: 'B',
      tier: 'P2',
      title: 'Node.js (Hono / Express) + SQLite',
      subtitle: '동일 오리진 JS 풀스택 · CORS 불필요',
      summary: 'Node.js 경량 서버(Hono 또는 Express)가 REST API와 vfunc layer2 정적 파일을 같은 포트에서 서빙합니다. 단일 언어·동일 오리진으로 설정을 최소화합니다.',
      runtime: 'Node.js 22+ (내장 node:sqlite 또는 better-sqlite3)',
      tags: ['Node.js', 'Hono', 'Express', 'SQLite', '동일 오리진'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'node-hono',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-node-sqlite/',
        '├─ package.json            # server 실행 스크립트 (프론트 번들러 devDependencies 0개)',
        '├─ server/',
        '│  ├─ index.mjs            # Hono/Express 앱: /api/todos + public/ 정적 서빙 + 보안 헤더',
        '│  ├─ db.mjs               # SQLite 테이블 초기화 및 파라미터 바인딩 CRUD',
        '│  └─ validate.mjs         # 요청 스키마 검증 및 fieldErrors 반환',
        '├─ public/                 # Zero-Build vfunc layer2 프론트엔드 (동일 오리진)',
        '│  ├─ index.html           # connect-src \'self\' 엄격 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ api.js               # 상대 경로 /api/todos 클라이언트',
        '│  ├─ app.js               # vfunc layer2 UI',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # npm start 실행법 및 API 명세'
      ],
      apiOrDataSpec: [
        'API와 정적 프론트가 같은 출처(`http://localhost:3000`)에서 동작하므로 CORS 설정 없이 `connect-src \'self\'`를 유지한다.',
        '프론트엔드 빌드 단계(Webpack/Vite)를 두지 않고 `public/`을 그대로 서빙한다.',
        'SQLite 쿼리는 전부 Prepared Statement를 사용해 SQL 인젝션을 방지하고, 서버 시작 시 `CREATE TABLE IF NOT EXISTS`로 자동 초기화한다.'
      ],
      runChecklist: [
        '`npm install && npm start` 실행 후 `http://localhost:3000` 접속',
        'CRUD·필터·검색·일괄 삭제 확인 및 서버 재시작 후 SQLite 영속화 확인',
        '브라우저 콘솔 오류·CSP 위반 0건 확인'
      ],
      pitfalls: [
        'Node 22+의 실험적 `node:sqlite`를 쓸지 `better-sqlite3`를 쓸지 `package.json`에 명확히 고정하고 `VERIFY:` 주석으로 Node 요구 버전을 표기하세요.',
        '정적 서빙 미들웨어가 `/api/*` 경로를 가로채지 않도록 API 라우트를 먼저 등록하세요.'
      ],
      followUps: [
        'Docker 멀티스테이지 `Dockerfile`과 `docker-compose.yml`(SQLite 볼륨 마운트 포함)을 추가해 줘.',
        '목록 변경 로그를 기록하는 `audit_logs` 테이블과 `vsTimeline` 활동 이력 패널을 추가해 줘.'
      ]
    },
    {
      id: 'B4',
      slug: 'B4-go-embed-binary',
      category: 'B',
      tier: 'P1',
      title: 'Go 단일 바이너리 임베드형 (go:embed)',
      subtitle: '실행 파일 1개(EXE)로 프론트 + API + SQLite 통합',
      summary: '빌드 도구 없이 만든 vfunc layer2 정적 파일을 Go의 go:embed로 바이너리 안에 내장합니다. 실행 파일 1개만 배포하면 로컬 SQLite DB와 UI가 즉시 뜹니다.',
      runtime: 'Go 1.22+ (빌드 후 단일 실행 파일만 필요)',
      tags: ['Go', 'go:embed', '단일 바이너리', 'SQLite', '독립 실행'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'go-embed',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-go-embed/',
        '├─ main.go                 # //go:embed static/* + net/http 라우터 + 포트 자동/지정 실행',
        '├─ store.go                # SQLite(modernc.org/sqlite, CGO 불필요) CRUD + 스키마 마이그레이션',
        '├─ handlers.go             # /api/todos JSON REST 핸들러 + 입력 검증',
        '├─ go.mod',
        '├─ static/                 # Zero-Build vfunc layer2 정적 파일 (그대로 바이너리에 임베드)',
        '│  ├─ index.html           # 동일 오리진 최대 보안 CSP (connect-src \'self\')',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ api.js               # /api/todos 상대 경로 fetch 클라이언트',
        '│  ├─ app.js               # vfunc layer2 UI',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # go run / go build 단일 바이너리 빌드·실행 가이드'
      ],
      apiOrDataSpec: [
        '프론트엔드와 백엔드가 같은 오리진(`http://127.0.0.1:8080`)에서 서빙되므로 CORS 설정이 전혀 필요 없으며, `connect-src \'self\'` 엄격 CSP를 유지한다.',
        'Go 순수 SQLite 드라이버(`modernc.org/sqlite` 등 CGO 불필요 옵션 권장)로 크로스 컴파일과 단일 바이너리 배포를 간편하게 만든다.',
        '실행 플래그 `-addr :8080`, `-db ./todos.db`, `-open`(브라우저 자동 열기) 옵션을 지원한다.'
      ],
      runChecklist: [
        '`go run .` 실행 후 `http://127.0.0.1:8080` 접속 및 CRUD + `todos.db` 영속화 확인',
        '`go build -o todo-app.exe .`로 단일 바이너리 생성 후 다른 임시 폴더로 옮겨 단독 실행 확인',
        '개발 중 정적 파일 수정이 편하도록 `-dev-static ./static` 옵션(선택)과 콘솔 오류 0건 확인'
      ],
      pitfalls: [
        'vfunc는 번들러 빌드 과정이 없으므로 `static/` 폴더를 그대로 `//go:embed all:static`에 넣는 것만으로 풀스택 단일 실행 파일이 완성됩니다.',
        'Go HTTP 서버 응답에도 `X-Content-Type-Options: nosniff` 등 보안 헤더를 함께 설정하세요.'
      ],
      followUps: [
        '실행 시 시스템 트레이 아이콘 또는 graceful shutdown(`SIGINT`/`SIGTERM`)을 추가해 줘.',
        'SSE(`/api/events`) 엔드포인트를 추가해 여러 브라우저 창에서 Todo 변경이 실시간 반영되게 해 줘.'
      ]
    },

    // =========================================================================
    // C. SSR / 하이브리드 서버 템플릿 통합형 (Progressive Enhancement) — 3종
    // =========================================================================
    {
      id: 'C1',
      slug: 'C1-spring-thymeleaf',
      category: 'C',
      tier: 'P2',
      title: 'Spring Boot + Thymeleaf 하이브리드형',
      subtitle: '서버 HTML 골격 유지 + vf.attach 점진적 결합',
      summary: '기존 엔터프라이즈 Spring MVC + Thymeleaf 서버 템플릿을 깨지 않고, 동적 필터·모달·확인·토스트만 vfunc layer2로 점진 도입하는 실전 현대화 패턴입니다.',
      runtime: 'JDK 17+ (Spring Boot 3 + Thymeleaf)',
      tags: ['Spring Boot', 'Thymeleaf', 'SSR', 'vf.attach', '점진적 도입'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'spring-thymeleaf',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-spring-thymeleaf/',
        '├─ build.gradle            # spring-boot-starter-web, thymeleaf, data-jpa, validation, h2',
        '├─ src/main/resources/',
        '│  ├─ templates/todos.html # Thymeleaf 초기 SSR HTML + data-action/data-ref 훅 + CSRF 메타',
        '│  └─ static/',
        '│     ├─ css/app.css       # --vf-* 토큰 스타일',
        '│     ├─ js/todo-enhancer.js # vf.attach로 정적 영역 채택 + vfModal/vfConfirm/vfToast',
        '│     └─ vendor/           # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '├─ src/main/java/com/example/todo/',
        '│  ├─ web/TodoPageController.java  # 초기 SSR 페이지',
        '│  └─ web/TodoApiController.java   # 부분 갱신용 JSON API',
        '└─ README.md               # SSR + vf.attach 하이브리드 구조 설명 및 실행법'
      ],
      apiOrDataSpec: [
        '초기 화면(`GET /todos`)은 Thymeleaf가 서버에서 완전한 시맨틱 HTML로 렌더링해 첫 페인트 지연을 없앤다.',
        '클라이언트 `todo-enhancer.js`는 헤더·레이아웃 정적 DOM을 건드리지 않고, Todo 목록·필터·편집 모달·삭제 확인 영역만 `vf.attach`와 `vfunc-ui`로 제어한다.',
        'Thymeleaf 템플릿 안에 `th:onclick`이나 인라인 `<script th:inline="javascript">`를 절대 쓰지 않고, 초기 데이터나 CSRF 토큰은 `<meta>` 또는 `<script type="application/json">`으로 안전하게 전달한다.'
      ],
      runChecklist: [
        '`./gradlew bootRun` 실행 후 `http://localhost:8080/todos` 소스 보기에서 서버 렌더링 초기 목록 확인',
        '페이지 전체 새로고침 없이 항목 토글·삭제(`vfConfirm`)·편집(`vfModal`)·알림(`vfToast`) 동작 확인',
        '정적 영역 DOM 노드 불변 및 CSP 위반·콘솔 오류 0건 확인'
      ],
      pitfalls: [
        '`th:onclick`은 인라인 이벤트 핸들러이므로 CSP를 위반합니다. 대신 `th:attr="data-action=\'delete\',data-id=${todo.id}"` 형태로 훅 속성만 출력하세요.',
        'Spring Security CSRF가 켜져 있다면 `<meta name="_csrf">`와 `<meta name="_csrf_header">`를 읽어 `fetch` 헤더에 자동 첨부하세요.'
      ],
      followUps: [
        'Spring Security CSRF 보호를 활성화하고 `api.js`가 자동으로 CSRF 헤더를 붙이도록 보강해 줘.',
        'Thymeleaf 레이아웃 프래그먼트(`layout/base.html`)와 멀티 페이지 네비게이션 구조를 추가해 줘.'
      ]
    },
    {
      id: 'C2',
      slug: 'C2-htmx-coexist',
      category: 'C',
      tier: 'P3',
      title: 'HTMX + vfunc layer2 공존형',
      subtitle: '서버 HTML 스왑(HTMX) + 리치 위젯(vfunc-ui)',
      summary: '목록 필터·추가는 HTMX의 서버 HTML 조각 교환으로 처리하고, 삭제 확인(vfConfirm)·토스트(vfToast)·복잡한 편집 모달은 vfunc layer2가 담당하는 하이브리드 구조입니다.',
      runtime: '경량 백엔드(Node/Python/Go) + HTMX + vfunc layer2',
      tags: ['HTMX', 'SSR', '하이브리드', '라이프사이클'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'htmx-hybrid',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-htmx-vfunc/',
        '├─ server/index.mjs        # 전체 페이지(/) + HTML 조각(/partials/todos) + HX-Trigger 헤더',
        '├─ public/',
        '│  ├─ index.html           # HTMX + vfunc layer2 로컬 vendor 로드 + 엄격 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ bridge.js            # htmx:beforeSwap(destroy) / htmx:afterSwap(mount) + HX-Trigger→vfToast',
        '│  └─ vendor/              # htmx.min.js + vfunc ' + VERSION + ' + vfunc-ui 로컬 사본',
        '└─ README.md               # HTMX와 vfunc 책임 경계 및 실행 방법'
      ],
      apiOrDataSpec: [
        '책임 분리: 검색/필터/목록 갱신은 `hx-get="/partials/todos"` HTML 스왑으로 처리하고, 위험 삭제 확인(`vfConfirm`)과 알림(`vfToast`)은 vfunc layer2가 담당한다.',
        '서버가 응답 헤더 `HX-Trigger: {"todo:toast": {"message": "저장되었습니다.", "variant": "success"}}`를 보내면 `bridge.js`가 이를 받아 `vfToast.show()`를 호출한다.',
        'HTMX의 `hx-confirm` 기본 브라우저 `window.confirm` 대신 `htmx:confirm` 이벤트를 가로채 `vfConfirm` 대화상자로 대체한다.'
      ],
      runChecklist: [
        '검색/필터 시 서버 HTML 조각 스왑이 정상 동작하고 기존 vfunc 인스턴스가 누수 없이 정리되는지 확인',
        '삭제 버튼 클릭 시 브라우저 기본 `confirm`이 아니라 `vfConfirm` 모달이 열리고 확인 시에만 `DELETE` 요청이 전송되는지 확인',
        '콘솔 오류·CSP 위반 0건 확인'
      ],
      pitfalls: [
        'HTMX가 DOM을 교체할 때 교체되는 노드 안의 vfunc 인스턴스를 정리하지 않으면 이벤트 리스너가 누적됩니다. `htmx:beforeSwap`에서 반드시 `destroy()`를 호출하세요.',
        'HTMX의 `hx-on:*` 인라인 스크립트 확장은 CSP `unsafe-inline`을 요구하므로 사용하지 말고 `bridge.js`의 이벤트 리스너만 쓰세요.'
      ],
      followUps: [
        '목록 50회 반복 스왑 후 DOM 노드와 vfunc 인스턴스 수가 증가하지 않는지 검증하는 `checks.mjs`를 추가해 줘.',
        '서버 측 유효성 오류 시 `HX-Retarget`으로 폼 영역만 교체하면서 `vsInput` 오류 표시를 유지하게 해 줘.'
      ]
    },
    {
      id: 'C3',
      slug: 'C3-php-laravel-nobuild',
      category: 'C',
      tier: 'P3',
      title: 'PHP / Laravel (Blade) 무빌드 통합형',
      subtitle: 'Vite·Node 없이 레거시/중소 PHP 앱에 vfunc 도입',
      summary: 'npm이나 Vite 빌드 파이프라인을 유지하기 어려운 PHP/Laravel 프로젝트에 정적 <script> 태그만으로 vfunc layer2 컴포넌트와 AJAX 인터랙션을 도입합니다.',
      runtime: 'PHP 8.2+ (내장 서버 또는 Laravel)',
      tags: ['PHP', 'Laravel', 'Blade', 'No-Build', 'CSRF'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'php-laravel',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-php-nobuild/',
        '├─ app/Http/Controllers/TodoController.php  # Blade 뷰 + JSON API (또는 순수 PHP 라우터)',
        '├─ resources/views/todos/index.blade.php    # @csrf 메타 + vfunc 정적 스크립트(Vite 미사용)',
        '├─ public/',
        '│  ├─ css/todo.css         # --vf-* 토큰 스타일',
        '│  ├─ js/todo-app.js       # X-CSRF-TOKEN 헤더 fetch + vfunc layer2 UI',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # php artisan serve(또는 php -S) 실행 및 CSRF 안내'
      ],
      apiOrDataSpec: [
        'Blade 템플릿의 `<meta name="csrf-token" content="{{ csrf_token() }}">` 값을 읽어 모든 `POST`/`PATCH`/`DELETE` 요청에 `X-CSRF-TOKEN` 및 `Accept: application/json` 헤더를 포함한다.',
        'Laravel 422 Validation 응답(`{ "errors": { "title": ["..."] } }`)의 첫 메시지를 vfunc `vsInput`의 `error` prop에 매핑한다.',
        '프론트엔드 `package.json`, `vite.config.js`, `node_modules` 없이 순수 정적 자산만으로 배포한다.'
      ],
      runChecklist: [
        '`php artisan serve`(또는 경량 순수 PHP `php -S localhost:8000 -t public`) 실행 후 접속',
        'CSRF 토큰 포함 CRUD 동작 및 422 검증 오류 필드 표시 확인',
        'Node/npm 빌드 없이 브라우저 콘솔 오류·CSP 위반 0건 확인'
      ],
      pitfalls: [
        'Blade에서 초기 데이터를 JS 전역 인라인 `<script>`에 찍어 넣지 말고 `<script id="initial-data" type="application/json">{{ Js::from($todos) }}</script>` 또는 API 호출로 안전하게 읽으세요.',
        '서버가 출력하는 사용자 데이터는 Blade `{{ }}`와 클라이언트 `vf.html` 양쪽에서 이중 이스케이프 안전을 유지하세요.'
      ],
      followUps: [
        'Laravel 없이 단일 `public/index.php` + PDO SQLite로 바로 띄울 수 있는 초경량 PHP 버전도 함께 만들어 줘.',
        'Laravel 정책(Policy) 기반 사용자별 Todo 권한 검사와 세션 로그인을 연결해 줘.'
      ]
    },

    // =========================================================================
    // D. BaaS / 서버리스 / 엣지 아키텍처형 (Cloud-Native) — 3종
    // =========================================================================
    {
      id: 'D1',
      slug: 'D1-supabase-realtime',
      category: 'D',
      tier: 'P2',
      title: 'Supabase 연동형 (DB + Realtime)',
      subtitle: '백엔드 코드 0줄 · PostgREST + 실시간 구독',
      summary: '별도 백엔드 서버를 구축하지 않고 Supabase PostgreSQL REST API와 Realtime 변경 구독을 vfunc layer2에 연결합니다. RLS SQL 마이그레이션과 채널 정리까지 포함합니다.',
      runtime: '정적 HTTP 서버 + Supabase 프로젝트 (SQL 마이그레이션 포함)',
      tags: ['Supabase', 'BaaS', 'PostgreSQL', 'Realtime', 'RLS'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'supabase',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-supabase/',
        '├─ supabase/schema.sql     # todos 테이블 + 인덱스 + RLS 정책 + Realtime publication',
        '├─ index.html              # connect-src https://*.supabase.co wss://*.supabase.co CSP',
        '├─ style.css               # --vf-* 토큰 스타일 + 실시간 연결 배지',
        '├─ config.example.js       # SUPABASE_URL, SUPABASE_ANON_KEY 설정 템플릿 (비밀키 금지)',
        '├─ repo.js                 # PostgREST fetch 어댑터 + Realtime WebSocket 구독/해제',
        '├─ app.js                  # vfunc layer2 UI + onDestroy 채널 구독 해제',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # SQL 실행, RLS 보안 주의사항, 로컬 실행법'
      ],
      apiOrDataSpec: [
        '클라이언트에는 공개 가능한 `ANON_KEY`만 설정하고 `service_role` 비밀키는 절대 프론트엔드에 넣지 않는다.',
        '`repo.js`는 PostgREST(`/rest/v1/todos`)로 CRUD를 수행하고, Realtime 변경 이벤트(`INSERT`/`UPDATE`/`DELETE`)를 구독해 다른 브라우저 창의 변경을 즉시 반영한다.',
        '설정 미입력 시에도 화면이 깨지지 않도록 `vsAlert` 안내와 로컬 데모 모드 폴백을 제공한다.'
      ],
      runChecklist: [
        'Supabase SQL Editor에서 `supabase/schema.sql` 실행 후 `config.js` 설정',
        '브라우저 창 2개를 나란히 열어 한쪽에서 Todo 추가/완료 시 다른 창에 실시간 반영되는지 확인',
        '컴포넌트 `onDestroy` 시 Realtime 구독 해제 및 콘솔 오류 0건 확인'
      ],
      pitfalls: [
        '프론트엔드에 `service_role` 키를 절대 노출하지 마세요. 데이터 접근 제어는 반드시 PostgreSQL RLS(Row Level Security) 정책으로 강제해야 합니다.',
        'Realtime 채널을 `onDestroy`에서 해제하지 않으면 라우트 전환이나 재마운트 시 중복 이벤트가 수신됩니다.'
      ],
      followUps: [
        'Supabase RLS를 `auth.uid() = user_id` 기반으로 강화하고 로그인 화면을 추가해 줘.',
        '낙관적 업데이트(Optimistic UI)와 서버 거절 시 자동 롤백 토스트를 추가해 줘.'
      ]
    },
    {
      id: 'D2',
      slug: 'D2-pocketbase-single',
      category: 'D',
      tier: 'P2',
      title: 'PocketBase 단일 바이너리 BaaS형',
      subtitle: 'pb_public 정적 배치 · 백엔드 코드 0줄 실시간 Todo',
      summary: 'PocketBase의 pb_public 폴더에 Zero-Build vfunc layer2 파일을 그대로 넣으면, 별도 백엔드 코드 없이 SQLite DB·REST·SSE 실시간 동기화·관리자 UI가 한 번에 완성됩니다.',
      runtime: 'PocketBase 단일 실행 파일 (`./pocketbase serve`)',
      tags: ['PocketBase', 'BaaS', '단일 바이너리', 'SSE 실시간'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'pocketbase',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-pocketbase/',
        '├─ pb_schema/todos.collection.json  # PocketBase 컬렉션 가져오기용 JSON 스키마',
        '├─ pb_public/              # PocketBase가 자동 서빙하는 Zero-Build vfunc layer2 앱',
        '│  ├─ index.html           # 동일 오리진 connect-src \'self\' 엄격 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ repo.js              # /api/collections/todos/records CRUD + /api/realtime SSE 구독',
        '│  ├─ app.js               # vfunc layer2 UI + 실시간 상태 배지 + onDestroy SSE 종료',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # pocketbase serve 실행, 컬렉션 import 절차'
      ],
      apiOrDataSpec: [
        '`pb_public/`에 정적 파일을 두면 PocketBase가 `http://127.0.0.1:8090/`에서 프론트와 `/api/...`를 동일 오리진으로 서빙해 CORS와 빌드 도구가 모두 불필요하다.',
        'REST API(`/api/collections/todos/records`)와 SSE(`/api/realtime`)를 외부 SDK 없이 순수 `fetch` + `EventSource`로 연동한다.',
        '컴포넌트 `onDestroy`에서 `eventSource.close()`를 호출해 연결을 정리한다.'
      ],
      runChecklist: [
        '`./pocketbase serve` 실행 후 `/_/` 관리자에서 `todos` 컬렉션 생성/가져오기',
        '`http://127.0.0.1:8090/` 접속해 CRUD 및 멀티 탭 SSE 실시간 동기화 확인',
        '콘솔 오류·CSP 위반 0건 확인'
      ],
      pitfalls: [
        '운영 배포 전에 `todos` 컬렉션의 API Rules(List/View/Create/Update/Delete)를 비워 둔 공개 상태 그대로 두지 말고 인증/소유자 조건을 설정하세요.',
        '`EventSource` 재연결 시 중복 구독이 생기지 않도록 기존 연결을 닫고 새로 연결하세요.'
      ],
      followUps: [
        'PocketBase `users` 컬렉션 인증과 컬렉션 API Rule(`@request.auth.id = owner`)을 연동해 줘.',
        '할 일 항목에 첨부 이미지 1장을 올리는 PocketBase File 필드 업로드를 추가해 줘.'
      ]
    },
    {
      id: 'D3',
      slug: 'D3-cloudflare-workers-d1',
      category: 'D',
      tier: 'P2',
      title: 'Cloudflare Pages + Workers + D1형',
      subtitle: '정적 엣지 프론트 + Serverless Functions + SQLite D1',
      summary: '정적 vfunc layer2를 Cloudflare Pages에 배포하고, Pages Functions와 엣지 SQLite(D1)로 전 세계 저지연 서버리스 Todo 앱을 구성합니다.',
      runtime: 'Cloudflare Wrangler CLI (`npx wrangler pages dev`)',
      tags: ['Cloudflare', 'Workers', 'D1 SQLite', '서버리스', '엣지'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'cloudflare-d1',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-cf-d1/',
        '├─ wrangler.toml           # D1 바인딩(DB) 및 pages_build_output_dir = "public"',
        '├─ migrations/0001_init.sql # D1 todos 테이블 및 인덱스 생성 SQL',
        '├─ functions/api/todos/',
        '│  ├─ index.js             # GET/POST /api/todos (env.DB.prepare().bind())',
        '│  └─ [id].js              # PATCH/DELETE /api/todos/:id',
        '├─ public/                 # 빌드 단계 없이 바로 배포되는 vfunc layer2 프론트엔드',
        '│  ├─ _headers             # CSP, X-Content-Type-Options, 캐시 헤더 정책',
        '│  ├─ index.html           # 동일 오리진 엄격 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ api.js               # /api/todos fetch 클라이언트',
        '│  ├─ app.js               # vfunc layer2 UI',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # D1 로컬 마이그레이션, wrangler pages dev/deploy 안내'
      ],
      apiOrDataSpec: [
        '모든 D1 SQL 쿼리는 `env.DB.prepare("SELECT ... WHERE id = ?").bind(id)` 파라미터 바인딩만 사용한다.',
        '동일 오리진 Pages Functions(`/api/todos`)를 사용하므로 CORS가 불필요하며 `public/_headers`로 HTTP 보안 헤더를 함께 배포한다.',
        '응답 형식과 400 검증 오류 스키마(`fieldErrors`)를 일관되게 반환해 vfunc 입력 컴포넌트와 연결한다.'
      ],
      runChecklist: [
        '`npx wrangler d1 migrations apply DB --local` 후 `npx wrangler pages dev public` 실행',
        'CRUD, 검색, 필터 및 로컬 D1 영속화 확인',
        '응답 보안 헤더(`_headers`)와 브라우저 콘솔 오류 0건 확인'
      ],
      pitfalls: [
        'Cloudflare Workers 런타임은 Node.js 전용 `fs` 모듈을 쓸 수 없으므로 순수 Web Standard API(`Request`, `Response`, `crypto.randomUUID`)만 사용하세요.',
        '정적 프론트엔드(`public/`)에 빌드 도구가 필요 없으므로 `pages_build_output_dir = "public"`으로 즉시 배포할 수 있습니다.'
      ],
      followUps: [
        'Cloudflare Access 또는 세션 쿠키(D1 `sessions` 테이블) 기반 인증 미들웨어(`functions/_middleware.js`)를 추가해 줘.',
        'D1 쿼리 응답 지연(ms)을 서버 타이밍 헤더로 내려 프론트엔드 하단에 표시해 줘.'
      ]
    },

    // =========================================================================
    // E. 실시간 협업 · 이벤트 드리븐 아키텍처형 (Realtime & Sync) — 2종
    // =========================================================================
    {
      id: 'E1',
      slug: 'E1-websocket-sse',
      category: 'E',
      tier: 'P2',
      title: 'WebSocket / SSE 실시간 협업형',
      subtitle: '다중 클라이언트 즉시 반영 · 지수 백오프 재연결',
      summary: '여러 사용자·브라우저 탭이 동시에 Todo를 편집할 때 WebSocket(또는 SSE)으로 변경 이벤트를 실시간 브로드캐스트합니다. 연결 상태 배지와 안전한 재연결을 포함합니다.',
      runtime: 'Node.js WebSocket/SSE 서버 + vfunc layer2 프론트엔드',
      tags: ['WebSocket', 'SSE', '실시간 협업', '재연결 백오프'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'websocket-sse',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-realtime-ws/',
        '├─ server/',
        '│  ├─ index.mjs            # HTTP REST(/api/todos) + WebSocket(/ws) 브로드캐스트 + 접속자 수',
        '│  └─ store.mjs            # 버전 번호(revision) 기반 상태 저장소',
        '├─ frontend/',
        '│  ├─ index.html           # connect-src http/ws 허용 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ realtime.js          # WebSocket 클라이언트 (하트비트, 지수 백오프 재연결, close 정리)',
        '│  ├─ api.js               # REST CRUD + clientId 첨부(자기 에코 구분)',
        '│  ├─ app.js               # vfunc layer2 UI + 연결 상태 vsBadge + onDestroy 소켓 종료',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 실행법 및 2개 창 동시 편집 테스트 시나리오'
      ],
      apiOrDataSpec: [
        '이벤트 메시지 계약: `{ "type": "todo.created|updated|deleted|sync", "revision": 12, "actorId": "...", "payload": {...} }`.',
        '연결 끊김 시 `1s → 2s → 4s → 최대 15s` 지수 백오프로 재연결하며, 재연결 성공 시 최신 스냅샷을 재동기화해 누락 이벤트를 복구한다.',
        '상단에 현재 연결 상태(`연결됨` success / `재연결 중` warning / `오프라인` danger)와 동시 접속자 수 `vsBadge`를 표시한다.'
      ],
      runChecklist: [
        '브라우저 창 2개 접속 후 A 창에서 추가·수정·완료 시 B 창에 새로고침 없이 즉시 반영되는지 확인',
        '서버 일시 중단 시 배지가 "재연결 중"으로 바뀌고, 서버 재시작 후 자동 재연결 + 최신 동기화 확인',
        '페이지 이탈/컴포넌트 `onDestroy` 시 소켓과 재연결 타이머 정리 확인'
      ],
      pitfalls: [
        '재연결 타이머(`setTimeout`)와 WebSocket 인스턴스를 `onDestroy`에서 모두 정리하지 않으면 메모리 누수와 좀비 연결이 발생합니다.',
        'WebSocket으로 받은 모든 텍스트도 반드시 `vf.html`을 통해 렌더링해 타인의 악성 입력으로 인한 XSS를 차단하세요.'
      ],
      followUps: [
        '편집 중인 항목에 "다른 사용자가 편집 중" 표시(프레즌스 잠금)를 추가해 줘.',
        'WebSocket이 막힌 사내 프록시 환경을 위해 SSE(`/events`) 자동 폴백 모드를 추가해 줘.'
      ]
    },
    {
      id: 'E2',
      slug: 'E2-local-first-sync',
      category: 'E',
      tier: 'P3',
      title: 'Local-First + 오프라인 동기화 큐',
      subtitle: 'IndexedDB 우선 쓰기 · Outbox 큐 · BroadcastChannel',
      summary: '네트워크 상태와 무관하게 IndexedDB에 즉시 쓰고 UI를 0ms로 갱신한 뒤, Outbox 동기화 큐로 서버와 백그라운드 동기화합니다. 같은 브라우저 탭 간에도 즉시 동기화됩니다.',
      runtime: '로컬 HTTP 서버 (옵션: 모의 동기화 서버 포함)',
      tags: ['Local-First', 'Outbox 큐', 'BroadcastChannel', '오프라인 우선'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'pwa',
        storage: 'indexeddb',
        backend: 'local-first-sync',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-local-first/',
        '├─ index.html              # PWA/Worker 지원 엄격 CSP',
        '├─ style.css               # --vf-* 토큰 스타일',
        '├─ db.js                   # IndexedDB: todos 스토어 + outbox(미전송 변경 큐) 스토어',
        '├─ sync-engine.js          # Outbox 플러시, LWW(updatedAt) 충돌 해소, BroadcastChannel 탭 동기화',
        '├─ app.js                  # vfunc layer2 UI + 미동기화 건수 배지 + 수동 동기화 버튼 + onDestroy 정리',
        '├─ mock-sync-server.mjs    # (선택) 로컬 동기화 테스트용 경량 /api/sync Node 서버',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 오프라인 쓰기 → 온라인 복귀 동기화 검증 시나리오'
      ],
      apiOrDataSpec: [
        '모든 쓰기(생성/수정/삭제)는 먼저 IndexedDB `todos`와 `outbox`(멱등 `opId`, `updatedAt`)에 하나의 트랜잭션으로 기록해 오프라인에서도 100% 유실 없이 동작한다.',
        '온라인 복귀(`window.addEventListener("online")`) 또는 수동 "지금 동기화" 클릭 시 Outbox를 순서대로 `/api/sync`로 플러시하고, 충돌 시 Last-Write-Wins(`updatedAt`) 정책으로 병합한다.',
        '`BroadcastChannel("vfunc-todo-sync")`로 동일 브라우저의 다른 탭에 즉시 변경을 전파하고, `onDestroy`에서 채널과 이벤트 리스너를 모두 닫는다.'
      ],
      runChecklist: [
        '오프라인 상태에서 Todo 3건 추가/수정 → 상단 배지에 "대기 중 3건" 표시 및 새로고침 후 유지 확인',
        '같은 브라우저에서 탭 2개를 열어 한 탭 수정 시 다른 탭에 즉시 반영(`BroadcastChannel`) 확인',
        '온라인 복귀 시 Outbox 큐가 서버로 자동 플러시되어 "동기화 완료" 상태로 바뀌는지 확인'
      ],
      pitfalls: [
        '삭제(Delete)를 물리적으로 바로 지우면 오프라인 동기화 시 되살아날 수 있으므로 `deletedAt` 톰스톤(Soft Delete) 필드를 두세요.',
        'Outbox 항목마다 클라이언트 생성 UUID(`opId`)를 붙여 재시도 시 서버 중복 생성을 방지(멱등성)하세요.'
      ],
      followUps: [
        '충돌 발생 시 자동 덮어쓰기 대신 사용자가 버전을 고를 수 있는 `vfModal` 충돌 해결 UI를 추가해 줘.',
        '동기화 이력과 실패 재시도 로그를 `vsTimeline`으로 볼 수 있는 동기화 서랍(`vfDrawer`)을 추가해 줘.'
      ]
    },

    // =========================================================================
    // F. 데스크톱 · 모바일 · 브라우저 확장 패키징형 (Native / Shell) — 4종
    // =========================================================================
    {
      id: 'F1',
      slug: 'F1-tauri-desktop',
      category: 'F',
      tier: 'P1',
      title: 'Tauri v2 데스크톱 독립 실행 앱',
      subtitle: 'Rust IPC 백엔드 + 초경량 WebView vfunc UI',
      summary: 'Node 번들러 없이 src-ui/ 정적 폴더를 Tauri v2 frontendDist에 직결합니다. Rust 커맨드로 로컬 파일/SQLite에 저장하며 브라우저 미리보기 폴백까지 지원합니다.',
      runtime: 'Rust + Tauri v2 CLI (배포 시 초경량 네이티브 설치파일)',
      tags: ['Tauri', '데스크톱', 'Rust', 'IPC', '독립 실행'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'tauri',
        storage: 'local-file',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-tauri/',
        '├─ src-ui/                 # 프론트엔드 번들러 0개 — tauri.conf.json frontendDist 직결',
        '│  ├─ index.html           # 엄격한 CSP + vfunc/vfunc-ui 로드',
        '│  ├─ style.css            # --vf-* 토큰 스타일 (데스크톱 앱 레이아웃 + 다크모드)',
        '│  ├─ repo.js              # window.__TAURI__.core.invoke 어댑터 + 브라우저 단독 시 localStorage 폴백',
        '│  ├─ app.js               # vfunc layer2 UI',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '├─ src-tauri/',
        '│  ├─ tauri.conf.json      # frontendDist: "../src-ui", withGlobalTauri: true, 보안 CSP',
        '│  ├─ Cargo.toml',
        '│  └─ src/main.rs          # Rust 커맨드 (list/create/update/toggle/delete, 앱 데이터 디렉터리 저장)',
        '└─ README.md               # cargo tauri dev / build 및 브라우저 단독 미리보기 안내'
      ],
      apiOrDataSpec: [
        'Tauri IPC 커맨드: `list_todos`, `create_todo`, `update_todo`, `toggle_todo`, `delete_todo`, `clear_completed` — Rust 측에서 `app_data_dir()` 아래 JSON 또는 SQLite 파일에 원자적 쓰기(임시 파일 후 rename)를 수행한다.',
        '프론트엔드 `repo.js`는 `window.__TAURI__` 존재 여부를 감지해 Tauri 환경에서는 `invoke()`, 일반 브라우저에서 `src-ui/`만 열었을 때는 `localStorage` 폴백으로 동작해 UI 개발 속도를 높인다.'
      ],
      runChecklist: [
        '1차 확인: `src-ui/`를 정적 HTTP 서버로 열어 폴백 모드로 UI 동작·CSP·콘솔 0건 확인',
        '2차 확인: `cargo tauri dev` 실행 후 네이티브 창에서 항목 추가 → 앱 종료 후 재실행 시 데이터 유지 확인',
        '창 크기 조절 및 라이트/다크 OS 테마 전환 시 `--vf-*` 토큰 반영 확인'
      ],
      pitfalls: [
        '`tauri.conf.json`에서 `"withGlobalTauri": true`를 설정하면 별도 npm 번들러 없이 순수 JS에서 `window.__TAURI__.core.invoke`를 직접 호출할 수 있습니다.',
        'Tauri 설정 파일의 `app.security.csp`와 `index.html` 메타 CSP가 서로 충돌하지 않게 동일 정책으로 맞추세요.'
      ],
      followUps: [
        'Rust 쪽 저장소를 JSON 파일에서 `rusqlite` SQLite DB로 업그레이드해 줘.',
        '글로벌 단축키 또는 시스템 트레이에서 빠른 할 일 추가 창을 여는 기능을 추가해 줘.'
      ]
    },
    {
      id: 'F2',
      slug: 'F2-electron-desktop',
      category: 'F',
      tier: 'P2',
      title: 'Electron 데스크톱 앱형',
      subtitle: 'Main(SQLite) ↔ contextBridge Preload ↔ vfunc Renderer',
      summary: 'Electron 보안 모범 사례(contextIsolation, sandbox, nodeIntegration 차단)를 지키며 Preload IPC 브리지로 로컬 SQLite/JSON을 안전하게 연결하는 데스크톱 앱입니다.',
      runtime: 'Node.js + Electron',
      tags: ['Electron', '데스크톱', 'contextBridge', 'IPC', '보안'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'electron',
        storage: 'local-file',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-electron/',
        '├─ package.json            # electron 의존성 및 start 스크립트',
        '├─ main.js                 # BrowserWindow(sandbox/contextIsolation), ipcMain 핸들러, userData 저장',
        '├─ preload.js              # contextBridge.exposeInMainWorld("todoApi", ...) 최소 API만 노출',
        '├─ renderer/               # Zero-Build vfunc layer2 UI (Node API 접근 0)',
        '│  ├─ index.html           # 엄격한 CSP + vfunc/vfunc-ui 로컬 로드',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ repo.js              # window.todoApi 어댑터 + 브라우저 단독 폴백',
        '│  ├─ app.js               # vfunc layer2 UI',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # npm start 실행법 및 Electron 보안 체크리스트'
      ],
      apiOrDataSpec: [
        '`main.js`의 `BrowserWindow`는 반드시 `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`로 생성하고, 외부 URL 이동(`will-navigate`, `setWindowOpenHandler`)을 차단한다.',
        '`preload.js`는 `ipcRenderer` 객체 자체를 노출하지 않고, 화이트리스트 메서드(`list`, `create`, `update`, `toggle`, `remove`, `clearCompleted`)만 `window.todoApi`로 노출한다.',
        'Main 프로세스는 `app.getPath("userData")` 아래에 JSON(또는 SQLite)을 원자적으로 저장하며 모든 IPC 입력 인자를 검증한다.'
      ],
      runChecklist: [
        '`npm install && npm start`로 데스크톱 창 실행 및 CRUD 후 앱 재시작 시 데이터 영속화 확인',
        'Renderer DevTools에서 `typeof require === "undefined"` 확인 및 콘솔 오류/보안 경고 0건 확인',
        '`renderer/` 단독 HTTP 미리보기 시 폴백 모드로 정상 동작하는지 확인'
      ],
      pitfalls: [
        'Electron은 개발 모드에서 CSP가 없거나 `unsafe-eval`이 있으면 콘솔에 보안 경고를 출력합니다. vfunc의 엄격한 CSP를 그대로 적용하면 Electron 보안 경고가 0건이 됩니다.',
        'Renderer에서 전달된 payload를 Main 프로세스가 그대로 파일 경로나 SQL에 쓰지 말고 반드시 스키마 검증을 거치세요.'
      ],
      followUps: [
        '네이티브 메뉴바 단축키(Ctrl/Cmd+N 새 할 일, Ctrl/Cmd+E JSON 내보내기)를 `main.js`와 IPC로 연결해 줘.',
        '`electron-builder` 패키징 설정(Windows NSIS / macOS DMG)을 추가해 줘.'
      ]
    },
    {
      id: 'F3',
      slug: 'F3-chrome-extension-mv3',
      category: 'F',
      tier: 'P1',
      title: 'Chrome / Edge 확장 프로그램 (MV3)',
      subtitle: 'Side Panel Todo · MV3 엄격 CSP 완벽 정합',
      summary: 'Manifest V3의 엄격한 CSP(인라인 스크립트·원격 코드 금지)와 vfunc의 기본 보안 철학이 완벽하게 맞아떨어집니다. Side Panel에서 바로 쓰는 Todo 앱입니다.',
      runtime: 'Chrome / Edge 브라우저 (압축해제된 확장 프로그램 로드)',
      tags: ['Chrome 확장', 'Manifest V3', 'Side Panel', 'chrome.storage'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'chrome-mv3',
        storage: 'chrome-storage',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-chrome-mv3/',
        '├─ manifest.json           # manifest_version: 3, side_panel, permissions: ["storage"], 최소 권한',
        '├─ background.js           # 확장 아이콘 클릭 시 Side Panel 열기 (setPanelBehavior)',
        '├─ sidepanel.html          # MV3 CSP 준수 (인라인 스크립트·원격 CDN 0개)',
        '├─ style.css               # 좁은 사이드패널 폭(360px) 최적화 --vf-* 토큰 스타일',
        '├─ repo.js                 # chrome.storage.local CRUD + onChanged 구독 (브라우저 단독 시 localStorage 폴백)',
        '├─ app.js                  # vfunc layer2 UI + onDestroy에서 storage 리스너 해제',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # chrome://extensions 로드 절차 및 권한 설명'
      ],
      apiOrDataSpec: [
        '`manifest.json` 최소 권한 원칙: `permissions: ["storage", "sidePanel"]` (현재 탭 URL 빠른 추가 기능을 넣을 경우에만 `"activeTab"` 추가).',
        '`repo.js`는 `chrome.storage.local`을 감싸고, 다른 창에서 변경 시 `chrome.storage.onChanged`로 UI를 자동 동기화하며, `onDestroy`에서 리스너를 `removeListener`로 반드시 정리한다.',
        '좁은 패널(320px~400px)에서 가로 스크롤이 생기지 않도록 1컬럼 컴팩트 레이아웃으로 설계한다.'
      ],
      runChecklist: [
        'Chrome/Edge에서 `chrome://extensions` → 개발자 모드 → "압축해제된 확장 프로그램을 로드합니다"로 폴더 선택',
        '확장 아이콘 클릭 시 Side Panel 열림 및 Todo CRUD 후 브라우저 재시작 시 데이터 유지 확인',
        '확장 오류 탭(Errors)과 Side Panel DevTools 콘솔 오류/CSP 위반 0건 확인'
      ],
      pitfalls: [
        'MV3는 원격 호스팅 스크립트(CDN)와 인라인 `<script>`/`onclick`을 완전히 금지합니다. 모든 vfunc 파일은 반드시 확장 패키지 내 `vendor/`에 포함해야 합니다.',
        '`sidepanel.html`의 레이아웃이 360px 폭에서 깨지지 않는지 확인하세요.'
      ],
      followUps: [
        '`activeTab` 권한을 추가해 "현재 보고 있는 웹페이지 제목+URL을 할 일로 추가" 버튼을 넣어줘.',
        '남은 미완료 할 일 개수를 확장 프로그램 아이콘 배지(`chrome.action.setBadgeText`)에 표시해 줘.'
      ]
    },
    {
      id: 'F4',
      slug: 'F4-capacitor-mobile',
      category: 'F',
      tier: 'P3',
      title: 'Capacitor 하이브리드 모바일 앱형',
      subtitle: 'Android / iOS WebView · Safe-Area · 터치 최적화',
      summary: 'Zero-Build vfunc layer2 웹 자산(`www/`)을 Capacitor로 Android/iOS 앱에 패키징합니다. 노치 Safe-Area, 44px 터치 타깃, 로컬 알림 플러그인 어댑터를 포함합니다.',
      runtime: 'Node.js + Capacitor CLI (Android Studio / Xcode)',
      tags: ['Capacitor', '모바일', 'Android', 'iOS', 'WebView'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'capacitor',
        storage: 'indexeddb',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-capacitor/',
        '├─ package.json            # @capacitor/core, @capacitor/cli (프론트 번들러 불필요)',
        '├─ capacitor.config.json   # webDir: "www", appId, appName',
        '├─ www/                    # 그대로 모바일 번들에 들어가는 Zero-Build vfunc layer2 앱',
        '│  ├─ index.html           # viewport-fit=cover + 엄격 CSP',
        '│  ├─ style.css            # env(safe-area-inset-*) + 44px 터치 타깃 + 하단 고정 액션바',
        '│  ├─ native-bridge.js     # Capacitor 플러그인(Haptics/LocalNotifications) 감지 + 웹 폴백',
        '│  ├─ repo.js              # IndexedDB 오프라인 저장소',
        '│  ├─ app.js               # 모바일 반응형 vfunc layer2 UI (vfDrawer 필터 + vfModal 편집)',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # npx cap add android/ios, npx cap sync 및 브라우저 테스트법'
      ],
      apiOrDataSpec: [
        '모바일 화면(360px~430px)에서 한 손 조작이 편하도록 하단 고정 추가 버튼과 `vfDrawer`(바텀 시트) 필터를 활용한다.',
        '`native-bridge.js`는 `window.Capacitor` 존재 여부를 확인해 네이티브 환경에서는 햅틱 피드백/마감 알림을 호출하고, 일반 모바일 브라우저에서는 안전하게 no-op/토스트로 폴백한다.',
        '모든 버튼·체크박스 터치 영역을 최소 `44px × 44px` 이상으로 보장하고 가로 스크롤 0을 유지한다.'
      ],
      runChecklist: [
        '브라우저 DevTools 모바일 에뮬레이션(390×844)에서 가로 스크롤 0, 터치 영역, 바텀 드로어 동작 확인',
        '`npx cap sync` 실행 시 `www/` 정적 자산이 별도 웹 빌드 단계 없이 그대로 동기화되는지 확인',
        '오프라인(비행기 모드)에서 IndexedDB 영속화 및 콘솔 오류 0건 확인'
      ],
      pitfalls: [
        'iOS/Android 노치와 하단 제스처 바에 UI가 가리지 않도록 `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`와 `env(safe-area-inset-top/bottom)` 패딩을 반드시 지정하세요.',
        '네이티브 플러그인 호출을 UI 컴포넌트에 직접 섞지 말고 `native-bridge.js` 어댑터로 격리해야 브라우저 테스트가 쉬워집니다.'
      ],
      followUps: [
        '`@capacitor/local-notifications`를 연동해 마감일 오전 9시에 로컬 푸시 알림을 예약/취소하는 기능을 추가해 줘.',
        'Android 하드웨어 뒤로가기 버튼(`App.addListener("backButton")`)으로 열린 `vfModal`/`vfDrawer`를 닫도록 연결해 줘.'
      ]
    },

    // =========================================================================
    // G. 패키징 · 특수 환경 (Legacy / Air-gapped / Micro-Frontend) — 2종
    // =========================================================================
    {
      id: 'G1',
      slug: 'G1-airgapped-legacy-ie',
      category: 'G',
      tier: 'P3',
      title: '폐쇄망(Air-gapped) / 레거시 IE11 호환형',
      subtitle: 'CDN 전면 차단 · vfunc-all.legacy.min.js (ES5)',
      summary: '외부 인터넷이 완전히 차단된 사내 인트라넷이나 구형 IE11/Edge IE 모드 환경을 위한 아키텍처입니다. ES5 문법 제약과 오프라인 vendor/ 번들을 엄격히 지킵니다.',
      runtime: '폐쇄망 정적 서버 (IE11 / Edge IE 모드 + 최신 브라우저)',
      tags: ['폐쇄망', 'Air-gapped', 'IE11', 'ES5', '인트라넷'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'airgapped-ie',
        storage: 'web-storage',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-legacy-airgapped/',
        '├─ index.html              # X-UA-Compatible + 엄격 CSP + 외부 URL 0개 + legacy 번들 로드',
        '├─ style.css               # IE11 호환 폴백 레이아웃 + --vf-* 토큰',
        '├─ repo.js                 # 순수 ES5 (var, function) localStorage/메모리 폴백 어댑터',
        '├─ app.js                  # 순수 ES5 vfunc layer2 UI (템플릿 리터럴·화살표 함수·const/let 금지)',
        '├─ vendor/                 # vfunc-all.legacy.min.js + vfunc-ui.css + vfunc.tokens.css (로컬 고정)',
        '└─ README.md               # 폐쇄망 반입 파일 체크리스트, ES5 파싱 검사 및 IE11 수동 검증표'
      ],
      apiOrDataSpec: [
        '모든 앱 JS 파일(`repo.js`, `app.es5.js`)은 순수 ES5 문법만 사용한다: `var`, `function () {}`, **`vf.tpl` + `vs*` SafeHtml 헬퍼** 사용(`const`, `let`, `=>`, `class`, `async/await`, 백틱 템플릿 리터럴 전면 금지).',
        '외부 CDN, Google Fonts, 외부 아이콘 링크를 단 1개도 포함하지 않아 완전 오프라인 폐쇄망에서 100% 동작한다.',
        '최신 브라우저 자동 기능 검증 + Acorn/es-check ES5 구문 검사 + Edge IE 모드 수동 체크리스트를 함께 제공한다.'
      ],
      runChecklist: [
        '네트워크를 차단한 상태에서 모든 JS/CSS가 로컬 `vendor/`에서 200 OK로 로드되는지 확인',
        '앱 JS 파일이 ES5 파서(`acorn --ecma5` 등)에서 구문 오류 0건으로 통과하는지 확인',
        'Edge IE 모드(또는 IE11)에서 추가·완료·필터·삭제·초기화 수동 체크리스트 수행'
      ],
      pitfalls: [
        'ES6 태그드 템플릿 리터럴(``vf.html`...` ``)은 IE11에서 구문 오류를 일으킵니다. IE11 대상 앱에서는 반드시 `vf.tpl`과 `vs*` SafeHtml 헬퍼를 사용하세요.',
        'IE11은 CSS `grid` 최신 문법과 `gap`을 부분 지원하므로 핵심 배치는 `flex`/블록 폴백으로 안전하게 구성하세요.'
      ],
      followUps: [
        'Acorn으로 `app.js`와 `repo.js`의 ES5 문법을 자동 검사하는 Node 검증 스크립트를 추가해 줘.',
        '사내 인트라넷 REST API(`XMLHttpRequest` ES5 래퍼) 연동 버전으로 확장해 줘.'
      ]
    },
    {
      id: 'G2',
      slug: 'G2-embeddable-widget',
      category: 'G',
      tier: 'P3',
      title: '외부 사이트 임베드 위젯 / 마이크로 프론트엔드',
      subtitle: '기존 웹페이지 삽입 · 전역·CSS 격리 · mount/destroy API',
      summary: '이미 운영 중인 타사/사내 포털 페이지의 특정 영역(`<div id="todo-slot">`)에 스타일 충돌 없이 Todo 위젯을 삽입·제거할 수 있는 마이크로 프론트엔드 패턴입니다.',
      runtime: '호스트 HTML 페이지 + 독립 위젯 스크립트',
      tags: ['위젯', '임베드', '마이크로 프론트엔드', 'CSS 격리'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-lite',
        platform: 'embed-widget',
        storage: 'memory',
        backend: 'none',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-embed-widget/',
        '├─ host-demo.html          # 전역 스타일이 강한 가상의 호스트 페이지 + 위젯 마운트/언마운트 테스트',
        '├─ widget/',
        '│  ├─ todo-widget.css      # [data-widget="vfunc-todo"] 스코프 격리 + --vf-* 토큰 오버라이드',
        '│  ├─ todo-widget.js       # window.VFuncTodoWidget = { mount(el, opts) → { destroy, getItems, setTheme } }',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 호스트 삽입 코드, 공개 API, 이벤트 콜백, 반복 mount/destroy 누수 검증'
      ],
      apiOrDataSpec: [
        '공개 임베드 API: `var handle = window.VFuncTodoWidget.mount(el, { initialItems, theme, onChange })` → 반환 객체 `{ destroy(), getItems(), setTheme(mode) }`.',
        '전역 네임스페이스 오염을 `window.VFuncTodoWidget` 1개로 제한하고, 위젯 CSS는 `[data-widget="vfunc-todo"]` 하위로만 스코프를 한정해 호스트 페이지 스타일을 망가뜨리지 않는다.',
        '한 페이지에 위젯 인스턴스 2개를 동시에 마운트해도 `id`/상태/`refs`가 서로 충돌하지 않도록 인스턴스별 고유 prefix를 생성한다.'
      ],
      runChecklist: [
        '`host-demo.html`에서 같은 페이지에 Todo 위젯 2개를 독립 마운트해 서로 상태 간섭이 없는지 확인',
        '호스트 페이지의 강한 전역 `button`/`h1`/`ul` 스타일이 위젯을 깨뜨리지 않는지, 반대로 위젯 CSS가 호스트를 오염시키지 않는지 확인',
        '마운트 → 조작 → `handle.destroy()`를 10회 반복해도 DOM 잔여물과 콘솔 오류가 0건인지 확인'
      ],
      pitfalls: [
        '위젯 내부 요소에 고정 `id="todo-input"`을 쓰면 한 페이지에 위젯을 2개 띄울 때 ID가 충돌합니다. 반드시 인스턴스 고유 접두사를 붙이세요.',
        '`handle.destroy()` 호출 시 내부 `vfToast`/`vfConfirm`/리스너까지 빠짐없이 정리해야 호스트 SPA 라우트 전환에서 누수가 생기지 않습니다.'
      ],
      followUps: [
        'Shadow DOM 기반 Custom Element(`<vfunc-todo-widget>`) 래퍼 버전을 추가해 CSS 격리를 100%로 높여 줘.',
        '호스트 페이지와 `CustomEvent("vfunc-todo:change")`로 통신하는 예제를 `host-demo.html`에 추가해 줘.'
      ]
    },

    // =========================================================================
    // H. 프로덕션 · 보안 · 인증 아키텍처형 (Production Security) — 1종
    // =========================================================================
    {
      id: 'H1',
      slug: 'H1-auth-httponly-bff',
      category: 'H',
      tier: 'P2',
      title: '인증 포함 멀티유저 BFF형 (HttpOnly Cookie)',
      subtitle: 'localStorage 토큰 금지 · 세션 쿠키 + CSRF + 401 복구',
      summary: 'vfunc 핵심 보안 규칙인 "브라우저 저장소 토큰 저장 금지"를 철저히 지키는 실전 멀티유저 인증 아키텍처입니다. HttpOnly 세션 쿠키, CSRF 방어, 사용자별 데이터 격리를 구현합니다.',
      runtime: 'Node.js 또는 Spring Boot BFF 백엔드 + vfunc layer2 프론트',
      tags: ['보안', 'HttpOnly Cookie', 'CSRF', 'BFF', '멀티유저'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'server-db',
        backend: 'bff-auth',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: true,
          darkTheme: false,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-auth-bff/',
        '├─ server/',
        '│  ├─ index.mjs            # 동일 오리진 BFF: /api/auth(login/logout/me) + /api/todos(사용자별 격리)',
        '│  ├─ auth.mjs             # 비밀번호 해시(scrypt), HttpOnly; SameSite=Lax 세션 쿠키, CSRF 토큰 검증',
        '│  └─ db.mjs               # users, sessions, todos(user_id 외래키) 테이블',
        '├─ public/                 # Zero-Build vfunc layer2 프론트엔드',
        '│  ├─ index.html           # connect-src \'self\' 엄격 CSP',
        '│  ├─ style.css            # --vf-* 토큰 스타일',
        '│  ├─ api.js               # credentials: "same-origin", X-CSRF-Token 첨부, 401 중앙 인터셉트',
        '│  ├─ app.js               # 세션 확인(/api/me) → 로그인 화면(vfPasswordInput) ↔ 개인 Todo 화면',
        '│  └─ vendor/              # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 테스트 계정, 보안 설계 근거(localStorage 금지), 실행법'
      ],
      apiOrDataSpec: [
        '인증 엔드포인트: `GET /api/auth/me` (현재 세션+CSRF 토큰 반환), `POST /api/auth/login` (`Set-Cookie: sid=...; HttpOnly; SameSite=Lax; Path=/`), `POST /api/auth/logout`.',
        '인가 강제: 모든 `/api/todos` 요청은 서버 세션에서 `user_id`를 꺼내 본인 소유 레코드만 조회/수정/삭제하며, 타인의 Todo ID 접근 시 403/404를 반환한다.',
        '프론트엔드 보안 규칙: `localStorage`·`sessionStorage`에 토큰·사용자 권한·비밀번호를 절대 저장하지 않고, 로그인 폼 비밀번호는 전송 직후 메모리에서 지우며, API 401 응답 시 즉시 로그인 화면으로 전환하고 `vfToast`로 안내한다.'
      ],
      runChecklist: [
        '비로그인 접속 시 `/api/auth/me` 401 → 로그인 화면 표시 확인',
        '계정 A로 로그인해 Todo 생성 후 로그아웃 → 계정 B로 로그인 시 A의 Todo가 보이지 않는지(사용자 격리) 확인',
        'DevTools Application → Local Storage / Session Storage가 완전히 비어 있고, Cookies의 `sid`에 `HttpOnly`가 체크되어 있는지 확인',
        'CSRF 토큰 없이 `POST /api/todos` 호출 시 403 거부 확인 및 콘솔 오류 0건 확인'
      ],
      pitfalls: [
        'JWT를 `localStorage`에 저장하면 단 하나의 XSS나 서드파티 스크립트 침해로 계정이 탈취됩니다. vfunc 권장 패턴인 **동일 오리진 BFF + HttpOnly 세션 쿠키**를 사용하세요.',
        '로그인 실패 오류 메시지는 "이메일 없음" vs "비밀번호 틀림"을 구분하지 말고 "이메일 또는 비밀번호가 올바르지 않습니다"로 통일해 계정 열거 공격을 방지하세요.'
      ],
      followUps: [
        '로그인 시도 횟수 제한(Rate Limit)과 계정 회원가입(`POST /api/auth/register`) 폼 검증을 추가해 줘.',
        'Spring Boot 3 + Spring Security 6 버전의 BFF 백엔드로 동일 API 계약을 구현해 줘.'
      ]
    },

    // =========================================================================
    // I. 화면 구조 · UI 셸 아키텍처형 (SPA / TabStyle / MDI) — 3종
    // =========================================================================
    {
      id: 'I1',
      slug: 'I1-spa-hash-router',
      category: 'I',
      tier: 'P1',
      title: 'SPA 해시 라우터 멀티 페이지 앱 (vf.router)',
      subtitle: '목록 · 상세 · 통계 · 설정 · 404 + 포커스·누수 관리',
      summary: 'vfunc 내장 vf.router(해시 모드)로 다중 페이지 SPA를 구성합니다. 딥링크, 뒤로가기, data-link, 페이지 전환 시 자동 destroy→mount, 포커스·제목·aria-current를 완벽히 관리합니다.',
      runtime: '정적 HTTP 서버 (Zero-Build · 해시 라우팅은 file:// 호환)',
      tags: ['SPA', 'vf.router', '멀티 페이지', '딥링크'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'indexeddb',
        backend: 'none',
        layout: 'spa',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-spa-router/',
        '├─ index.html              # 앱 셸(사이드바/상단 내비 + #route-view) + 엄격 CSP',
        '├─ style.css               # --vf-* 토큰 기반 셸·페이지 레이아웃',
        '├─ store.js                # 공유 Todo 상태 + 구독/해제(subscribe → unsubscribe)',
        '├─ router.js               # vf.router 해시 모드: / , /todos/:id , /stats , /settings , 404',
        '├─ pages/',
        '│  ├─ list-page.js         # 할 일 목록·검색·필터 + 항목 클릭 시 /todos/:id 이동',
        '│  ├─ detail-page.js       # 할 일 상세 편집 + 삭제 후 목록 복귀',
        '│  ├─ stats-page.js        # vsStatCard 완료율/우선순위 요약',
        '│  ├─ settings-page.js     # 테마·데이터 내보내기/초기화',
        '│  └─ not-found-page.js    # 404 안내 + 홈 복귀 링크',
        '├─ app.js                  # 셸 초기화, aria-current, 페이지 제목·포커스 관리',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # 라우트 표, 50회 왕복 누수 체크리스트'
      ],
      apiOrDataSpec: [
        '라우트 구성: `#/`(목록), `#/todos/:id`(상세 편집), `#/stats`(통계 대시보드), `#/settings`(설정), 미일치 경로(404).',
        '각 페이지는 마운트 시 `store.subscribe(...)`를 등록하고, 라우트 이탈(`onDestroy`) 시 반환된 `unsubscribe()`를 반드시 호출해 50회 이상 반복 전환해도 구독/DOM 누수를 0으로 유지한다.',
        '내비게이션 링크는 `data-link` 속성을 사용하고, 전환 시 현재 메뉴에 `aria-current="page"`, `document.title` 갱신, 본문 헤딩 포커스 이동을 적용한다.'
      ],
      runChecklist: [
        'URL 해시 딥링크(`#/stats`, `#/todos/1`, `#/unknown`) 직접 열기 및 브라우저 뒤로/앞으로가기 확인',
        '목록 ↔ 상세 ↔ 통계 ↔ 설정을 30회 이상 왕복 전환해도 이벤트 중복 호출·콘솔 오류가 0건인지 확인',
        '라우트 전환 후 활성 내비게이션 `aria-current="page"`와 포커스 이동 확인'
      ],
      pitfalls: [
        '페이지 컴포넌트에서 전역 `store`를 구독하고 `onDestroy`에서 해제하지 않으면 라우트를 오갈수록 렌더 콜백이 기하급수적으로 늘어납니다.',
        '정적 호스팅(GitHub Pages/Nginx)에서 추가 서버 리라이트 설정 없이 딥링크를 지원하려면 해시 모드(`#/`)가 가장 안전합니다.'
      ],
      followUps: [
        '`canEnter()` 라우트 가드를 추가해 미저장 편집 내용이 있을 때 다른 페이지 이동 전 `vfConfirm`으로 확인하게 해 줘.',
        '통계 페이지(`/stats`)에 `vfChart` 완료 추세 차트를 추가해 줘.'
      ]
    },
    {
      id: 'I2',
      slug: 'I2-tabstyle-workspace',
      category: 'I',
      tier: 'P1',
      title: 'TabStyle 멀티 탭 워크스페이스 (ERP / 어드민형)',
      subtitle: '사이드바 메뉴 → 닫기 가능한 멀티 탭 · 탭별 입력 상태 유지',
      summary: '업무용 ERP·어드민·IDE에서 널리 쓰이는 TabStyle 아키텍처입니다. 메뉴를 누를 때마다 닫기 가능한 탭으로 여러 화면을 동시에 열고, 다른 탭을 다녀와도 입력 중인 폼 상태를 유지합니다.',
      runtime: '정적 HTTP 서버 (Zero-Build · vfunc layer2)',
      tags: ['TabStyle', '멀티 탭', 'ERP', '어드민', 'Keep-Alive'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'indexeddb',
        backend: 'none',
        layout: 'tab-style',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-tabstyle/',
        '├─ index.html              # 좌측 메뉴 사이드바 + 상단 열린 탭 바 + 탭 패널 워크스페이스',
        '├─ style.css               # --vf-* 토큰 기반 어드민 셸·탭 바·스크롤 영역 스타일',
        '├─ tab-manager.js          # openTab / focusTab / closeTab / closeOthers / closeAll / dirty 상태 관리',
        '├─ screens/',
        '│  ├─ dashboard-screen.js  # 요약(고정 탭, 닫기 불가)',
        '│  ├─ todo-list-screen.js  # 전체 할 일 목록·검색·필터',
        '│  ├─ todo-edit-screen.js  # 개별 할 일 편집 탭 (다중 인스턴스, 미저장 dirty 표시)',
        '│  └─ archive-screen.js    # 완료 보관함 · 일괄 정리',
        '├─ repo.js                 # IndexedDB 공용 저장소 + 변경 브로드캐스트',
        '├─ app.js                  # 셸 부팅, 키보드 탭 전환, 닫기 전 vfConfirm 연동',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # TabStyle 상태 유지(Keep-Alive) 설계 및 검증 체크리스트'
      ],
      apiOrDataSpec: [
        '탭 매니저 규칙: 동일 키(`todo-list`, `todo-edit:12`)를 다시 열면 새 탭을 중복 생성하지 않고 기존 탭을 활성화하며, 최대 열린 탭 수(예: 10개) 초과 시 `vfToast`로 안내한다.',
        '상태 유지(Keep-Alive): 비활성 탭의 DOM/컴포넌트는 파괴하지 않고 `hidden` 전환(또는 탭별 상태 맵 보관)으로 유지해, 편집 탭에서 글자를 입력하다 다른 탭을 보고 돌아와도 작성 내용이 그대로 남아야 한다.',
        '닫기 수명주기: 미저장 변경(`dirty: true`)이 있는 탭을 닫을 때 `vfConfirm`으로 확인하고, 닫기가 확정되면 해당 탭 컴포넌트의 `destroy()`를 호출해 DOM·구독을 완전히 정리한다.'
      ],
      runChecklist: [
        '사이드바에서 4개 이상의 탭을 연 뒤, 편집 탭에 텍스트 입력 → 다른 탭 이동 → 다시 돌아왔을 때 입력값이 유지되는지 확인',
        '같은 메뉴 재클릭 시 중복 탭이 생기지 않고 기존 탭으로 포커스가 이동하는지 확인',
        '미저장 탭 닫기 시 `vfConfirm` 표시, "다른 탭 모두 닫기" 동작 및 탭 닫은 뒤 잔여 DOM/리스너 0건 확인'
      ],
      pitfalls: [
        '모든 탭에 같은 `id`를 쓰면 여러 편집 탭을 동시에 열었을 때 `label for`와 `aria-describedby`가 충돌합니다. 탭 키(`tabKey`)를 접두사로 붙여 고유 ID를 보장하세요.',
        '`vfunc 1.5.0+`부터 `vfTabs.select(id)` 같은 동작 메서드가 변경 시 `onChange`를 `event: null`로 호출합니다. 탭 복원·동기화 시 콜백 재진입을 막으려면 `setValue(id)`를 쓰거나 핸들러에서 `if (!e.event) return`으로 분기하세요.',
        '탭 바가 넘칠 때 가로 전체 페이지가 밀리지 않도록 탭 바 컨테이너 내부만 가로 스크롤(`overflow-x: auto`)되게 스타일링하세요.'
      ],
      followUps: [
        '열린 탭 목록과 활성 탭을 `sessionStorage`에 복원해 새로고침해도 작업 중이던 탭 구성을 유지해 줘.',
        '탭 우클릭(또는 컨텍스트 메뉴 `vfDropdown`)으로 "오른쪽 탭 닫기 / 탭 고정" 기능을 추가해 줘.'
      ]
    },
    {
      id: 'I3',
      slug: 'I3-mdi-workspace',
      category: 'I',
      tier: 'P2',
      title: 'MDI 다중 창 · 분할 작업공간형',
      subtitle: '다중 문서 창 동시 열기 · 좌우 분할/타일/최대화 · 인스턴스 격리',
      summary: '데스크톱 MDI(Multiple Document Interface)처럼 한 작업공간 안에 여러 Todo 목록·상세·메모 창을 동시에 띄워 비교·편집합니다. 창별 인스턴스 격리와 깔끔한 정리를 보장합니다.',
      runtime: '정적 HTTP 서버 (Zero-Build · vfunc layer2)',
      tags: ['MDI', '다중 창', '분할 레이아웃', '작업공간', '인스턴스 격리'],
      config: {
        layer: 'layer2',
        domainMode: 'todo-standard',
        platform: 'static-web',
        storage: 'indexeddb',
        backend: 'none',
        layout: 'mdi',
        options: {
          includeDocs: true,
          offlineVendor: true,
          authHttpOnly: false,
          darkTheme: true,
          i18n: false,
          playwrightCheck: false
        }
      },
      folderTree: [
        'todo-mdi-workspace/',
        '├─ index.html              # 상단 창 도구모음(새 창/분할/타일/창 목록) + MDI 캔버스',
        '├─ style.css               # --vf-* 토큰 기반 MDI 타일·분할·최대화·활성 창 포커스 스타일',
        '├─ window-manager.js       # 창 생성(고유 winId)·활성화(z-order)·타일/좌우분할/최대화·닫기 정리',
        '├─ windows/',
        '│  ├─ board-window.js      # 필터별 독립 Todo 보드 창 (예: 높음 우선순위 창 vs 전체 창)',
        '│  ├─ editor-window.js     # 개별 Todo 상세 편집 창 (dirty 상태 추적)',
        '│  └─ summary-window.js    # 실시간 진행률·통계 창',
        '├─ repo.js                 # 공용 IndexedDB 저장소 + 변경 이벤트 발행(열린 모든 창 즉시 동기화)',
        '├─ app.js                  # MDI 셸, 창 전환 바, 단축키 및 미저장 닫기 vfConfirm',
        '├─ vendor/                 # vfunc ' + VERSION + ' + vfunc-ui 로컬 배포본',
        '└─ README.md               # MDI 레이아웃 모드, 창 격리 검증 및 실행 방법'
      ],
      apiOrDataSpec: [
        'MDI 레이아웃 모드: `tile`(2열 균등 타일), `split`(좌/우 2분할), `maximize`(활성 창 전체 확대) 전환 버튼을 상단 툴바(`vfSelectButton`)로 제공한다.',
        '다중 인스턴스 격리: 같은 종류의 Todo 보드 창을 2개 동시에 열어도(예: 창1은 "높음 우선순위", 창2는 "완료 항목") 각 창의 `winId`를 접두사로 사용해 상태·필터·`refs`가 완전히 독립 동작하며, 공용 `repo.js` 변경 이벤트로 데이터 변경은 모든 창에 실시간 반영된다.',
        '창 닫기 수명주기: 편집 중인 창을 닫을 때 `vfConfirm`으로 확인하고, 닫기 시 창 컴포넌트 `destroy()`와 `repo` 구독 해제를 수행한다.'
      ],
      runChecklist: [
        '동시에 3개 창(보드 창 2개 + 상세 편집 창 1개)을 열어 한 창에서 할 일을 완료 처리하면 나머지 창이 즉시 갱신되는지 확인',
        '타일 ↔ 좌우 분할 ↔ 최대화 전환과 활성 창 강조 표시(`data-active="true"`) 확인',
        '창 10회 반복 열기/닫기 후 잔여 DOM 노드·중복 구독·콘솔 오류 0건 확인'
      ],
      pitfalls: [
        '자유 드래그 좌표만 지원하면 키보드 접근성과 모바일 대응이 무너지기 쉽습니다. **타일/분할/최대화 모드**를 기본으로 제공하고 키보드 포커스 순서를 명확히 유지하세요.',
        '창 내부의 `id`와 `data-ref`가 창 간에 겹치지 않도록 반드시 `winId` 단위로 스코프를 분리하세요.'
      ],
      followUps: [
        '각 창 헤더에 키보드·마우스 모두 지원하는 창 순서 이동(←/→)과 "작업공간 레이아웃 저장/복원" 기능을 추가해 줘.',
        '같은 MDI 워크스페이스를 Tauri v2 데스크톱 앱으로 패키징해 줘.'
      ]
    }
  ];

  function findById(id) {
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) return PRESETS[i];
    }
    return null;
  }

  return {
    PRESETS: PRESETS,
    findById: findById
  };
});
