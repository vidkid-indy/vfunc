/* vfunc Architecture Prompt Builder — built with vfunc + vfunc-ui (layer2) */
(function () {
  'use strict';

  var vf = window.vf;
  var I18n = window.VFuncPromptI18n;
  var Axes = window.VFuncPromptAxes;
  var Presets = window.VFuncPromptPresets;
  var Composer = window.VFuncPromptComposer;
  var Simple = window.VFuncPromptSimple;
  var Common = window.VFuncPromptCommon;

  if (!vf || !I18n || !Axes || !Presets || !Composer || !Simple || !Common) {
    throw new Error('[prompt-builder] Required vfunc or core modules failed to load.');
  }

  var LANG_STORAGE_KEY = 'vfunc_pb_lang';
  var THEME_STORAGE_KEY = 'vf-site-theme';

  function cloneDefaults() {
    var d = Axes.DEFAULTS;
    return {
      presetId: d.presetId,
      layer: d.layer,
      domainMode: d.domainMode,
      customAppName: d.customAppName,
      customFeatures: d.customFeatures,
      platform: d.platform,
      storage: d.storage,
      backend: d.backend,
      layout: d.layout,
      options: {
        includeDocs: d.options.includeDocs,
        offlineVendor: d.options.offlineVendor,
        authHttpOnly: d.options.authHttpOnly,
        darkTheme: d.options.darkTheme,
        i18n: d.options.i18n,
        playwrightCheck: d.options.playwrightCheck
      }
    };
  }

  function cloneSimpleDefaults(lang) {
    var sd = Simple.SIMPLE_DEFAULTS;
    return {
      appName: lang === 'en' ? 'Todo App' : sd.appName,
      includeDocs: sd.includeDocs,
      checked: sd.checked.slice()
    };
  }

  function cloneCommonDefaults(lang) {
    var cd = Common.COMMON_DEFAULTS;
    return {
      taskType: cd.taskType,
      subject: lang === 'en' ? 'Todo App' : cd.subject,
      notes: cd.notes,
      checked: cd.checked.slice()
    };
  }

  function detectInitialLang() {
    if (typeof URLSearchParams !== 'undefined' && window.location.search) {
      var qLang = new URLSearchParams(window.location.search).get('lang');
      if (qLang === 'ko' || qLang === 'en') return qLang;
    }
    try {
      var saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ko' || saved === 'en') return saved;
    } catch (_e) {
      // Ignore storage restrictions
    }
    var navLang = String(navigator.language || 'ko').toLowerCase();
    return navLang.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  var ui = {
    lang: detectInitialLang(),
    mode: 'simple',       // 'simple' | 'detailed' | 'common' | 'guide'
    searchQuery: '',
    category: 'all',
    advancedOpen: false,  // Progressive Disclosure: collapsed by default
    outputTab: 'quick',   // 'quick' | 'structured' | 'rules'
    themeMode: savedTheme(), // 'system' | 'light' | 'dark'
    openAccordion: []     // Collapsed by default for clean output view
  };

  var state = cloneDefaults();
  var simpleState = cloneSimpleDefaults(ui.lang);
  var commonState = cloneCommonDefaults(ui.lang);

  // Before the first render, so the page does not flash in the other theme
  if (ui.themeMode !== 'system') document.documentElement.setAttribute('data-theme', ui.themeMode);

  var lastComposed = null;
  var lastSimple = null;
  var lastCommon = null;
  var toast = null;

  // Mounted component references
  var markComp = null;
  var modeTabsComp = null;
  var simpleLayerComp = null;
  var simpleAppComp = null;
  var simpleQuickNamesComp = null;
  var simpleChecksComp = null;
  var simpleDocsComp = null;
  var simpleBadgesComp = null;
  var simpleActionsComp = null;
  var simplePreviewComp = null;
  var presetCountComp = null;
  var presetCatSelectComp = null;
  var presetSearchComp = null;
  var presetGridComp = null;
  var layerBtnComp = null;
  var domainBtnComp = null;
  var customDomainComp = null;
  var advancedHeaderComp = null;
  var axesSelectsComp = null;
  var optionsComp = null;
  var alertsComp = null;
  var outputModeComp = null;
  var outputActionsComp = null;
  var outputBadgesComp = null;
  var outputBodyComp = null;
  var extraComp = null;
  var commonBadgeComp = null;
  var commonTasksComp = null;
  var commonSubjectComp = null;
  var commonQuickSubjectsComp = null;
  var commonNotesComp = null;
  var commonChecksComp = null;
  var commonBadgesComp = null;
  var commonActionsComp = null;
  var commonPreviewComp = null;
  var guideComp = null;

  function T(key, vars) {
    return I18n.t(ui.lang, key, vars);
  }

  function localizedPreset(p) {
    if (ui.lang === 'en' && I18n.EN_PRESETS[p.id]) {
      var ep = I18n.EN_PRESETS[p.id];
      return { id: p.id, tier: p.tier, title: ep.title, subtitle: ep.subtitle, summary: ep.summary };
    }
    return { id: p.id, tier: p.tier, title: p.title, subtitle: p.subtitle, summary: p.summary };
  }

  function localizedAxisShort(list, enMap, val) {
    var item = Axes.findByValue(list, val);
    if (ui.lang === 'en' && enMap && enMap[item.value]) {
      return enMap[item.value].short || enMap[item.value].shortLabel || enMap[item.value].label;
    }
    return item.short || item.shortLabel || item.label;
  }

  function localizedAxisOptions(list, enMap) {
    return list.map(function (item) {
      var label = (ui.lang === 'en' && enMap && enMap[item.value]) ? enMap[item.value].label : item.label;
      return { value: item.value, label: label };
    });
  }

  function hasOptionValue(list, value) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].value === value) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // URL Query Sync (allow-listed values only)
  // ---------------------------------------------------------------------------
  function applyQueryParams() {
    if (typeof URLSearchParams === 'undefined' || !window.location.search) return;
    var params = new URLSearchParams(window.location.search);

    var modeParam = params.get('mode');
    var hasDetailedHint = !!(
      params.get('preset') ||
      params.get('layer') ||
      params.get('platform') ||
      params.get('storage') ||
      params.get('backend') ||
      params.get('layout') ||
      params.get('track')
    );

    if (modeParam === 'guide') ui.mode = 'guide';
    else if (modeParam === 'common') ui.mode = 'common';
    else if (modeParam === 'detailed' || (!modeParam && hasDetailedHint)) ui.mode = 'detailed';
    else if (modeParam === 'simple') ui.mode = 'simple';

    var taskParam = params.get('task');
    if (taskParam && Common.findTask(taskParam).id === taskParam) {
      commonState.taskType = taskParam;
    }

    var subjectParam = params.get('subject');
    if (subjectParam) commonState.subject = subjectParam.slice(0, 80);

    var simpleApp = params.get('app');
    if (simpleApp) {
      simpleState.appName = simpleApp.slice(0, 80);
      state.customAppName = simpleApp.slice(0, 80);
    }

    var checksParam = params.get('checks');
    if (checksParam !== null) {
      var rawChecks = checksParam ? checksParam.split(',') : [];
      if (ui.mode === 'common') {
        var validCommonChecks = [];
        for (var cc = 0; cc < rawChecks.length; cc++) {
          if (Common.findItem(rawChecks[cc]) && validCommonChecks.indexOf(rawChecks[cc]) === -1) {
            validCommonChecks.push(rawChecks[cc]);
          }
        }
        commonState.checked = validCommonChecks;
      } else {
        var validChecks = [];
        for (var c = 0; c < rawChecks.length; c++) {
          if (Simple.findItem(rawChecks[c]) && validChecks.indexOf(rawChecks[c]) === -1) {
            validChecks.push(rawChecks[c]);
          }
        }
        simpleState.checked = validChecks;
      }
    }

    var docsParam = params.get('docs');
    if (docsParam === '0' || docsParam === 'false') simpleState.includeDocs = false;
    else if (docsParam === '1' || docsParam === 'true') simpleState.includeDocs = true;

    var presetParam = params.get('preset');
    if (presetParam) {
      var found = Presets.findById(presetParam);
      if (found) copyPresetIntoState(found);
    }

    var layer = params.get('layer');
    if (layer && hasOptionValue(Axes.LAYERS, layer)) state.layer = layer;

    var domain = params.get('domain');
    if (domain && hasOptionValue(Axes.DOMAIN_MODES, domain)) state.domainMode = domain;

    var platform = params.get('platform');
    if (platform && hasOptionValue(Axes.PLATFORMS, platform)) state.platform = platform;

    var storage = params.get('storage');
    if (storage && hasOptionValue(Axes.STORAGES, storage)) state.storage = storage;

    var backend = params.get('backend');
    if (backend && hasOptionValue(Axes.BACKENDS, backend)) state.backend = backend;

    var layout = params.get('layout');
    if (layout && hasOptionValue(Axes.LAYOUTS, layout)) state.layout = layout;

    var track = params.get('track');
    if (track === 'quick' || track === 'structured' || track === 'rules') ui.outputTab = track;

    var optsParam = params.get('opts');
    if (optsParam !== null) {
      var enabled = optsParam ? optsParam.split(',') : [];
      for (var i = 0; i < Axes.OPTION_DEFS.length; i++) {
        var key = Axes.OPTION_DEFS[i].key;
        state.options[key] = enabled.indexOf(key) !== -1;
      }
    }
  }

  function buildShareUrl() {
    if (typeof URLSearchParams === 'undefined') return window.location.href;
    var params = new URLSearchParams();
    var base = window.location.href.split('?')[0].split('#')[0];
    params.set('lang', ui.lang);

    if (ui.mode === 'guide') {
      params.set('mode', 'guide');
      return base + '?' + params.toString();
    }
    if (ui.mode === 'simple') {
      params.set('mode', 'simple');
      if (simpleState.appName.trim()) params.set('app', simpleState.appName.trim().slice(0, 80));
      if (simpleState.checked.length) params.set('checks', simpleState.checked.join(','));
      params.set('docs', simpleState.includeDocs ? '1' : '0');
      return base + '?' + params.toString();
    }
    if (ui.mode === 'common') {
      params.set('mode', 'common');
      params.set('task', commonState.taskType);
      if (commonState.subject.trim()) params.set('subject', commonState.subject.trim().slice(0, 80));
      if (commonState.checked.length) params.set('checks', commonState.checked.join(','));
      return base + '?' + params.toString();
    }

    params.set('mode', 'detailed');
    if (lastComposed && lastComposed.matchedPreset) params.set('preset', lastComposed.matchedPreset.id);
    params.set('layer', state.layer);
    params.set('domain', state.domainMode);
    if (state.domainMode === 'custom' && state.customAppName.trim()) {
      params.set('app', state.customAppName.trim().slice(0, 80));
    }
    params.set('platform', state.platform);
    params.set('storage', state.storage);
    params.set('backend', state.backend);
    params.set('layout', state.layout || 'single');
    params.set('track', ui.outputTab);

    var activeOpts = [];
    for (var i = 0; i < Axes.OPTION_DEFS.length; i++) {
      var key = Axes.OPTION_DEFS[i].key;
      if (state.options[key]) activeOpts.push(key);
    }
    params.set('opts', activeOpts.join(','));
    return base + '?' + params.toString();
  }

  function syncHistoryUrl() {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    if (window.location.protocol === 'file:') return;
    try {
      window.history.replaceState(null, '', buildShareUrl());
    } catch (_err) {
      // Ignore restricted history contexts
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers: Preset filtering, clipboard, download, theme, language
  // ---------------------------------------------------------------------------
  function copyPresetIntoState(preset) {
    var pc = preset.config;
    state.presetId = preset.id;
    state.layer = pc.layer;
    if (state.domainMode !== 'custom') state.domainMode = pc.domainMode;
    state.platform = pc.platform;
    state.storage = pc.storage;
    state.backend = pc.backend;
    state.layout = pc.layout || 'single';
    for (var i = 0; i < Axes.OPTION_DEFS.length; i++) {
      var key = Axes.OPTION_DEFS[i].key;
      state.options[key] = !!pc.options[key];
    }
  }

  function filteredPresets() {
    var q = String(ui.searchQuery || '').trim().toLowerCase();
    return Presets.PRESETS.filter(function (p) {
      if (ui.category !== 'all' && p.category !== ui.category) return false;
      if (!q) return true;
      var enP = I18n.EN_PRESETS[p.id];
      var parts = [p.id, p.title, p.subtitle, p.summary, p.runtime, p.tier].concat(p.tags || []);
      if (enP) parts.push(enP.title, enP.subtitle, enP.summary);
      return parts.join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function refreshPresetList() {
    if (presetCountComp) presetCountComp.refresh();
    if (presetGridComp) presetGridComp.refresh();
  }

  function copyText(text, successMsg) {
    function done() {
      if (toast) toast.show({ message: successMsg, variant: 'success' });
    }
    function fallbackCopy() {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.setAttribute('aria-hidden', 'true');
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        done();
      } catch (_e) {
        if (toast) toast.show({ message: T('toastCopyFail'), variant: 'warning' });
      } finally {
        document.body.removeChild(area);
      }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done, fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function downloadTextFile(text, fileName) {
    var blob = new Blob([text + '\n'], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    if (toast) toast.show({ message: T('toastDownloaded', { file: fileName }), variant: 'info' });
  }

  function downloadMarkdown() {
    if (!lastComposed) return;
    var activeText = ui.outputTab === 'quick' ? lastComposed.quick : lastComposed.structured;
    var prefix = lastComposed.matchedPreset ? lastComposed.matchedPreset.id.toLowerCase() : 'custom';
    var suffix = ui.outputTab === 'quick' ? 'quick' : 'structured';
    downloadTextFile(activeText, 'vfunc-prompt-' + prefix + '-' + suffix + '.md');
  }

  function downloadSimpleMarkdown() {
    if (!lastSimple) return;
    downloadTextFile(lastSimple.text, 'vfunc-layer2-prompt-' + ui.lang + '.md');
  }

  function downloadCommonMarkdown() {
    if (!lastCommon) return;
    downloadTextFile(lastCommon.text, 'general-prompt-' + commonState.taskType + '-' + ui.lang + '.md');
  }

  // The same key and the same order as the vfunc site, so the theme stays when moving between them.
  function savedTheme() {
    try {
      var saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_e) {
      // Ignore storage restrictions
    }
    return 'system';
  }

  function applyTheme(mode) {
    ui.themeMode = mode;
    var rootEl = document.documentElement;
    if (mode === 'system') rootEl.removeAttribute('data-theme');
    else rootEl.setAttribute('data-theme', mode);
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    var label = mode === 'system' ? T('themeAuto') : mode === 'light' ? T('themeLight') : T('themeDark');
    btn.setAttribute('data-state', mode);
    btn.setAttribute('aria-label', label);
    btn.querySelector('[data-ref="themeLabel"]').textContent = label;
  }

  function cycleTheme() {
    var next = ui.themeMode === 'system' ? 'light' : ui.themeMode === 'light' ? 'dark' : 'system';
    applyTheme(next);
    try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch (_e) {}
  }

  // A page of the vfunc site in the current language: beside this app on the built site, else the public site.
  function siteHref(page) {
    var base = window.location.protocol !== 'file:' && window.location.pathname.indexOf('/projects/') !== -1
      ? '../..'
      : Axes.VFUNC_META.siteBase;
    return base + '/' + ui.lang + '/' + page + '.html';
  }

  function setMenuOpen(open) {
    document.getElementById('nav-toggle').setAttribute('aria-expanded', String(open));
    document.getElementById('site-menu').setAttribute('data-state', open ? 'open' : 'closed');
  }

  function setTextById(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function syncStaticChrome() {
    document.documentElement.lang = ui.lang;
    document.title = T('pageTitle');
    var pageLinks = document.querySelectorAll('[data-page]');
    for (var p = 0; p < pageLinks.length; p++) pageLinks[p].setAttribute('href', siteHref(pageLinks[p].getAttribute('data-page')));
    var texts = document.querySelectorAll('[data-text]');
    for (var x = 0; x < texts.length; x++) texts[x].textContent = T(texts[x].getAttribute('data-text'));
    setTextById('family-link', T('familyLink'));
    setTextById('eyebrow-text', T('eyebrow', { version: vf.version }));
    setTextById('page-h1', T('h1'));
    setTextById('page-lead', T('lead'));
    setTextById('simple-setup-title', T('simpleSetupTitle'));
    setTextById('simple-setup-desc', T('simpleSetupDesc'));
    setTextById('simple-output-title', T('simpleOutputTitle'));
    setTextById('simple-output-desc', T('simpleOutputDesc'));
    setTextById('preset-section-title', T('presetPickTitle'));
    setTextById('preset-section-desc', T('presetPickDesc'));
    setTextById('domain-card-title', T('domainCardTitle'));
    setTextById('output-section-title', T('detailedOutputTitle'));
    setTextById('extra-section-title', T('extraTitle'));
    setTextById('common-setup-title', T('commonSetupTitle'));
    setTextById('common-setup-desc', T('commonSetupDesc'));
    setTextById('common-task-title', T('commonTaskTitle'));
    setTextById('common-output-title', T('commonOutputTitle'));
    setTextById('common-output-desc', T('commonOutputDesc'));
    setTextById('footer-text', T('footerText', { version: vf.version }));

    var shareBtn = document.querySelector('[data-ref="shareBtn"]');
    if (shareBtn) shareBtn.textContent = T('shareLink');
    var resetBtn = document.querySelector('[data-ref="resetBtn"]');
    if (resetBtn) resetBtn.textContent = T('reset');
    var helpBtns = document.querySelectorAll('[data-action="open-guide"]');
    for (var h = 0; h < helpBtns.length; h++) helpBtns[h].textContent = T('helpBtn');

    var langBtn = document.getElementById('lang-toggle');
    var otherLang = ui.lang === 'ko' ? 'en' : 'ko';
    langBtn.textContent = otherLang === 'ko' ? '한국어' : 'English';
    langBtn.setAttribute('lang', otherLang);
    langBtn.setAttribute('data-value', otherLang);
    applyTheme(ui.themeMode);
  }

  function setLang(nextLang) {
    if (nextLang !== 'ko' && nextLang !== 'en') return;
    if (ui.lang === nextLang) return;
    var prevLang = ui.lang;
    ui.lang = nextLang;
    try { window.localStorage.setItem(LANG_STORAGE_KEY, nextLang); } catch (_e) {}

    // Swap default untouched app/subject names cleanly
    if (prevLang === 'ko' && simpleState.appName === 'Todo 앱') simpleState.appName = 'Todo App';
    else if (prevLang === 'en' && simpleState.appName === 'Todo App') simpleState.appName = 'Todo 앱';
    if (prevLang === 'ko' && commonState.subject === 'Todo 앱') commonState.subject = 'Todo App';
    else if (prevLang === 'en' && commonState.subject === 'Todo App') commonState.subject = 'Todo 앱';

    vf.i18n.set(nextLang);
    syncStaticChrome();

    if (markComp) markComp.refresh();
    if (modeTabsComp) modeTabsComp.refresh();
    if (simpleLayerComp) simpleLayerComp.refresh();
    if (simpleActionsComp) simpleActionsComp.refresh();
    if (commonBadgeComp) commonBadgeComp.refresh();
    if (commonActionsComp) commonActionsComp.refresh();
    if (presetCatSelectComp) presetCatSelectComp.refresh();
    if (presetSearchComp) {
      presetSearchComp.setState({ label: T('searchLabel'), placeholder: T('searchPlaceholder') });
    }
    if (layerBtnComp) {
      layerBtnComp.setState({
        label: T('layerLabel'),
        options: Axes.LAYERS.map(function (l) {
          var lbl = (ui.lang === 'en' && I18n.EN_LAYERS[l.value]) ? I18n.EN_LAYERS[l.value].shortLabel : l.shortLabel;
          return { value: l.value, label: lbl };
        })
      });
    }
    if (domainBtnComp) {
      domainBtnComp.setState({
        label: T('domainModeLabel'),
        options: Axes.DOMAIN_MODES.map(function (d) {
          var lbl = (ui.lang === 'en' && I18n.EN_DOMAINS[d.value]) ? I18n.EN_DOMAINS[d.value].label : d.label;
          return { value: d.value, label: lbl };
        })
      });
    }
    if (outputModeComp) {
      outputModeComp.setState({
        label: T('outputModeLabel'),
        options: [
          { value: 'quick', label: T('tabQuick') },
          { value: 'structured', label: T('tabStructured') },
          { value: 'rules', label: T('tabRules') }
        ]
      });
    }
    if (outputActionsComp) outputActionsComp.refresh();
    if (guideComp) guideComp.refresh();
    if (toast) toast.refresh();

    recompute({
      refreshPresets: true,
      refreshAxes: true,
      refreshOptions: true,
      refreshCustomSlot: true
    });
    recomputeSimple({
      refreshApp: true,
      refreshQuickNames: true,
      refreshChecks: true,
      refreshDocs: true
    });
    recomputeCommon({
      refreshTasks: true,
      refreshSubject: true,
      refreshQuickSubjects: true,
      refreshNotes: true,
      refreshChecks: true
    });
  }

  function setMode(nextMode) {
    ui.mode = (nextMode === 'detailed' || nextMode === 'common' || nextMode === 'guide') ? nextMode : 'simple';
    var views = [
      ['simple-view', 'simple'],
      ['detailed-view', 'detailed'],
      ['common-view', 'common'],
      ['guide-view', 'guide']
    ];
    for (var i = 0; i < views.length; i++) {
      var el = document.getElementById(views[i][0]);
      if (el) el.hidden = ui.mode !== views[i][1];
    }
    if (modeTabsComp) modeTabsComp.refresh();
    syncHistoryUrl();
  }

  function setAdvancedOpen(isOpen) {
    ui.advancedOpen = !!isOpen;
    var body = document.getElementById('advanced-body-slot');
    if (body) body.hidden = !ui.advancedOpen;
    if (advancedHeaderComp) advancedHeaderComp.refresh();
  }

  // ---------------------------------------------------------------------------
  // Recompute pipelines
  // ---------------------------------------------------------------------------
  function recompute(opts) {
    var cfg = opts || {};
    lastComposed = Composer.compose(state, ui.lang);
    state.presetId = lastComposed.matchedPreset ? lastComposed.matchedPreset.id : '';

    if (cfg.syncSelectButtons) {
      if (layerBtnComp) layerBtnComp.setState({ value: state.layer });
      if (domainBtnComp) domainBtnComp.setState({ value: state.domainMode });
    }
    if (cfg.refreshPresets) refreshPresetList();
    if (cfg.refreshAxes && axesSelectsComp) axesSelectsComp.refresh();
    if (cfg.refreshOptions && optionsComp) optionsComp.refresh();
    if (cfg.refreshCustomSlot) updateCustomDomainVisibility(true);
    if (advancedHeaderComp) advancedHeaderComp.refresh();

    var alertsWrap = document.getElementById('alerts-card-wrap');
    if (alertsWrap) alertsWrap.hidden = lastComposed.evaluation.alerts.length === 0;
    if (alertsComp) alertsComp.refresh();

    if (outputBadgesComp) outputBadgesComp.refresh();
    if (outputBodyComp) outputBodyComp.refresh();
    if (extraComp) extraComp.refresh();

    var subEl = document.getElementById('output-subtitle');
    if (subEl) {
      var presetLabel = lastComposed.matchedPreset
        ? '[' + lastComposed.matchedPreset.id + '] ' + localizedPreset(lastComposed.matchedPreset).title
        : T('customComboLabel');
      subEl.textContent = presetLabel + ' · ' + lastComposed.summary.appName;
    }

    if (ui.mode === 'detailed') syncHistoryUrl();
  }

  function recomputeSimple(opts) {
    var cfg = opts || {};
    lastSimple = Simple.composeSimple(simpleState, ui.lang);
    if (cfg.refreshApp && simpleAppComp) simpleAppComp.refresh();
    if (cfg.refreshQuickNames && simpleQuickNamesComp) simpleQuickNamesComp.refresh();
    if (cfg.refreshChecks && simpleChecksComp) simpleChecksComp.refresh();
    if (cfg.refreshDocs && simpleDocsComp) simpleDocsComp.refresh();
    if (simpleBadgesComp) simpleBadgesComp.refresh();
    if (simplePreviewComp) simplePreviewComp.refresh();
    if (ui.mode === 'simple') syncHistoryUrl();
  }

  function recomputeCommon(opts) {
    var cfg = opts || {};
    lastCommon = Common.composeCommon(commonState, ui.lang);
    if (cfg.refreshTasks && commonTasksComp) commonTasksComp.refresh();
    if (cfg.refreshSubject && commonSubjectComp) commonSubjectComp.refresh();
    if (cfg.refreshQuickSubjects && commonQuickSubjectsComp) commonQuickSubjectsComp.refresh();
    if (cfg.refreshNotes && commonNotesComp) commonNotesComp.refresh();
    if (cfg.refreshChecks && commonChecksComp) commonChecksComp.refresh();
    if (commonBadgesComp) commonBadgesComp.refresh();
    if (commonPreviewComp) commonPreviewComp.refresh();
    var hintEl = document.getElementById('common-task-hint');
    if (hintEl && lastCommon) {
      hintEl.textContent = lastCommon.task.label + ' · ' + T('commonRolePrefix') + lastCommon.task.role;
    }
    if (ui.mode === 'common') syncHistoryUrl();
  }

  function updateCustomDomainVisibility(forceRefresh) {
    var slot = document.getElementById('custom-domain-slot');
    if (!slot) return;
    slot.hidden = state.domainMode !== 'custom';
    if (forceRefresh && customDomainComp) customDomainComp.refresh();
  }

  function selectPreset(presetId) {
    var preset = Presets.findById(presetId);
    if (!preset) return;
    copyPresetIntoState(preset);
    recompute({
      syncSelectButtons: true,
      refreshPresets: true,
      refreshAxes: true,
      refreshOptions: true,
      refreshCustomSlot: true
    });
  }

  function applyAlertFix(alertId) {
    if (!lastComposed) return;
    var alerts = lastComposed.evaluation.alerts;
    for (var i = 0; i < alerts.length; i++) {
      if (alerts[i].id === alertId && alerts[i].fix && alerts[i].fix.patch) {
        var patch = alerts[i].fix.patch;
        if (patch.platform) state.platform = patch.platform;
        if (patch.storage) state.storage = patch.storage;
        if (patch.backend) state.backend = patch.backend;
        if (patch.layer) state.layer = patch.layer;
        if (patch.layout) state.layout = patch.layout;
        recompute({
          syncSelectButtons: true,
          refreshPresets: true,
          refreshAxes: true,
          refreshOptions: true
        });
        if (toast) toast.show({ message: T('toastAutoFix', { label: alerts[i].fix.label }), variant: 'success' });
        return;
      }
    }
  }

  function applyRecipe(recipeId) {
    var recipes = I18n.UI[ui.lang].guideRecipes;
    var found = null;
    for (var i = 0; i < recipes.length; i++) {
      if (recipes[i].id === recipeId) { found = recipes[i]; break; }
    }
    if (!found) return;
    var a = found.apply;
    if (a.mode === 'simple') {
      simpleState.appName = a.appName;
      simpleState.checked = a.checked.slice();
      recomputeSimple({ refreshApp: true, refreshQuickNames: true, refreshChecks: true });
      setMode('simple');
    } else if (a.mode === 'detailed') {
      var preset = Presets.findById(a.presetId);
      if (preset) copyPresetIntoState(preset);
      ui.outputTab = a.outputTab || 'structured';
      if (outputModeComp) outputModeComp.setState({ value: ui.outputTab });
      recompute({
        syncSelectButtons: true,
        refreshPresets: true,
        refreshAxes: true,
        refreshOptions: true,
        refreshCustomSlot: true
      });
      setMode('detailed');
    } else if (a.mode === 'common') {
      commonState.taskType = a.taskType;
      commonState.subject = a.subject;
      commonState.checked = a.checked.slice();
      recomputeCommon({ refreshTasks: true, refreshSubject: true, refreshQuickSubjects: true, refreshChecks: true });
      setMode('common');
    }
    window.scrollTo(0, 0);
    if (toast) toast.show({ message: T('toastRecipeApplied', { title: found.title }), variant: 'success' });
  }

  function askResetAll(triggerEl) {
    if (triggerEl && typeof triggerEl.focus === 'function') triggerEl.focus();
    var mode = ui.mode;
    if (mode === 'guide') { setMode('simple'); return; }
    var msg = mode === 'simple'
      ? T('confirmResetSimple')
      : mode === 'common' ? T('confirmResetCommon') : T('confirmResetDetailed');
    var dialog = vf.vfConfirm({
      title: T('confirmResetTitle'),
      message: msg,
      variant: 'danger'
    });
    dialog.open().then(function (ok) {
      dialog.destroy();
      if (!ok) return;
      if (mode === 'simple') {
        simpleState = cloneSimpleDefaults(ui.lang);
        recomputeSimple({ refreshApp: true, refreshQuickNames: true, refreshChecks: true, refreshDocs: true });
      } else if (mode === 'common') {
        commonState = cloneCommonDefaults(ui.lang);
        recomputeCommon({ refreshTasks: true, refreshSubject: true, refreshQuickSubjects: true, refreshNotes: true, refreshChecks: true });
      } else {
        state = cloneDefaults();
        ui.searchQuery = '';
        ui.category = 'all';
        ui.outputTab = 'quick';
        if (presetSearchComp) presetSearchComp.setState({ value: '' });
        if (presetCatSelectComp) presetCatSelectComp.refresh();
        if (outputModeComp) outputModeComp.setState({ value: 'quick' });
        recompute({
          syncSelectButtons: true,
          refreshPresets: true,
          refreshAxes: true,
          refreshOptions: true,
          refreshCustomSlot: true
        });
      }
      if (toast) toast.show({ message: T('toastResetDone'), variant: 'info' });
    });
  }

  // ---------------------------------------------------------------------------
  // Mount Components
  // ---------------------------------------------------------------------------
  function mountAll() {
    // 0. Mark badge in header
    markComp = vf.vfunc({
      render: function () {
        return vf.vsMark('ui', { href: siteHref('index') });
      }
    });
    markComp.mount('#mark-slot');

    // 1. The top bar (menu, language, theme) and the actions beside the tabs
    vf.attach('#topbar', {
      delegates: [{
        selector: '[data-action]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest('[data-action]');
          var action = btn.getAttribute('data-action');
          if (action === 'nav') setMenuOpen(btn.getAttribute('aria-expanded') !== 'true');
          else if (action === 'set-lang') setLang(btn.getAttribute('data-value'));
          else if (action === 'toggle-theme') cycleTheme();
        }
      }]
    });
    vf.attach('#page-actions', {
      delegates: [{
        selector: '[data-action]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest('[data-action]');
          if (btn.getAttribute('data-action') === 'copy-link') copyText(buildShareUrl(), T('toastCopiedLink'));
          else askResetAll(btn);
        }
      }]
    });

    // Global open-guide buttons on each tab header
    document.addEventListener('click', function (e) {
      var btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-action="open-guide"]') : null;
      if (!btn) return;
      setMode('guide');
      window.scrollTo(0, 0);
    });

    // 2. Mode tabs (Simple / Detailed / General / Guide)
    modeTabsComp = vf.vfunc({
      render: function () {
        var tabs = [
          { id: 'simple', label: T('tabSimple'), badge: T('tabSimpleBadge'), controls: 'simple-view' },
          { id: 'detailed', label: T('tabDetailed'), badge: T('tabDetailedBadge'), controls: 'detailed-view' },
          { id: 'common', label: T('tabCommon'), badge: T('tabCommonBadge'), controls: 'common-view' },
          { id: 'guide', label: T('tabGuide'), badge: T('tabGuideBadge'), controls: 'guide-view' }
        ];
        return vf.html`${tabs.map(function (tab) {
          var active = ui.mode === tab.id;
          return vf.html`
            <button
              type="button"
              class="mode-tab"
              role="tab"
              data-action="switch-mode"
              data-value="${tab.id}"
              aria-selected="${String(active)}"
              aria-controls="${tab.controls}"
            >
              <span>${tab.label}</span>
              ${vf.vsBadge({ label: tab.badge, variant: active ? 'primary' : 'neutral' })}
            </button>`;
        })}`;
      },
      delegates: [{
        selector: '[data-action="switch-mode"]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest ? e.target.closest('[data-action="switch-mode"]') : e.target;
          var next = btn ? btn.getAttribute('data-value') : 'simple';
          setMode(next);
        }
      }]
    });
    modeTabsComp.mount('#mode-tabs-slot');

    // ---------------- Tab 1: Simple ----------------
    simpleLayerComp = vf.vfunc({
      render: function () {
        return vf.vsBadge({ label: T('simpleLayerBadge'), variant: 'primary' });
      }
    });
    simpleLayerComp.mount('#simple-layer-slot');

    simpleAppComp = vf.vfunc({
      render: function () {
        return vf.vsInput({
          id: 'simple-app-name',
          name: 'simpleAppName',
          label: T('simpleAppLabel'),
          placeholder: T('simpleAppPlaceholder'),
          value: simpleState.appName
        });
      },
      events: [{
        eventType: 'input',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'simpleAppName') return;
          simpleState.appName = target.value;
          recomputeSimple({ refreshQuickNames: true });
        }
      }]
    });
    simpleAppComp.mount('#simple-app-slot');

    simpleQuickNamesComp = vf.vfunc({
      render: function () {
        var list = ui.lang === 'en' ? I18n.EN_SIMPLE_APPS : Simple.QUICK_APP_NAMES;
        var current = String(simpleState.appName || '').trim();
        return vf.html`
          <span class="quick-name-label">${T('examplePrefix')}</span>
          ${list.map(function (name) {
            return vf.html`
              <button
                type="button"
                class="cat-chip"
                data-action="pick-app-name"
                data-value="${name}"
                aria-pressed="${String(current === name)}"
              >${name}</button>`;
          })}`;
      },
      delegates: [{
        selector: '[data-action="pick-app-name"]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest ? e.target.closest('[data-action="pick-app-name"]') : e.target;
          var name = btn ? btn.getAttribute('data-value') : '';
          if (!name) return;
          simpleState.appName = name;
          recomputeSimple({ refreshApp: true, refreshQuickNames: true });
        }
      }]
    });
    simpleQuickNamesComp.mount('#simple-quick-names-slot');

    simpleChecksComp = vf.vfunc({
      render: function () {
        return vf.html`
          <div class="simple-checks-groups">
            ${Simple.SIMPLE_GROUPS.map(function (group) {
              var enGrp = ui.lang === 'en' && I18n.EN_SIMPLE_GROUPS[group.id];
              var gTitle = enGrp ? enGrp.title : group.title;
              return vf.html`
                <div class="simple-group">
                  <p class="simple-group-title">${gTitle}</p>
                  <div class="check-pills" role="group" aria-label="${gTitle}">
                    ${group.items.map(function (item) {
                      var checked = simpleState.checked.indexOf(item.id) !== -1;
                      var enIt = enGrp && enGrp.items[item.id];
                      var iLabel = enIt ? enIt.label : item.label;
                      var inputEl = checked
                        ? vf.html`<input type="checkbox" name="simpleCheck" value="${item.id}" data-action="toggle-simple-check" checked>`
                        : vf.html`<input type="checkbox" name="simpleCheck" value="${item.id}" data-action="toggle-simple-check">`;
                      return vf.html`
                        <label class="check-pill" data-checked="${String(checked)}">
                          ${inputEl}
                          <span>${iLabel}</span>
                        </label>`;
                    })}
                  </div>
                </div>`;
            })}
          </div>`;
      },
      events: [{
        eventType: 'change',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'simpleCheck') return;
          var id = target.value;
          var idx = simpleState.checked.indexOf(id);
          if (target.checked && idx === -1) simpleState.checked.push(id);
          else if (!target.checked && idx !== -1) simpleState.checked.splice(idx, 1);
          var pill = target.closest ? target.closest('[data-checked]') : target.parentNode;
          if (pill && typeof pill.setAttribute === 'function') {
            pill.setAttribute('data-checked', String(!!target.checked));
          }
          recomputeSimple({});
        }
      }]
    });
    simpleChecksComp.mount('#simple-checks-slot');

    simpleDocsComp = vf.vfunc({
      render: function () {
        return vf.vsSwitch({
          id: 'simple-include-docs',
          name: 'simpleIncludeDocs',
          label: T('includeDocsLabel'),
          checked: !!simpleState.includeDocs
        });
      },
      events: [{
        eventType: 'change',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'simpleIncludeDocs') return;
          simpleState.includeDocs = !!target.checked;
          recomputeSimple({});
        }
      }]
    });
    simpleDocsComp.mount('#simple-docs-slot');

    simpleBadgesComp = vf.vfunc({
      render: function () {
        if (!lastSimple) return vf.html``;
        return vf.html`
          ${vf.vsBadge({ label: T('selectedCount', { n: lastSimple.selectedItems.length }), variant: 'primary' })}
          ${vf.vsBadge({ label: lastSimple.charCount + ' · ~' + lastSimple.estTokens + ' tok', variant: 'neutral' })}`;
      }
    });
    simpleBadgesComp.mount('#simple-badges-slot');

    simpleActionsComp = vf.vfunc({
      render: function () {
        return vf.vsButtonGroup({
          label: T('simpleOutputTitle'),
          buttons: [
            { label: T('copyPrompt'), variant: 'primary', size: 'sm', action: 'copy-simple', ref: 'copySimpleBtn' },
            { label: T('downloadMd'), variant: 'secondary', size: 'sm', action: 'download-simple', ref: 'downloadSimpleBtn' },
            { label: T('clearChecks'), variant: 'ghost', size: 'sm', action: 'clear-simple-checks', ref: 'clearSimpleBtn' }
          ]
        });
      },
      delegates: [
        {
          selector: '[data-action="copy-simple"]',
          eventType: 'click',
          onEvent: function () {
            if (lastSimple) copyText(lastSimple.text, T('toastCopiedPrompt'));
          }
        },
        {
          selector: '[data-action="download-simple"]',
          eventType: 'click',
          onEvent: function () { downloadSimpleMarkdown(); }
        },
        {
          selector: '[data-action="clear-simple-checks"]',
          eventType: 'click',
          onEvent: function () {
            simpleState.checked = [];
            recomputeSimple({ refreshChecks: true });
          }
        }
      ]
    });
    simpleActionsComp.mount('#simple-actions-slot');

    simplePreviewComp = vf.vfunc({
      render: function () {
        if (!lastSimple) return vf.html``;
        return vf.html`<pre id="simple-prompt-preview" class="prompt-code" tabindex="0">${lastSimple.text}</pre>`;
      }
    });
    simplePreviewComp.mount('#simple-preview-slot');

    // ---------------- Tab 2: Detailed (Simplified) ----------------
    presetCountComp = vf.vfunc({
      render: function () {
        var shown = filteredPresets().length;
        var total = Presets.PRESETS.length;
        var lbl = shown === total
          ? T('totalPresetsBadge', { total: total })
          : T('filteredPresetsBadge', { shown: shown, total: total });
        return vf.vsBadge({ label: lbl, variant: 'primary' });
      }
    });
    presetCountComp.mount('#preset-count-slot');

    presetCatSelectComp = vf.vfunc({
      render: function () {
        var options = Axes.CATEGORIES.map(function (c) {
          var label = (ui.lang === 'en' && I18n.EN_CATEGORIES[c.id]) ? I18n.EN_CATEGORIES[c.id] : c.label;
          return { value: c.id, label: label };
        });
        return vf.vsSelect({
          id: 'preset-cat-select',
          name: 'presetCat',
          label: T('catLabel'),
          value: ui.category,
          options: options
        });
      },
      events: [{
        eventType: 'change',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'presetCat') return;
          ui.category = target.value || 'all';
          refreshPresetList();
        }
      }]
    });
    presetCatSelectComp.mount('#preset-cat-select-slot');

    presetSearchComp = vf.vfSearchInput({
      id: 'preset-search',
      label: T('searchLabel'),
      placeholder: T('searchPlaceholder'),
      debounce: 120,
      onSearch: function (e) {
        ui.searchQuery = e && e.data ? String(e.data.value || '') : '';
        refreshPresetList();
      },
      onClear: function () {
        ui.searchQuery = '';
        refreshPresetList();
      }
    });
    presetSearchComp.mount('#preset-search-slot');

    presetGridComp = vf.vfunc({
      render: function () {
        var list = filteredPresets();
        if (!list.length) {
          return vf.vsEmptyState({
            title: T('emptyPresetTitle'),
            description: T('emptyPresetDesc'),
            action: vf.vsButton({ label: T('emptyPresetReset'), size: 'sm', action: 'clear-preset-filter' })
          });
        }
        return vf.html`
          <div class="preset-list" role="group" aria-label="${T('presetPickTitle')}">
            ${list.map(function (p) {
              var lp = localizedPreset(p);
              var selected = state.presetId === p.id;
              return vf.html`
                <button
                  type="button"
                  class="preset-row-btn"
                  data-action="pick-preset"
                  data-value="${p.id}"
                  aria-pressed="${String(selected)}"
                >
                  <span class="preset-row-main">
                    <span class="preset-row-id">${p.id}</span>
                    <span class="preset-row-text">
                      <span class="preset-row-title">${lp.title}</span>
                      <span class="preset-row-sub">${lp.subtitle}</span>
                    </span>
                  </span>
                  ${selected ? vf.vsBadge({ label: 'ON', variant: 'primary' }) : ''}
                </button>`;
            })}
          </div>`;
      },
      delegates: [
        {
          selector: '[data-action="pick-preset"]',
          eventType: 'click',
          onEvent: function (e) {
            var btn = e.target.closest ? e.target.closest('[data-action="pick-preset"]') : e.target;
            var id = btn ? btn.getAttribute('data-value') : '';
            if (id) selectPreset(id);
          }
        },
        {
          selector: '[data-action="clear-preset-filter"]',
          eventType: 'click',
          onEvent: function () {
            ui.searchQuery = '';
            ui.category = 'all';
            if (presetSearchComp) presetSearchComp.setState({ value: '' });
            if (presetCatSelectComp) presetCatSelectComp.refresh();
            refreshPresetList();
          }
        }
      ]
    });
    presetGridComp.mount('#preset-grid-slot');

    domainBtnComp = vf.vfSelectButton({
      id: 'axis-domain',
      label: T('domainModeLabel'),
      value: state.domainMode,
      options: Axes.DOMAIN_MODES.map(function (d) {
        var lbl = (ui.lang === 'en' && I18n.EN_DOMAINS[d.value]) ? I18n.EN_DOMAINS[d.value].label : d.label;
        return { value: d.value, label: lbl };
      }),
      onChange: function (e) {
        state.domainMode = e && e.data ? e.data.value : 'todo-standard';
        updateCustomDomainVisibility(true);
        recompute({});
      }
    });
    domainBtnComp.mount('#domain-select-slot');

    customDomainComp = vf.vfunc({
      render: function () {
        return vf.html`
          ${vf.vsInput({
            id: 'custom-app-name',
            name: 'customAppName',
            label: T('customAppLabel'),
            placeholder: T('customAppPlaceholder'),
            hint: T('customAppHint'),
            value: state.customAppName
          })}
          ${vf.vsTextarea({
            id: 'custom-features',
            name: 'customFeatures',
            label: T('customFeaturesLabel'),
            placeholder: T('customFeaturesPlaceholder'),
            rows: 3,
            value: state.customFeatures
          })}`;
      },
      events: [{
        eventType: 'input',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || typeof target.getAttribute !== 'function') return;
          var name = target.getAttribute('name');
          if (name === 'customAppName') { state.customAppName = target.value; recompute({}); }
          else if (name === 'customFeatures') { state.customFeatures = target.value; recompute({}); }
        }
      }]
    });
    customDomainComp.mount('#custom-domain-slot');
    updateCustomDomainVisibility(false);

    // Collapsible Advanced Header (1-line summary)
    advancedHeaderComp = vf.vfunc({
      render: function () {
        var summaryLine = [
          localizedAxisShort(Axes.LAYERS, I18n.EN_LAYERS, state.layer),
          localizedAxisShort(Axes.PLATFORMS, I18n.EN_PLATFORMS, state.platform),
          localizedAxisShort(Axes.STORAGES, I18n.EN_STORAGES, state.storage),
          localizedAxisShort(Axes.BACKENDS, I18n.EN_BACKENDS, state.backend),
          localizedAxisShort(Axes.LAYOUTS, I18n.EN_LAYOUTS, state.layout || 'single')
        ].join(' · ');
        return vf.html`
          <button
            type="button"
            id="advanced-toggle-title"
            class="advanced-toggle-btn"
            data-action="toggle-advanced"
            aria-expanded="${String(ui.advancedOpen)}"
            aria-controls="advanced-body-slot"
          >
            <span class="advanced-toggle-left">
              <span class="advanced-toggle-title">${T('advancedToggleTitle')}</span>
              <span class="advanced-summary-line">${summaryLine}</span>
            </span>
            ${vf.vsBadge({ label: ui.advancedOpen ? (ui.lang === 'en' ? 'Hide' : '접기') : (ui.lang === 'en' ? 'Customize' : '펼치기'), variant: 'neutral' })}
          </button>`;
      },
      delegates: [{
        selector: '[data-action="toggle-advanced"]',
        eventType: 'click',
        onEvent: function () { setAdvancedOpen(!ui.advancedOpen); }
      }]
    });
    advancedHeaderComp.mount('#advanced-header-slot');

    layerBtnComp = vf.vfSelectButton({
      id: 'axis-layer',
      label: T('layerLabel'),
      value: state.layer,
      options: Axes.LAYERS.map(function (l) {
        var lbl = (ui.lang === 'en' && I18n.EN_LAYERS[l.value]) ? I18n.EN_LAYERS[l.value].shortLabel : l.shortLabel;
        return { value: l.value, label: lbl };
      }),
      onChange: function (e) {
        state.layer = e && e.data ? e.data.value : 'layer2';
        recompute({ refreshPresets: true });
      }
    });
    layerBtnComp.mount('#layer-select-slot');

    axesSelectsComp = vf.vfunc({
      render: function () {
        return vf.html`
          <div class="axes-selects-grid">
            ${vf.vsSelect({ id: 'axis-platform', name: 'platform', label: T('platformLabel'), value: state.platform, options: localizedAxisOptions(Axes.PLATFORMS, I18n.EN_PLATFORMS) })}
            ${vf.vsSelect({ id: 'axis-storage', name: 'storage', label: T('storageLabel'), value: state.storage, options: localizedAxisOptions(Axes.STORAGES, I18n.EN_STORAGES) })}
            ${vf.vsSelect({ id: 'axis-backend', name: 'backend', label: T('backendLabel'), value: state.backend, options: localizedAxisOptions(Axes.BACKENDS, I18n.EN_BACKENDS) })}
            ${vf.vsSelect({ id: 'axis-layout', name: 'layout', label: T('layoutLabel'), value: state.layout || 'single', options: localizedAxisOptions(Axes.LAYOUTS, I18n.EN_LAYOUTS) })}
          </div>`;
      },
      events: [{
        eventType: 'change',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || typeof target.getAttribute !== 'function') return;
          var name = target.getAttribute('name');
          if (name === 'platform' || name === 'storage' || name === 'backend' || name === 'layout') {
            state[name] = target.value;
            recompute({ refreshPresets: true });
          }
        }
      }]
    });
    axesSelectsComp.mount('#axes-selects-slot');

    optionsComp = vf.vfunc({
      render: function () {
        return vf.html`
          <div class="options-group">
            <p class="options-title">${T('optionsTitle')}</p>
            <div class="options-grid">
              ${Axes.OPTION_DEFS.map(function (opt) {
                var enOpt = ui.lang === 'en' && I18n.EN_OPTIONS[opt.key];
                return vf.html`
                  <div class="option-item">
                    ${vf.vsSwitch({
                      id: 'opt-' + opt.key,
                      name: opt.key,
                      label: enOpt ? enOpt.label : opt.label,
                      checked: !!state.options[opt.key]
                    })}
                    <p class="option-hint">${enOpt ? enOpt.hint : opt.hint}</p>
                  </div>`;
              })}
            </div>
          </div>`;
      },
      events: [{
        eventType: 'change',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || typeof target.getAttribute !== 'function') return;
          var key = target.getAttribute('name');
          if (key && Object.prototype.hasOwnProperty.call(state.options, key)) {
            state.options[key] = !!target.checked;
            recompute({});
          }
        }
      }]
    });
    optionsComp.mount('#options-slot');

    alertsComp = vf.vfunc({
      render: function () {
        if (!lastComposed || !lastComposed.evaluation.alerts.length) return vf.html``;
        var alerts = lastComposed.evaluation.alerts;
        return vf.html`
          <div class="alerts-stack">
            ${alerts.map(function (a) {
              return vf.html`
                <div class="alert-wrap">
                  ${vf.vsAlert({ variant: a.severity, title: a.title, message: a.message })}
                  ${a.fix ? vf.html`
                    <div class="alert-fix-row">
                      ${vf.vsButton({
                        label: T('autoFixPrefix') + a.fix.label,
                        size: 'sm',
                        variant: a.severity === 'danger' ? 'primary' : 'secondary',
                        action: 'apply-fix',
                        ref: a.id
                      })}
                    </div>` : ''}
                </div>`;
            })}
          </div>`;
      },
      delegates: [{
        selector: '[data-action="apply-fix"]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest ? e.target.closest('[data-action="apply-fix"]') : e.target;
          var id = btn ? btn.getAttribute('data-ref') : '';
          if (id) applyAlertFix(id);
        }
      }]
    });
    alertsComp.mount('#alerts-slot');

    outputModeComp = vf.vfSelectButton({
      id: 'output-mode',
      label: T('outputModeLabel'),
      value: ui.outputTab,
      options: [
        { value: 'quick', label: T('tabQuick') },
        { value: 'structured', label: T('tabStructured') },
        { value: 'rules', label: T('tabRules') }
      ],
      onChange: function (e) {
        ui.outputTab = e && e.data ? e.data.value : 'quick';
        if (outputBadgesComp) outputBadgesComp.refresh();
        if (outputBodyComp) outputBodyComp.refresh();
        syncHistoryUrl();
      }
    });
    outputModeComp.mount('#output-mode-slot');

    outputActionsComp = vf.vfunc({
      render: function () {
        return vf.vsButtonGroup({
          label: T('detailedOutputTitle'),
          buttons: [
            { label: T('copyPrompt'), variant: 'primary', size: 'sm', action: 'copy-prompt', ref: 'copyPromptBtn' },
            { label: T('downloadMd'), variant: 'secondary', size: 'sm', action: 'download-md', ref: 'downloadMdBtn' }
          ]
        });
      },
      delegates: [
        {
          selector: '[data-action="copy-prompt"]',
          eventType: 'click',
          onEvent: function () {
            if (!lastComposed) return;
            var text = ui.outputTab === 'structured' ? lastComposed.structured : lastComposed.quick;
            copyText(text, T('toastCopiedPrompt'));
          }
        },
        {
          selector: '[data-action="download-md"]',
          eventType: 'click',
          onEvent: function () { downloadMarkdown(); }
        }
      ]
    });
    outputActionsComp.mount('#output-actions-slot');

    outputBadgesComp = vf.vfunc({
      render: function () {
        if (!lastComposed) return vf.html``;
        var sum = lastComposed.summary;
        var isStructured = ui.outputTab === 'structured';
        var chars = isStructured ? sum.charCountStructured : sum.charCountQuick;
        var tokens = isStructured ? sum.estTokensStructured : sum.estTokensQuick;
        return vf.html`
          ${vf.vsBadge({
            label: lastComposed.matchedPreset ? T('presetBadgePrefix') + lastComposed.matchedPreset.id : T('customBadgeLabel'),
            variant: lastComposed.matchedPreset ? 'primary' : 'info'
          })}
          ${vf.vsBadge({ label: chars + ' · ~' + tokens + ' tok', variant: 'neutral' })}
          ${vf.vsBadge({
            label: T('guardrailBadge', { n: sum.guardrailCount }),
            variant: lastComposed.evaluation.flags.hasConflict ? 'danger' : 'success',
            dot: true
          })}`;
      }
    });
    outputBadgesComp.mount('#output-badges-slot');

    outputBodyComp = vf.vfunc({
      render: function () {
        if (!lastComposed) return vf.html``;
        if (ui.outputTab === 'rules') {
          var sum = lastComposed.summary;
          var ev = lastComposed.evaluation;
          return vf.html`
            <div class="rules-summary" id="rules-summary">
              ${vf.vsDescriptions({
                columns: 2,
                title: T('rulesSummaryTitle'),
                items: [
                  { label: T('rulesLayer'), value: sum.layer },
                  { label: T('rulesDomain'), value: sum.appName },
                  { label: T('rulesPlatform'), value: sum.platform },
                  { label: T('rulesStorage'), value: sum.storage },
                  { label: T('rulesBackend'), value: sum.backend },
                  { label: T('rulesLayout'), value: sum.layout },
                  { label: T('rulesStatus'), value: vf.vsBadge({ label: ev.flags.hasConflict ? T('statusConflict') : T('statusOk'), variant: ev.flags.hasConflict ? 'danger' : 'success' }) }
                ]
              })}
              <div class="csp-box">
                <p class="csp-box-label">${T('cspHeaderLabel')}</p>
                <code class="csp-code" id="csp-preview">${ev.cspHeaderString}</code>
              </div>
              <ul class="csp-list">
                ${ev.cspParts.map(function (p) {
                  return vf.html`
                    <li>
                      <span class="csp-dir">${p.directive} ${p.value}</span>
                      <span class="csp-reason">${p.reason}</span>
                    </li>`;
                })}
              </ul>
            </div>`;
        }
        var promptText = ui.outputTab === 'structured' ? lastComposed.structured : lastComposed.quick;
        return vf.html`<pre id="prompt-preview" class="prompt-code" tabindex="0">${promptText}</pre>`;
      }
    });
    outputBodyComp.mount('#output-body-slot');

    extraComp = vf.vfunc({
      render: function () {
        if (!lastComposed) return vf.html``;
        var pitfallsContent = vf.html`
          <ul class="pitfall-list">
            ${lastComposed.pitfalls.map(function (item) { return vf.html`<li>${item}</li>`; })}
          </ul>`;
        var followupsContent = vf.html`
          <ul class="followup-list">
            ${lastComposed.followUps.map(function (line, idx) {
              return vf.html`
                <li class="followup-item">
                  <span>${line}</span>
                  ${vf.vsButton({ label: T('copyBtn'), size: 'sm', variant: 'ghost', action: 'copy-followup', ref: String(idx) })}
                </li>`;
            })}
          </ul>`;
        return vf.vsAccordion({
          id: 'extra-accordion',
          headingLevel: 3,
          open: ui.openAccordion,
          items: [
            { id: 'pitfalls', title: T('pitfallsTitle', { n: lastComposed.pitfalls.length }), content: pitfallsContent },
            { id: 'followups', title: T('followupsTitle', { n: lastComposed.followUps.length }), content: followupsContent }
          ]
        });
      },
      delegates: [
        {
          selector: '[data-action="toggle"]',
          eventType: 'click',
          onEvent: function (e) {
            var btn = e.target.closest ? e.target.closest('[data-action="toggle"]') : e.target;
            var id = btn ? btn.getAttribute('data-value') : '';
            if (!id) return;
            var idx = ui.openAccordion.indexOf(id);
            if (idx === -1) ui.openAccordion.push(id);
            else ui.openAccordion.splice(idx, 1);
            extraComp.refresh();
          }
        },
        {
          selector: '[data-action="copy-followup"]',
          eventType: 'click',
          onEvent: function (e) {
            var btn = e.target.closest ? e.target.closest('[data-action="copy-followup"]') : e.target;
            var idx = Number(btn ? btn.getAttribute('data-ref') : -1);
            if (lastComposed && lastComposed.followUps[idx]) {
              copyText(lastComposed.followUps[idx], T('toastCopiedFollowup'));
            }
          }
        }
      ]
    });
    extraComp.mount('#extra-slot');

    // ---------------- Tab 3: General (Common) ----------------
    commonBadgeComp = vf.vfunc({
      render: function () { return vf.vsBadge({ label: T('commonBadge'), variant: 'info' }); }
    });
    commonBadgeComp.mount('#common-badge-slot');

    commonTasksComp = vf.vfunc({
      render: function () {
        return vf.html`${Common.TASK_TYPES.map(function (t) {
          var active = commonState.taskType === t.id;
          var enTask = ui.lang === 'en' && I18n.EN_COMMON_TASKS[t.id];
          return vf.html`
            <button
              type="button"
              class="cat-chip"
              data-action="pick-common-task"
              data-value="${t.id}"
              aria-pressed="${String(active)}"
            >${enTask ? enTask.label : t.label}</button>`;
        })}`;
      },
      delegates: [{
        selector: '[data-action="pick-common-task"]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest ? e.target.closest('[data-action="pick-common-task"]') : e.target;
          commonState.taskType = (btn && btn.getAttribute('data-value')) || 'build';
          recomputeCommon({ refreshTasks: true });
        }
      }]
    });
    commonTasksComp.mount('#common-tasks-slot');

    commonSubjectComp = vf.vfunc({
      render: function () {
        return vf.vsInput({
          id: 'common-subject',
          name: 'commonSubject',
          label: T('commonSubjectLabel'),
          placeholder: T('commonSubjectPlaceholder'),
          value: commonState.subject
        });
      },
      events: [{
        eventType: 'input',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'commonSubject') return;
          commonState.subject = target.value;
          recomputeCommon({ refreshQuickSubjects: true });
        }
      }]
    });
    commonSubjectComp.mount('#common-subject-slot');

    commonQuickSubjectsComp = vf.vfunc({
      render: function () {
        var list = ui.lang === 'en' ? I18n.EN_COMMON_SUBJECTS : Common.QUICK_SUBJECTS;
        var current = String(commonState.subject || '').trim();
        return vf.html`
          <span class="quick-name-label">${T('examplePrefix')}</span>
          ${list.map(function (name) {
            return vf.html`
              <button
                type="button"
                class="cat-chip"
                data-action="pick-common-subject"
                data-value="${name}"
                aria-pressed="${String(current === name)}"
              >${name}</button>`;
          })}`;
      },
      delegates: [{
        selector: '[data-action="pick-common-subject"]',
        eventType: 'click',
        onEvent: function (e) {
          var btn = e.target.closest ? e.target.closest('[data-action="pick-common-subject"]') : e.target;
          var name = btn ? btn.getAttribute('data-value') : '';
          if (!name) return;
          commonState.subject = name;
          recomputeCommon({ refreshSubject: true, refreshQuickSubjects: true });
        }
      }]
    });
    commonQuickSubjectsComp.mount('#common-quick-subjects-slot');

    commonNotesComp = vf.vfunc({
      render: function () {
        return vf.vsTextarea({
          id: 'common-notes',
          name: 'commonNotes',
          label: T('commonNotesLabel'),
          placeholder: T('commonNotesPlaceholder'),
          rows: 2,
          value: commonState.notes
        });
      },
      events: [{
        eventType: 'input',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'commonNotes') return;
          commonState.notes = target.value;
          recomputeCommon({});
        }
      }]
    });
    commonNotesComp.mount('#common-notes-slot');

    commonChecksComp = vf.vfunc({
      render: function () {
        return vf.html`
          <div class="simple-checks-groups">
            ${Common.COMMON_GROUPS.map(function (group) {
              var enGrp = ui.lang === 'en' && I18n.EN_COMMON_GROUPS[group.id];
              var gTitle = enGrp ? enGrp.title : group.title;
              return vf.html`
                <div class="simple-group">
                  <p class="simple-group-title">${gTitle}</p>
                  <div class="check-pills" role="group" aria-label="${gTitle}">
                    ${group.items.map(function (item) {
                      var checked = commonState.checked.indexOf(item.id) !== -1;
                      var enIt = enGrp && enGrp.items[item.id];
                      var iLabel = enIt ? enIt.label : item.label;
                      var inputEl = checked
                        ? vf.html`<input type="checkbox" name="commonCheck" value="${item.id}" data-action="toggle-common-check" checked>`
                        : vf.html`<input type="checkbox" name="commonCheck" value="${item.id}" data-action="toggle-common-check">`;
                      return vf.html`
                        <label class="check-pill" data-checked="${String(checked)}">
                          ${inputEl}
                          <span>${iLabel}</span>
                        </label>`;
                    })}
                  </div>
                </div>`;
            })}
          </div>`;
      },
      events: [{
        eventType: 'change',
        onEvent: function (e) {
          var target = e.event.target;
          if (!target || target.getAttribute('name') !== 'commonCheck') return;
          var id = target.value;
          var idx = commonState.checked.indexOf(id);
          if (target.checked && idx === -1) commonState.checked.push(id);
          else if (!target.checked && idx !== -1) commonState.checked.splice(idx, 1);
          var pill = target.closest ? target.closest('[data-checked]') : target.parentNode;
          if (pill && typeof pill.setAttribute === 'function') {
            pill.setAttribute('data-checked', String(!!target.checked));
          }
          recomputeCommon({});
        }
      }]
    });
    commonChecksComp.mount('#common-checks-slot');

    commonBadgesComp = vf.vfunc({
      render: function () {
        if (!lastCommon) return vf.html``;
        return vf.html`
          ${vf.vsBadge({ label: T('selectedCount', { n: lastCommon.selectedItems.length }), variant: 'primary' })}
          ${vf.vsBadge({ label: lastCommon.charCount + ' · ~' + lastCommon.estTokens + ' tok', variant: 'neutral' })}`;
      }
    });
    commonBadgesComp.mount('#common-badges-slot');

    commonActionsComp = vf.vfunc({
      render: function () {
        return vf.vsButtonGroup({
          label: T('commonOutputTitle'),
          buttons: [
            { label: T('copyPrompt'), variant: 'primary', size: 'sm', action: 'copy-common', ref: 'copyCommonBtn' },
            { label: T('downloadMd'), variant: 'secondary', size: 'sm', action: 'download-common', ref: 'downloadCommonBtn' },
            { label: T('clearChecks'), variant: 'ghost', size: 'sm', action: 'clear-common-checks', ref: 'clearCommonBtn' }
          ]
        });
      },
      delegates: [
        {
          selector: '[data-action="copy-common"]',
          eventType: 'click',
          onEvent: function () { if (lastCommon) copyText(lastCommon.text, T('toastCopiedPrompt')); }
        },
        {
          selector: '[data-action="download-common"]',
          eventType: 'click',
          onEvent: function () { downloadCommonMarkdown(); }
        },
        {
          selector: '[data-action="clear-common-checks"]',
          eventType: 'click',
          onEvent: function () {
            commonState.checked = [];
            recomputeCommon({ refreshChecks: true });
          }
        }
      ]
    });
    commonActionsComp.mount('#common-actions-slot');

    commonPreviewComp = vf.vfunc({
      render: function () {
        if (!lastCommon) return vf.html``;
        return vf.html`<pre id="common-prompt-preview" class="prompt-code" tabindex="0">${lastCommon.text}</pre>`;
      }
    });
    commonPreviewComp.mount('#common-preview-slot');

    // ---------------- Tab 4: Guide (Manual + 1-Click Recipes) ----------------
    guideComp = vf.vfunc({
      render: function () {
        var dict = I18n.UI[ui.lang] || I18n.UI.ko;
        var aiDocHref = siteHref('ai');
        return vf.html`
          <div class="guide-stack">
            <section class="section-card">
              <div class="section-head">
                <div>
                  <h2>${dict.guideHeroTitle}</h2>
                  <p class="section-desc">${dict.guideHeroLead}</p>
                </div>
              </div>
              <h3 class="extra-title">${dict.guidePickTitle}</h3>
              <div class="guide-cards-grid">
                ${dict.guideCards.map(function (c) {
                  return vf.html`
                    <article class="guide-card">
                      ${vf.vsBadge({ label: c.badge, variant: c.tab === 'simple' ? 'primary' : 'neutral' })}
                      <h3>${c.title}</h3>
                      <p>${c.desc}</p>
                      <div>
                        ${vf.vsButton({ label: c.openLabel, size: 'sm', variant: 'secondary', action: 'guide-open-tab', ref: c.tab })}
                      </div>
                    </article>`;
                })}
              </div>
            </section>

            <section class="section-card">
              <h3 class="extra-title">${dict.guideFlowTitle}</h3>
              <ol class="guide-steps">
                ${dict.guideSteps.map(function (s) {
                  return vf.html`
                    <li class="guide-step">
                      <span class="guide-step-num">${s.num}</span>
                      <h3>${s.title}</h3>
                      <p>${s.desc}</p>
                    </li>`;
                })}
              </ol>
            </section>

            <section class="section-card">
              <h3 class="extra-title">${dict.guideRecipesTitle}</h3>
              <div class="recipe-grid">
                ${dict.guideRecipes.map(function (r) {
                  return vf.html`
                    <article class="recipe-card">
                      <h3>${r.title}</h3>
                      <p>${r.desc}</p>
                      <div>
                        ${vf.vsButton({ label: dict.guideApplyRecipe, size: 'sm', variant: 'primary', action: 'apply-recipe', ref: r.id })}
                      </div>
                    </article>`;
                })}
              </div>
            </section>

            <section class="section-card">
              <h3 class="extra-title">${dict.guideCheckTitle}</h3>
              <ul class="guide-checklist">
                ${dict.guideChecklist.map(function (item) { return vf.html`<li>${item}</li>`; })}
              </ul>
              <a class="vf-button guide-link" data-variant="secondary" data-size="sm" href="${aiDocHref}" rel="noopener">${dict.guideAiDocLink}</a>
            </section>
          </div>`;
      },
      delegates: [
        {
          selector: '[data-action="guide-open-tab"]',
          eventType: 'click',
          onEvent: function (e) {
            var btn = e.target.closest ? e.target.closest('[data-action="guide-open-tab"]') : e.target;
            var tab = btn ? btn.getAttribute('data-ref') : 'simple';
            setMode(tab);
            window.scrollTo(0, 0);
          }
        },
        {
          selector: '[data-action="apply-recipe"]',
          eventType: 'click',
          onEvent: function (e) {
            var btn = e.target.closest ? e.target.closest('[data-action="apply-recipe"]') : e.target;
            var id = btn ? btn.getAttribute('data-ref') : '';
            if (id) applyRecipe(id);
          }
        }
      ]
    });
    guideComp.mount('#guide-slot');

    toast = vf.vfToast({ position: 'bottom-end' });
  }

  // The vfunc-class version for the layer 3 prompts. Opened as a file there is no fetch, and the
  // prompts then name vfunc-class without a number.
  function loadClassVersion() {
    if (window.location.protocol === 'file:') return;
    window.fetch('../../layer3/dist/vfunc-class.meta.json').then(function (res) {
      return res.ok ? res.json() : null;
    }).then(function (meta) {
      if (!meta || !/^\d+\.\d+\.\d+/.test(String(meta.version))) return;
      Axes.VFUNC_META.classVersion = String(meta.version);
      recompute({});
    }).catch(function () {
      // Keep the prompts without the number
    });
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  vf.i18n.setup({
    locales: ['ko', 'en'],
    fallback: 'en',
    persist: false
  }).then(function () {
    vf.i18n.set(ui.lang);
    applyQueryParams();
    mountAll();
    syncStaticChrome();
    setAdvancedOpen(false);
    recompute({
      syncSelectButtons: true,
      refreshPresets: true,
      refreshAxes: true,
      refreshOptions: true,
      refreshCustomSlot: true
    });
    recomputeSimple({
      refreshApp: true,
      refreshQuickNames: true,
      refreshChecks: true,
      refreshDocs: true
    });
    recomputeCommon({
      refreshTasks: true,
      refreshSubject: true,
      refreshQuickSubjects: true,
      refreshNotes: true,
      refreshChecks: true
    });
    setMode(ui.mode);
    loadClassVersion();

    window.promptBuilder = {
      getLang: function () { return ui.lang; },
      setLang: setLang,
      getMode: function () { return ui.mode; },
      setMode: setMode,
      getSimpleState: function () { return simpleState; },
      getSimpleComposed: function () { return lastSimple; },
      getCommonState: function () { return commonState; },
      getCommonComposed: function () { return lastCommon; },
      getState: function () { return state; },
      getComposed: function () { return lastComposed; },
      selectPreset: selectPreset,
      ready: true
    };
  }).catch(function (err) {
    var el = document.getElementById('simple-preview-slot');
    if (el) el.textContent = 'Init error: ' + (err && err.message ? err.message : String(err));
  });
})();
