(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./i18n-en.js'));
  } else {
    root.VFuncPromptCommon = factory(root.VFuncPromptI18n);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (I18n) {
  'use strict';

  var TASK_TYPES = [
    {
      id: 'build',
      label: '신규 앱 · 기능 생성',
      verb: '설계하고 구현해 줘',
      role: '시니어 풀스택 아키텍트',
      defaultOutput: '바로 실행 가능한 전체 파일 구조, 핵심 코드, 실행·검증 방법을 담은 `README.md`를 함께 작성해 줘.'
    },
    {
      id: 'feature',
      label: '기존 프로젝트 기능 추가',
      verb: '안전하게 추가해 줘',
      role: '시니어 소프트웨어 엔지니어',
      defaultOutput: '기존 구조를 깨뜨리지 않는 변경 파일 목록, 핵심 diff/구현 코드, 회귀 확인 체크리스트를 함께 제시해 줘.'
    },
    {
      id: 'refactor',
      label: '리팩터링 · 구조 개선',
      verb: '동작을 유지하면서 리팩터링해 줘',
      role: '시니어 리팩터링 전문가',
      defaultOutput: '현재 구조의 문제점 요약, 단계별 개선안, 수정된 코드와 동작 동등성 검증 방법을 함께 정리해 줘.'
    },
    {
      id: 'debug',
      label: '버그 원인 분석 · 수정',
      verb: '원인을 분석하고 수정해 줘',
      role: '디버깅 전문 엔지니어',
      defaultOutput: '재현 경로, 근본 원인(Root Cause), 최소 수정 코드, 재발 방지 테스트 케이스를 순서대로 정리해 줘.'
    },
    {
      id: 'test',
      label: '테스트 코드 작성',
      verb: '자동화 테스트를 작성해 줘',
      role: 'QA · 테스트 자동화 엔지니어',
      defaultOutput: '정상·경계·오류 시나리오 테스트 목록, 실행 가능한 테스트 코드, 실행 명령어를 함께 제공해 줘.'
    },
    {
      id: 'review',
      label: '코드 리뷰 · 보안 점검',
      verb: '심층 리뷰하고 개선안을 제시해 줘',
      role: '보안 · 코드 품질 리뷰어',
      defaultOutput: '심각도별(Blocker / Major / Minor) 발견 항목, 근거, 구체적인 수정 코드 예시를 표와 함께 정리해 줘.'
    },
    {
      id: 'design',
      label: '아키텍처 · API · DB 설계',
      verb: '기술 설계서를 작성해 줘',
      role: '시스템 아키텍트',
      defaultOutput: '컴포넌트 구성도, API/데이터 스키마 계약, 트레이드오프, 단계별 구현 로드맵을 마크다운으로 정리해 줘.'
    }
  ];

  var QUICK_SUBJECTS = [
    'Todo 앱',
    '관리자 대시보드',
    'REST API 서버',
    '사내 업무 도구',
    '인증 · 권한 모듈'
  ];

  var COMMON_GROUPS = [
    {
      id: 'frontend',
      title: '프론트엔드 · 언어',
      items: [
        { id: 'vanilla-js', label: 'Vanilla JS (무빌드)', promptLabel: 'Vanilla JS (번들러 없는 정적 구성)' },
        { id: 'typescript', label: 'TypeScript', promptLabel: 'TypeScript (strict 모드)' },
        { id: 'react', label: 'React', promptLabel: 'React' },
        { id: 'vue', label: 'Vue', promptLabel: 'Vue 3' },
        { id: 'svelte', label: 'Svelte', promptLabel: 'Svelte' },
        { id: 'nextjs', label: 'Next.js / SSR', promptLabel: 'Next.js (SSR/App Router)' },
        { id: 'tailwind', label: 'Tailwind CSS', promptLabel: 'Tailwind CSS' }
      ]
    },
    {
      id: 'platform',
      title: '실행 환경 · 플랫폼 · OS',
      items: [
        { id: 'web', label: '웹 (브라우저)', promptLabel: '웹 브라우저' },
        { id: 'standalone', label: '독립 실행', promptLabel: '독립 실행 (단일 파일/폴더)' },
        { id: 'windows', label: 'Windows', promptLabel: 'Windows' },
        { id: 'macos', label: 'macOS (맥)', promptLabel: 'macOS' },
        { id: 'linux', label: 'Linux (리눅스)', promptLabel: 'Linux' },
        { id: 'pwa', label: 'PWA (오프라인)', promptLabel: 'PWA (오프라인 지원)' },
        { id: 'chrome-ext', label: 'Chrome 확장 (MV3)', promptLabel: 'Chrome/Edge 확장 프로그램 (MV3)' },
        { id: 'mobile', label: '모바일 (Android/iOS)', promptLabel: '모바일 (Android/iOS)' },
        { id: 'docker', label: 'Docker 컨테이너', promptLabel: 'Docker / Docker Compose' }
      ]
    },
    {
      id: 'layout',
      title: '화면 구조 · 아키텍처',
      items: [
        { id: 'spa', label: 'SPA (라우터)', promptLabel: 'SPA (클라이언트 라우팅)' },
        { id: 'sdi', label: 'SDI (단일 화면)', promptLabel: 'SDI (단일 문서 화면 전환)' },
        { id: 'tab-style', label: 'TabStyle (멀티 탭)', promptLabel: 'TabStyle (닫기 가능한 멀티 탭 · 상태 유지)' },
        { id: 'mdi', label: 'MDI (다중 창 · 분할)', promptLabel: 'MDI (다중 창·분할 작업공간)' },
        { id: 'master-detail', label: '마스터-디테일', promptLabel: '마스터-디테일 (목록+상세 2단 분할)' },
        { id: 'clean-arch', label: '계층 분리 (UI/도메인/저장소)', promptLabel: 'UI·도메인·저장소 어댑터 계층 분리' }
      ]
    },
    {
      id: 'backend',
      title: '데이터 · 백엔드',
      items: [
        { id: 'no-backend', label: '백엔드 없음', promptLabel: '백엔드 없음 (클라이언트 단독)' },
        { id: 'indexeddb', label: 'IndexedDB / localStorage', promptLabel: '브라우저 로컬 저장소 (IndexedDB/localStorage)' },
        { id: 'sqlite', label: 'SQLite (로컬 / WASM)', promptLabel: 'SQLite (로컬 파일 또는 WASM)' },
        { id: 'rdb', label: 'PostgreSQL / MySQL', promptLabel: 'PostgreSQL / MySQL' },
        { id: 'spring-boot', label: 'Spring Boot', promptLabel: 'Spring Boot 3.x (Java 17+)' },
        { id: 'fastapi', label: 'FastAPI (Python)', promptLabel: 'Python FastAPI' },
        { id: 'nodejs', label: 'Node.js (Express/Hono)', promptLabel: 'Node.js (Express/Hono)' },
        { id: 'golang', label: 'Go (net/http)', promptLabel: 'Go (net/http / go:embed)' },
        { id: 'graphql', label: 'GraphQL', promptLabel: 'GraphQL API' },
        { id: 'realtime', label: '실시간 (WebSocket/SSE)', promptLabel: '실시간 통신 (WebSocket/SSE)' }
      ]
    },
    {
      id: 'quality',
      title: '품질 · 보안 · 산출물',
      items: [
        { id: 'security', label: '보안 (CSP · XSS · SQLi 방어)', promptLabel: '엄격한 CSP, XSS 이스케이프, SQL 파라미터 바인딩' },
        { id: 'auth-cookie', label: '인증 (HttpOnly 쿠키)', promptLabel: 'HttpOnly 세션 쿠키 + CSRF 인증 (localStorage 토큰 금지)' },
        { id: 'dark-mode', label: '다크모드', promptLabel: '라이트/다크 테마 지원' },
        { id: 'i18n', label: '다국어 (i18n)', promptLabel: '한국어/영어 다국어 지원' },
        { id: 'a11y', label: '접근성 (키보드 · ARIA)', promptLabel: '웹 접근성 (키보드 내비게이션 · ARIA)' },
        { id: 'tests', label: '자동화 테스트 포함', promptLabel: '단위/E2E 자동화 테스트 포함' },
        { id: 'verify-tag', label: '불확실 항목 VERIFY 표기', promptLabel: '확실하지 않은 API/설정은 추측 금지 및 VERIFY: 표기' },
        { id: 'korean-ui', label: '한국어 UI · 문서', promptLabel: '한국어 UI 및 README 문서 작성' }
      ]
    }
  ];

  var COMMON_DEFAULTS = {
    taskType: 'build',
    subject: 'Todo 앱',
    notes: '',
    checked: ['clean-arch', 'security', 'verify-tag', 'korean-ui']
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

  function findTask(id) {
    for (var i = 0; i < TASK_TYPES.length; i++) {
      if (TASK_TYPES[i].id === id) return TASK_TYPES[i];
    }
    return TASK_TYPES[0];
  }

  function findItem(id) {
    for (var g = 0; g < COMMON_GROUPS.length; g++) {
      var items = COMMON_GROUPS[g].items;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === id) return { group: COMMON_GROUPS[g], item: items[i] };
      }
    }
    return null;
  }

  function has(checked, id) {
    return checked.indexOf(id) !== -1;
  }

  function buildCommonGuides(checked) {
    var guides = [];
    var osList = [];
    if (has(checked, 'windows')) osList.push('Windows');
    if (has(checked, 'macos')) osList.push('macOS');
    if (has(checked, 'linux')) osList.push('Linux');

    if (osList.length && has(checked, 'standalone')) {
      guides.push(osList.join('·') + ' 환경에서 별도 런타임 설치 없이 독립 실행할 수 있는 패키징 구조(예: Tauri, Go 단일 바이너리 등)와 OS별 빌드 명령을 함께 제시해 줘.');
    } else if (osList.length) {
      guides.push(osList.join('·') + ' 크로스플랫폼 실행 및 경로/인코딩 호환성을 고려해 작성해 줘.');
    }

    if (has(checked, 'tab-style')) {
      guides.push('TabStyle 멀티 탭 구조로 메뉴 클릭 시 닫기 가능한 탭으로 열고, 중복 클릭 시 기존 탭 포커스·탭 전환 시 입력 상태 유지(Keep-Alive)·미저장 탭 닫기 확인을 포함해 줘.');
    }
    if (has(checked, 'mdi')) {
      guides.push('MDI 다중 창 구조로 여러 문서 패널을 동시에 열어 좌우 분할/타일/최대화 전환이 가능하게 하고, 창별 상태 격리와 닫기 시 자원 정리를 보장해 줘.');
    }
    if (has(checked, 'docker')) {
      guides.push('멀티스테이지 `Dockerfile`과 `docker-compose.yml`(데이터 볼륨·헬스체크 포함)을 함께 작성해 줘.');
    }
    if (has(checked, 'security')) {
      guides.push('보안 기본값으로 인라인 스크립트/위험 HTML 주입 금지, 모든 외부 입력 이스케이프, SQL 파라미터 바인딩, CORS/CSP 명시를 지켜줘.');
    }
    if (has(checked, 'auth-cookie')) {
      guides.push('인증 토큰은 `localStorage`·`sessionStorage`에 저장하지 말고 `HttpOnly; SameSite=Lax` 쿠키 세션과 CSRF 방어로 구현해 줘.');
    }
    if (has(checked, 'tests')) {
      guides.push('핵심 정상·예외 시나리오를 검증하는 자동화 테스트와 실행 명령을 함께 작성해 줘.');
    }
    if (has(checked, 'verify-tag')) {
      guides.push('확실하지 않은 라이브러리 버전·API·설정은 추측하지 말고 `VERIFY:` 주석으로 명시해 줘.');
    }
    return guides;
  }

  function buildCommonGuidesEn(checked) {
    var guides = [];
    var osList = [];
    if (has(checked, 'windows')) osList.push('Windows');
    if (has(checked, 'macos')) osList.push('macOS');
    if (has(checked, 'linux')) osList.push('Linux');

    if (osList.length && has(checked, 'standalone')) {
      guides.push('Provide standalone packaging (e.g. Tauri or Go single binary) with per-OS build commands for ' + osList.join(', ') + '.');
    } else if (osList.length) {
      guides.push('Ensure cross-platform compatibility (paths, line endings, encoding) for ' + osList.join(', ') + '.');
    }
    if (has(checked, 'tab-style')) guides.push('Use a TabStyle multi-tab shell: closable tabs, focus existing tab on duplicate click, Keep-Alive form state, and dirty-tab close confirmation.');
    if (has(checked, 'mdi')) guides.push('Use an MDI workspace supporting simultaneous panes (split/tile/maximize), isolated pane state, and teardown on close.');
    if (has(checked, 'docker')) guides.push('Include a multi-stage `Dockerfile` and `docker-compose.yml` with data volumes and healthcheck.');
    if (has(checked, 'security')) guides.push('Enforce strict security defaults: no unsafe HTML injection, escape untrusted inputs, parameterized SQL, explicit CORS/CSP.');
    if (has(checked, 'auth-cookie')) guides.push('Never store auth tokens in `localStorage`/`sessionStorage`; use `HttpOnly; SameSite=Lax` session cookies with CSRF protection.');
    if (has(checked, 'tests')) guides.push('Include automated unit/E2E tests covering happy paths and failure cases along with run commands.');
    if (has(checked, 'verify-tag')) guides.push('Never guess uncertain library versions, flags, or APIs; annotate them with `VERIFY:`.');
    return guides;
  }

  function composeCommon(commonState, lang) {
    var locale = lang === 'en' ? 'en' : 'ko';
    var task = findTask(commonState.taskType);
    var notes = String(commonState.notes || '').trim();
    var checked = Array.isArray(commonState.checked) ? commonState.checked : [];
    var lines = [];

    if (locale === 'en') {
      var taskEn = (I18n && I18n.EN_COMMON_TASKS[task.id]) || task;
      var subjectEn = String(commonState.subject || '').trim() || 'Todo App';
      if (subjectEn === 'Todo 앱') subjectEn = 'Todo App';
      lines.push('Act as a **' + taskEn.role + '**. Please ' + taskEn.verb + ' **' + subjectEn + '** under the requirements below.');
      lines.push('- Task type: **' + taskEn.label + '**');

      var selectedEn = [];
      for (var ge = 0; ge < COMMON_GROUPS.length; ge++) {
        var grp = COMMON_GROUPS[ge];
        var enGrp = I18n && I18n.EN_COMMON_GROUPS[grp.id];
        var pickedEn = [];
        for (var ie = 0; ie < grp.items.length; ie++) {
          var it = grp.items[ie];
          if (has(checked, it.id)) {
            var enIt = enGrp && enGrp.items[it.id];
            pickedEn.push(enIt ? enIt.promptLabel : it.promptLabel);
            selectedEn.push(it);
          }
        }
        if (pickedEn.length) lines.push('- ' + (enGrp ? enGrp.title : grp.title) + ': ' + pickedEn.join(', '));
      }

      if (notes) {
        var noteLinesEn = notes.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
        if (noteLinesEn.length === 1) lines.push('- Extra requirements / context: ' + noteLinesEn[0]);
        else if (noteLinesEn.length > 1) {
          lines.push('- Extra requirements / context:');
          for (var ne = 0; ne < noteLinesEn.length; ne++) lines.push('  - ' + noteLinesEn[ne].replace(/^[-*•]\s*/, ''));
        }
      }

      var guidesEn = buildCommonGuidesEn(checked);
      if (guidesEn.length) {
        lines.push('- Required guidelines:');
        for (var ke = 0; ke < guidesEn.length; ke++) lines.push('  - ' + guidesEn[ke]);
      }

      lines.push('- Deliverables: ' + taskEn.defaultOutput);
      var textEn = lines.join('\n');
      return {
        text: textEn,
        task: taskEn,
        selectedItems: selectedEn,
        guideCount: guidesEn.length,
        charCount: textEn.length,
        estTokens: Math.max(1, Math.round(textEn.length / 4))
      };
    }

    var subject = String(commonState.subject || '').trim() || 'Todo 앱';

    lines.push('당신은 **' + task.role + '**입니다. 아래 조건에 맞춰 **' + subject + '**' + josaEulReul(subject) + ' ' + task.verb + '.');
    lines.push('- 작업 유형: **' + task.label + '**');

    var selectedItems = [];
    for (var g = 0; g < COMMON_GROUPS.length; g++) {
      var group = COMMON_GROUPS[g];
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

    if (notes) {
      var noteLines = notes.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      if (noteLines.length === 1) {
        lines.push('- 추가 요구사항 / 컨텍스트: ' + noteLines[0]);
      } else if (noteLines.length > 1) {
        lines.push('- 추가 요구사항 / 컨텍스트:');
        for (var n = 0; n < noteLines.length; n++) {
          lines.push('  - ' + noteLines[n].replace(/^[-*•]\s*/, ''));
        }
      }
    }

    var guides = buildCommonGuides(checked);
    if (guides.length) {
      lines.push('- 필수 가이드라인:');
      for (var k = 0; k < guides.length; k++) {
        lines.push('  - ' + guides[k]);
      }
    }

    lines.push('- 산출물: ' + task.defaultOutput);

    var text = lines.join('\n');
    return {
      text: text,
      task: task,
      selectedItems: selectedItems,
      guideCount: guides.length,
      charCount: text.length,
      estTokens: Math.max(1, Math.round(text.length / 2.4))
    };
  }

  return {
    TASK_TYPES: TASK_TYPES,
    QUICK_SUBJECTS: QUICK_SUBJECTS,
    COMMON_GROUPS: COMMON_GROUPS,
    COMMON_DEFAULTS: COMMON_DEFAULTS,
    findTask: findTask,
    findItem: findItem,
    composeCommon: composeCommon
  };
});
