(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./axes.js'), require('./i18n-en.js'));
  } else {
    root.VFuncPromptSimple = factory(root.VFuncPromptAxes, root.VFuncPromptI18n);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Axes, I18n) {
  'use strict';

  var QUICK_APP_NAMES = [
    'Todo 앱',
    '메모장',
    '개인 가계부',
    '북마크 관리자',
    '업무 대시보드'
  ];

  var SIMPLE_GROUPS = [
    {
      id: 'platform',
      title: '실행 환경 · OS',
      items: [
        { id: 'web', label: '웹 (브라우저)', promptLabel: '정적 웹 (브라우저 HTTP 서빙)' },
        { id: 'standalone', label: '독립 실행', promptLabel: '독립 실행 (별도 서버/설치 없이 실행)' },
        { id: 'windows', label: 'Windows', promptLabel: 'Windows' },
        { id: 'macos', label: 'macOS (맥)', promptLabel: 'macOS' },
        { id: 'linux', label: 'Linux (리눅스)', promptLabel: 'Linux' },
        { id: 'pwa', label: 'PWA (오프라인 설치)', promptLabel: 'PWA (Service Worker 오프라인 설치)' },
        { id: 'chrome-ext', label: 'Chrome 확장 (MV3)', promptLabel: 'Chrome/Edge 확장 프로그램 (Manifest V3)' },
        { id: 'mobile', label: '모바일 (Android/iOS)', promptLabel: '모바일 WebView (Capacitor Android/iOS)' }
      ]
    },
    {
      id: 'layout',
      title: '화면 구조 · 레이아웃',
      items: [
        { id: 'spa', label: 'SPA (라우터)', promptLabel: 'SPA (vf.router 다중 페이지 라우팅)' },
        { id: 'sdi', label: 'SDI (단일 화면)', promptLabel: 'SDI (한 번에 하나의 문서/화면 전환)' },
        { id: 'tab-style', label: 'TabStyle (멀티 탭)', promptLabel: 'TabStyle (닫기 가능한 ERP/IDE 멀티 탭)' },
        { id: 'mdi', label: 'MDI (다중 창 · 분할)', promptLabel: 'MDI (여러 문서 창/패널 동시 열기·분할)' },
        { id: 'master-detail', label: '마스터-디테일', promptLabel: '마스터-디테일 (목록+상세 2단 분할)' }
      ]
    },
    {
      id: 'storage',
      title: '데이터 · 저장소',
      items: [
        { id: 'memory', label: '메모리 (샘플)', promptLabel: '인메모리 (초기 샘플 포함)' },
        { id: 'indexeddb', label: '브라우저 저장 (IndexedDB)', promptLabel: 'IndexedDB 브라우저 영속 저장' },
        { id: 'sqlite-wasm', label: 'SQLite WASM', promptLabel: 'SQLite WASM (브라우저 내 DB + OPFS)' },
        { id: 'sqlite-local', label: 'SQLite (로컬 파일)', promptLabel: '로컬 SQLite 파일 DB' },
        { id: 'json-file', label: 'JSON 파일 저장', promptLabel: '로컬 JSON 파일 열기/저장' }
      ]
    },
    {
      id: 'backend',
      title: '백엔드 · 통신',
      items: [
        { id: 'no-backend', label: '백엔드 없음', promptLabel: '백엔드 없음 (클라이언트 단독)' },
        { id: 'spring-rest', label: 'Spring Boot REST', promptLabel: 'Spring Boot 3.x REST API' },
        { id: 'fastapi', label: 'FastAPI (Python)', promptLabel: 'Python FastAPI REST API' },
        { id: 'node-rest', label: 'Node.js REST', promptLabel: 'Node.js (Hono/Express) REST API' },
        { id: 'go-embed', label: 'Go 단일파일 (go:embed)', promptLabel: 'Go 단일 바이너리 (go:embed)' },
        { id: 'ssr-hybrid', label: 'Thymeleaf / SSR', promptLabel: '서버 렌더링(Thymeleaf/Blade) + vf.attach 하이브리드' },
        { id: 'baas', label: 'Supabase / PocketBase', promptLabel: 'BaaS (Supabase 또는 PocketBase)' },
        { id: 'realtime', label: '실시간 (WebSocket/SSE)', promptLabel: '실시간 동기화 (WebSocket/SSE)' }
      ]
    },
    {
      id: 'extras',
      title: '보안 · 추가 옵션',
      items: [
        { id: 'offline', label: '오프라인 (CDN 금지)', promptLabel: '완전 오프라인 (로컬 vendor/ 전용, CDN 0개)' },
        { id: 'auth-cookie', label: '로그인 인증 (HttpOnly)', promptLabel: 'HttpOnly 쿠키 세션 인증 + CSRF' },
        { id: 'dark-mode', label: '다크모드', promptLabel: '라이트/다크 테마 전환 (--vf-* 토큰)' },
        { id: 'i18n', label: '한/영 다국어', promptLabel: '한국어/영어 다국어 전환 (vf.i18n)' },
        { id: 'legacy-ie', label: '폐쇄망 / IE11 (ES5)', promptLabel: '폐쇄망 · 레거시 IE11 호환 (ES5)' }
      ]
    }
  ];

  var SIMPLE_DEFAULTS = {
    appName: 'Todo 앱',
    includeDocs: true,
    checked: []
  };

  function josaEulReul(word) {
    var s = String(word || '').trim();
    if (!s) return '을';
    var code = s.charCodeAt(s.length - 1);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      return (code - 0xAC00) % 28 === 0 ? '를' : '을';
    }
    if (/[013678lmnrLMNR]$/.test(s)) return '을';
    return '를';
  }

  function has(checked, id) {
    return checked.indexOf(id) !== -1;
  }

  function findItem(id) {
    for (var g = 0; g < SIMPLE_GROUPS.length; g++) {
      var items = SIMPLE_GROUPS[g].items;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === id) return { group: SIMPLE_GROUPS[g], item: items[i] };
      }
    }
    return null;
  }

  function buildGuides(checked) {
    var guides = [];
    var hasDesktopOs = has(checked, 'windows') || has(checked, 'macos') || has(checked, 'linux');
    var osNames = [];
    if (has(checked, 'windows')) osNames.push('Windows');
    if (has(checked, 'macos')) osNames.push('macOS');
    if (has(checked, 'linux')) osNames.push('Linux');

    if (hasDesktopOs && has(checked, 'standalone')) {
      if (has(checked, 'go-embed')) {
        guides.push(osNames.join('·') + '용 단일 실행 바이너리(`go:embed`)로 프론트 정적 파일과 서버를 하나로 묶어 크로스 빌드 안내를 포함해 줘.');
      } else {
        guides.push(osNames.join('·') + '에서 독립 실행할 수 있도록 Tauri v2(번들러 없이 `frontendDist` 직결) 또는 Go `go:embed` 단일 실행파일 구조로 구성하고 OS별 빌드 방법을 안내해 줘.');
      }
    } else if (hasDesktopOs) {
      guides.push(osNames.join('·') + ' 데스크톱 환경에서 실행할 수 있도록 Tauri v2(Rust IPC) 또는 Electron(`contextIsolation: true`) 구조와 OS별 실행 가이드를 포함해 줘.');
    } else if (has(checked, 'standalone') && !has(checked, 'go-embed') && !has(checked, 'chrome-ext') && !has(checked, 'pwa')) {
      guides.push('별도 웹서버나 설치 없이 `index.html` 더블클릭(`file://`)으로 바로 동작하도록 클래식 `<script>`(IIFE) 로드와 로컬 `vendor/` 파일만 사용해 줘(외부 CDN 0개).');
    }

    if (has(checked, 'spa')) {
      guides.push('`vf.router`(해시 모드 `#/` 기본 권장)로 목록·상세·통계·설정·404 페이지를 구성하고, `data-link` 내비게이션·`aria-current="page"`·페이지 제목 갱신·라우트 전환 시 이전 화면 `destroy()`를 적용해 줘.');
    }

    if (has(checked, 'sdi')) {
      guides.push('SDI(단일 문서 인터페이스) 구조로 메뉴 선택 시 메인 작업 영역을 1개 화면으로 깔끔히 교체하고, 전환 전 미저장 변경 확인(`vfConfirm`)과 이전 화면 `onDestroy` 자원 정리를 보장해 줘.');
    }

    if (has(checked, 'tab-style')) {
      guides.push('TabStyle(ERP/IDE 멀티 탭) 구조로 좌측 메뉴 클릭 시 닫기 가능한 탭(`vsTabs`/`vfTabs` + 닫기 버튼)으로 열고, 이미 열린 메뉴는 기존 탭으로 포커스 이동·다른 탭을 다녀와도 입력 상태를 유지(Keep-Alive)·"다른 탭 모두 닫기"를 지원해 줘.');
    }

    if (has(checked, 'mdi')) {
      guides.push('MDI(다중 문서 인터페이스) 구조로 한 작업공간에 여러 문서 창/패널을 동시에 열어 비교·편집(좌우 분할/타일/최대화·창 전환)할 수 있게 하고, 창별 고유 ID/`refs` 격리·미저장 닫기 `vfConfirm`·닫을 때 `onDestroy` 정리를 구현해 줘.');
    }

    if (has(checked, 'master-detail')) {
      guides.push('좌측 목록(검색·필터)과 우측 상세/편집 패널이 연동되는 마스터-디테일 2단 분할 레이아웃(모바일에서는 단일 컬럼/드로어 전환)으로 구성해 줘.');
    }

    if (has(checked, 'sqlite-wasm')) {
      guides.push('SQLite WASM은 Web Worker로 분리하고 OPFS 영속화(미지원 시 메모리 폴백) + COOP/COEP 헤더 포함 로컬 서버(`serve.mjs`) + CSP(`wasm-unsafe-eval`, `worker-src \'self\'`) + SQL 파라미터 바인딩을 적용해 줘.');
    }

    if (has(checked, 'sqlite-local')) {
      guides.push('로컬 SQLite 파일 DB를 사용하고 모든 SQL은 파라미터 바인딩만 적용해 줘(앱 데이터 폴더에 영속 저장).');
    }

    if (has(checked, 'json-file')) {
      guides.push('로컬 JSON 파일 내보내기/불러오기(File System Access API 지원 시 직접 열기/저장, 미지원 시 파일 입력+다운로드 폴백)를 넣어줘.');
    }

    if (has(checked, 'pwa')) {
      guides.push('`manifest.webmanifest`와 Service Worker(`sw.js`) 오프라인 캐시를 구성하고 온라인/오프라인 상태 배지를 표시해 줘.');
    }

    if (has(checked, 'chrome-ext')) {
      guides.push('Manifest V3(`side_panel` 또는 `popup`)로 구성하고 외부 CDN·인라인 스크립트를 전면 금지하며 `chrome.storage.local`과 `onDestroy` 리스너 해제를 적용해 줘.');
    }

    if (has(checked, 'mobile')) {
      guides.push('Capacitor 모바일 WebView(`viewport-fit=cover`, Safe-Area CSS, 44px 이상 터치 영역)에 맞게 반응형으로 구성해 줘.');
    }

    if (has(checked, 'spring-rest')) {
      guides.push('Spring Boot 3.x REST API(JPA, Validation, CORS)와 프론트(`api.js`, `idle/loading/error/ready` 4상태, CSP `connect-src`)를 분리하고 서버 검증 오류를 폼 `error` prop에 매핑해 줘.');
    }

    if (has(checked, 'fastapi')) {
      guides.push('FastAPI + Pydantic v2 REST API와 프론트(`api.js`, 422 검증 오류 → 폼 `error` prop 매핑, CORS 및 CSP `connect-src`)를 구성해 줘.');
    }

    if (has(checked, 'node-rest')) {
      guides.push('Node.js REST API와 프론트 정적 파일을 동일 오리진으로 서빙해 CORS 없이 `connect-src \'self\'`를 유지해 줘.');
    }

    if (has(checked, 'go-embed') && !(hasDesktopOs && has(checked, 'standalone'))) {
      guides.push('Go `net/http` API와 vfunc 정적 파일을 `//go:embed`로 단일 바이너리에 통합해 CORS 없이 `connect-src \'self\'`로 실행되게 해 줘.');
    }

    if (has(checked, 'ssr-hybrid')) {
      guides.push('서버 렌더링 HTML 골격을 유지하고 동적 영역만 `vf.attach`로 연결하며 인라인 `onclick`/`th:onclick`을 금지해 줘.');
    }

    if (has(checked, 'baas')) {
      guides.push('Supabase 또는 PocketBase 연동 시 비밀키를 프론트에 노출하지 말고, 실시간 구독은 `onDestroy`에서 반드시 해제해 줘.');
    }

    if (has(checked, 'realtime')) {
      guides.push('WebSocket/SSE 실시간 동기화에 지수 백오프 재연결, 연결 상태 배지, `onDestroy` 연결 종료를 적용해 줘.');
    }

    if (has(checked, 'offline')) {
      guides.push('외부 CDN을 0개로 유지하고 모든 vfunc/라이브러리는 로컬 `vendor/` 경로만 참조해 줘.');
    }

    if (has(checked, 'auth-cookie')) {
      guides.push('인증 토큰은 `localStorage`·`sessionStorage`에 절대 저장하지 말고 `HttpOnly; SameSite=Lax` 세션 쿠키 + CSRF 토큰 헤더 + 401 로그인 복귀 흐름으로 구현해 줘.');
    }

    if (has(checked, 'dark-mode')) {
      guides.push('`vfunc.tokens.css`의 `data-theme="light"|"dark"`와 OS 테마 추종을 연결하고 JS에 원시 색상을 쓰지 마.');
    }

    if (has(checked, 'i18n')) {
      guides.push('`vf.i18n`과 `vfunc-ui.locale.ko.js`로 한국어/영어 런타임 전환을 지원해 줘.');
    }

    if (has(checked, 'legacy-ie')) {
      guides.push('폐쇄망·IE11 호환을 위해 `vfunc-all.legacy.min.js`와 순수 ES5 문법(`var`, `function`, `vf.tpl`)만 사용해 줘.');
    }

    return guides;
  }

  function buildGuidesEn(checked) {
    var guides = [];
    var hasDesktopOs = has(checked, 'windows') || has(checked, 'macos') || has(checked, 'linux');
    var osNames = [];
    if (has(checked, 'windows')) osNames.push('Windows');
    if (has(checked, 'macos')) osNames.push('macOS');
    if (has(checked, 'linux')) osNames.push('Linux');

    if (hasDesktopOs && has(checked, 'standalone')) {
      if (has(checked, 'go-embed')) {
        guides.push('Bundle the static vfunc frontend and server into a single Go executable (`go:embed`) with cross-build instructions for ' + osNames.join(', ') + '.');
      } else {
        guides.push('Package for standalone execution on ' + osNames.join(', ') + ' using Tauri v2 (pointing `frontendDist` directly at the zero-build UI) or a Go `go:embed` single binary, with per-OS build commands.');
      }
    } else if (hasDesktopOs) {
      guides.push('Provide desktop packaging for ' + osNames.join(', ') + ' using Tauri v2 (Rust IPC) or sandboxed Electron (`contextIsolation: true`) with run steps.');
    } else if (has(checked, 'standalone') && !has(checked, 'go-embed') && !has(checked, 'chrome-ext') && !has(checked, 'pwa')) {
      guides.push('Support double-clicking `index.html` over `file://` with zero server by using classic `<script>` (IIFE) tags and local `vendor/` files only (0 CDN).');
    }

    if (has(checked, 'spa')) guides.push('Use built-in `vf.router` (hash mode `#/` recommended) for list, detail, stats, settings, and 404 routes with `data-link`, `aria-current="page"`, focus management, and previous-page `destroy()`.');
    if (has(checked, 'sdi')) guides.push('Implement an SDI shell that replaces one main view at a time, confirms unsaved changes with `vfConfirm`, and runs `onDestroy` cleanup.');
    if (has(checked, 'tab-style')) guides.push('Implement a TabStyle multi-tab workspace with closable tabs, duplicate tab focus, Keep-Alive form state across tab switches, and "Close other tabs". Note vfunc 1.5.0+: use `setValue` or guard `if (!e.event) return` when syncing `vfTabs`.');
    if (has(checked, 'mdi')) guides.push('Implement an MDI workspace supporting multiple open panes (split/tile/maximize), unique per-pane ID/`refs` isolation, `vfConfirm` on dirty close, and `onDestroy` teardown.');
    if (has(checked, 'master-detail')) guides.push('Build a responsive 2-pane Master-Detail layout (searchable list on the left, detail editor on the right, single-column or drawer on mobile).');
    if (has(checked, 'sqlite-wasm')) guides.push('Run SQLite WASM inside a Web Worker with OPFS persistence (memory fallback), include a COOP/COEP dev server (`serve.mjs`), minimal CSP (`wasm-unsafe-eval`, `worker-src \'self\'`), and parameterized SQL.');
    if (has(checked, 'sqlite-local')) guides.push('Persist data in a local SQLite file under the app data directory using parameterized SQL queries only.');
    if (has(checked, 'json-file')) guides.push('Include local JSON import/export (File System Access API when supported, file input + Blob download fallback otherwise).');
    if (has(checked, 'pwa')) guides.push('Include `manifest.webmanifest`, a versioned offline precache Service Worker (`sw.js`), and an online/offline status badge.');
    if (has(checked, 'chrome-ext')) guides.push('Package as Chrome/Edge Manifest V3 (`side_panel` or `popup`) with 0 CDN, 0 inline scripts, `chrome.storage.local`, and listener cleanup in `onDestroy`.');
    if (has(checked, 'mobile')) guides.push('Target Capacitor mobile WebView (`viewport-fit=cover`, Safe-Area CSS, 44px+ touch targets) with native plugin calls behind an adapter.');
    if (has(checked, 'spring-rest')) guides.push('Split into Spring Boot 3.x REST API (JPA, Bean Validation, CORS) and zero-build vfunc frontend (`api.js`, 4-state `idle/loading/error/ready`, matching CSP `connect-src`, field `error` prop mapping).');
    if (has(checked, 'fastapi')) guides.push('Build a FastAPI + Pydantic v2 REST backend and map HTTP 422 validation errors onto vfunc field `error` props with matching CORS and CSP `connect-src`.');
    if (has(checked, 'node-rest')) guides.push('Serve both Node.js REST API and static vfunc files from the same origin so CORS is unnecessary and `connect-src \'self\'` stays strict.');
    if (has(checked, 'go-embed') && !(hasDesktopOs && has(checked, 'standalone'))) guides.push('Embed static vfunc files in a Go `net/http` single binary (`//go:embed`) for same-origin `connect-src \'self\'` execution.');
    if (has(checked, 'ssr-hybrid')) guides.push('Keep server-rendered HTML intact, attach vfunc only to interactive islands via `vf.attach`, and never use inline `onclick`/`th:onclick`.');
    if (has(checked, 'baas')) guides.push('Never expose service-role secrets in the frontend, enforce RLS/API rules, and unsubscribe realtime channels in `onDestroy`.');
    if (has(checked, 'realtime')) guides.push('Add WebSocket/SSE live sync with exponential backoff reconnect, connection badge, and socket teardown in `onDestroy`.');
    if (has(checked, 'offline')) guides.push('Keep external CDN links at 0; load all libraries from local `vendor/` paths only.');
    if (has(checked, 'auth-cookie')) guides.push('Never store auth tokens in `localStorage` or `sessionStorage`; use `HttpOnly; SameSite=Lax` session cookies, CSRF header, and 401 redirect to login.');
    if (has(checked, 'dark-mode')) guides.push('Support Light/Dark theme switching via `vfunc.tokens.css` `data-theme` and OS `prefers-color-scheme` with 0 raw colors in JS.');
    if (has(checked, 'i18n')) guides.push('Support Korean/English runtime switching via `vf.i18n` and `vfunc-ui.locale.ko.js`.');
    if (has(checked, 'legacy-ie')) guides.push('Use `vfunc-all.legacy.min.js` and pure ES5 (`var`, `function`, `vf.tpl`) with 0 CDN for air-gapped IE11 compatibility.');
    return guides;
  }

  function composeSimple(simpleState, lang) {
    var locale = lang === 'en' ? 'en' : 'ko';
    var checked = Array.isArray(simpleState.checked) ? simpleState.checked : [];
    var isLegacy = has(checked, 'legacy-ie');
    var lines = [];

    if (locale === 'en') {
      var appNameEn = String(simpleState.appName || '').trim() || 'Todo App';
      if (appNameEn === 'Todo 앱') appNameEn = 'Todo App';
      lines.push('Build **' + appNameEn + '** using `vfunc ' + Axes.VFUNC_META.version + '` **layer 2 (`vfunc-ui`)**.');
      if (simpleState.includeDocs && I18n && I18n.EN_DOCS) {
        var docsEn = I18n.EN_DOCS.layer2.map(function (d) { return d.url; }).join(' , ');
        lines.push('- Reference docs: ' + docsEn + ' (do not guess unknown APIs; mark with `VERIFY:`)');
      }
      var selectedEn = [];
      for (var ge = 0; ge < SIMPLE_GROUPS.length; ge++) {
        var grp = SIMPLE_GROUPS[ge];
        var enGrp = I18n && I18n.EN_SIMPLE_GROUPS[grp.id];
        var pickedEn = [];
        for (var ie = 0; ie < grp.items.length; ie++) {
          var it = grp.items[ie];
          if (has(checked, it.id)) {
            var enIt = enGrp && enGrp.items[it.id];
            pickedEn.push(enIt ? enIt.promptLabel : it.promptLabel);
            selectedEn.push(it);
          }
        }
        if (pickedEn.length) {
          lines.push('- ' + (enGrp ? enGrp.title : grp.title) + ': ' + pickedEn.join(', '));
        }
      }
      var guidesEn = buildGuidesEn(checked);
      if (guidesEn.length) {
        lines.push('- Architecture requirements:');
        for (var ke = 0; ke < guidesEn.length; ke++) lines.push('  - ' + guidesEn[ke]);
      }
      lines.push('- Structure: Prefer `vfunc-ui` components (`vs*`/`vf*`, `vfConfirm`, `vfToast`) and separate UI from the data layer (`repo.js` or `api.js`).');
      var htmlRuleEn = isLegacy ? '`vf.tpl` (ES5) + `vs*` SafeHtml helpers' : '`vf.html`';
      lines.push('- vfunc rules: Strict CSP (no inline `<script>`/`on*`/`style`), build dynamic markup only with ' + htmlRuleEn + ', delegate events via `data-action`/`data-ref`/`id` (no CSS class selectors), use `--vf-*` CSS tokens, clean up resources in `onDestroy`, 0 console errors.');
      lines.push('- Output: Provide all runnable files plus a `README.md` with run and verification steps.');
      var textEn = lines.join('\n');
      return {
        text: textEn,
        selectedItems: selectedEn,
        guideCount: guidesEn.length,
        charCount: textEn.length,
        estTokens: Math.max(1, Math.round(textEn.length / 4))
      };
    }

    var appName = String(simpleState.appName || '').trim() || 'Todo 앱';

    lines.push('`vfunc ' + Axes.VFUNC_META.version + '` **layer2 (`vfunc-ui`)**를 이용해서 **' + appName + '**' + josaEulReul(appName) + ' 만들어줘.');

    if (simpleState.includeDocs) {
      var docs = Axes.VFUNC_META.docs.layer2.map(function (d) { return d.url; }).join(' , ');
      lines.push('- 기준 문서: ' + docs + ' (불확실한 API는 추측 금지, `VERIFY:` 표기)');
    }

    // Group selected labels cleanly
    var selectedItems = [];
    for (var g = 0; g < SIMPLE_GROUPS.length; g++) {
      var group = SIMPLE_GROUPS[g];
      var picked = [];
      for (var i = 0; i < group.items.length; i++) {
        if (has(checked, group.items[i].id)) {
          picked.push(group.items[i].promptLabel);
          selectedItems.push(group.items[i]);
        }
      }
      if (picked.length) {
        lines.push('- ' + group.title + ': ' + picked.join(', '));
      }
    }

    var guides = buildGuides(checked);
    if (guides.length) {
      lines.push('- 아키텍처 요구사항:');
      for (var k = 0; k < guides.length; k++) {
        lines.push('  - ' + guides[k]);
      }
    }

    lines.push('- 구조: `vfunc-ui` 컴포넌트(`vs*`/`vf*`, 확인 모달 `vfConfirm`, 알림 `vfToast`)를 우선 사용하고, UI와 데이터 접근 계층(`repo.js` 또는 `api.js`)을 분리해 줘.');

    var htmlRule = isLegacy ? '`vf.tpl`(ES5) + `vs*` 헬퍼' : '`vf.html`';
    lines.push('- vfunc 공통 규칙: 엄격한 CSP(인라인 `<script>`/`on*`/`style` 금지), 동적 마크업은 ' + htmlRule + '만 사용, 이벤트는 `data-action`/`data-ref`/`id` 위임(CSS 클래스 셀렉터 금지), `--vf-*` 디자인 토큰 CSS, `onDestroy` 자원 정리, 콘솔 오류 0건.');
    lines.push('- 산출물: 바로 실행 가능한 전체 파일과 실행·확인 방법을 담은 `README.md`를 함께 작성해 줘.');

    var text = lines.join('\n');
    return {
      text: text,
      selectedItems: selectedItems,
      guideCount: guides.length,
      charCount: text.length,
      estTokens: Math.max(1, Math.round(text.length / 2.4))
    };
  }

  return {
    QUICK_APP_NAMES: QUICK_APP_NAMES,
    SIMPLE_GROUPS: SIMPLE_GROUPS,
    SIMPLE_DEFAULTS: SIMPLE_DEFAULTS,
    findItem: findItem,
    composeSimple: composeSimple
  };
});
