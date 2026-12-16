(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VFuncPromptI18n = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var UI = {
    ko: {
      pageTitle: '바니 프롬프트 빌더 — vfunc-ui (layer2)',
      gnbMenu: '메뉴',
      gnbDocs: '문서',
      gnbFamily: '바니 패밀리',
      gnbBuilder: '프롬프트 빌더',
      gnbGallery: '바니 갤러리',
      eyebrow: 'vfunc {version} · layer2 (vfunc-ui)',
      h1: '바니 프롬프트 빌더',
      lead: '만들 앱과 아키텍처를 체크하면 vfunc 규칙이 반영된 AI 프롬프트를 바로 조립해 줍니다.',
      themeAuto: '테마: 자동',
      themeLight: '테마: 라이트',
      themeDark: '테마: 다크',
      shareLink: '링크 공유',
      reset: '초기화',
      helpBtn: '사용법',
      tabSimple: '간단 버전',
      tabSimpleBadge: 'layer2 체크',
      tabDetailed: '상세 버전',
      tabDetailedBadge: '27종 프리셋',
      tabCommon: '공용 기능',
      tabCommonBadge: '범용 프롬프트',
      tabGuide: '사용법',
      tabGuideBadge: '매뉴얼',
      simpleSetupTitle: '앱 이름과 원하는 아키텍처를 체크하세요',
      simpleSetupDesc: 'vfunc layer2 (vfunc-ui) 기준으로 체크할 때마다 아래 프롬프트가 실시간으로 갱신됩니다.',
      simpleLayerBadge: 'vfunc layer2 (vfunc-ui) 사용',
      simpleAppLabel: '만들 앱 이름',
      simpleAppPlaceholder: '예: Todo 앱, 메모장, 가계부, 북마크 관리자',
      examplePrefix: '예시:',
      simpleOutputTitle: '생성된 프롬프트',
      simpleOutputDesc: '그대로 복사해서 ChatGPT · Claude · Gemini · OpenCode 등에 붙여넣으세요.',
      includeDocsLabel: '공식 문서 URL 포함 (llms.ko.txt · components.md)',
      copyPrompt: '프롬프트 복사',
      downloadMd: '.md 다운로드',
      clearChecks: '체크 비우기',
      selectedCount: '선택 {n}개',
      presetPickTitle: '1. 아키텍처 프리셋 고르기',
      presetPickDesc: '카테고리나 검색으로 27종 프리셋 중 하나를 고르세요.',
      catLabel: '카테고리',
      searchLabel: '프리셋 검색',
      searchPlaceholder: '예: sqlite, spring, htmx, tauri, tabstyle',
      emptyPresetTitle: '일치하는 프리셋이 없습니다',
      emptyPresetDesc: '검색어를 지우거나 전체 카테고리로 돌아가 보세요.',
      emptyPresetReset: '검색 초기화',
      domainCardTitle: '2. 만들 앱 이름과 범위',
      domainModeLabel: '도메인 범위',
      customAppLabel: '앱 이름',
      customAppPlaceholder: '예: 개인 가계부, 북마크 관리자, 사내 재고 관리',
      customAppHint: '비워 두면 기본 이름이 들어갑니다.',
      customFeaturesLabel: '핵심 기능 (한 줄에 하나씩)',
      customFeaturesPlaceholder: '예:\n수입/지출 등록 및 분류\n월별 합계 요약\nCSV 내보내기',
      advancedToggleTitle: '3. 세부 6축 · 보안 옵션 조정',
      advancedHint: '필요할 때만 펼쳐서 레이어·플랫폼·저장소·백엔드·화면 구조·옵션을 바꿀 수 있습니다.',
      layerLabel: '레이어',
      platformLabel: '실행 플랫폼',
      storageLabel: '데이터 저장소',
      backendLabel: '백엔드 · 통신',
      layoutLabel: '화면 구조 · UI 셸',
      optionsTitle: '추가 운영 · 보안 옵션',
      autoFixPrefix: '자동 보정: ',
      detailedOutputTitle: '생성된 프롬프트',
      customComboLabel: '사용자 정의 조합',
      presetBadgePrefix: '프리셋 ',
      customBadgeLabel: '커스텀 조합',
      guardrailBadge: '가드레일 {n}개',
      outputModeLabel: '출력 보기',
      tabQuick: 'Quick',
      tabStructured: 'Structured',
      tabRules: 'CSP · 규칙',
      rulesSummaryTitle: '현재 조합 요약',
      rulesLayer: '대상 레이어',
      rulesDomain: '앱 도메인',
      rulesPlatform: '실행 플랫폼',
      rulesStorage: '데이터 저장소',
      rulesBackend: '백엔드 · 통신',
      rulesLayout: '화면 구조 · UI 셸',
      rulesStatus: '호환성 상태',
      statusConflict: '충돌 있음',
      statusOk: '정상',
      cspHeaderLabel: '자동 계산된 권장 CSP 정책',
      extraTitle: '체크포인트 & 이어서 보낼 프롬프트',
      pitfallsTitle: '아키텍처 함정 & vfunc 체크포인트 ({n})',
      followupsTitle: '이어서 보낼 Follow-up 프롬프트 ({n})',
      copyBtn: '복사',
      commonSetupTitle: '일반 개발 · 공용 프롬프트 빌더',
      commonSetupDesc: 'vfunc 외 일반 프로젝트에서도 작업 유형·스택·플랫폼·품질 조건을 체크해 프롬프트를 바로 생성합니다.',
      commonBadge: '프레임워크 자유 · 공용',
      commonTaskTitle: '작업 유형',
      commonSubjectLabel: '대상 앱 · 기능 이름',
      commonSubjectPlaceholder: '예: Todo 앱, 사내 재고 관리, 결제 API 리팩터링',
      commonNotesLabel: '추가 요구사항 · 제약 메모 (선택)',
      commonNotesPlaceholder: '예: 기존 DB 스키마는 변경하지 말고 서비스 계층만 분리해 줘',
      commonOutputTitle: '생성된 공용 프롬프트',
      commonOutputDesc: '체크한 조건과 작업 유형에 맞춰 실시간으로 프롬프트가 갱신됩니다.',
      commonRolePrefix: '역할: ',
      footerText: '이 페이지는 vfunc {version}, vfunc-ui로 빌드 없이 만들었습니다.',
      familyLink: '바니 패밀리의 한 식구입니다.',
      toastCopiedPrompt: '프롬프트가 클립보드에 복사되었습니다.',
      toastCopiedLink: '현재 조합의 공유 링크가 복사되었습니다.',
      toastCopiedFollowup: 'Follow-up 프롬프트가 복사되었습니다.',
      toastCopyFail: '복사에 실패했습니다. 미리보기에서 직접 복사해 주세요.',
      toastDownloaded: '{file} 파일을 다운로드했습니다.',
      toastAutoFix: '자동 보정 적용: {label}',
      toastRecipeApplied: '추천 레시피를 적용했습니다: {title}',
      confirmResetTitle: '빌더 설정을 초기화할까요?',
      confirmResetSimple: '입력한 앱 이름과 체크한 아키텍처 항목이 기본(Todo 앱) 상태로 되돌아갑니다.',
      confirmResetCommon: '공용 탭의 작업 유형, 대상 이름, 메모 및 체크 항목이 기본값으로 되돌아갑니다.',
      confirmResetDetailed: '선택한 프리셋, 6축 설정 및 옵션이 기본(A1) 상태로 되돌아갑니다.',
      toastResetDone: '설정이 초기화되었습니다.',
      guideHeroTitle: 'vfunc 프롬프트 빌더 사용법',
      guideHeroLead: '복잡한 문서를 외우지 않아도 원하는 조건을 고르기만 하면 vfunc 규칙이 반영된 AI 프롬프트를 얻을 수 있습니다.',
      guidePickTitle: '1. 어느 탭을 쓰면 되나요?',
      guideFlowTitle: '2. 3단계 사용 흐름',
      guideRecipesTitle: '3. 자주 쓰는 조합 레시피 (클릭하면 바로 적용)',
      guideCheckTitle: '4. AI에게 코드를 받은 뒤 확인할 4가지',
      guideApplyRecipe: '이 조합 바로 열기',
      guideAiDocLink: '공식 AI 작업 가이드 열기',
      guideCards: [
        {
          tab: 'simple',
          title: '간단 버전',
          badge: '추천 · 5초 완성',
          desc: 'vfunc layer2 기준으로 만들 앱 이름과 원하는 환경(SQLite, 독립 실행, Windows/macOS/Linux, SPA, TabStyle 등)만 체크하면 바로 프롬프트가 나옵니다.',
          openLabel: '간단 버전 열기'
        },
        {
          tab: 'detailed',
          title: '상세 버전',
          badge: '27종 프리셋 · 정밀 제어',
          desc: '폴더 구조, API 계약, 권장 CSP 메타 태그, 검증 체크리스트까지 포함된 정밀 프롬프트(Structured)와 호환성 자동 보정이 필요할 때 사용합니다.',
          openLabel: '상세 버전 열기'
        },
        {
          tab: 'common',
          title: '공용 기능',
          badge: 'vfunc 외 일반 프로젝트',
          desc: 'React, Spring Boot, Python 등 일반 프로젝트의 신규 개발, 기능 추가, 리팩터링, 버그 수정, 테스트, 코드 리뷰 프롬프트를 빠르게 만듭니다.',
          openLabel: '공용 기능 열기'
        }
      ],
      guideSteps: [
        { num: '1단계', title: '조건 고르기', desc: '간단 버전에서 체크박스를 고르거나, 상세 버전에서 27종 프리셋 중 하나를 선택합니다.' },
        { num: '2단계', title: '프롬프트 복사', desc: '우측 또는 하단에 실시간으로 만들어진 프롬프트를 복사하거나 .md 파일로 저장합니다.' },
        { num: '3단계', title: 'AI에 붙여넣고 검증', desc: 'ChatGPT, Claude, Gemini, OpenCode 등에 붙여넣어 코드를 받은 뒤 브라우저 콘솔과 VERIFY 주석을 확인합니다.' }
      ],
      guideRecipes: [
        {
          id: 'recipe-desktop-sqlite',
          title: 'Todo 앱 + 독립 실행(Win/Mac/Linux) + 로컬 SQLite',
          desc: '간단 버전에서 데스크톱 3개 OS와 로컬 SQLite를 체크해 바로 시작합니다.',
          targetTab: 'simple',
          apply: { mode: 'simple', appName: 'Todo 앱', checked: ['standalone', 'windows', 'macos', 'linux', 'sqlite-local'] }
        },
        {
          id: 'recipe-spring-structured',
          title: 'Spring Boot 3 REST API + Todo 앱 (정밀판)',
          desc: '상세 버전의 B1 프리셋과 Structured 출력으로 API 계약·CORS·CSP까지 한 번에 뽑습니다.',
          targetTab: 'detailed',
          apply: { mode: 'detailed', presetId: 'B1', outputTab: 'structured' }
        },
        {
          id: 'recipe-tabstyle-erp',
          title: 'TabStyle 멀티 탭 ERP 워크스페이스',
          desc: '상세 버전의 I2 프리셋으로 닫기 가능한 멀티 탭과 입력 상태 유지(Keep-Alive) 구조를 생성합니다.',
          targetTab: 'detailed',
          apply: { mode: 'detailed', presetId: 'I2', outputTab: 'structured' }
        },
        {
          id: 'recipe-common-review',
          title: '일반 프로젝트 코드 리뷰 · 보안 점검',
          desc: '공용 기능 탭에서 코드 리뷰 작업과 보안·테스트 체크 조건을 적용합니다.',
          targetTab: 'common',
          apply: { mode: 'common', taskType: 'review', subject: '인증 · 권한 모듈', checked: ['security', 'auth-cookie', 'tests', 'verify-tag', 'korean-ui'] }
        }
      ],
      guideChecklist: [
        '코드 안에 VERIFY: 주석이 있는지 검색해 버전·설정·외부 API 동작을 직접 확인합니다.',
        '브라우저 개발자 도구 콘솔에서 오류, 경고, 실패한 요청, CSP 위반이 0건인지 확인합니다.',
        '입력칸에 <img src=x onerror=alert(1)> 같은 문자열을 넣어 스크립트가 실행되지 않는지 확인합니다.',
        '인증이 있는 앱이라면 localStorage나 sessionStorage에 토큰이나 비밀번호가 저장되지 않았는지 확인합니다.'
      ],
      totalPresetsBadge: '전체 {total}종',
      filteredPresetsBadge: '{shown} / {total}종'
    },
    en: {
      pageTitle: 'Vani Prompt Builder — vfunc-ui (layer 2)',
      gnbMenu: 'Menu',
      gnbDocs: 'Docs',
      gnbFamily: 'Vani family',
      gnbBuilder: 'Prompt Builder',
      gnbGallery: 'vani Gallery',
      eyebrow: 'vfunc {version} · layer 2 (vfunc-ui)',
      h1: 'Vani Prompt Builder',
      lead: 'Check your app and architecture to assemble a ready-to-use AI prompt with vfunc rules built in.',
      themeAuto: 'Theme: Auto',
      themeLight: 'Theme: Light',
      themeDark: 'Theme: Dark',
      shareLink: 'Share link',
      reset: 'Reset',
      helpBtn: 'Guide',
      tabSimple: 'Simple',
      tabSimpleBadge: 'layer 2 checks',
      tabDetailed: 'Detailed',
      tabDetailedBadge: '27 presets',
      tabCommon: 'General',
      tabCommonBadge: 'Any stack',
      tabGuide: 'Guide',
      tabGuideBadge: 'Manual',
      simpleSetupTitle: 'Enter your app name and check your architecture',
      simpleSetupDesc: 'Targets vfunc layer 2 (vfunc-ui). Every checkbox updates the prompt below in real time.',
      simpleLayerBadge: 'Uses vfunc layer 2 (vfunc-ui)',
      simpleAppLabel: 'App name',
      simpleAppPlaceholder: 'e.g. Todo App, Notes, Budget Tracker, Bookmark Manager',
      examplePrefix: 'Examples:',
      simpleOutputTitle: 'Generated prompt',
      simpleOutputDesc: 'Copy and paste directly into ChatGPT, Claude, Gemini, or OpenCode.',
      includeDocsLabel: 'Include official docs URLs (llms.txt · components.md)',
      copyPrompt: 'Copy prompt',
      downloadMd: 'Download .md',
      clearChecks: 'Clear checks',
      selectedCount: '{n} selected',
      presetPickTitle: '1. Choose an architecture preset',
      presetPickDesc: 'Pick from 27 presets by category or keyword search.',
      catLabel: 'Category',
      searchLabel: 'Search presets',
      searchPlaceholder: 'e.g. sqlite, spring, htmx, tauri, tabstyle',
      emptyPresetTitle: 'No matching presets',
      emptyPresetDesc: 'Clear your search keyword or switch back to all categories.',
      emptyPresetReset: 'Reset filter',
      domainCardTitle: '2. App name and scope',
      domainModeLabel: 'Domain scope',
      customAppLabel: 'App name',
      customAppPlaceholder: 'e.g. Budget Tracker, Bookmark Manager, Inventory Admin',
      customAppHint: 'Leave blank to use the default app name.',
      customFeaturesLabel: 'Core features (one per line)',
      customFeaturesPlaceholder: 'e.g.\nAdd and categorize expenses\nMonthly summary card\nExport CSV',
      advancedToggleTitle: '3. Fine-tune 6 axes and security options',
      advancedHint: 'Expand only when you want to customize layer, platform, storage, backend, UI shell, or options.',
      layerLabel: 'Layer',
      platformLabel: 'Platform',
      storageLabel: 'Storage',
      backendLabel: 'Backend / API',
      layoutLabel: 'UI Shell / Layout',
      optionsTitle: 'Extra operational and security options',
      autoFixPrefix: 'Auto-fix: ',
      detailedOutputTitle: 'Generated prompt',
      customComboLabel: 'Custom combination',
      presetBadgePrefix: 'Preset ',
      customBadgeLabel: 'Custom',
      guardrailBadge: '{n} guardrails',
      outputModeLabel: 'View',
      tabQuick: 'Quick',
      tabStructured: 'Structured',
      tabRules: 'CSP & Rules',
      rulesSummaryTitle: 'Current selection summary',
      rulesLayer: 'Target layer',
      rulesDomain: 'App domain',
      rulesPlatform: 'Platform',
      rulesStorage: 'Storage',
      rulesBackend: 'Backend / API',
      rulesLayout: 'UI Shell / Layout',
      rulesStatus: 'Compatibility',
      statusConflict: 'Conflict',
      statusOk: 'Ready',
      cspHeaderLabel: 'Computed recommended CSP',
      extraTitle: 'Checkpoints and follow-up prompts',
      pitfallsTitle: 'Architecture pitfalls & vfunc checkpoints ({n})',
      followupsTitle: 'Follow-up prompts ({n})',
      copyBtn: 'Copy',
      commonSetupTitle: 'General Development Prompt Builder',
      commonSetupDesc: 'Build structured prompts for non-vfunc projects too by choosing a task type, stack, platform, and quality rules.',
      commonBadge: 'Framework-agnostic',
      commonTaskTitle: 'Task type',
      commonSubjectLabel: 'Target app or feature',
      commonSubjectPlaceholder: 'e.g. Todo App, Inventory Admin, Payment API refactor',
      commonNotesLabel: 'Extra requirements or constraints (optional)',
      commonNotesPlaceholder: 'e.g. Keep the existing DB schema untouched and extract the service layer only',
      commonOutputTitle: 'Generated general prompt',
      commonOutputDesc: 'Updates immediately based on your task type and checked requirements.',
      commonRolePrefix: 'Role: ',
      footerText: 'This page is built with vfunc {version} and vfunc-ui, with no build step.',
      familyLink: 'A member of the vani family.',
      toastCopiedPrompt: 'Prompt copied to clipboard.',
      toastCopiedLink: 'Shareable link copied to clipboard.',
      toastCopiedFollowup: 'Follow-up prompt copied.',
      toastCopyFail: 'Copy failed. Please copy directly from the preview box.',
      toastDownloaded: 'Downloaded {file}.',
      toastAutoFix: 'Applied auto-fix: {label}',
      toastRecipeApplied: 'Loaded recipe: {title}',
      confirmResetTitle: 'Reset builder settings?',
      confirmResetSimple: 'Your app name and checked items will return to the default Todo App state.',
      confirmResetCommon: 'Task type, target name, notes, and checks will return to defaults.',
      confirmResetDetailed: 'Selected preset, 6-axis settings, and options will reset to A1.',
      toastResetDone: 'Settings have been reset.',
      guideHeroTitle: 'How to use vfunc Prompt Builder',
      guideHeroLead: 'You do not need to memorize docs or security rules. Pick what you want and copy a ready-to-run AI prompt.',
      guidePickTitle: '1. Which tab should I use?',
      guideFlowTitle: '2. Three-step workflow',
      guideRecipesTitle: '3. Popular recipes (click to load immediately)',
      guideCheckTitle: '4. Four checks after AI writes your code',
      guideApplyRecipe: 'Load this recipe',
      guideAiDocLink: 'Open official Working with AI guide',
      guideCards: [
        {
          tab: 'simple',
          title: 'Simple',
          badge: 'Recommended · 5 sec',
          desc: 'Targets vfunc layer 2. Enter an app name and check environments (SQLite, standalone, Windows/macOS/Linux, SPA, TabStyle) to get a prompt immediately.',
          openLabel: 'Open Simple'
        },
        {
          tab: 'detailed',
          title: 'Detailed',
          badge: '27 presets · Full spec',
          desc: 'Use when you want folder structures, API contracts, exact CSP meta tags, verification checklists, and automatic compatibility checks.',
          openLabel: 'Open Detailed'
        },
        {
          tab: 'common',
          title: 'General',
          badge: 'Any framework',
          desc: 'Build prompts for React, Spring Boot, Python, or any project: new apps, features, refactoring, bug fixes, tests, code reviews, and architecture design.',
          openLabel: 'Open General'
        }
      ],
      guideSteps: [
        { num: 'Step 1', title: 'Pick options', desc: 'Check items in Simple mode, or pick one of the 27 presets in Detailed mode.' },
        { num: 'Step 2', title: 'Copy the prompt', desc: 'Copy the live generated prompt or download it as a Markdown (.md) file.' },
        { num: 'Step 3', title: 'Paste and verify', desc: 'Paste into ChatGPT, Claude, Gemini, or OpenCode, then check browser console errors and VERIFY comments.' }
      ],
      guideRecipes: [
        {
          id: 'recipe-desktop-sqlite',
          title: 'Todo App + Standalone (Win/Mac/Linux) + Local SQLite',
          desc: 'Loads Simple mode with desktop OS targets and local SQLite pre-checked.',
          targetTab: 'simple',
          apply: { mode: 'simple', appName: 'Todo App', checked: ['standalone', 'windows', 'macos', 'linux', 'sqlite-local'] }
        },
        {
          id: 'recipe-spring-structured',
          title: 'Spring Boot 3 REST API + Todo App (Structured)',
          desc: 'Loads Detailed preset B1 in Structured mode with REST contracts, CORS, and CSP.',
          targetTab: 'detailed',
          apply: { mode: 'detailed', presetId: 'B1', outputTab: 'structured' }
        },
        {
          id: 'recipe-tabstyle-erp',
          title: 'TabStyle Multi-Tab ERP Workspace',
          desc: 'Loads Detailed preset I2 for closable multi-tabs with Keep-Alive form state.',
          targetTab: 'detailed',
          apply: { mode: 'detailed', presetId: 'I2', outputTab: 'structured' }
        },
        {
          id: 'recipe-common-review',
          title: 'General Code Review & Security Audit',
          desc: 'Loads General mode with Code Review task plus security, auth, and test checks.',
          targetTab: 'common',
          apply: { mode: 'common', taskType: 'review', subject: 'Auth & Permissions Module', checked: ['security', 'auth-cookie', 'tests', 'verify-tag'] }
        }
      ],
      guideChecklist: [
        'Search generated files for VERIFY: comments and confirm package versions, flags, or external API details.',
        'Check browser DevTools for 0 console errors, 0 warnings, 0 failed requests, and 0 CSP violations.',
        'Enter <img src=x onerror=alert(1)> into inputs and confirm it renders as plain text without executing.',
        'For authenticated apps, verify no auth tokens or passwords are stored in localStorage or sessionStorage.'
      ],
      totalPresetsBadge: '{total} presets',
      filteredPresetsBadge: '{shown} / {total}'
    }
  };

  var EN_DOCS = {
    layer1: [
      { label: 'vfunc Core Guide (llms.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms.txt' }
    ],
    layer2: [
      { label: 'vfunc Core Guide (llms.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms.txt' },
      { label: 'layer 2 Component Catalog (components.md)', url: 'https://vidkid-indy.github.io/vfunc/ai/en/components.md' }
    ],
    layer3: [
      { label: 'vfunc Core Guide (llms.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms.txt' },
      { label: 'layer 2 Component Catalog (components.md)', url: 'https://vidkid-indy.github.io/vfunc/ai/en/components.md' },
      { label: 'layer 3 Class Guide (llms-class.txt)', url: 'https://vidkid-indy.github.io/vfunc/llms-class.txt' },
      { label: 'layer 3 Class Catalog (classes.md)', url: 'https://vidkid-indy.github.io/vfunc/ai/en/classes.md' }
    ]
  };

  var EN_CATEGORIES = {
    all: 'All categories (27)',
    A: 'A. Browser-Only (5)',
    B: 'B. Backend REST API (4)',
    C: 'C. SSR & Hybrid (3)',
    D: 'D. BaaS & Serverless (3)',
    E: 'E. Realtime & Sync (2)',
    F: 'F. Desktop, Mobile & Ext (4)',
    G: 'G. Packaging & Legacy (2)',
    H: 'H. Production Security (1)',
    I: 'I. UI Shell & Layout (3)'
  };

  var EN_LAYERS = {
    layer1: { label: 'layer 1 (Core engine)', shortLabel: 'layer 1', desc: 'Pure vfunc core engine (vfunc.js) with zero UI dependency' },
    layer2: { label: 'layer 2 (vfunc-ui)', shortLabel: 'layer 2 (Recommended)', desc: '54 classless UI components (vs*/vf*) on top of vfunc' },
    layer3: { label: 'layer 3 (vfunc-class)', shortLabel: 'layer 3', desc: '96 PascalCase classes (VApplication, VSearchBodyForm, etc.)' }
  };

  var EN_DOMAINS = {
    'todo-lite': {
      label: 'Todo Lite',
      appName: 'Todo App',
      features: [
        'Add tasks (empty validation and Enter submit)',
        'Toggle completion and delete individual items',
        'Status filter (All / Active / Completed) with remaining count',
        'Empty state message when no items match'
      ]
    },
    'todo-standard': {
      label: 'Todo Standard',
      appName: 'Todo App',
      features: [
        'Create, edit (inline or vfModal), toggle completion, and delete tasks',
        'Priority levels (High / Medium / Low) and due date badges',
        'Keyword search, status and priority filters, and remaining count summary',
        'vfConfirm dialog for delete/clear actions and vfToast feedback on save/error'
      ]
    },
    custom: {
      label: 'Custom App',
      appName: 'Custom Web App',
      features: [
        'Core item listing, creation, editing, and deletion (CRUD)',
        'Keyword search, status filtering, and empty state',
        'Form validation feedback and vfConfirm / vfToast notifications'
      ]
    }
  };

  var EN_PLATFORMS = {
    'static-web': { label: 'Static Web (HTTP)', short: 'Static HTTP Web', desc: 'Zero-build static serving via python -m http.server, GitHub Pages, or Nginx' },
    'standalone-file': { label: 'Standalone Folder (file://)', short: 'Standalone file://', desc: 'Double-click index.html locally with zero server or install' },
    pwa: { label: 'PWA (Installable Offline)', short: 'Offline PWA', desc: 'Web App Manifest + Service Worker cache for installable offline use' },
    tauri: { label: 'Tauri v2 Desktop App', short: 'Tauri Desktop', desc: 'Rust backend + lightweight WebView connected directly to zero-build static UI' },
    electron: { label: 'Electron Desktop App', short: 'Electron Desktop', desc: 'Main + Preload (contextBridge) + sandboxed Renderer architecture' },
    'chrome-mv3': { label: 'Chrome / Edge Extension (MV3)', short: 'Chrome MV3 Ext', desc: 'Side Panel or Popup extension aligned with strict MV3 CSP' },
    capacitor: { label: 'Capacitor Hybrid Mobile', short: 'Capacitor Mobile', desc: 'Android / iOS WebView packaging with touch and safe-area support' },
    'airgapped-ie': { label: 'Air-gapped / Legacy IE11', short: 'Air-gapped IE11 (ES5)', desc: 'Zero external CDN, pure ES5 on vfunc-all.legacy.min.js for intranet' },
    'embed-widget': { label: 'Embeddable Widget', short: 'Embed Widget', desc: 'Isolated mount(el, opts) / destroy() widget for existing host pages' }
  };

  var EN_STORAGES = {
    memory: { label: 'In-memory (sample data)', short: 'Memory', desc: 'Browser memory array with 3 initial sample records' },
    'web-storage': { label: 'localStorage + JSON export', short: 'localStorage', desc: 'Persistent across reloads with versioned keys and JSON backup/restore' },
    indexeddb: { label: 'IndexedDB (async offline)', short: 'IndexedDB', desc: 'Asynchronous structured local storage with schema versioning' },
    'sqlite-wasm': { label: 'SQLite WASM + OPFS', short: 'SQLite WASM', desc: 'In-browser RDBMS inside a Web Worker with OPFS persistence and .sqlite3 export' },
    'local-file': { label: 'Local File (FS API / Native DB)', short: 'Local File/DB', desc: 'File System Access API (.json) or native desktop SQLite file' },
    'chrome-storage': { label: 'chrome.storage.local', short: 'chrome.storage', desc: 'Extension storage with onChanged synchronization' },
    'server-db': { label: 'Server Database (H2 / SQLite / Postgres)', short: 'Server DB', desc: 'Server-side persistent database accessed through backend API' }
  };

  var EN_BACKENDS = {
    none: { label: 'None (Client-only)', short: 'No backend', desc: 'Runs purely in the browser or local shell without a server' },
    'spring-rest': { label: 'Spring Boot 3.x REST API', short: 'Spring Boot REST', desc: 'Java 17+, Spring Web, Data JPA, Validation, H2/PostgreSQL' },
    'spring-thymeleaf': { label: 'Spring Boot + Thymeleaf SSR', short: 'Spring Thymeleaf', desc: 'Server-rendered HTML enhanced progressively with vf.attach' },
    'htmx-hybrid': { label: 'HTMX + vfunc layer 2 Hybrid', short: 'HTMX + vfunc', desc: 'HTMX HTML swaps paired with vfunc modals, confirms, and toasts' },
    'php-laravel': { label: 'PHP / Laravel (Blade, no-build)', short: 'PHP/Laravel Blade', desc: 'Drop-in vfunc layer 2 scripts without Vite or Node build steps' },
    fastapi: { label: 'Python FastAPI REST API', short: 'FastAPI REST', desc: 'FastAPI, Pydantic v2, SQLite/SQLAlchemy, OpenAPI docs' },
    'node-hono': { label: 'Node.js (Hono / Express) + SQLite', short: 'Node.js REST', desc: 'Same-origin static serving + lightweight REST API + SQLite' },
    'go-embed': { label: 'Go Single Binary (go:embed + SQLite)', short: 'Go go:embed EXE', desc: 'Embeds zero-build vfunc static files directly into one executable' },
    supabase: { label: 'Supabase (PostgREST + Realtime)', short: 'Supabase BaaS', desc: 'PostgreSQL REST + RLS + realtime subscriptions with zero server code' },
    pocketbase: { label: 'PocketBase Single Binary BaaS', short: 'PocketBase BaaS', desc: 'Serve vfunc from pb_public with automatic REST and SSE realtime' },
    'cloudflare-d1': { label: 'Cloudflare Pages + Workers + D1', short: 'Cloudflare D1', desc: 'Static edge frontend + Pages Functions API + SQLite D1' },
    'websocket-sse': { label: 'WebSocket / SSE Realtime Server', short: 'WebSocket/SSE', desc: 'Multi-client live broadcast with exponential backoff reconnect' },
    'local-first-sync': { label: 'Local-First Sync (Outbox + BroadcastChannel)', short: 'Local-First Sync', desc: 'Write to IndexedDB first, flush outbox when online, sync tabs via BroadcastChannel' },
    'bff-auth': { label: 'Authenticated BFF (HttpOnly Cookie + CSRF)', short: 'HttpOnly BFF Auth', desc: 'Session cookie authentication with CSRF protection and per-user isolation' }
  };

  var EN_LAYOUTS = {
    single: { label: 'Single View (Default)', short: 'Single View', desc: 'Direct single-screen CRUD without router or multi-window shell' },
    spa: { label: 'SPA (vf.router Multi-Page)', short: 'SPA Router', desc: 'Hash/history routing via vf.router with data-link, 404, focus and title management' },
    sdi: { label: 'SDI (Single Document Interface)', short: 'SDI Shell', desc: 'Menu switches one active workspace view at a time with full onDestroy cleanup' },
    'tab-style': { label: 'TabStyle (Multi-Tab ERP/Admin)', short: 'TabStyle Tabs', desc: 'Sidebar opens closable tabs with Keep-Alive input state and duplicate tab focus' },
    mdi: { label: 'MDI (Multi-Window / Split Workspace)', short: 'MDI Workspace', desc: 'Open multiple isolated document panes side by side (tile, split, maximize)' },
    'master-detail': { label: 'Master-Detail (2-Pane Split)', short: 'Master-Detail', desc: 'Searchable list on the left synced with detail/editor panel on the right' }
  };

  var EN_OPTIONS = {
    includeDocs: { label: 'Include official docs URLs', hint: 'Attach layer-specific llms.txt and components.md links at the top.' },
    offlineVendor: { label: 'No external CDN (local vendor/ only)', hint: 'Reference local vendor/ copies only so the app works offline.' },
    authHttpOnly: { label: 'Include auth (HttpOnly Cookie BFF)', hint: 'Forbid localStorage tokens; enforce HttpOnly session cookie and CSRF.' },
    darkTheme: { label: 'Light / Dark theme toggle', hint: 'Wire data-theme and OS prefers-color-scheme via vfunc.tokens.css.' },
    i18n: { label: 'Korean / English i18n (vf.i18n)', hint: 'Add runtime locale switching with vf.i18n and locale files.' },
    playwrightCheck: { label: 'Include Playwright checks (checks.mjs)', hint: 'Generate automated E2E, console 0, and CSP verification script.' }
  };

  var EN_PRESETS = {
    A1: { title: 'Static Web Baseline (In-Memory)', subtitle: 'Zero-build baseline · no backend', summary: 'Simplest vfunc layer 2 app served over static HTTP with UI and in-memory repo.js separated.' },
    A2: { title: 'Browser Persistent (IndexedDB)', subtitle: 'Survives reload · async offline storage', summary: 'Persists items in IndexedDB with schema versioning and validated JSON backup/restore.' },
    A3: { title: 'Local SQLite WASM + OPFS', subtitle: 'In-browser RDBMS · Web Worker · SQL', summary: 'Runs SQLite WASM inside a Web Worker with OPFS persistence, COOP/COEP dev server, and .sqlite3 export.' },
    A4: { title: 'Standalone Folder (file://)', subtitle: 'Zero server · double-click index.html', summary: 'Opens directly via file:// using classic IIFE scripts, local vendor/, and JSON File System Access fallback.' },
    A5: { title: 'Installable Offline PWA', subtitle: 'Service Worker + Manifest + IndexedDB', summary: 'Installable desktop/mobile PWA with versioned offline precache and online/offline status badge.' },
    B1: { title: 'Spring Boot 3.x REST API', subtitle: 'Java 17+ JPA backend + Zero-build vfunc', summary: 'Decoupled Spring Boot REST API with CORS, 4-state UI, and Bean Validation errors mapped to field error props.' },
    B2: { title: 'Python FastAPI REST API', subtitle: 'FastAPI + Pydantic v2 + SQLite + OpenAPI', summary: 'FastAPI backend with Pydantic 422 validation errors normalized cleanly into vfunc input error props.' },
    B3: { title: 'Node.js (Hono / Express) + SQLite', subtitle: 'Same-origin JS stack · no CORS needed', summary: 'Lightweight Node server serving both REST API and static vfunc files from the same origin.' },
    B4: { title: 'Go Single Binary (go:embed)', subtitle: 'One executable: UI + API + SQLite', summary: 'Embeds zero-build vfunc static files directly into one Go executable with embedded SQLite and no CORS.' },
    C1: { title: 'Spring Boot + Thymeleaf Hybrid', subtitle: 'Keep server HTML + vf.attach islands', summary: 'Progressively enhances server-rendered Thymeleaf pages with vfunc modals, confirms, and toasts.' },
    C2: { title: 'HTMX + vfunc layer 2 Hybrid', subtitle: 'HTMX HTML swaps + vfunc rich widgets', summary: 'Combines HTMX server swaps with vfunc confirm/toast/modals and safe beforeSwap/afterSwap cleanup.' },
    C3: { title: 'PHP / Laravel (Blade, no-build)', subtitle: 'Zero Vite/Node · drop-in script tags', summary: 'Adds vfunc layer 2 components and CSRF-protected AJAX to PHP/Laravel apps without a frontend build step.' },
    D1: { title: 'Supabase (PostgREST + Realtime)', subtitle: 'Zero backend code · RLS + live sync', summary: 'Connects vfunc layer 2 to Supabase PostgreSQL REST and Realtime with RLS schema and onDestroy cleanup.' },
    D2: { title: 'PocketBase Single Binary BaaS', subtitle: 'Drop into pb_public · zero backend code', summary: 'Serves static vfunc from pb_public with same-origin REST and SSE realtime sync.' },
    D3: { title: 'Cloudflare Pages + Workers + D1', subtitle: 'Edge static UI + Functions + SQLite D1', summary: 'Deploys zero-build vfunc on Cloudflare Pages backed by Pages Functions and SQLite D1.' },
    E1: { title: 'WebSocket / SSE Realtime Collab', subtitle: 'Multi-client live sync · backoff reconnect', summary: 'Broadcasts updates across clients in real time with connection badges and clean onDestroy teardown.' },
    E2: { title: 'Local-First + Offline Sync Queue', subtitle: 'IndexedDB first · Outbox · BroadcastChannel', summary: 'Writes locally first at 0ms, syncs outbox when back online, and syncs open tabs via BroadcastChannel.' },
    F1: { title: 'Tauri v2 Desktop Standalone', subtitle: 'Rust IPC backend + lightweight WebView', summary: 'Points Tauri frontendDist straight at zero-build static vfunc files with browser preview fallback.' },
    F2: { title: 'Electron Desktop App', subtitle: 'Main + contextBridge Preload + sandbox', summary: 'Follows strict Electron security defaults (contextIsolation, sandbox) with typed Preload IPC.' },
    F3: { title: 'Chrome / Edge Extension (MV3)', subtitle: 'Side Panel · strict MV3 CSP match', summary: 'Manifest V3 Side Panel app matching vfunc strict CSP with chrome.storage.local and onDestroy cleanup.' },
    F4: { title: 'Capacitor Hybrid Mobile App', subtitle: 'Android / iOS WebView · Safe-Area', summary: 'Packages zero-build vfunc web assets for Android/iOS with safe-area padding and 44px touch targets.' },
    G1: { title: 'Air-gapped / Legacy IE11 (ES5)', subtitle: 'Zero CDN · vfunc-all.legacy.min.js', summary: 'Pure ES5 (var, function, vf.tpl) with local vendor/ only for air-gapped intranets and IE11.' },
    G2: { title: 'Embeddable Widget / Micro-Frontend', subtitle: 'Drop into host page · CSS/ID isolated', summary: 'Provides isolated mount(el, opts) and destroy() APIs without leaking styles or globals to host pages.' },
    H1: { title: 'Multi-User BFF Auth (HttpOnly)', subtitle: 'No localStorage tokens · Cookie + CSRF', summary: 'Enforces vfunc security rule against browser-stored tokens using HttpOnly session cookies and CSRF.' },
    I1: { title: 'SPA Hash Router (vf.router)', subtitle: 'List · Detail · Stats · Settings · 404', summary: 'Multi-page SPA on built-in vf.router with data-link, aria-current, focus management, and 0-leak teardown.' },
    I2: { title: 'TabStyle Multi-Tab Workspace', subtitle: 'ERP/Admin closable tabs · Keep-Alive state', summary: 'Opens sidebar items in closable tabs while keeping form inputs alive across tab switches.' },
    I3: { title: 'MDI Multi-Window Workspace', subtitle: 'Tile · Split · Maximize · isolated panes', summary: 'Opens multiple isolated document windows side by side with shared live storage sync and vfConfirm close.' }
  };

  var EN_SIMPLE_APPS = ['Todo App', 'Notes', 'Budget Tracker', 'Bookmark Manager', 'Work Dashboard'];

  var EN_SIMPLE_GROUPS = {
    platform: {
      title: 'Platform & OS',
      items: {
        web: { label: 'Web (Browser)', promptLabel: 'Static Web (HTTP)' },
        standalone: { label: 'Standalone', promptLabel: 'Standalone (no server/install)' },
        windows: { label: 'Windows', promptLabel: 'Windows' },
        macos: { label: 'macOS', promptLabel: 'macOS' },
        linux: { label: 'Linux', promptLabel: 'Linux' },
        pwa: { label: 'PWA (Offline)', promptLabel: 'Installable Offline PWA' },
        'chrome-ext': { label: 'Chrome Ext (MV3)', promptLabel: 'Chrome/Edge Extension (MV3)' },
        mobile: { label: 'Mobile (Android/iOS)', promptLabel: 'Mobile WebView (Capacitor)' }
      }
    },
    layout: {
      title: 'UI Shell & Layout',
      items: {
        spa: { label: 'SPA (Router)', promptLabel: 'SPA (vf.router multi-page)' },
        sdi: { label: 'SDI (Single View)', promptLabel: 'SDI (single active document view)' },
        'tab-style': { label: 'TabStyle (Multi-Tab)', promptLabel: 'TabStyle (closable ERP/IDE multi-tabs)' },
        mdi: { label: 'MDI (Multi-Window)', promptLabel: 'MDI (multi-window / split workspace)' },
        'master-detail': { label: 'Master-Detail', promptLabel: 'Master-Detail (2-pane split)' }
      }
    },
    storage: {
      title: 'Data & Storage',
      items: {
        memory: { label: 'In-Memory', promptLabel: 'In-memory sample data' },
        indexeddb: { label: 'IndexedDB', promptLabel: 'Browser IndexedDB persistence' },
        'sqlite-wasm': { label: 'SQLite WASM', promptLabel: 'SQLite WASM + OPFS' },
        'sqlite-local': { label: 'SQLite (Local File)', promptLabel: 'Local SQLite file DB' },
        'json-file': { label: 'JSON File Save/Open', promptLabel: 'Local JSON file import/export' }
      }
    },
    backend: {
      title: 'Backend & Sync',
      items: {
        'no-backend': { label: 'No Backend', promptLabel: 'Client-only (no backend)' },
        'spring-rest': { label: 'Spring Boot REST', promptLabel: 'Spring Boot 3.x REST API' },
        fastapi: { label: 'FastAPI (Python)', promptLabel: 'Python FastAPI REST API' },
        'node-rest': { label: 'Node.js REST', promptLabel: 'Node.js (Hono/Express) REST API' },
        'go-embed': { label: 'Go Single EXE (go:embed)', promptLabel: 'Go single binary (go:embed)' },
        'ssr-hybrid': { label: 'Thymeleaf / SSR', promptLabel: 'SSR (Thymeleaf/Blade) + vf.attach hybrid' },
        baas: { label: 'Supabase / PocketBase', promptLabel: 'BaaS (Supabase or PocketBase)' },
        realtime: { label: 'Realtime (WS/SSE)', promptLabel: 'Realtime sync (WebSocket/SSE)' }
      }
    },
    extras: {
      title: 'Security & Options',
      items: {
        offline: { label: 'Offline (No CDN)', promptLabel: 'Fully offline (local vendor/ only, 0 CDN)' },
        'auth-cookie': { label: 'Auth (HttpOnly Cookie)', promptLabel: 'HttpOnly cookie session auth + CSRF' },
        'dark-mode': { label: 'Dark Mode', promptLabel: 'Light/Dark theme (--vf-* tokens)' },
        i18n: { label: 'KO/EN i18n', promptLabel: 'Korean/English i18n (vf.i18n)' },
        'legacy-ie': { label: 'Air-gapped / IE11 (ES5)', promptLabel: 'Air-gapped Legacy IE11 (ES5)' }
      }
    }
  };

  var EN_COMMON_TASKS = {
    build: { label: 'New App / Feature', verb: 'design and implement', role: 'senior full-stack architect', defaultOutput: 'Provide runnable project files, core implementation, and a README.md with setup and verification steps.' },
    feature: { label: 'Add Feature', verb: 'safely add', role: 'senior software engineer', defaultOutput: 'Provide the changed file list, core implementation diff, and a regression verification checklist.' },
    refactor: { label: 'Refactor / Clean Up', verb: 'refactor while preserving behavior', role: 'senior refactoring specialist', defaultOutput: 'Summarize structural issues, step-by-step improvements, updated code, and equivalence checks.' },
    debug: { label: 'Debug & Fix Bug', verb: 'diagnose and fix', role: 'debugging specialist', defaultOutput: 'List reproduction steps, root cause, minimal fix, and regression test cases in order.' },
    test: { label: 'Write Tests', verb: 'write automated tests for', role: 'QA automation engineer', defaultOutput: 'Provide happy-path, edge-case, and error scenarios with runnable test code and commands.' },
    review: { label: 'Code Review / Security', verb: 'review deeply and propose improvements for', role: 'security and code quality reviewer', defaultOutput: 'Group findings by severity (Blocker / Major / Minor) with rationale and concrete fix snippets.' },
    design: { label: 'Architecture / API / DB Design', verb: 'author a technical design spec for', role: 'systems architect', defaultOutput: 'Provide component architecture, API/data contracts, trade-offs, and a phased roadmap in Markdown.' }
  };

  var EN_COMMON_SUBJECTS = ['Todo App', 'Admin Dashboard', 'REST API Server', 'Internal Tool', 'Auth & Permissions Module'];

  var EN_COMMON_GROUPS = {
    frontend: {
      title: 'Frontend & Language',
      items: {
        'vanilla-js': { label: 'Vanilla JS (No-build)', promptLabel: 'Vanilla JS (zero-build static)' },
        typescript: { label: 'TypeScript', promptLabel: 'TypeScript (strict mode)' },
        react: { label: 'React', promptLabel: 'React' },
        vue: { label: 'Vue', promptLabel: 'Vue 3' },
        svelte: { label: 'Svelte', promptLabel: 'Svelte' },
        nextjs: { label: 'Next.js / SSR', promptLabel: 'Next.js (SSR / App Router)' },
        tailwind: { label: 'Tailwind CSS', promptLabel: 'Tailwind CSS' }
      }
    },
    platform: {
      title: 'Platform & OS',
      items: {
        web: { label: 'Web (Browser)', promptLabel: 'Web browser' },
        standalone: { label: 'Standalone', promptLabel: 'Standalone executable or folder' },
        windows: { label: 'Windows', promptLabel: 'Windows' },
        macos: { label: 'macOS', promptLabel: 'macOS' },
        linux: { label: 'Linux', promptLabel: 'Linux' },
        pwa: { label: 'PWA (Offline)', promptLabel: 'Offline PWA' },
        'chrome-ext': { label: 'Chrome Ext (MV3)', promptLabel: 'Chrome/Edge Extension (MV3)' },
        mobile: { label: 'Mobile (Android/iOS)', promptLabel: 'Mobile (Android/iOS)' },
        docker: { label: 'Docker Container', promptLabel: 'Docker / Docker Compose' }
      }
    },
    layout: {
      title: 'UI Shell & Architecture',
      items: {
        spa: { label: 'SPA (Router)', promptLabel: 'SPA (client routing)' },
        sdi: { label: 'SDI (Single View)', promptLabel: 'SDI (single active document)' },
        'tab-style': { label: 'TabStyle (Multi-Tab)', promptLabel: 'TabStyle (closable multi-tabs with state)' },
        mdi: { label: 'MDI (Multi-Window)', promptLabel: 'MDI (multi-window / split workspace)' },
        'master-detail': { label: 'Master-Detail', promptLabel: 'Master-Detail (2-pane split)' },
        'clean-arch': { label: 'Layered Separation', promptLabel: 'Separated UI / domain / repository layers' }
      }
    },
    backend: {
      title: 'Data & Backend',
      items: {
        'no-backend': { label: 'No Backend', promptLabel: 'Client-only (no backend)' },
        indexeddb: { label: 'IndexedDB / localStorage', promptLabel: 'Browser storage (IndexedDB/localStorage)' },
        sqlite: { label: 'SQLite (Local / WASM)', promptLabel: 'SQLite (local file or WASM)' },
        rdb: { label: 'PostgreSQL / MySQL', promptLabel: 'PostgreSQL / MySQL' },
        'spring-boot': { label: 'Spring Boot', promptLabel: 'Spring Boot 3.x (Java 17+)' },
        fastapi: { label: 'FastAPI (Python)', promptLabel: 'Python FastAPI' },
        nodejs: { label: 'Node.js (Express/Hono)', promptLabel: 'Node.js (Express/Hono)' },
        golang: { label: 'Go (net/http)', promptLabel: 'Go (net/http / go:embed)' },
        graphql: { label: 'GraphQL', promptLabel: 'GraphQL API' },
        realtime: { label: 'Realtime (WS/SSE)', promptLabel: 'Realtime (WebSocket/SSE)' }
      }
    },
    quality: {
      title: 'Quality, Security & Output',
      items: {
        security: { label: 'Security (CSP / XSS / SQLi)', promptLabel: 'Strict CSP, XSS escaping, parameterized SQL' },
        'auth-cookie': { label: 'Auth (HttpOnly Cookie)', promptLabel: 'HttpOnly session cookie + CSRF (no localStorage tokens)' },
        'dark-mode': { label: 'Dark Mode', promptLabel: 'Light / Dark theme support' },
        i18n: { label: 'i18n (Multi-language)', promptLabel: 'Multi-language i18n support' },
        a11y: { label: 'Accessibility (ARIA)', promptLabel: 'Keyboard navigation and ARIA accessibility' },
        tests: { label: 'Automated Tests', promptLabel: 'Unit / E2E automated tests' },
        'verify-tag': { label: 'Mark unsure with VERIFY', promptLabel: 'Do not guess unknown APIs; mark with VERIFY:' },
        'korean-ui': { label: 'Korean UI & Docs', promptLabel: 'Korean UI and README docs' }
      }
    }
  };

  function t(lang, key, vars) {
    var dict = UI[lang] || UI.ko;
    var val = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : UI.ko[key];
    if (typeof val !== 'string' || !vars) return val;
    return val.replace(/\{([a-zA-Z0-9_]+)\}/g, function (_, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : '';
    });
  }

  return {
    UI: UI,
    EN_DOCS: EN_DOCS,
    EN_CATEGORIES: EN_CATEGORIES,
    EN_LAYERS: EN_LAYERS,
    EN_DOMAINS: EN_DOMAINS,
    EN_PLATFORMS: EN_PLATFORMS,
    EN_STORAGES: EN_STORAGES,
    EN_BACKENDS: EN_BACKENDS,
    EN_LAYOUTS: EN_LAYOUTS,
    EN_OPTIONS: EN_OPTIONS,
    EN_PRESETS: EN_PRESETS,
    EN_SIMPLE_APPS: EN_SIMPLE_APPS,
    EN_SIMPLE_GROUPS: EN_SIMPLE_GROUPS,
    EN_COMMON_TASKS: EN_COMMON_TASKS,
    EN_COMMON_SUBJECTS: EN_COMMON_SUBJECTS,
    EN_COMMON_GROUPS: EN_COMMON_GROUPS,
    t: t
  };
});
