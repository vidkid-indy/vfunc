(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./axes.js'),
      require('./presets.js'),
      require('./guards.js'),
      require('./i18n-en.js')
    );
  } else {
    root.VFuncPromptComposer = factory(
      root.VFuncPromptAxes,
      root.VFuncPromptPresets,
      root.VFuncPromptGuards,
      root.VFuncPromptI18n
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Axes, Presets, Guards, I18n) {
  'use strict';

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

  function localizeAxis(map, item, lang) {
    if (lang !== 'en' || !map || !map[item.value]) return item;
    var ov = map[item.value];
    return {
      value: item.value,
      label: ov.label || item.label,
      short: ov.short || ov.shortLabel || item.short || item.shortLabel,
      shortLabel: ov.shortLabel || ov.label || item.shortLabel,
      desc: ov.desc || item.desc,
      scripts: item.scripts,
      styles: item.styles
    };
  }

  function resolveDomain(config, lang) {
    var mode = Axes.findByValue(Axes.DOMAIN_MODES, config.domainMode);
    var enMode = lang === 'en' && I18n && I18n.EN_DOMAINS[mode.value];
    var appName = enMode ? enMode.appName : mode.appName;
    var features = (enMode ? enMode.features : mode.features).slice();
    if (config.domainMode === 'custom') {
      var trimmedName = String(config.customAppName || '').trim();
      if (trimmedName) appName = trimmedName;
      var rawFeatures = String(config.customFeatures || '').trim();
      if (rawFeatures) {
        var lines = rawFeatures.split(/\r?\n/).map(function (line) {
          return line.replace(/^[-*•\d.)\s]+/, '').trim();
        }).filter(Boolean);
        if (lines.length) features = lines;
      }
    }
    return {
      mode: enMode ? { value: mode.value, label: enMode.label } : mode,
      appName: appName,
      features: features,
      layer2Components: mode.layer2Components
    };
  }

  function matchPreset(config) {
    if (!config.presetId) return null;
    var preset = Presets.findById(config.presetId);
    if (!preset) return null;
    var pc = preset.config;
    var presetLayout = pc.layout || 'single';
    var cfgLayout = config.layout || 'single';
    if (
      pc.platform === config.platform &&
      pc.storage === config.storage &&
      pc.backend === config.backend &&
      presetLayout === cfgLayout
    ) {
      return preset;
    }
    return null;
  }

  function defaultFolderTree(config, layerInfo, evalResult) {
    var lines = [];
    var hasSeparateBackend = config.backend === 'spring-rest' || config.backend === 'fastapi' || config.backend === 'websocket-sse';
    if (hasSeparateBackend) {
      lines.push('app-project/');
      lines.push('├─ backend/                # ' + Axes.findByValue(Axes.BACKENDS, config.backend).label + ' 서버');
      lines.push('├─ frontend/               # Zero-Build vfunc ' + config.layer + ' 정적 프론트엔드');
      lines.push('│  ├─ index.html           # CSP 메타 태그 + ' + layerInfo.scripts.join(', '));
      lines.push('│  ├─ style.css            # --vf-* 디자인 토큰 기반 스타일');
      lines.push('│  ├─ api.js               # fetch 클라이언트 및 에러 정규화');
      lines.push('│  ├─ app.js               # UI 컴포넌트 + 4상태(idle/loading/error/ready) 관리');
      lines.push('│  └─ vendor/              # vfunc 로컬 배포본');
      lines.push('└─ README.md               # 실행법, API 명세, CORS/CSP 안내');
      return lines;
    }

    lines.push('vfunc-app/');
    lines.push('├─ index.html              # 엄격한 CSP + ' + layerInfo.scripts.join(', '));
    lines.push('├─ style.css               # --vf-* 디자인 토큰 기반 스타일');
    if (evalResult.flags.needsWorker) {
      lines.push('├─ db-worker.js            # SQLite WASM 전용 Web Worker');
      lines.push('├─ serve.mjs               # COOP/COEP 헤더 포함 로컬 정적 서버');
    }
    lines.push('├─ repo.js                 # 데이터/저장소 어댑터 (' + Axes.findByValue(Axes.STORAGES, config.storage).short + ')');
    lines.push('├─ app.js                  # vfunc ' + config.layer + ' UI 컴포넌트 및 이벤트 위임');
    lines.push('├─ vendor/                 # vfunc ' + Axes.VFUNC_META.version + ' 로컬 배포본');
    if (config.options && config.options.playwrightCheck) {
      lines.push('├─ checks.mjs              # Playwright 기능·콘솔·CSP 자동 검증');
    }
    lines.push('└─ README.md               # 실행 방법 및 검증 체크리스트');
    return lines;
  }

  function defaultDataSpec(config, domain) {
    var storageInfo = Axes.findByValue(Axes.STORAGES, config.storage);
    var backendInfo = Axes.findByValue(Axes.BACKENDS, config.backend);
    var specs = [
      'UI 컴포넌트와 데이터 접근 계층(`repo.js` 또는 `api.js`)을 분리하고, CRUD 메서드는 일관되게 `Promise`를 반환하도록 설계한다.',
      '저장소 구현: ' + storageInfo.label + ' — ' + storageInfo.desc + '.'
    ];
    if (config.backend !== 'none') {
      specs.push('백엔드 연동: ' + backendInfo.label + ' — ' + backendInfo.desc + '.');
      specs.push('서버 응답 데이터도 신뢰하지 않고 모든 렌더링에 `vf.html` 자동 이스케이프를 적용한다.');
    }
    if (domain.mode.value === 'todo-standard' || domain.mode.value === 'todo-lite') {
      specs.push('기본 스키마: `id`, `title`, `completed`, `priority`(high|medium|low), `dueDate`, `createdAt`.');
    }
    return specs;
  }

  function defaultChecklist(config, evalResult) {
    var list = [];
    if (config.platform === 'standalone-file') {
      list.push('로컬 탐색기에서 `index.html`을 더블클릭(`file://`)해 오류 없이 실행되는지 확인');
    } else if (evalResult.flags.needsCoopCoep) {
      list.push('`node serve.mjs` 실행 후 COOP/COEP 헤더와 OPFS(또는 폴백) 저장 동작 확인');
    } else if (config.platform === 'chrome-mv3') {
      list.push('`chrome://extensions`에서 압축해제된 확장 로드 후 Side Panel/Popup 동작 확인');
    } else {
      list.push('로컬 HTTP 서버로 실행 후 핵심 CRUD·필터·검색·확인 모달·토스트 동작 확인');
    }
    list.push('사용자 입력에 `<img src=x onerror=alert(1)>` 입력 시 스크립트 실행 없이 텍스트로 표시되는지 확인');
    list.push('브라우저 콘솔 오류·경고, 실패한 네트워크 요청, CSP 위반 0건 확인');
    if (evalResult.flags.needsOnDestroyCleanup) {
      list.push('컴포넌트 파괴(`onDestroy`) 시 Worker/소켓/외부 리스너 잔여물 0건 확인');
    }
    return list;
  }

  function estimateTokens(text) {
    // Rough Korean+English mixed token heuristic (~2.4 chars/token)
    return Math.max(1, Math.round(text.length / 2.4));
  }

  var DEFAULT_CSP_MAP = {
    'default-src': "'self'",
    'script-src': "'self'",
    'style-src': "'self'",
    'img-src': "'self' data:",
    'connect-src': "'self'",
    'object-src': "'none'",
    'base-uri': "'none'",
    'form-action': "'self'"
  };

  function cspDiffSummary(evalResult) {
    var diffs = [];
    for (var i = 0; i < evalResult.cspParts.length; i++) {
      var p = evalResult.cspParts[i];
      if (DEFAULT_CSP_MAP[p.directive] !== p.value) {
        diffs.push(p.directive + ' ' + p.value);
      }
    }
    return diffs;
  }

  function composeQuick(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, preset) {
    var lines = [];
    var versionLabel = config.layer === 'layer3'
      ? 'vfunc ' + Axes.VFUNC_META.version + ' / vfunc-class' + (Axes.VFUNC_META.classVersion ? ' ' + Axes.VFUNC_META.classVersion : '')
      : 'vfunc ' + Axes.VFUNC_META.version;
    var isLegacyEs5 = config.platform === 'airgapped-ie';
    var htmlApi = isLegacyEs5 ? '`vf.tpl`(ES5 안전 템플릿) + `vs*` 헬퍼' : '`vf.html`';
    var cspDiffs = cspDiffSummary(evalResult);

    lines.push('`' + versionLabel + '`의 **' + layerInfo.label + '**를 이용해서 **' + domain.appName + '**' + josaEulReul(domain.appName) + ' 만들어줘.');

    if (config.options && config.options.includeDocs) {
      var docLinks = (Axes.VFUNC_META.docs[config.layer] || []).map(function (d) {
        return d.url;
      }).join(' , ');
      lines.push('- 기준 문서: ' + docLinks + ' (확실하지 않은 API는 추측 금지, `VERIFY:` 주석 표기)');
    }

    lines.push('- 아키텍처: **' + platformInfo.short + '** · 저장소 **' + storageInfo.short + '**' +
      (config.backend !== 'none' ? ' · 백엔드 **' + backendInfo.short + '**' : ' · 백엔드 없음') +
      (layoutInfo.value !== 'single' ? ' · 화면 구조 **' + layoutInfo.short + '**' : ''));

    lines.push('- 핵심 기능: ' + domain.features.join(' / '));

    if (config.layer === 'layer2') {
      lines.push('- UI·구조: `vfunc-ui`(' + domain.layer2Components + ') 우선 사용, 데이터 계층(`repo.js` 또는 `api.js`) 분리.');
    } else if (config.layer === 'layer3') {
      lines.push('- UI·구조: `VApplication` 셸과 `vfunc-class` 폼/컨트롤 활용, 데이터 접근 계층 분리.');
    } else {
      lines.push('- UI·구조: 외부 UI 라이브러리 없이 순수 `vfunc` 엔진과 이벤트 위임(`data-action`)으로 경량 구현.');
    }

    if (evalResult.extraGuardrails.length) {
      lines.push('- 아키텍처 필수 조건:');
      for (var i = 0; i < evalResult.extraGuardrails.length; i++) {
        lines.push('  - ' + evalResult.extraGuardrails[i]);
      }
    }

    var cspNote = cspDiffs.length
      ? '엄격한 CSP(인라인 금지, 추가 허용: `' + cspDiffs.join('; ') + '`)'
      : '엄격한 CSP(인라인 `<script>`/`on*`/`style` 금지)';
    lines.push('- vfunc 공통 규칙: ' + cspNote + ', 동적 마크업은 ' + htmlApi + '만 사용, 이벤트는 `data-action`/`data-ref`/`id` 위임(CSS 클래스 셀렉터 금지), `--vf-*` 디자인 토큰 CSS, `onDestroy` 자원 정리, 콘솔 오류 0건.');
    if (preset && preset.id === 'B1') {
      lines.push('- API 계약: `GET/POST /api/todos`, `PATCH/DELETE /api/todos/{id}`, Validation 400 `fieldErrors`를 입력 `error` prop에 매핑.');
    }
    lines.push('- 산출물: 바로 실행 가능한 전체 파일과 실행·검증 방법을 담은 `README.md`를 함께 작성해 줘.');

    return lines.join('\n');
  }

  function composeStructured(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, preset) {
    var s = [];
    var isLegacyEs5 = config.platform === 'airgapped-ie';
    var headerTitle = preset
      ? '[' + preset.id + '] ' + domain.appName + ' — ' + preset.title
      : domain.appName + ' — ' + platformInfo.short + ' + ' + storageInfo.short +
        (config.backend !== 'none' ? ' + ' + backendInfo.short : '') +
        (layoutInfo.value !== 'single' ? ' + ' + layoutInfo.short : '');

    s.push('# ' + headerTitle);
    s.push('');

    // Section 1: Role & Docs
    s.push('## 1. 역할 및 기준 문서');
    s.push('- 당신은 **vfunc ' + Axes.VFUNC_META.version + ' · ' + layerInfo.label + '** 아키텍처에 정통한 시니어 엔지니어입니다.');
    s.push('- 번들러 없이도 동작하는 명확하고 검증 가능한 코드를 작성하며, 확실하지 않은 API나 설정은 추측하지 말고 `VERIFY:` 주석으로 표시합니다.');
    if (config.options && config.options.includeDocs) {
      var docs = Axes.VFUNC_META.docs[config.layer] || [];
      for (var d = 0; d < docs.length; d++) {
        s.push('- 기준 문서: ' + docs[d].label + ' — ' + docs[d].url);
      }
    }
    s.push('');

    // Section 2: Domain
    var domainTag = domain.mode.value === 'todo-lite' ? 'Lite' : domain.mode.value === 'todo-standard' ? 'Standard' : '커스텀';
    s.push('## 2. 앱 기능 범위: ' + domain.appName + ' (' + domainTag + ')');
    for (var f = 0; f < domain.features.length; f++) {
      s.push('- ' + domain.features[f]);
    }
    if (config.layer === 'layer2') {
      s.push('- 권장 `vfunc-ui` 컴포넌트: `' + domain.layer2Components + '`');
    } else if (config.layer === 'layer3') {
      s.push('- 권장 `vfunc-class` 구조: `VApplication` 셸 + 화면 템플릿 클래스 + 데이터 어댑터 분리');
    } else {
      s.push('- 순수 `vfunc` 코어 엔진으로 컴포넌트·상태·위임 리스너를 구성한다.');
    }
    s.push('');

    // Section 3: Architecture & Platform
    s.push('## 3. 플랫폼 및 아키텍처 요구사항');
    s.push('- **대상 레이어**: ' + layerInfo.label + ' — ' + layerInfo.desc);
    s.push('- **실행 플랫폼**: ' + platformInfo.label + ' — ' + platformInfo.desc);
    s.push('- **데이터 저장소**: ' + storageInfo.label + ' — ' + storageInfo.desc);
    s.push('- **백엔드·통신**: ' + backendInfo.label + ' — ' + backendInfo.desc);
    s.push('- **화면 구조·UI 셸**: ' + layoutInfo.label + ' — ' + layoutInfo.desc);
    s.push('- UI 렌더링 로직과 데이터/통신 어댑터(`repo.js` 또는 `api.js`)를 명확히 분리한다.');
    s.push('');

    // Section 4: Data / API Contract
    s.push('## 4. 데이터 모델 및 인터페이스 계약');
    var dataSpecs = (preset && preset.apiOrDataSpec && config.domainMode !== 'custom')
      ? preset.apiOrDataSpec
      : defaultDataSpec(config, domain);
    for (var k = 0; k < dataSpecs.length; k++) {
      s.push('- ' + dataSpecs[k]);
    }
    s.push('');

    // Section 5: vfunc Rules & CSP Guardrails
    s.push('## 5. vfunc 필수 규칙 및 보안·CSP 가드레일');
    s.push('- **필수 CSP 메타 태그**:');
    s.push('  ```html');
    s.push('  <meta http-equiv="Content-Security-Policy" content="' + evalResult.cspHeaderString + '">');
    s.push('  ```');
    if (isLegacyEs5) {
      s.push('- **XSS·인라인 금지 (ES5 레거시)**: 인라인 `<script>`, `on*` 핸들러, `javascript:` URL, 인라인 `style` 속성을 절대 쓰지 않는다. ES6 백틱 템플릿 리터럴 대신 **`vf.tpl`과 `vs*` SafeHtml 헬퍼**로만 동적 마크업을 생성한다.');
    } else {
      s.push('- **XSS·인라인 금지**: 인라인 `<script>`, `on*` 핸들러, `javascript:` URL, 인라인 `style` 속성을 절대 쓰지 않는다. 모든 동적 마크업은 `vf.html` 태그드 템플릿으로만 생성한다.');
    }
    s.push('- **셀렉터·스타일 규칙**: 이벤트 위임과 DOM 조회는 `data-action`, `data-ref`, `id`만 사용한다(CSS 클래스 셀렉터 금지). 색·크기·간격은 `vfunc.tokens.css`의 `--vf-*` CSS 변수만 사용하고 JS에 원시 색상/px을 넣지 않는다.');
    s.push('- **자원 정리**: 타이머, 이벤트 구독, Worker, WebSocket, `vfConfirm`/`vfModal` 인스턴스는 종료 또는 `onDestroy`에서 반드시 정리한다.');
    if (config.layer === 'layer2' || config.layer === 'layer3') {
      s.push('- **콜백 규칙 (vfunc 1.5.0+)**: `select`/`open`/`toggle`/`expand`/`next`/`clearSelection` 등 동작 메서드는 변경 시 `event: null`로 콜백을 호출한다. 뷰 복원·동기화처럼 조용히 상태를 바꿀 때는 `setValue`를 쓰거나 핸들러에서 `if (!e.event) return`으로 분기한다.');
    }
    for (var g = 0; g < evalResult.extraGuardrails.length; g++) {
      s.push('- **아키텍처 가드레일**: ' + evalResult.extraGuardrails[g]);
    }
    s.push('');

    // Section 6: Folder Structure
    s.push('## 6. 산출물 폴더 구조');
    var tree = (preset && preset.folderTree)
      ? preset.folderTree
      : defaultFolderTree(config, layerInfo, evalResult);
    s.push('```text');
    for (var t = 0; t < tree.length; t++) {
      s.push(tree[t]);
    }
    s.push('```');
    s.push('');

    // Section 7: Run & Verify Checklist
    s.push('## 7. 실행 방법 및 완료 검증 체크리스트');
    var checks = (preset && preset.runChecklist)
      ? preset.runChecklist
      : defaultChecklist(config, evalResult);
    for (var c = 0; c < checks.length; c++) {
      s.push('- [ ] ' + checks[c]);
    }
    if (config.options && config.options.playwrightCheck) {
      s.push('- [ ] `checks.mjs` Playwright 자동 검증 실행 및 전체 통과');
    }
    s.push('- [ ] 생성 완료 후 실제 구현한 파일 목록, 실행 명령, `VERIFY:` 표시 항목을 요약해 보고한다.');

    return s.join('\n');
  }

  function composeQuickEn(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, preset) {
    var lines = [];
    var versionLabel = config.layer === 'layer3'
      ? 'vfunc ' + Axes.VFUNC_META.version + ' / vfunc-class' + (Axes.VFUNC_META.classVersion ? ' ' + Axes.VFUNC_META.classVersion : '')
      : 'vfunc ' + Axes.VFUNC_META.version;
    var isLegacyEs5 = config.platform === 'airgapped-ie';
    var htmlApi = isLegacyEs5 ? '`vf.tpl` (ES5 safe template) + `vs*` helpers' : '`vf.html`';
    var cspDiffs = cspDiffSummary(evalResult);

    lines.push('Build **' + domain.appName + '** using `' + versionLabel + '` **' + layerInfo.label + '**.');

    if (config.options && config.options.includeDocs && I18n && I18n.EN_DOCS) {
      var docLinks = (I18n.EN_DOCS[config.layer] || []).map(function (d) { return d.url; }).join(' , ');
      lines.push('- Reference docs: ' + docLinks + ' (do not guess unknown APIs; mark with `VERIFY:`)');
    }

    lines.push('- Architecture: **' + platformInfo.short + '** · Storage **' + storageInfo.short + '**' +
      (config.backend !== 'none' ? ' · Backend **' + backendInfo.short + '**' : ' · No backend') +
      (layoutInfo.value !== 'single' ? ' · UI Shell **' + layoutInfo.short + '**' : ''));

    lines.push('- Core features: ' + domain.features.join(' / '));

    if (config.layer === 'layer2') {
      lines.push('- UI & structure: Prefer `vfunc-ui` (' + domain.layer2Components + ') and separate the data adapter (`repo.js` or `api.js`).');
    } else if (config.layer === 'layer3') {
      lines.push('- UI & structure: Use `VApplication` shell and `vfunc-class` forms/controls with a separated data layer.');
    } else {
      lines.push('- UI & structure: Use the pure `vfunc` core engine with delegated events (`data-action`) and no UI library.');
    }

    if (evalResult.extraGuardrails.length) {
      lines.push('- Architecture requirements:');
      for (var i = 0; i < evalResult.extraGuardrails.length; i++) {
        lines.push('  - ' + evalResult.extraGuardrails[i]);
      }
    }

    var cspNote = cspDiffs.length
      ? 'Strict CSP (no inline, extra allowances: `' + cspDiffs.join('; ') + '`)'
      : 'Strict CSP (no inline `<script>`/`on*`/`style`)';
    lines.push('- vfunc rules: ' + cspNote + ', build dynamic markup only with ' + htmlApi + ', delegate events via `data-action`/`data-ref`/`id` (no CSS class selectors), use `--vf-*` CSS tokens, clean up in `onDestroy`, 0 console errors.');
    if (preset && preset.id === 'B1') {
      lines.push('- API contract: `GET/POST /api/todos`, `PATCH/DELETE /api/todos/{id}`, map Validation 400 `fieldErrors` to input `error` props.');
    }
    lines.push('- Output: Provide all runnable files plus a `README.md` with run and verification instructions.');
    return lines.join('\n');
  }

  function composeStructuredEn(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, preset) {
    var s = [];
    var isLegacyEs5 = config.platform === 'airgapped-ie';
    var enPreset = preset && I18n && I18n.EN_PRESETS[preset.id];
    var headerTitle = preset
      ? '[' + preset.id + '] ' + domain.appName + ' — ' + (enPreset ? enPreset.title : preset.title)
      : domain.appName + ' — ' + platformInfo.short + ' + ' + storageInfo.short +
        (config.backend !== 'none' ? ' + ' + backendInfo.short : '') +
        (layoutInfo.value !== 'single' ? ' + ' + layoutInfo.short : '');

    s.push('# ' + headerTitle);
    s.push('');
    s.push('## 1. Role and Reference Docs');
    s.push('- Act as a senior engineer experienced with **vfunc ' + Axes.VFUNC_META.version + ' · ' + layerInfo.label + '**.');
    s.push('- Write clear, zero-build, verifiable code. Never guess unknown APIs or flags; mark uncertainties with `VERIFY:` comments.');
    if (config.options && config.options.includeDocs && I18n && I18n.EN_DOCS) {
      var docs = I18n.EN_DOCS[config.layer] || [];
      for (var d = 0; d < docs.length; d++) {
        s.push('- Reference: ' + docs[d].label + ' — ' + docs[d].url);
      }
    }
    s.push('');

    var domainTag = domain.mode.value === 'todo-lite' ? 'Lite' : domain.mode.value === 'todo-standard' ? 'Standard' : 'Custom';
    s.push('## 2. Functional Scope: ' + domain.appName + ' (' + domainTag + ')');
    for (var f = 0; f < domain.features.length; f++) s.push('- ' + domain.features[f]);
    if (config.layer === 'layer2') s.push('- Recommended `vfunc-ui` components: `' + domain.layer2Components + '`');
    else if (config.layer === 'layer3') s.push('- Recommended `vfunc-class` structure: `VApplication` shell + form template classes + separated data adapter');
    else s.push('- Use pure `vfunc` core components, state batching, and delegated listeners.');
    s.push('');

    s.push('## 3. Platform and Architecture');
    s.push('- **Layer**: ' + layerInfo.label + ' — ' + layerInfo.desc);
    s.push('- **Platform**: ' + platformInfo.label + ' — ' + platformInfo.desc);
    s.push('- **Storage**: ' + storageInfo.label + ' — ' + storageInfo.desc);
    s.push('- **Backend / API**: ' + backendInfo.label + ' — ' + backendInfo.desc);
    s.push('- **UI Shell / Layout**: ' + layoutInfo.label + ' — ' + layoutInfo.desc);
    s.push('- Keep UI rendering separate from the data/API adapter (`repo.js` or `api.js`).');
    s.push('');

    s.push('## 4. Data and Interface Contract');
    s.push('- All repository/API methods (`list`, `create`, `update`, `toggle`, `remove`, `clearCompleted`) return Promises for easy storage swapping.');
    s.push('- Storage implementation: ' + storageInfo.label + ' — ' + storageInfo.desc + '.');
    if (config.backend !== 'none') {
      s.push('- Backend integration: ' + backendInfo.label + ' — ' + backendInfo.desc + '.');
      s.push('- Treat all server responses as untrusted and escape via ' + (isLegacyEs5 ? '`vf.tpl`' : '`vf.html`') + '.');
    }
    s.push('');

    s.push('## 5. vfunc Rules and Security Guardrails');
    s.push('- **Required CSP meta tag**:');
    s.push('  ```html');
    s.push('  <meta http-equiv="Content-Security-Policy" content="' + evalResult.cspHeaderString + '">');
    s.push('  ```');
    if (isLegacyEs5) {
      s.push('- **XSS and inline ban (ES5 Legacy)**: No inline `<script>`, `on*`, `javascript:`, or inline `style`. Use **`vf.tpl` and `vs*` SafeHtml helpers** instead of ES6 template literals.');
    } else {
      s.push('- **XSS and inline ban**: No inline `<script>`, `on*`, `javascript:`, or inline `style`. Build all dynamic markup with `vf.html` tagged templates only.');
    }
    s.push('- **Selectors and tokens**: Query and delegate only via `data-action`, `data-ref`, and `id` (never CSS class selectors). Use `--vf-*` CSS custom properties from `vfunc.tokens.css` with 0 raw colors in JS.');
    s.push('- **Resource cleanup**: Tear down timers, listeners, Workers, WebSockets, and `vfConfirm`/`vfModal` instances in `onDestroy`.');
    if (config.layer === 'layer2' || config.layer === 'layer3') {
      s.push('- **Callback rule (vfunc 1.5.0+)**: Action methods (`select`, `open`, `toggle`, `expand`, `next`, `clearSelection`) fire callbacks with `event: null` when state changes. Use `setValue` for quiet view sync, or guard handlers with `if (!e.event) return`.');
    }
    for (var g = 0; g < evalResult.extraGuardrails.length; g++) {
      s.push('- **Architecture guardrail**: ' + evalResult.extraGuardrails[g]);
    }
    s.push('');

    s.push('## 6. Project Structure');
    var tree = (preset && preset.folderTree) ? preset.folderTree : defaultFolderTree(config, layerInfo, evalResult);
    s.push('```text');
    for (var t = 0; t < tree.length; t++) s.push(tree[t]);
    s.push('```');
    s.push('');

    s.push('## 7. Run and Verification Checklist');
    s.push('- [ ] Run locally using the exact steps documented in `README.md` and verify all core CRUD/filter/search actions.');
    s.push('- [ ] Enter `<img src=x onerror=alert(1)>` as input and verify it renders as plain text without executing.');
    s.push('- [ ] Verify 0 console errors, 0 warnings, 0 failed requests, and 0 CSP violations.');
    if (config.options && config.options.playwrightCheck) {
      s.push('- [ ] Run `checks.mjs` Playwright verification and confirm all checks pass.');
    }
    s.push('- [ ] Report created files, run commands, and any `VERIFY:` markers upon completion.');
    return s.join('\n');
  }

  function compose(config, lang) {
    var locale = lang === 'en' ? 'en' : 'ko';
    var layerInfo = localizeAxis(I18n && I18n.EN_LAYERS, Axes.findByValue(Axes.LAYERS, config.layer), locale);
    var platformInfo = localizeAxis(I18n && I18n.EN_PLATFORMS, Axes.findByValue(Axes.PLATFORMS, config.platform), locale);
    var storageInfo = localizeAxis(I18n && I18n.EN_STORAGES, Axes.findByValue(Axes.STORAGES, config.storage), locale);
    var backendInfo = localizeAxis(I18n && I18n.EN_BACKENDS, Axes.findByValue(Axes.BACKENDS, config.backend), locale);
    var layoutInfo = localizeAxis(I18n && I18n.EN_LAYOUTS, Axes.findByValue(Axes.LAYOUTS, config.layout || 'single'), locale);
    var domain = resolveDomain(config, locale);
    var evalResult = Guards.evaluate(config, locale);
    var matchedPreset = matchPreset(config);

    var quick = locale === 'en'
      ? composeQuickEn(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, matchedPreset)
      : composeQuick(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, matchedPreset);
    var structured = locale === 'en'
      ? composeStructuredEn(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, matchedPreset)
      : composeStructured(config, domain, layerInfo, platformInfo, storageInfo, backendInfo, layoutInfo, evalResult, matchedPreset);

    var pitfalls;
    var followUps;
    if (locale === 'en') {
      pitfalls = [
        'Keep UI components decoupled from `repo.js`/`api.js` so swapping storage or backends does not touch UI code.',
        'In vfunc 1.5.0+, action methods (`vfTabs.select`, `vfAccordion.open`, `clearSelection`) call callbacks with `event: null`; use `setValue` for quiet restoration.',
        'Always destroy `vfConfirm`/`vfModal` instances, Workers, and realtime listeners in `onDestroy`.'
      ];
      if (evalResult.flags.hasConflict) {
        pitfalls.unshift('A compatibility conflict was detected in your current combination. Use the Auto-fix button first.');
      }
      followUps = [
        'Keep the UI unchanged and swap `repo.js` to IndexedDB or a REST API adapter.',
        'Add Light/Dark theme switching via `vfunc.tokens.css` and Korean/English i18n via `vf.i18n`.',
        'Add a Playwright `checks.mjs` script verifying CRUD, XSS escaping, and 0 console/CSP errors.'
      ];
    } else {
      pitfalls = matchedPreset ? matchedPreset.pitfalls.slice() : [
        'UI 컴포넌트와 데이터 접근 계층(`repo.js`/`api.js`)을 분리하면 저장소나 백엔드 변경 시 UI 수정 비용이 최소화됩니다.',
        '외부 CDN 스크립트를 꼭 써야 하는 경우 정확한 고정 버전 + `integrity="sha384-..."` + `crossorigin="anonymous"`를 함께 지정하세요.'
      ];
      if (evalResult.flags.hasConflict) {
        pitfalls.unshift('현재 조합에 아키텍처 호환성 충돌이 감지되었습니다. 경고 배너의 "자동 보정" 버튼으로 조합을 먼저 맞추는 것을 권장합니다.');
      }
      followUps = matchedPreset ? matchedPreset.followUps.slice() : [
        '이 앱의 UI는 유지하고 데이터 어댑터(`repo.js`)만 SQLite WASM 또는 REST API로 교체해 줘.',
        '여기에 `vfunc.tokens.css` 다크모드 전환과 `vf.i18n` 한/영 전환을 추가해 줘.'
      ];
    }

    var tokenDiv = locale === 'en' ? 4 : 2.4;
    return {
      quick: quick,
      structured: structured,
      evaluation: evalResult,
      matchedPreset: matchedPreset,
      summary: {
        appName: domain.appName,
        layer: layerInfo.label,
        platform: platformInfo.label,
        storage: storageInfo.label,
        backend: backendInfo.label,
        layout: layoutInfo.label,
        charCountQuick: quick.length,
        charCountStructured: structured.length,
        estTokensQuick: Math.max(1, Math.round(quick.length / tokenDiv)),
        estTokensStructured: Math.max(1, Math.round(structured.length / tokenDiv)),
        guardrailCount: evalResult.extraGuardrails.length,
        alertCount: evalResult.alerts.length
      },
      pitfalls: pitfalls,
      followUps: followUps
    };
  }

  function toMarkdownDoc(preset) {
    var cfg = {
      presetId: preset.id,
      layer: preset.config.layer,
      domainMode: preset.config.domainMode,
      customAppName: '',
      customFeatures: '',
      platform: preset.config.platform,
      storage: preset.config.storage,
      backend: preset.config.backend,
      layout: preset.config.layout || 'single',
      options: preset.config.options
    };
    var result = compose(cfg);
    var lines = [];
    lines.push('# [' + preset.id + '] ' + preset.title);
    lines.push('');
    lines.push('> ' + preset.summary);
    lines.push('');
    lines.push('| 항목 | 값 |');
    lines.push('|---|---|');
    lines.push('| 카테고리 | ' + preset.category + ' (' + preset.tier + ') |');
    lines.push('| 대상 레이어 | ' + result.summary.layer + ' |');
    lines.push('| 실행 플랫폼 | ' + result.summary.platform + ' |');
    lines.push('| 데이터 저장소 | ' + result.summary.storage + ' |');
    lines.push('| 백엔드·통신 | ' + result.summary.backend + ' |');
    lines.push('| 화면 구조·UI 셸 | ' + result.summary.layout + ' |');
    lines.push('| 필요 런타임 | ' + preset.runtime + ' |');
    lines.push('| 권장 CSP | `' + result.evaluation.cspHeaderString + '` |');
    lines.push('');
    lines.push('## Quick 프롬프트 (바로 복붙용)');
    lines.push('');
    lines.push('````markdown');
    lines.push(result.quick);
    lines.push('````');
    lines.push('');
    lines.push('## Structured 프롬프트 (실전 정밀판)');
    lines.push('');
    lines.push('````markdown');
    lines.push(result.structured);
    lines.push('````');
    lines.push('');
    lines.push('## 아키텍처 함정 & vfunc 체크포인트');
    lines.push('');
    for (var i = 0; i < result.pitfalls.length; i++) {
      lines.push('- ' + result.pitfalls[i]);
    }
    lines.push('');
    lines.push('## 이어서 보낼 Follow-up 프롬프트');
    lines.push('');
    for (var j = 0; j < result.followUps.length; j++) {
      lines.push('- ' + result.followUps[j]);
    }
    lines.push('');
    return lines.join('\n');
  }

  return {
    compose: compose,
    toMarkdownDoc: toMarkdownDoc
  };
});
