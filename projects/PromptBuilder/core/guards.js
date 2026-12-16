(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VFuncPromptGuards = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var EXTERNAL_BACKENDS = {
    'spring-rest': 'http://localhost:8080',
    'fastapi': 'http://localhost:8000',
    'supabase': 'https://<PROJECT_REF>.supabase.co wss://<PROJECT_REF>.supabase.co',
    'websocket-sse': 'http://localhost:8080 ws://localhost:8080'
  };

  var SAME_ORIGIN_BACKENDS = {
    'spring-thymeleaf': true,
    'htmx-hybrid': true,
    'php-laravel': true,
    'node-hono': true,
    'go-embed': true,
    'pocketbase': true,
    'cloudflare-d1': true,
    'local-first-sync': true,
    'bff-auth': true
  };

  function evaluate(config, lang) {
    var en = lang === 'en';
    var tr = function (koText, enText) { return en ? enText : koText; };
    var alerts = [];
    var extraGuardrails = [];
    var cspParts = [
      { directive: 'default-src', value: "'self'", reason: tr('기본 출처를 현재 오리진으로 제한', 'Restrict default origins to self') },
      { directive: 'script-src', value: "'self'", reason: tr('인라인 스크립트 및 eval 금지', 'Block inline scripts and eval') },
      { directive: 'style-src', value: "'self'", reason: tr('인라인 스타일 금지, --vf-* 토큰 CSS 사용', 'Block inline styles; use --vf-* CSS tokens') },
      { directive: 'img-src', value: "'self' data:", reason: tr('로컬 이미지 및 data URI 아이콘 허용', 'Allow local images and data URI icons') },
      { directive: 'connect-src', value: "'self'", reason: tr('동일 오리진 통신 기본 허용', 'Allow same-origin requests by default') },
      { directive: 'object-src', value: "'none'", reason: tr('플러그인 객체 차단', 'Block legacy plugin objects') },
      { directive: 'base-uri', value: "'none'", reason: tr('base 태그 하이재킹 방지', 'Prevent base tag hijacking') },
      { directive: 'form-action', value: "'self'", reason: tr('폼 제출 대상 제한', 'Restrict form submission targets') }
    ];

    var flags = {
      forceNoCdn: false,
      forceClassicScript: false,
      needsCoopCoep: false,
      needsCors: false,
      needsWorker: false,
      needsOnDestroyCleanup: false,
      hasConflict: false
    };

    var opts = config.options || {};
    var platform = config.platform;
    var storage = config.storage;
    var backend = config.backend;
    var layout = config.layout || 'single';

    function updateCsp(directive, value, reason) {
      for (var i = 0; i < cspParts.length; i++) {
        if (cspParts[i].directive === directive) {
          cspParts[i].value = value;
          cspParts[i].reason = reason;
          return;
        }
      }
      cspParts.push({ directive: directive, value: value, reason: reason });
    }

    // 1. file:// + SQLite WASM conflict
    if (platform === 'standalone-file' && storage === 'sqlite-wasm') {
      flags.hasConflict = true;
      alerts.push({
        id: 'conflict-file-sqlite',
        severity: 'danger',
        title: tr('호환성 충돌: file:// 단독 실행과 SQLite WASM(OPFS)', 'Conflict: file:// standalone with SQLite WASM (OPFS)'),
        message: tr(
          'SQLite WASM + OPFS는 Web Worker와 COOP/COEP HTTP 헤더가 필요해 file:// 프로토콜에서 동작하지 않습니다.',
          'SQLite WASM + OPFS requires Web Workers and COOP/COEP HTTP headers, so it cannot run over file://.'
        ),
        fix: {
          label: tr('정적 HTTP 웹으로 보정', 'Switch to Static HTTP Web'),
          patch: { platform: 'static-web' }
        }
      });
    }

    // 2. chrome.storage outside Chrome MV3
    if (storage === 'chrome-storage' && platform !== 'chrome-mv3') {
      flags.hasConflict = true;
      alerts.push({
        id: 'conflict-chrome-storage',
        severity: 'danger',
        title: tr('호환성 충돌: chrome.storage.local은 확장 프로그램 전용', 'Conflict: chrome.storage.local is extension-only'),
        message: tr(
          '일반 웹/데스크톱 환경에서는 chrome.storage API를 사용할 수 없습니다. 플랫폼을 Chrome MV3로 바꾸거나 저장소를 변경하세요.',
          'chrome.storage API is unavailable outside Chrome/Edge extensions. Switch platform to Chrome MV3 or pick another storage.'
        ),
        fix: {
          label: tr('플랫폼을 Chrome MV3로 변경', 'Switch platform to Chrome MV3'),
          patch: { platform: 'chrome-mv3', backend: 'none' }
        }
      });
    }

    // 3. file:// + backend API warning
    if (platform === 'standalone-file' && backend !== 'none') {
      alerts.push({
        id: 'warn-file-backend',
        severity: 'warning',
        title: tr('주의: file:// 출처(null origin)에서 백엔드 API 호출', 'Warning: calling a backend API from file:// (null origin)'),
        message: tr(
          'file:// 페이지는 Origin이 null로 전송되어 CORS 및 쿠키 인증이 까다롭습니다. 백엔드 연동 시 정적 HTTP 서빙을 권장합니다.',
          'Pages opened via file:// send a null origin, breaking standard CORS and cookies. Static HTTP serving is recommended.'
        ),
        fix: {
          label: tr('정적 HTTP 웹으로 보정', 'Switch to Static HTTP Web'),
          patch: { platform: 'static-web' }
        }
      });
    }

    // 4. Backend selected with non-server storage (local-first-sync intentionally pairs with indexeddb)
    if (backend !== 'none' && backend !== 'local-first-sync' && storage !== 'server-db') {
      alerts.push({
        id: 'info-backend-storage',
        severity: 'info',
        title: tr('안내: 백엔드 연동 시 서버 DB 저장소 권장', 'Note: Server DB storage is recommended with a backend'),
        message: tr(
          '백엔드(' + backend + ')가 선택되어 있습니다. 서버 영속화가 목적이면 저장소를 "서버 데이터베이스"로 맞추세요(로컬 캐시 병행은 가능).',
          'Backend (' + backend + ') is selected. Switch storage to "Server Database" if you want server-side persistence.'
        ),
        fix: {
          label: tr('저장소를 서버 DB로 맞추기', 'Set storage to Server DB'),
          patch: { storage: 'server-db' }
        }
      });
    }

    // 5. Server DB selected without backend
    if (backend === 'none' && storage === 'server-db') {
      flags.hasConflict = true;
      alerts.push({
        id: 'conflict-serverdb-nobackend',
        severity: 'danger',
        title: tr('호환성 충돌: 백엔드 없이 서버 데이터베이스 선택됨', 'Conflict: Server Database selected with no backend'),
        message: tr(
          '서버 데이터베이스를 쓰려면 백엔드 API(예: Spring Boot, Go, FastAPI 등)를 선택해야 합니다.',
          'Select a backend API (e.g. Spring Boot, Go, FastAPI) to use a server-side database.'
        ),
        fix: {
          label: tr('Spring Boot REST API 선택', 'Select Spring Boot REST API'),
          patch: { backend: 'spring-rest' }
        }
      });
    }

    // 6. Auth HttpOnly without backend
    if (opts.authHttpOnly && backend === 'none') {
      alerts.push({
        id: 'warn-auth-nobackend',
        severity: 'warning',
        title: tr('주의: HttpOnly Cookie 인증은 백엔드 서버가 필요합니다', 'Warning: HttpOnly Cookie auth requires a backend server'),
        message: tr(
          '클라이언트 단독 환경에서는 HttpOnly 쿠키를 발급할 수 없습니다. 인증을 포함하려면 백엔드 또는 BaaS를 선택하세요.',
          'A client-only app cannot issue HttpOnly cookies. Select a backend server or BaaS to enable cookie authentication.'
        ),
        fix: {
          label: tr('Spring Boot REST API 추가', 'Add Spring Boot REST API'),
          patch: { backend: 'spring-rest', storage: 'server-db' }
        }
      });
    }

    // 7. Standalone file rules
    if (platform === 'standalone-file') {
      flags.forceNoCdn = true;
      flags.forceClassicScript = true;
      alerts.push({
        id: 'info-file-classic',
        severity: 'info',
        title: tr('자동 가드레일: file:// CORS 회피 규칙 적용', 'Auto-guardrail: file:// CORS-safe script loading'),
        message: tr(
          'ES Module(type="module") 대신 클래식 <script>(IIFE) + 로컬 vendor/ 전용 구성을 프롬프트에 자동 강제합니다.',
          'Automatically enforces classic <script> (IIFE) tags and local vendor/ files instead of ES modules.'
        )
      });
      extraGuardrails.push(tr(
        '`file://` CORS 차단을 피하기 위해 `<script type="module">` 대신 클래식 `<script src="./...">` + IIFE 패턴과 로컬 `vendor/` 파일만 사용한다(외부 CDN 0개).',
        'Avoid `file://` CORS errors by using classic `<script src="./...">` + IIFE pattern and local `vendor/` files only (0 CDN).'
      ));
    }

    // 8. Chrome MV3 rules
    if (platform === 'chrome-mv3') {
      flags.forceNoCdn = true;
      flags.needsOnDestroyCleanup = true;
      alerts.push({
        id: 'info-mv3-csp',
        severity: 'info',
        title: tr('자동 가드레일: Manifest V3 엄격 CSP 적용', 'Auto-guardrail: Manifest V3 strict CSP'),
        message: tr(
          '외부 CDN 금지, 로컬 vendor/ 번들링, 최소 권한(permissions), onDestroy에서 storage 리스너 해제가 자동 반영됩니다.',
          'Enforces 0 external CDN, local vendor/ bundling, minimal permissions, and chrome.storage listener cleanup in onDestroy.'
        )
      });
      extraGuardrails.push(tr(
        'Manifest V3 정책에 따라 외부 CDN·원격 스크립트·인라인 스크립트·`eval`을 전면 금지하고, 모든 vfunc 파일은 패키지 내 `vendor/`에 포함한다.',
        'Comply with Manifest V3: forbid external CDNs, remote scripts, inline scripts, and `eval`; bundle all vfunc assets inside `vendor/`.'
      ));
      extraGuardrails.push(tr(
        '`chrome.storage.onChanged` 등 확장 이벤트 리스너는 컴포넌트 `onDestroy`에서 반드시 해제한다.',
        'Remove `chrome.storage.onChanged` listeners inside component `onDestroy`.'
      ));
    }

    // 9. SQLite WASM rules
    if (storage === 'sqlite-wasm') {
      flags.needsCoopCoep = true;
      flags.needsWorker = true;
      flags.needsOnDestroyCleanup = true;
      updateCsp('script-src', "'self' 'wasm-unsafe-eval'", tr('SQLite WASM 컴파일 최소 허용 (일반 unsafe-eval 금지)', 'Minimal WASM compile allowance (no general unsafe-eval)'));
      updateCsp('worker-src', "'self'", tr('SQLite 전용 Web Worker 실행 허용', 'Allow dedicated SQLite Web Worker'));
      alerts.push({
        id: 'info-sqlite-wasm',
        severity: 'warning',
        title: tr('자동 가드레일: SQLite WASM COOP/COEP & Worker 규칙 적용', 'Auto-guardrail: SQLite WASM COOP/COEP & Worker'),
        message: tr(
          'OPFS 영속화를 위한 COOP/COEP 헤더 포함 로컬 서버(serve.mjs), Web Worker 분리, 최소 CSP(wasm-unsafe-eval) 및 SQL 파라미터 바인딩 규칙이 자동 추가됩니다.',
          'Includes COOP/COEP dev server (serve.mjs) for OPFS, Web Worker isolation, minimal wasm-unsafe-eval CSP, and parameterized SQL.'
        )
      });
      extraGuardrails.push(tr(
        'SQLite WASM은 Web Worker(`db-worker.js`)로 분리하고, OPFS 활성화에 필요한 COOP(`same-origin`)/COEP(`require-corp`) 헤더를 제공하는 로컬 실행 스크립트(`serve.mjs`)를 함께 생성한다.',
        'Run SQLite WASM in a Web Worker (`db-worker.js`) and provide a local server (`serve.mjs`) sending COOP (`same-origin`) and COEP (`require-corp`) headers for OPFS.'
      ));
      extraGuardrails.push(tr(
        '모든 SQL 문은 Prepared Statement 파라미터 바인딩만 사용하고, 컴포넌트 `onDestroy`에서 `worker.terminate()`를 호출한다.',
        'Use parameterized prepared statements for all SQL queries and call `worker.terminate()` in `onDestroy`.'
      ));
    }

    // 10. Airgapped / Legacy IE11 rules
    if (platform === 'airgapped-ie') {
      flags.forceNoCdn = true;
      flags.forceClassicScript = true;
      alerts.push({
        id: 'info-legacy-ie',
        severity: 'info',
        title: tr('자동 가드레일: 폐쇄망 · ES5 레거시 IE11 호환 규칙 적용', 'Auto-guardrail: Air-gapped ES5 / Legacy IE11'),
        message: tr(
          'CDN 전면 차단, vfunc-all.legacy.min.js(ES5) 사용, const/let/화살표 함수 금지, IE 수동 검증 체크리스트가 자동 추가됩니다.',
          'Enforces 0 CDN, vfunc-all.legacy.min.js (ES5), var/function/vf.tpl only, and an IE11 manual verification checklist.'
        )
      });
      extraGuardrails.push(tr(
        '폐쇄망·IE11 호환을 위해 외부 CDN을 전면 금지하고 `vfunc-all.legacy.min.js`와 순수 ES5 문법(`var`, `function`, `Promise` 폴리필)만 사용한다.',
        'For air-gapped IE11 support, forbid all CDNs and use `vfunc-all.legacy.min.js` with pure ES5 (`var`, `function`, `vf.tpl`).'
      ));
    }

    // 11. Tauri / Electron / PWA / Capacitor rules
    if (platform === 'pwa') {
      flags.needsWorker = true;
      updateCsp('worker-src', "'self'", tr('Service Worker 오프라인 캐시 실행 허용', 'Allow offline cache Service Worker'));
      updateCsp('manifest-src', "'self'", tr('Web App Manifest 로드 허용', 'Allow Web App Manifest'));
      extraGuardrails.push(tr(
        '`manifest.webmanifest`와 `sw.js`(Service Worker)를 포함해 오프라인 캐시 폴백·설치 가능 조건을 충족하고, 새 버전 감지 시 `vfToast`로 새로고침을 안내한다.',
        'Include `manifest.webmanifest` and a versioned offline precache Service Worker (`sw.js`), notifying updates with `vfToast`.'
      ));
    }
    if (platform === 'tauri') {
      flags.forceNoCdn = true;
      extraGuardrails.push(tr(
        'Tauri `frontendDist`에 Zero-Build 정적 폴더를 직결하고, `window.__TAURI__` 미존재 시 일반 브라우저 미리보기용 폴백 저장소를 제공한다.',
        'Point Tauri `frontendDist` directly at the zero-build static folder and fall back to browser storage when `window.__TAURI__` is absent.'
      ));
    }
    if (platform === 'electron') {
      flags.forceNoCdn = true;
      extraGuardrails.push(tr(
        'Electron BrowserWindow는 `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`를 강제하고 `preload.js`의 `contextBridge`로만 IPC를 노출한다.',
        'Enforce Electron `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, exposing allow-listed IPC only via `contextBridge`.'
      ));
    }
    if (platform === 'capacitor') {
      flags.forceNoCdn = true;
      extraGuardrails.push(tr(
        '모바일 WebView(Android/iOS) 대응을 위해 `viewport-fit=cover`, Safe-Area CSS(`env(safe-area-inset-*)`), 44px 이상 터치 타깃을 적용하고 네이티브 플러그인 호출은 어댑터로 분리한다.',
        'Apply `viewport-fit=cover`, Safe-Area CSS (`env(safe-area-inset-*)`), 44px+ touch targets, and isolate Capacitor plugins behind an adapter.'
      ));
    }

    // 12. Embed widget rules
    if (platform === 'embed-widget') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        '호스트 페이지의 전역 변수·CSS와 충돌하지 않도록 네임스페이스 스코프를 격리하고 `mount(containerEl, options)` / `destroy()` 공개 API를 제공한다.',
        'Isolate CSS and global scope from host pages and expose clean `mount(containerEl, options)` / `destroy()` APIs.'
      ));
    }

    // 13. Backend CSP & CORS & SSR rules
    if (EXTERNAL_BACKENDS[backend]) {
      flags.needsCors = true;
      updateCsp('connect-src', "'self' " + EXTERNAL_BACKENDS[backend], tr('분리된 백엔드 API 출처 통신 허용', 'Allow requests to decoupled backend API origin'));
      extraGuardrails.push(tr(
        '분리된 백엔드 통신을 위해 CSP `connect-src`와 백엔드 CORS 허용 출처를 정확히 일치시키고, UI는 `status(idle/loading/error/ready)` 4상태와 재시도 버튼을 구현한다.',
        'Align CSP `connect-src` with backend CORS allowed origins, and implement 4-state UI (`idle/loading/error/ready`) with retry.'
      ));
      extraGuardrails.push(tr(
        '서버 검증 오류(400/422)는 `vfunc-ui` 입력 컴포넌트의 `error` prop과 `aria-invalid`에 매핑한다.',
        'Map server validation errors (400/422) onto `vfunc-ui` field `error` props and `aria-invalid`.'
      ));
    } else if (SAME_ORIGIN_BACKENDS[backend]) {
      extraGuardrails.push(tr(
        '동일 오리진 서빙으로 CORS를 제거하고 `connect-src \'self\'` 엄격 CSP를 유지한다.',
        'Serve frontend and API from the same origin to eliminate CORS and keep strict `connect-src \'self\'`.'
      ));
    }

    if (backend === 'spring-thymeleaf') {
      extraGuardrails.push(tr(
        '서버 렌더링 HTML 골격을 유지하고 필요한 동적 영역만 `vf.attach`로 연결하며, `th:onclick` 등 인라인 이벤트 속성은 절대 쓰지 않는다.',
        'Keep server-rendered HTML intact, enhance only interactive regions via `vf.attach`, and forbid inline `th:onclick`.'
      ));
    }
    if (backend === 'htmx-hybrid') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        'HTMX가 교체하는 영역(`htmx:beforeSwap` / `htmx:afterSwap`) 안의 vfunc 인스턴스를 교체 전 `destroy()`하고 교체 후 재마운트해 리스너·메모리 누수를 막는다.',
        'Destroy vfunc instances inside HTMX swap targets on `htmx:beforeSwap` and remount on `htmx:afterSwap` to prevent leaks.'
      ));
    }
    if (backend === 'php-laravel') {
      extraGuardrails.push(tr(
        'Vite/Node 빌드 없이 Blade 템플릿에서 로컬 `vendor/` 스크립트를 로드하고, 변경 요청에는 `<meta name="csrf-token">`의 `X-CSRF-TOKEN` 헤더를 전송한다.',
        'Load local `vendor/` scripts directly in Blade without Vite/Node and send `X-CSRF-TOKEN` from `<meta name="csrf-token">`.'
      ));
    }
    if (backend === 'local-first-sync') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        'IndexedDB 로컬 쓰기를 즉시 반영(Optimistic)한 뒤 Outbox 큐로 백그라운드 동기화하고, `BroadcastChannel`과 `online`/`offline` 리스너를 `onDestroy`에서 반드시 해제한다.',
        'Write optimistically to IndexedDB + Outbox queue, sync when online, and clean up `BroadcastChannel` and `online`/`offline` listeners in `onDestroy`.'
      ));
    }
    if (backend === 'bff-auth') {
      extraGuardrails.push(tr(
        '세션 쿠키(`HttpOnly; SameSite=Lax`)와 CSRF 토큰 헤더로 인증하며, `fetch`에 `credentials: "same-origin"`(또는 `"include"`)을 명시하고 401 응답 시 로그인 화면으로 즉시 전환한다.',
        'Authenticate via `HttpOnly; SameSite=Lax` cookies + CSRF header with explicit `credentials` and redirect to login on HTTP 401.'
      ));
    }

    if (backend === 'websocket-sse' || backend === 'supabase') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        '실시간 연결(WebSocket/EventSource/Realtime 채널)은 지수 백오프 재연결 및 연결 상태 배지를 제공하고, `onDestroy`에서 반드시 연결/구독을 해제한다.',
        'Implement exponential backoff reconnect and status badge for realtime connections, and unsubscribe/close in `onDestroy`.'
      ));
    }

    // 13b. UI Shell / Layout guardrails (SPA / SDI / TabStyle / MDI / Master-Detail)
    if (layout === 'spa') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        '`vf.router`(해시 모드 `#/` 권장)로 목록·상세·통계·설정·404 라우트를 구성하고, `data-link` 가로채기·`aria-current="page"`·문서 제목·포커스 이동 및 라우트 전환 시 이전 페이지 `destroy()`를 보장한다.',
        'Configure `vf.router` (hash mode `#/` recommended) with list/detail/stats/settings/404 routes, `data-link`, `aria-current="page"`, focus/title updates, and `destroy()` on leave.'
      ));
      if (platform === 'standalone-file') {
        alerts.push({
          id: 'info-file-spa-hash',
          severity: 'info',
          title: tr('안내: file:// 환경의 SPA는 해시 라우팅(#/) 필수', 'Note: SPA over file:// requires hash routing (#/)'),
          message: tr(
            'History API(pushState)는 file://에서 SecurityError가 발생합니다. vf.router 해시 모드(#/)로 고정하도록 가드레일을 추가합니다.',
            'History pushState throws SecurityError on file://. Hash mode (#/) is enforced automatically.'
          )
        });
        extraGuardrails.push(tr(
          '`file://` 환경에서는 `history.pushState`가 차단되므로 `vf.router`를 반드시 해시 모드(`#/`)로만 구성한다.',
          'Use `vf.router` hash mode (`#/`) exclusively because `history.pushState` is blocked on `file://`.'
        ));
      }
    } else if (layout === 'sdi') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        'SDI(단일 문서 인터페이스) 구조로 메뉴 전환 시 메인 영역을 1개 화면으로 교체하고, 미저장 변경이 있으면 `vfConfirm`으로 확인한 뒤 이전 화면 `onDestroy`를 호출해 자원을 정리한다.',
        'Implement an SDI workspace replacing one main view at a time, confirming dirty changes with `vfConfirm`, and calling `onDestroy`.'
      ));
    } else if (layout === 'tab-style') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        'TabStyle(멀티 탭) 구조로 사이드바/메뉴 클릭 시 닫기 가능한 탭으로 열고, 중복 클릭 시 기존 탭으로 포커스 이동·탭 전환 시 입력 중인 상태 유지(Keep-Alive)·탭 닫을 때 `onDestroy` 정리·"다른 탭 모두 닫기"를 구현한다.',
        'Implement TabStyle closable multi-tabs: focus existing tab on duplicate click, preserve Keep-Alive form inputs across switches, destroy on close, and support "Close other tabs".'
      ));
    } else if (layout === 'mdi') {
      flags.needsOnDestroyCleanup = true;
      extraGuardrails.push(tr(
        'MDI(다중 창·분할 작업공간) 구조로 여러 문서 창/패널을 동시에 열어 좌우 분할·타일·최대화·활성 창 전환을 지원하고, 창마다 고유 접두사 `id`/`refs`로 인스턴스를 격리하며 닫기 전 미저장 확인(`vfConfirm`)과 `onDestroy` 정리를 적용한다.',
        'Implement an MDI workspace with simultaneous panes (split/tile/maximize), unique per-pane ID/`refs` isolation, `vfConfirm` on dirty close, and `onDestroy` cleanup.'
      ));
    } else if (layout === 'master-detail') {
      extraGuardrails.push(tr(
        '좌측 목록(검색·필터·선택 상태 `aria-current`)과 우측 상세/편집 패널이 연동되는 마스터-디테일 2단 레이아웃을 구성하고, 좁은 모바일 화면에서는 단일 컬럼 또는 `vfDrawer`로 자연스럽게 전환한다.',
        'Build a 2-pane Master-Detail layout (searchable list with `aria-current` on left, editor on right, single column or `vfDrawer` on mobile).'
      ));
    }

    // 14. Options guardrails
    if (opts.offlineVendor || flags.forceNoCdn) {
      extraGuardrails.push(tr(
        '모든 라이브러리(`vfunc`, `vfunc-ui`, 폰트·서드파티)는 로컬 `vendor/` 경로만 참조하며 외부 CDN 링크를 0개로 유지한다.',
        'Load all libraries (`vfunc`, `vfunc-ui`, third-party) from local `vendor/` paths with 0 external CDN links.'
      ));
    }

    if (opts.authHttpOnly) {
      extraGuardrails.push(tr(
        '인증 토큰·세션·권한 정보는 `localStorage`·`sessionStorage`에 절대 저장하지 않고, `HttpOnly; SameSite=Lax` 쿠키 세션과 CSRF 토큰 헤더로 처리한다(401 응답 시 로그인 화면 복귀).',
        'Never store tokens, sessions, or permissions in `localStorage`/`sessionStorage`; use `HttpOnly; SameSite=Lax` cookies + CSRF header (redirect to login on 401).'
      ));
    }

    if (opts.darkTheme) {
      extraGuardrails.push(tr(
        '`vfunc.tokens.css`의 `data-theme="light"|"dark"` 속성과 OS `prefers-color-scheme`를 연동해 JS에 원시 색상을 쓰지 않고 테마를 전환한다.',
        'Wire `data-theme="light"|"dark"` and OS `prefers-color-scheme` using `vfunc.tokens.css` with 0 raw colors in JS.'
      ));
    }

    if (opts.i18n) {
      extraGuardrails.push(tr(
        '`vf.i18n.setup`과 `vfunc-ui.locale.ko.js`를 연동해 한국어/영어 런타임 전환 및 `<html lang>` 동기화를 구현한다.',
        'Add Korean/English runtime switching via `vf.i18n.setup` and `vfunc-ui.locale.ko.js`, keeping `<html lang>` synchronized.'
      ));
    }

    if (opts.playwrightCheck) {
      extraGuardrails.push(tr(
        'Playwright 기반 자동 검증 스크립트(`checks.mjs`)를 함께 작성해 CRUD 동작, 키보드 접근성, 콘솔 오류/CSP 위반 0건을 검증한다.',
        'Include a Playwright verification script (`checks.mjs`) testing CRUD, keyboard accessibility, and 0 console/CSP errors.'
      ));
    }

    var cspHeaderString = cspParts.map(function (p) {
      return p.directive + ' ' + p.value;
    }).join('; ');

    return {
      alerts: alerts,
      cspParts: cspParts,
      cspHeaderString: cspHeaderString,
      extraGuardrails: extraGuardrails,
      flags: flags
    };
  }

  return {
    evaluate: evaluate
  };
});
