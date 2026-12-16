(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../../../package.json').version);
  } else {
    root.VFuncPromptAxes = factory(root.vf && root.vf.version);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (vfuncVersion) {
  'use strict';

  var VFUNC_META = {
    // The running vfunc; app.js fills classVersion from layer3/dist/vfunc-class.meta.json.
    version: vfuncVersion || '',
    classVersion: '',
    siteBase: 'https://vidkid-indy.github.io/vfunc',
    docs: {
      layer1: [
        { label: 'vfunc 핵심 가이드 (llms.ko.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms.ko.txt' }
      ],
      layer2: [
        { label: 'vfunc 핵심 가이드 (llms.ko.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms.ko.txt' },
        { label: 'layer2 컴포넌트 카탈로그 (components.md)', url: 'https://vidkid-indy.github.io/vfunc/ai/ko/components.md' }
      ],
      layer3: [
        { label: 'vfunc 핵심 가이드 (llms.ko.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms.ko.txt' },
        { label: 'layer2 컴포넌트 카탈로그 (components.md)', url: 'https://vidkid-indy.github.io/vfunc/ai/ko/components.md' },
        { label: 'layer3 클래스 가이드 (llms-class.ko.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms-class.ko.txt' },
        { label: 'layer3 클래스 카탈로그 (classes.md)', url: 'https://vidkid-indy.github.io/vfunc/ai/ko/classes.md' }
      ]
    }
  };

  var CATEGORIES = [
    { id: 'all', label: '전체 (27)', desc: '9대 아키텍처 카테고리 전체 27종' },
    { id: 'A', label: 'A. 브라우저 단독', desc: '백엔드 없이 브라우저·로컬에서 바로 실행 (5종)' },
    { id: 'B', label: 'B. 백엔드 API', desc: 'Spring Boot·FastAPI·Node·Go REST API 연동 (4종)' },
    { id: 'C', label: 'C. SSR·하이브리드', desc: 'Thymeleaf·HTMX·PHP/Laravel 점진적 통합 (3종)' },
    { id: 'D', label: 'D. BaaS·서버리스', desc: 'Supabase·PocketBase·Cloudflare D1 (3종)' },
    { id: 'E', label: 'E. 실시간·동기화', desc: 'WebSocket/SSE 협업 · Local-First 오프라인 동기화 (2종)' },
    { id: 'F', label: 'F. 데스크톱·모바일·확장', desc: 'Tauri·Electron·Chrome MV3·Capacitor (4종)' },
    { id: 'G', label: 'G. 패키징·특수환경', desc: '폐쇄망/IE11 · 외부 사이트 임베드 위젯 (2종)' },
    { id: 'H', label: 'H. 보안·인증', desc: 'HttpOnly Cookie 멀티유저 BFF 인증 아키텍처 (1종)' },
    { id: 'I', label: 'I. 화면 구조·UI 셸', desc: 'SPA 라우터 · TabStyle 멀티탭 · MDI 다중 창 (3종)' }
  ];

  var LAYERS = [
    {
      value: 'layer1',
      label: 'layer1 (엔진 단독)',
      shortLabel: 'layer1',
      desc: '순수 vfunc 코어 엔진(`vfunc.js`)만으로 초경량 마크업과 이벤트 위임을 직접 제어',
      scripts: ['vfunc.js'],
      styles: ['vfunc.tokens.css']
    },
    {
      value: 'layer2',
      label: 'layer2 (vfunc-ui)',
      shortLabel: 'layer2 (권장)',
      desc: '54종 UI 컴포넌트(`vs*`/`vf*`: 입력·모달·토스트·확인·탭·그리드)로 빠르게 구성',
      scripts: ['vfunc.js', 'vfunc-ui.js', 'vfunc-ui.locale.ko.js'],
      styles: ['vfunc.tokens.css', 'vfunc-ui.css']
    },
    {
      value: 'layer3',
      label: 'layer3 (vfunc-class)',
      shortLabel: 'layer3',
      desc: '96종 클래스(`VApplication`, `VSearchBodyForm` 등) 기반 엔터프라이즈 화면 셸',
      scripts: ['vfunc.js', 'vfunc-ui.js', 'vfunc-ui.locale.ko.js', 'vfunc-class.js'],
      styles: ['vfunc.tokens.css', 'vfunc-ui.css', 'vfunc-class.css']
    }
  ];

  var DOMAIN_MODES = [
    {
      value: 'todo-lite',
      label: 'Todo Lite (기본)',
      appName: 'Todo 앱',
      features: [
        '할 일 추가 (빈 입력 검증 및 Enter 제출)',
        '완료 상태 토글 및 개별 삭제',
        '상태 필터 (전체 / 진행 중 / 완료)와 남은 할 일 개수 표시',
        '빈 목록 안내 상태(Empty State) 표시'
      ],
      layer2Components: 'vsInput, vsButton, vsCheckbox, vsBadge, vfSelectButton, vsEmptyState'
    },
    {
      value: 'todo-standard',
      label: 'Todo Standard (권장)',
      appName: 'Todo 앱',
      features: [
        '할 일 추가·수정(인라인 또는 vfModal)·완료 토글·삭제',
        '우선순위(높음/보통/낮음)와 마감일 지정 및 배지 표시',
        '키워드 검색 및 상태·우선순위 필터, 남은 개수 요약',
        '삭제·완료 일괄 정리 시 vfConfirm 확인 대화상자, 저장·오류 시 vfToast 피드백'
      ],
      layer2Components: 'vsInput, vsSelect, vsButton, vsCheckbox, vsBadge, vsTag, vfSearchInput, vfSelectButton, vfModal, vfConfirm, vfToast, vsEmptyState'
    },
    {
      value: 'custom',
      label: '직접 입력 (커스텀 앱)',
      appName: '나만의 웹 앱',
      features: [
        '핵심 항목 목록 조회, 생성, 수정, 삭제(CRUD)',
        '검색 및 상태 필터링, 빈 상태 표시',
        '입력 검증 오류 표시와 저장/삭제 확인 피드백(vfConfirm, vfToast)'
      ],
      layer2Components: 'vsInput, vsSelect, vsButton, vsCard, vsBadge, vfSearchInput, vfModal, vfConfirm, vfToast, vsEmptyState'
    }
  ];

  var PLATFORMS = [
    {
      value: 'static-web',
      label: '정적 웹 (HTTP 서빙)',
      short: '정적 HTTP 웹',
      desc: 'python -m http.server 또는 GitHub Pages/Nginx 정적 서빙, Zero-Build'
    },
    {
      value: 'standalone-file',
      label: '독립 실행 (로컬 폴더 file://)',
      short: '로컬 file:// 단독',
      desc: '별도 웹서버 없이 index.html 더블클릭으로 오프라인 즉시 실행'
    },
    {
      value: 'pwa',
      label: 'PWA (설치형 오프라인 앱)',
      short: 'PWA 오프라인',
      desc: 'Web App Manifest + Service Worker 캐시로 홈 화면 설치 및 오프라인 실행'
    },
    {
      value: 'tauri',
      label: 'Tauri v2 데스크톱 앱',
      short: 'Tauri 데스크톱',
      desc: 'Rust 백엔드 + 초경량 시스템 WebView, 프론트 번들러 없이 정적 폴더 직결'
    },
    {
      value: 'electron',
      label: 'Electron 데스크톱 앱',
      short: 'Electron 데스크톱',
      desc: 'Main + Preload(contextBridge) + Renderer 격리 구조 데스크톱 패키징'
    },
    {
      value: 'chrome-mv3',
      label: 'Chrome / Edge 확장 (MV3)',
      short: 'Chrome MV3 확장',
      desc: 'Side Panel / Popup 확장 프로그램, MV3 엄격 CSP와 vfunc 완벽 정합'
    },
    {
      value: 'capacitor',
      label: 'Capacitor 하이브리드 모바일',
      short: 'Capacitor 모바일',
      desc: 'Android / iOS WebView 패키징, 모바일 터치 및 Safe-Area 대응'
    },
    {
      value: 'airgapped-ie',
      label: '폐쇄망 / 레거시 IE11 호환',
      short: '폐쇄망 · IE11(ES5)',
      desc: '외부 CDN 전면 차단, vfunc-all.legacy.min.js(ES5) 기반 사내 인트라넷'
    },
    {
      value: 'embed-widget',
      label: '외부 사이트 임베드 위젯',
      short: '임베드 위젯',
      desc: '기존 웹페이지 특정 컨테이너에 스타일 충돌 없이 삽입하는 독립 위젯'
    }
  ];

  var STORAGES = [
    {
      value: 'memory',
      label: '인메모리 (샘플 데이터)',
      short: '메모리',
      desc: '브라우저 메모리 배열(초기 샘플 3건 포함), 저장소 의존성 0'
    },
    {
      value: 'web-storage',
      label: 'localStorage + JSON 내보내기',
      short: 'localStorage',
      desc: '새로고침 유지, 스키마 버전 키 관리 및 JSON 파일 백업/복원'
    },
    {
      value: 'indexeddb',
      label: 'IndexedDB (비동기 오프라인)',
      short: 'IndexedDB',
      desc: '대용량·비동기 로컬 저장, 트랜잭션 및 스키마 업그레이드 지원'
    },
    {
      value: 'sqlite-wasm',
      label: 'SQLite WASM + OPFS',
      short: 'SQLite WASM',
      desc: '브라우저 내 RDBMS, Web Worker 분리, SQL 쿼리·트랜잭션 및 .sqlite3 백업'
    },
    {
      value: 'local-file',
      label: '로컬 파일 (FS API / 네이티브 SQLite)',
      short: '로컬 파일/DB',
      desc: 'File System Access API(.json) 또는 데스크톱 로컬 SQLite 파일 직접 저장'
    },
    {
      value: 'chrome-storage',
      label: 'chrome.storage.local (확장 저장소)',
      short: 'chrome.storage',
      desc: '확장 프로그램 전용 영속 저장소 및 탭/패널 간 onChanged 동기화'
    },
    {
      value: 'server-db',
      label: '서버 데이터베이스 (H2 / SQLite / PostgreSQL)',
      short: '서버 DB',
      desc: '백엔드 API를 통해 서버 측 영속 데이터베이스에 저장'
    }
  ];

  var BACKENDS = [
    {
      value: 'none',
      label: '없음 (클라이언트 단독)',
      short: '백엔드 없음',
      desc: '별도 서버 API 없이 브라우저·로컬 환경에서만 동작'
    },
    {
      value: 'spring-rest',
      label: 'Spring Boot 3.x REST API',
      short: 'Spring Boot REST',
      desc: 'Java 17+, Spring Web + Spring Data JPA + Bean Validation + H2/PostgreSQL'
    },
    {
      value: 'spring-thymeleaf',
      label: 'Spring Boot + Thymeleaf 하이브리드',
      short: 'Spring Thymeleaf SSR',
      desc: '서버 렌더링 HTML 골격 유지 + vf.attach로 vfunc layer2 위젯 점진 결합'
    },
    {
      value: 'htmx-hybrid',
      label: 'HTMX + vfunc layer2 공존형',
      short: 'HTMX + vfunc 공존',
      desc: 'HTML 조각 교환은 HTMX, 모달·토스트·복잡한 클라이언트 위젯은 vfunc layer2 담당'
    },
    {
      value: 'php-laravel',
      label: 'PHP / Laravel (Blade) 무빌드 통합',
      short: 'PHP/Laravel Blade',
      desc: 'Vite/Node 빌드 파이프라인 없이 Blade 템플릿에 <script>로 vfunc layer2 도입'
    },
    {
      value: 'fastapi',
      label: 'Python FastAPI REST API',
      short: 'FastAPI REST',
      desc: 'FastAPI + Pydantic v2 + SQLite/SQLAlchemy + OpenAPI 자동 문서'
    },
    {
      value: 'node-hono',
      label: 'Node.js (Hono / Express) + SQLite',
      short: 'Node.js REST',
      desc: '동일 오리진 정적 서빙 + 경량 REST API + 로컬 SQLite'
    },
    {
      value: 'go-embed',
      label: 'Go 단일 바이너리 (go:embed + SQLite)',
      short: 'Go go:embed 단일 EXE',
      desc: 'vfunc 정적 파일을 Go 바이너리에 내장해 실행 파일 1개로 배포(CORS 불필요)'
    },
    {
      value: 'supabase',
      label: 'Supabase (PostgREST + Realtime)',
      short: 'Supabase BaaS',
      desc: '서버 코드 없이 PostgreSQL REST API 및 실시간 변경 구독 연동'
    },
    {
      value: 'pocketbase',
      label: 'PocketBase 단일 바이너리 BaaS',
      short: 'PocketBase BaaS',
      desc: 'pb_public 폴더에 vfunc 정적 배치 + 자동 REST/Realtime/Auth 활용'
    },
    {
      value: 'cloudflare-d1',
      label: 'Cloudflare Pages + Workers + D1',
      short: 'Cloudflare D1 엣지',
      desc: '정적 프론트 + 엣지 Functions API + SQLite D1 데이터베이스'
    },
    {
      value: 'websocket-sse',
      label: 'WebSocket / SSE 실시간 협업 서버',
      short: 'WebSocket/SSE 실시간',
      desc: '다중 클라이언트 간 변경 사항 실시간 브로드캐스트 및 재연결 백오프'
    },
    {
      value: 'local-first-sync',
      label: 'Local-First 동기화 API (Outbox + BroadcastChannel)',
      short: 'Local-First 동기화',
      desc: 'IndexedDB 우선 쓰기 후 온라인 복귀 시 서버 동기화 + 동일 브라우저 멀티탭 동기화'
    },
    {
      value: 'bff-auth',
      label: '인증 포함 멀티유저 BFF (HttpOnly Cookie + CSRF)',
      short: 'HttpOnly 인증 BFF',
      desc: 'localStorage 토큰 금지 원칙을 지키는 세션 쿠키 + CSRF + 사용자별 격리 백엔드'
    }
  ];

  var LAYOUTS = [
    {
      value: 'single',
      label: '기본 단일 화면',
      short: '단일 화면',
      desc: '별도 라우터나 다중 창 없이 한 화면에서 바로 CRUD를 수행하는 단순 구조'
    },
    {
      value: 'spa',
      label: 'SPA (vf.router 다중 페이지)',
      short: 'SPA 라우터',
      desc: 'vf.router 해시/히스토리 라우팅, data-link, 404, 포커스·제목·aria-current 관리'
    },
    {
      value: 'sdi',
      label: 'SDI (단일 문서 인터페이스)',
      short: 'SDI 단일 문서',
      desc: '사이드바/메뉴 선택 시 메인 작업영역을 1개 문서 화면으로 교체하고 이전 화면을 완전 정리'
    },
    {
      value: 'tab-style',
      label: 'TabStyle (멀티 탭 · ERP/어드민)',
      short: 'TabStyle 멀티 탭',
      desc: '메뉴 클릭 시 닫기 가능한 탭으로 여러 화면 동시 열기, 탭별 입력 상태 유지(Keep-Alive)'
    },
    {
      value: 'mdi',
      label: 'MDI (다중 창 · 분할 작업공간)',
      short: 'MDI 다중 창',
      desc: '한 작업공간 안에 여러 문서 창/패널을 동시 배치(분할·타일·최대화), 인스턴스 ID/refs 격리'
    },
    {
      value: 'master-detail',
      label: '마스터-디테일 (목록+상세 분할)',
      short: '마스터-디테일',
      desc: '좌측 목록(검색·필터)과 우측 상세/편집 패널이 연동되는 2단 분할 레이아웃'
    }
  ];

  var OPTION_DEFS = [
    {
      key: 'includeDocs',
      label: '공식 기준 문서 URL 포함',
      hint: '선택한 레이어에 맞는 llms.ko.txt / components.md URL을 프롬프트 상단에 자동 첨부합니다.'
    },
    {
      key: 'offlineVendor',
      label: '외부 CDN 금지 (로컬 vendor/ 전용)',
      hint: '인터넷 연결 없이도 동작하도록 모든 라이브러리를 로컬 vendor/ 경로로 고정합니다.'
    },
    {
      key: 'authHttpOnly',
      label: '인증 포함 (HttpOnly Cookie · BFF)',
      hint: 'localStorage 토큰 저장을 금지하고 HttpOnly 쿠키 세션 + CSRF 헤더 인증을 요구합니다.'
    },
    {
      key: 'darkTheme',
      label: '라이트/다크 테마 전환',
      hint: 'vfunc.tokens.css의 data-theme 속성과 OS 설정 추종 테마 전환을 추가합니다.'
    },
    {
      key: 'i18n',
      label: '한국어 / 영어 다국어 (vf.i18n)',
      hint: 'vf.i18n과 vfunc-ui.locale.ko.js를 연동한 런타임 언어 전환 기능을 추가합니다.'
    },
    {
      key: 'playwrightCheck',
      label: 'Playwright 자동 검증 포함',
      hint: '핵심 기능·콘솔 오류 0건·CSP 준수를 확인하는 checks.mjs 테스트 작성을 요청합니다.'
    }
  ];

  var DEFAULTS = {
    presetId: 'A1',
    layer: 'layer2',
    domainMode: 'todo-standard',
    customAppName: '',
    customFeatures: '',
    platform: 'static-web',
    storage: 'memory',
    backend: 'none',
    layout: 'single',
    options: {
      includeDocs: true,
      offlineVendor: false,
      authHttpOnly: false,
      darkTheme: false,
      i18n: false,
      playwrightCheck: false
    }
  };

  function findByValue(list, value) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].value === value) return list[i];
    }
    return list[0];
  }

  return {
    VFUNC_META: VFUNC_META,
    CATEGORIES: CATEGORIES,
    LAYERS: LAYERS,
    DOMAIN_MODES: DOMAIN_MODES,
    PLATFORMS: PLATFORMS,
    STORAGES: STORAGES,
    BACKENDS: BACKENDS,
    LAYOUTS: LAYOUTS,
    OPTION_DEFS: OPTION_DEFS,
    DEFAULTS: DEFAULTS,
    findByValue: findByValue
  };
});
