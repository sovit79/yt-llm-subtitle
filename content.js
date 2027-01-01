(() => {
  'use strict';
  if (window.__ytLlmSubtitleInstalled) return;
  window.__ytLlmSubtitleInstalled = true;

  const L = globalThis.YTSubLib;
  if (!L) {
    console.error('[YT LLM Subtitle] lib.js is missing');
    return;
  }

  // ---------------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------------
  const YT_URL_RE = /^https?:\/\/(www\.|m\.)?youtube\.com\//i;
  const LANGS = [
    ['auto', '원본 언어 자동'],
    ['ko', '한국어'],
    ['en', '영어'],
    ['ja', '일본어'],
    ['zh', '중국어(간체)'],
    ['zh-Hant', '중국어(번체)'],
    ['es', '스페인어'],
    ['fr', '프랑스어'],
    ['de', '독일어'],
    ['ru', '러시아어'],
    ['vi', '베트남어'],
    ['th', '태국어'],
    ['id', '인도네시아어'],
    ['pt', '포르투갈어'],
    ['it', '이탈리아어'],
    ['ar', '아랍어'],
    ['hi', '힌디어'],
    ['tr', '터키어'],
    ['nl', '네덜란드어'],
    ['pl', '폴란드어'],
    ['sv', '스웨덴어'],
    ['uk', '우크라이나어'],
    ['cs', ''],
    ['sk', ''],
    ['hu', ''],
    ['ro', ''],
    ['bg', ''],
    ['hr', ''],
    ['sr', ''],
    ['sl', ''],
    ['el', ''],
    ['he', ''],
    ['da', ''],
    ['fi', ''],
    ['no', ''],
    ['lt', ''],
    ['lv', ''],
    ['et', ''],
    ['is', ''],
    ['ms', ''],
    ['fil', ''],
    ['bn', ''],
    ['ta', ''],
    ['te', ''],
    ['ml', ''],
    ['kn', ''],
    ['mr', ''],
    ['gu', ''],
    ['pa', ''],
    ['ur', ''],
    ['fa', ''],
    ['sw', ''],
    ['am', ''],
    ['ka', ''],
    ['hy', ''],
    ['az', ''],
    ['kk', ''],
    ['uz', ''],
    ['mn', ''],
    ['my', ''],
    ['km', ''],
    ['lo', ''],
    ['ne', ''],
    ['si', ''],
    ['af', ''],
    ['zu', ''],
    ['ca', ''],
    ['eu', ''],
    ['gl', ''],
    ['cy', ''],
    ['ga', ''],
    ['mt', ''],
    ['lb', ''],
    ['bs', ''],
    ['mk', ''],
    ['sq', ''],
    ['be', ''],
    ['ky', ''],
    ['tg', ''],
    ['ps', ''],
    ['ha', ''],
    ['yo', ''],
    ['ig', ''],
    ['so', ''],
    ['mg', ''],
    ['eo', ''],
    ['la', ''],
    ['jv', ''],
    ['su', ''],
    ['ceb', ''],
    ['haw', ''],
    ['ku', ''],
    ['sd', ''],
    ['or', ''],
    ['as', ''],
    ['bo', ''],
    ['dz', ''],
    ['ti', ''],
    ['om', ''],
    ['rw', ''],
    ['sn', ''],
    ['ny', ''],
    ['xh', ''],
    ['st', ''],
    ['tn', ''],
    ['ts', ''],
    ['ve', ''],
    ['ss', ''],
  ];
  // Non-Korean UI: show each language name in the user's own language, not Korean.
  if (globalThis.YTSubI18n && YTSubI18n.lang !== 'ko') {
    for (const x of LANGS) x[1] = x[0] === 'auto' ? YTSubI18n.t('원본 언어 자동') : YTSubI18n.displayLangName(x[0]);
  }
  const TARGET_LANGS = LANGS.filter((x) => x[0] !== 'auto');
  const TRANSLATION_STYLES = [
    ['default', '기본 (자연스러운 자막)'],
    ['cute', '귀엽게 (애교·발랄하게)'],
    ['ssangnamja', '쌍남자 (상남자·터프하게)'],
    ['casual', '반말·친근하게'],
    ['polite', '존댓말·격식 있게'],
    ['witty', '재치·밈 말투'],
    ['concise', '핵심만 초간결하게'],
    ['custom', '직접 입력']
  ];
  const STYLE_IDS = TRANSLATION_STYLES.map((x) => x[0]);

  const DEFAULTS = {
    apiUrl: 'https://api.openai.com/v1',
    model: '',
    apiKey: '',
    providerId: 'custom',
    providerStates: {},
    savedPresets: [],
    sourceLang: 'auto',
    targetLang: 'user',
    translationStyle: 'default',
    styleCustom: '',
    displayMode: 'both',
    fontSize: 26,
    subWidth: 0,
    maxChars: 48,
    bottomPos: 8,
    bgOpacity: 62,
    syncMs: 0,
    preciseSync: true,
    autoRun: true,
    enabled: true
  };

  const LANG_LABELS = {
    ko: '한국어',
    en: '영어',
    ja: '일본어',
    zh: '중국어(간체)',
    'zh-hans': '중국어(간체)',
    'zh-cn': '중국어(간체)',
    'zh-hant': '중국어(번체)',
    'zh-tw': '중국어(번체)',
    'zh-hk': '중국어(번체)',
    es: '스페인어',
    fr: '프랑스어',
    de: '독일어',
    ru: '러시아어',
    vi: '베트남어',
    th: '태국어',
    id: '인도네시아어',
    pt: '포르투갈어',
    it: '이탈리아어',
    ar: '아랍어',
    hi: '힌디어',
    tr: '터키어',
    nl: '네덜란드어',
    pl: '폴란드어',
    sv: '스웨덴어',
    uk: '우크라이나어'
  };

  const CACHE_KEY = 'ytSubCache';
  const CACHE_SCHEMA = 'v6';
  const PARTIAL_KEY = 'ytSubPartial';
  const SETTINGS_KEY = 'ytSubSettings';
  const MAX_CACHE_ENTRIES = 12;
  const MAX_CHUNK_CUES = 32;
  const STORE_URL = 'https://chromewebstore.google.com/detail/lcnnjnpklglmiialealiahhmibmnjadf';
  const REVIEW_URL = STORE_URL + '/reviews';
  const RATE_KEY = 'ytSubRateState';
  const MAX_CHUNK_CHARS = 3000;
  const TRANSLATE_CONCURRENCY = 3;

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  let settings = Object.assign({}, DEFAULTS);
  const state = {
    videoId: null,
    title: '',
    tracks: [],
    track: null,
    defaultAudioLanguage: '',
    cues: [],
    translations: [],
    sameLang: false,
    loading: false,
    status: '준비 중…',
    statusKind: 'idle',
    creditsLeft: null,
    creditsUnlimited: false,
    estimateOnly: false
  };
  let currentJobId = null;
  let jobSeq = 0;
  let reqSeq = 0;
  let lastVideoId = null;
  let scheduledTimer = null;
  let lastPayload = null;

  // DOM refs (shadow roots)
  let videoHost, videoShadow, panelHost, panelShadow;
  let subsEl, origEl, transEl, fabBtn, toggleSubsBtn, panelEl;
  let panelOpen = false;
  let lastRenderKey = '';
  let lastSyncPreview = '';
  let lastRect = { l: -1, t: -1, w: -1, h: -1 };
  let lastSubW = -1;
  let lastPlaying = null;
  let hermesCatalog = { providers: [] };
  let progEl = null;
  let progTextEl = null;
  let progCloseBtn = null;
  let lastProgRaw = '';
  let dismissedProgErr = '';

  const pageResponses = new Map();

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function normSettings(raw) {
    const s = Object.assign({}, DEFAULTS, raw || {});
    s.apiUrl = String(s.apiUrl || '').trim();
    s.model = String(s.model || '').trim();
    s.apiKey = String(s.apiKey || '').trim();
    if (!LANGS.some((x) => x[0] === s.sourceLang)) s.sourceLang = 'auto';
    if (raw && raw.langAutoMigratedV2 !== true && (raw.targetLang === 'ko' || raw.targetLang == null)) {
      s.targetLang = 'user';
    }
    s.langAutoMigratedV2 = true;
    if (s.targetLang !== 'user') {
      const hit = TARGET_LANGS.find((x) => x[0].toLowerCase() === String(s.targetLang).toLowerCase());
      s.targetLang = hit ? hit[0] : 'user';
    }
    s.translationStyle = STYLE_IDS.includes(s.translationStyle) ? s.translationStyle : 'default';
    s.styleCustom = String(s.styleCustom || '').trim().slice(0, 300);
    if (!['both', 'translated', 'original'].includes(s.displayMode)) s.displayMode = 'both';
    s.fontSize = clampNum(s.fontSize, 14, 56, DEFAULTS.fontSize);
    s.subWidth = clampNum(s.subWidth, 0, 100, DEFAULTS.subWidth);
    s.maxChars = clampNum(s.maxChars, 16, 80, DEFAULTS.maxChars);
    s.bottomPos = clampNum(s.bottomPos, 0, 60, DEFAULTS.bottomPos);
    s.bgOpacity = clampNum(s.bgOpacity, 0, 100, DEFAULTS.bgOpacity);
    s.syncMs = clampNum(s.syncMs, -5000, 5000, DEFAULTS.syncMs);
    s.preciseSync = s.preciseSync !== false;
    s.autoRun = !!s.autoRun;
    s.enabled = s.enabled !== false;
    s.providerId = String(s.providerId || 'custom');
    s.providerStates =
      s.providerStates && typeof s.providerStates === 'object' && !Array.isArray(s.providerStates)
        ? s.providerStates
        : {};
    s.savedPresets = Array.isArray(s.savedPresets)
      ? s.savedPresets
          .filter((p) => p && typeof p === 'object' && p.id)
          .map((p) => ({
            id: String(p.id),
            name: String(p.name || '내 LLM'),
            apiUrl: String(p.apiUrl || '').trim(),
            model: String(p.model || '').trim(),
            apiKey: String(p.apiKey || '').trim()
          }))
      : [];
    return s;
  }

  function langLabel(code) {
    const k = String(code || '').toLowerCase();
    if (!k) return '원본';
    if (globalThis.YTSubI18n && YTSubI18n.lang !== 'ko') {
      const n = YTSubI18n.displayLangName(k);
      if (n && n !== k) return n;
    }
    return LANG_LABELS[k] || LANG_LABELS[k.split('-')[0]] || String(code);
  }

  function detectUserTargetLang() {
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return L.pickTargetLangForLocale(nav, TARGET_LANGS.map((x) => x[0]));
  }

  function effectiveTargetLang() {
    if (settings.targetLang === 'user') return detectUserTargetLang();
    return TARGET_LANGS.some((x) => x[0] === settings.targetLang)
      ? settings.targetLang
      : detectUserTargetLang();
  }

  function targetLangLabel(target) {
    if (target === 'user') return `사용자 언어 (${langLabel(detectUserTargetLang())})`;
    const hit = TARGET_LANGS.find((x) => x[0] === target);
    return hit ? hit[1] : langLabel(target);
  }

  function sourceLangLabel(source) {
    const hit = LANGS.find((x) => x[0] === source);
    return hit ? hit[1] : langLabel(source);
  }

  function sameLanguage(trackCode, target) {
    return L.sameLanguage(trackCode, target);
  }

  function hasExtensionContext() {
    try {
      return (
        typeof chrome !== 'undefined' &&
        !!chrome &&
        !!chrome.runtime &&
        !!chrome.runtime.id &&
        !!chrome.storage &&
        !!chrome.storage.local
      );
    } catch (e) {
      return false;
    }
  }

  function hasLLMConfig() {
    return !!(settings.apiUrl && settings.model && settings.apiKey);
  }

  function getVideoIdFromUrl(href) {
    try {
      const u = new URL(href || location.href);
      if (u.pathname === '/watch') return u.searchParams.get('v') || '';
      const m = u.pathname.match(/^\/(shorts|live|embed)\/([\w-]{6,})/);
      if (m) return m[2];
    } catch (e) {
      /* ignore */
    }
    return '';
  }

  function getVideoEl() {
    return (
      document.querySelector('video.html5-main-video') ||
      document.querySelector('video') ||
      null
    );
  }

  // ---------------------------------------------------------------------------
  // Settings storage
  // ---------------------------------------------------------------------------
  async function loadSettings() {
    try {
      const got = await chrome.storage.local.get({ [SETTINGS_KEY]: DEFAULTS });
      settings = normSettings(got[SETTINGS_KEY]);
    } catch (e) {
      settings = normSettings(DEFAULTS);
    }
  }

  async function loadHermesCatalog() {
    try {
      const r = await chrome.runtime.sendMessage({ type: 'GET_HERMES_LLMS' });
      if (r && r.ok && r.catalog && Array.isArray(r.catalog.providers)) {
        hermesCatalog = r.catalog;
      }
    } catch (e) {
      /* catalog optional */
    }
  }

  function saveSettings() {
    try {
      chrome.storage.local.set({ [SETTINGS_KEY]: settings }).catch(() => {});
    } catch (e) {
      /* extension context gone */
    }
  }

  // ---------------------------------------------------------------------------
  // Rating prompt (store review banner + always-visible footer stars)
  // Banner shows only after >=3 completed translations with real success
  // (successful chunks/completions). Closing snoozes 7d, then 30d; the
  // 3rd close (or clicking the review link) hides the banner permanently.
  // Footer stars always show.
  // ---------------------------------------------------------------------------
  const RATE_DEFAULT = { firstSeen: 0, uses: 0, successes: 0, dismissed: false, dismissals: 0, clicked: false, snoozeUntil: 0 };
  async function loadRateState() {
    try {
      const got = await chrome.storage.local.get({ [RATE_KEY]: RATE_DEFAULT });
      return L.normalizeRateState(got[RATE_KEY] || {}, Date.now());
    } catch (e) {
      return L.normalizeRateState({}, Date.now());
    }
  }
  async function saveRateState(s) {
    try {
      await chrome.storage.local.set({ [RATE_KEY]: s });
    } catch (e) {
      /* ignore */
    }
  }
  async function recordTranslateUse() {
    // Called only on completed translation, so it counts as success too.
    const s = await loadRateState();
    s.uses = (s.uses || 0) + 1;
    s.successes = (s.successes || 0) + 1;
    if (!s.firstSeen) s.firstSeen = Date.now();
    await saveRateState(s);
    maybeShowRateBar();
  }
  let chunkSuccessNoted = false;
  async function recordChunkSuccess() {
    if (chunkSuccessNoted) return;
    chunkSuccessNoted = true;
    const s = await loadRateState();
    s.successes = (s.successes || 0) + 1;
    if (!s.firstSeen) s.firstSeen = Date.now();
    await saveRateState(s);
    maybeShowRateBar();
  }
  async function maybeShowRateBar() {
    const bar = q('#rateBar');
    if (!bar) return;
    const s = await loadRateState();
    const now = Date.now();
    let changed = false;
    if (!s.firstSeen) {
      s.firstSeen = now;
      changed = true;
    }
    if (changed) await saveRateState(s);
    const eligible = L.rateBannerEligible(s, now);
    bar.hidden = !eligible;
    if (eligible) {
      try {
        if (globalThis.YTSubI18n) YTSubI18n.localizeDom(bar);
      } catch (e) {
        /* ignore */
      }
    }
  }
  function wireRateBar() {
    const bar = q('#rateBar');
    if (!bar) return;
    const go = q('#rateGoBtn');
    const close = q('#rateCloseBtn');
    if (go) {
      go.addEventListener('click', async (e) => {
        e.preventDefault();
        try {
          window.open(REVIEW_URL, '_blank', 'noopener');
        } catch (err) {
          /* ignore */
        }
        const s = await loadRateState();
        s.clicked = true;
        await saveRateState(s);
        bar.hidden = true;
      });
    }
    for (const el of [q('#rateStars'), q('#rateLabel')]) {
      if (!el) continue;
      el.addEventListener('click', async () => {
        const s = await loadRateState();
        s.clicked = true;
        await saveRateState(s);
        if (bar) bar.hidden = true;
      });
    }
    if (close) {
      close.addEventListener('click', async (e) => {
        e.preventDefault();
        const s = await loadRateState();
        s.dismissals = (Number(s.dismissals) || 0) + 1;
        s.dismissed = false;
        s.snoozeUntil = Date.now() + L.rateSnoozeMs(s.dismissals);
        await saveRateState(s);
        bar.hidden = true;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Translation cache (chrome.storage.local)
  // ---------------------------------------------------------------------------
  async function readCache(key) {
    try {
      const got = await chrome.storage.local.get(CACHE_KEY);
      const all = got[CACHE_KEY] || {};
      return all[key] || null;
    } catch (e) {
      return null;
    }
  }

  async function saveCache(key, cues, translations) {
    try {
      const got = await chrome.storage.local.get(CACHE_KEY);
      const all = got[CACHE_KEY] || {};
      all[key] = { ts: Date.now(), cues, translations };
      const keys = Object.keys(all).sort((a, b) => (all[b].ts || 0) - (all[a].ts || 0));
      for (const k of keys.slice(MAX_CACHE_ENTRIES)) delete all[k];
      await chrome.storage.local.set({ [CACHE_KEY]: all });
    } catch (e) {
      /* quota or context — non fatal */
    }
  }

  // ---------------------------------------------------------------------------
  // Partial translation progress (resume after pausing/toggling/reloading)
  // ---------------------------------------------------------------------------
  let partialSaveChain = Promise.resolve();

  function cuesSignature(cues) {
    const n = (cues || []).length;
    if (!n) return '0';
    const f = cues[0];
    const l = cues[n - 1];
    return [n, f.start, f.end, String(f.text || '').slice(0, 60), l.start, l.end, String(l.text || '').slice(0, 60)].join('|');
  }

  async function readPartial(key) {
    try {
      const sk = PARTIAL_KEY + ':' + key;
      const got = await chrome.storage.local.get(sk);
      const v = got[sk];
      return v && typeof v === 'object' ? v : null;
    } catch (e) {
      return null;
    }
  }

  function queueSavePartial(key, cues, translations) {
    const sk = PARTIAL_KEY + ':' + key;
    const sig = cuesSignature(cues);
    const snap = translations.slice();
    partialSaveChain = partialSaveChain
      .then(async () => {
        try {
          await chrome.storage.local.set({ [sk]: { ts: Date.now(), sig, translations: snap } });
        } catch (e) {
          /* quota or context — non fatal */
        }
      })
      .catch(() => {});
    return partialSaveChain;
  }

  async function clearPartial(key) {
    try {
      await partialSaveChain.catch(() => {});
      await chrome.storage.local.remove(PARTIAL_KEY + ':' + key);
    } catch (e) {
      /* ignore */
    }
  }

  async function clearAllTranslationStorage() {
    try {
      await partialSaveChain.catch(() => {});
      const all = await chrome.storage.local.get(null);
      const keys = Object.keys(all).filter((k) => k === CACHE_KEY || k.startsWith(PARTIAL_KEY + ':'));
      if (keys.length) await chrome.storage.local.remove(keys);
    } catch (e) {
      /* ignore */
    }
  }

  // Keep partial progress from piling up in chrome.storage.local (10MB quota).
  async function prunePartials() {
    try {
      const all = await chrome.storage.local.get(null);
      const prefix = PARTIAL_KEY + ':';
      const now = Date.now();
      const keep = [];
      const remove = [];
      for (const [k, v] of Object.entries(all)) {
        if (!k.startsWith(prefix)) continue;
        const ts = Number(v && v.ts) || 0;
        if (!ts || now - ts > 7 * 24 * 60 * 60 * 1000) remove.push(k);
        else keep.push([k, ts]);
      }
      keep.sort((a, b) => b[1] - a[1]);
      for (const [k] of keep.slice(20)) remove.push(k);
      if (remove.length) await chrome.storage.local.remove(remove);
    } catch (e) {
      /* ignore */
    }
  }

  // ---------------------------------------------------------------------------
  // Page-world bridge (gets captionTracks from YouTube's player response)
  // ---------------------------------------------------------------------------
  window.addEventListener('message', (ev) => {
    if (ev.source !== window) return;
    const d = ev.data;
    if (!d || d.tag !== 'YTS_LLM_PAGE' || d.type !== 'PLAYER_RESPONSE') return;
    const pending = pageResponses.get(d.reqId);
    if (pending) {
      pageResponses.delete(d.reqId);
      pending.resolve(d.payload || null);
    }
  });

  function requestPlayerResponse(timeoutMs) {
    return new Promise((resolve) => {
      const reqId = ++reqSeq;
      let done = false;
      const finish = (p) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(p);
      };
      const timer = setTimeout(() => {
        pageResponses.delete(reqId);
        finish(null);
      }, timeoutMs || 1000);
      pageResponses.set(reqId, { resolve: finish });
      window.postMessage({ tag: 'YTS_LLM_PAGE', type: 'GET_PLAYER_RESPONSE', reqId }, '*');
    });
  }

  function normalizeTracks(payload) {
    const tracks = ((payload && payload.tracks) || []).filter((t) => t && t.baseUrl);
    return tracks.map((t) => ({
      baseUrl: t.baseUrl,
      name: t.name || t.languageCode || '',
      languageCode: t.languageCode || '',
      kind: t.kind || '',
      vssId: t.vssId || ''
    }));
  }

  /** Fallback: fetch the watch page HTML and parse ytInitialPlayerResponse. */
  async function fallbackFetchPlayer(videoId) {
    try {
      const res = await fetch(location.href, { credentials: 'include' });
      if (!res.ok) return null;
      const html = await res.text();
      let marker = html.indexOf('ytInitialPlayerResponse = ');
      if (marker < 0) marker = html.indexOf('ytInitialPlayerResponse=');
      if (marker < 0) return null;
      const start = html.indexOf('{', marker);
      if (start < 0) return null;
      let depth = 0;
      let inStr = false;
      let esc = false;
      let end = -1;
      for (let i = start; i < html.length; i++) {
        const ch = html[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
        } else if (ch === '"') inStr = true;
        else if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      if (end < 0) return null;
      const pr = JSON.parse(html.slice(start, end + 1));
      if (pr && pr.videoDetails && pr.videoDetails.videoId && String(pr.videoDetails.videoId) !== String(videoId)) {
        return null;
      }
      const renderer = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer;
      const rawTracks = (renderer && renderer.captionTracks) || [];
      return {
        videoId: (pr && pr.videoDetails && pr.videoDetails.videoId) || videoId,
        title: (pr && pr.videoDetails && pr.videoDetails.title) || document.title,
        defaultAudioLanguage: (pr && pr.videoDetails && pr.videoDetails.defaultAudioLanguage) || '',
        innertubeContext: null,
        tracks: rawTracks.map((t) => ({
          baseUrl: t.baseUrl,
          name: (t.name && (t.name.simpleText || (t.name.runs && t.name.runs[0] && t.name.runs[0].text))) || t.languageCode || '',
          languageCode: t.languageCode || '',
          kind: t.kind || '',
          vssId: t.vssId || ''
        }))
      };
    } catch (e) {
      return null;
    }
  }

  async function getPlayerPayload(videoId, isStale) {
    let validEmpty = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      if (isStale()) return null;
      const payload = await requestPlayerResponse(1000);
      if (payload && payload.videoId === videoId) {
        if (normalizeTracks(payload).length) return payload;
        validEmpty = payload;
        // A valid response that explicitly lists zero caption tracks: confirm
        // once more after a short wait, then stop waiting for tracks to appear.
        if (attempt >= 1) break;
      }
      await sleep(400);
    }
    if (isStale()) return null;
    const fb = await fallbackFetchPlayer(videoId);
    if (fb && normalizeTracks(fb).length) return fb;
    if (validEmpty) return validEmpty;
    // Last chance: page response for this id even if it reported zero tracks.
    return { videoId, title: document.title, defaultAudioLanguage: '', tracks: [] };
  }

  // ---------------------------------------------------------------------------
  // Caption fetching
  // ---------------------------------------------------------------------------
  function transcriptUiLang(code) {
    return L.pickTranscriptUiLang(code);
  }

  /**
   * 2026 YouTube: timedtext track URLs return 0 bytes for logged-out sessions
   * and the transcript panel is fed by /youtubei/v1/get_panel. Its language is
   * chosen with context.client.hl, so requesting the selected source language
   * gives us original-language text plus exact timings from frameworkUpdates.
   */
  async function fetchCuesViaPanel(videoId, langCode, innertubeContext) {
    let context = null;
    if (innertubeContext) {
      try {
        context = JSON.parse(JSON.stringify(innertubeContext));
      } catch (e) {
        context = null;
      }
    }
    if (!context || !context.client) {
      context = { client: { clientName: 'WEB', clientVersion: '2.20261216.00.00', hl: 'en', gl: 'US' } };
    }
    context.client.hl = transcriptUiLang(langCode);
    const res = await fetch('https://www.youtube.com/youtubei/v1/get_panel?prettyPrint=false', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context,
        panelId: 'PAmodern_transcript_view',
        params: L.encodeTranscriptParams(videoId)
      })
    });
    if (!res.ok) throw new Error(`유튜브 스크립트 응답 실패 (HTTP ${res.status})`);
    const data = await res.json();
    return L.parseTranscriptPanel(data);
  }

  async function fetchCuesViaTimedText(track) {
    if (!L.isTrustedCaptionUrl(track.baseUrl)) {
      throw new Error('자막 트랙 주소가 유튜브/Google 도메인이 아닙니다.');
    }
    const base = new URL(track.baseUrl, location.origin);
    base.searchParams.set('fmt', 'json3');
    const res = await fetch(base.toString(), { credentials: 'include' });
    if (!res.ok) throw new Error(`원본 자막 요청 실패 (HTTP ${res.status})`);
    const text = await res.text();
    let cues = L.parseTimedText(text);
    if (!cues.length) {
      // Some tracks only serve XML without fmt=json3.
      const res2 = await fetch(track.baseUrl, { credentials: 'include' });
      if (res2.ok) {
        const text2 = await res2.text();
        cues = L.parseTimedText(text2);
      }
    }
    return cues;
  }

  async function fetchCues(videoId, track, innertubeContext, precise) {
    const errors = [];
    const refine = (list) => (precise ? L.refineCuesForSync(list) : list);
    if (videoId) {
      try {
        const cues = await fetchCuesViaPanel(videoId, track.languageCode, innertubeContext);
        if (cues.length) return refine(cues);
        errors.push('유튜브 스크립트가 비어 있음');
      } catch (e) {
        errors.push((e && e.message) || '유튜브 스크립트 요청 실패');
      }
    }
    try {
      const cues = await fetchCuesViaTimedText(track);
      if (cues.length) return refine(cues);
      errors.push('timedtext가 비어 있음');
    } catch (e) {
      errors.push((e && e.message) || 'timedtext 요청 실패');
    }
    throw new Error(errors.filter(Boolean).join(' · ') || '원본 자막 데이터를 찾지 못했습니다.');
  }

  // ---------------------------------------------------------------------------
  // Job control
  // ---------------------------------------------------------------------------
  function cancelCurrentJob() {
    if (currentJobId) {
      const old = currentJobId;
      currentJobId = null;
      try {
        chrome.runtime.sendMessage({ type: 'LLM_CANCEL', jobId: old }).catch(() => {});
      } catch (e) {
        /* ignore */
      }
    }
  }

  function finishJob(jobId, keepProgress) {
    if (currentJobId !== jobId) return;
    currentJobId = null;
    state.loading = false;
    if (!keepProgress) setProgressText('');
  }

  function scheduleProcess(delay) {
    if (scheduledTimer) clearTimeout(scheduledTimer);
    scheduledTimer = setTimeout(() => {
      scheduledTimer = null;
      if (state.videoId) processVideo();
    }, delay == null ? 300 : delay);
  }

  function resetForVideo(videoId) {
    cancelCurrentJob();
    if (scheduledTimer) {
      clearTimeout(scheduledTimer);
      scheduledTimer = null;
    }
    state.videoId = videoId;
    state.title = '';
    state.tracks = [];
    state.track = null;
    state.defaultAudioLanguage = '';
    state.cues = [];
    state.translations = [];
    state.sameLang = false;
    state.loading = false;
    lastPayload = null;
    lastRenderKey = '';
    setProgressText('');
    rebuildSourceLangOptions();
    updateTrackHint();
  }

  // ---------------------------------------------------------------------------
  // Main pipeline
  // ---------------------------------------------------------------------------
  function getPriorityCueIndex(cues) {
    if (!cues || !cues.length) return 0;
    const v = getVideoEl();
    if (!v) return 0;
    const player = document.getElementById('movie_player');
    if (player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) {
      return 0;
    }
    const ms = Math.max(0, v.currentTime * 1000 - settings.syncMs);
    const last = cues[cues.length - 1];
    const lastEnd = last.end || last.start || 0;
    if (ms > lastEnd) return 0;
    let lo = 0;
    let hi = cues.length - 1;
    let ans = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const end = cues[mid].end || cues[mid].start || 0;
      if (end > ms) {
        ans = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    return ans;
  }

  async function processVideo() {
    if (!hasExtensionContext()) {
      setStatus('확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.', 'err');
      setProgressText('');
      return;
    }
    if (!settings.enabled) {
      setStatus('자막 표시가 꺼져 있습니다. “자막 켜기”를 누르면 다시 표시합니다.', 'idle');
      setProgressText('');
      return;
    }
    const vid = state.videoId || getVideoIdFromUrl();
    if (!vid) {
      setStatus('유튜브 영상 페이지에서 실행하세요.', 'warn');
      return;
    }

    cancelCurrentJob();
    const jobId = `ytjob_${++jobSeq}_${Date.now()}`;
    currentJobId = jobId;
    state.loading = true;
    const isStale = () => currentJobId !== jobId;
    const estimateOnly = !!state.estimateOnly;
    state.estimateOnly = false;

    setStatus('영상 정보와 자막 트랙을 읽는 중…', 'busy');
    setProgressText('AI 자막 준비 중…');

    let payload = await getPlayerPayload(vid, isStale);
    if (isStale()) return finishJob(jobId);
    if (!payload || payload.videoId !== vid) payload = await getPlayerPayload(vid, isStale);
    if (isStale()) return finishJob(jobId);

    const tracks = normalizeTracks(payload);
    state.title = (payload && payload.title) || document.title;
    state.tracks = tracks;
    state.defaultAudioLanguage = (payload && payload.defaultAudioLanguage) || '';
    rebuildSourceLangOptions();

    if (!tracks.length) {
      state.track = null;
      state.cues = [];
      state.translations = [];
      state.sameLang = false;
      lastRenderKey = '';
      updateTrackHint();
      setStatus('이 영상에는 자막 트랙이 없습니다. (자막/자동 자막이 없는 영상)', 'err');
      finishJob(jobId);
      return;
    }

    const inferredSource = L.inferSourceLanguage(tracks, state.defaultAudioLanguage);
    const track = L.pickTrack(tracks, settings.sourceLang, inferredSource, state.title);
    if (!track) {
      state.track = null;
      state.cues = [];
      state.translations = [];
      lastRenderKey = '';
      updateTrackHint();
      const avail = [...new Set(tracks.map((t) => langLabel(t.languageCode)))].join(', ');
      setStatus(
        `선택한 원본 언어(${sourceLangLabel(settings.sourceLang)})의 자막 트랙이 없습니다. 사용 가능: ${avail}`,
        'err'
      );
      finishJob(jobId);
      return;
    }

    state.track = track;
    const target = effectiveTargetLang();
    const srcLang = L.normalizeLang(track.languageCode);
    state.sameLang = sameLanguage(track.languageCode, target);
    updateTrackHint();

    const apiTag = String(settings.apiUrl || '')
      .replace(/^https?:\/\//i, '')
      .replace(/[^a-z0-9._-]+/gi, '_')
      .slice(0, 80);
    const styleTagBase = String(settings.translationStyle || 'default');
    const styleTag =
      styleTagBase +
      (styleTagBase === 'custom'
        ? ':' + String(settings.styleCustom || '').replace(/[|]/g, '_').slice(0, 80)
        : '');
    const cacheKey = `${CACHE_SCHEMA}|${vid}|${track.vssId || track.languageCode}|${track.kind || ''}|${target}|${apiTag}|${settings.model || ''}|${styleTag}|ps${settings.preciseSync ? '1' : '0'}`;
    const cached = await readCache(cacheKey);
    if (isStale()) return finishJob(jobId);

    if (cached && Array.isArray(cached.cues) && cached.cues.length) {
      state.cues = cached.cues;
      state.translations =
        Array.isArray(cached.translations) && cached.translations.length === cached.cues.length
          ? cached.translations.map((t) => (typeof t === 'string' ? t : ''))
          : cached.cues.map(() => '');
      lastRenderKey = '';
      updateCreditInfo();
      setStatus(`캐시에서 불러왔습니다 · 자막 ${state.cues.length}줄`, 'ok');
      setProgressText('');
      finishJob(jobId);
      return;
    }

    setStatus('원본 자막을 불러오는 중…', 'busy');
    let cues;
    try {
      cues = await fetchCues(vid, track, payload && payload.innertubeContext, settings.preciseSync);
    } catch (e) {
      if (isStale()) return finishJob(jobId);
      setStatus('자막 불러오기 실패: ' + ((e && e.message) || e), 'err');
      finishJob(jobId);
      return;
    }
    if (isStale()) return finishJob(jobId);

    state.cues = cues;
    state.translations = new Array(cues.length).fill('');
    lastRenderKey = '';
    applySubtitleStyle();
    updateCreditInfo();

    if (state.sameLang) {
      state.translations = cues.map((c) => c.text);
      lastRenderKey = '';
      setStatus(
        `원본 언어와 번역 언어가 같아 원문만 표시합니다 · 자막 ${cues.length}줄`,
        'ok'
      );
      saveCache(cacheKey, cues, state.translations);
      finishJob(jobId);
      return;
    }

    if (settings.displayMode === 'original') {
      state.translations = new Array(cues.length).fill('');
      lastRenderKey = '';
      setStatus(
        `원문만 표시 중 · 자막 ${cues.length}줄 — 번역하려면 표시 방식을 “원문+번역” 또는 “번역만”으로 바꾸세요.`,
        'ok'
      );
      finishJob(jobId);
      return;
    }

    if (!hasLLMConfig()) {
      setStatus(
        `원본 자막 ${cues.length}줄 표시 중 · LLM 주소·모델·키를 입력하고 “번역 다시 실행”을 누르세요.`,
        'warn'
      );
      finishJob(jobId);
      return;
    }

    if (estimateOnly) {
      const allCues = cues.map((c) => ({ text: c.text }));
      const estChunks = L.buildChunkPlan(allCues, 0, MAX_CHUNK_CUES, MAX_CHUNK_CHARS).length;
      updateCreditInfo();
      setStatus(
        `원본 자막 ${cues.length}줄 표시 중 · “번역 다시 실행” 시 약 ${estChunks}크레딧 예상 (묶음 ${estChunks}개)`,
        'idle'
      );
      finishJob(jobId);
      return;
    }

    const jobSettings = {
      apiUrl: settings.apiUrl,
      apiKey: settings.apiKey,
      model: settings.model
    };
    const targetName = targetLangLabel(target);
    const sourceName = langLabel(track.languageCode);
    const styleSpec = L.stylePrompt(settings.translationStyle, settings.styleCustom);

    const partial = await readPartial(cacheKey);
    if (isStale()) return finishJob(jobId);
    let resumedCount = 0;
    if (partial && partial.sig === cuesSignature(cues) && Array.isArray(partial.translations)) {
      for (let i = 0; i < cues.length; i++) {
        const t = partial.translations[i];
        if (typeof t === 'string' && t) {
          state.translations[i] = t;
          resumedCount++;
        }
      }
    }
    if (resumedCount) {
      lastRenderKey = '';
      applySubtitleStyle();
      updateCreditInfo();
    }
    if (resumedCount >= cues.length) {
      await saveCache(cacheKey, cues, state.translations);
      if (isStale()) return finishJob(jobId);
      await clearPartial(cacheKey);
      if (isStale()) return finishJob(jobId);
      setStatus(`번역 완료 · 자막 ${cues.length}줄 (${sourceName} → ${targetName})`, 'ok');
    recordTranslateUse();
      finishJob(jobId);
      return;
    }

    const pendingIdx = [];
    for (let i = 0; i < cues.length; i++) if (!state.translations[i]) pendingIdx.push(i);
    const startIdx = getPriorityCueIndex(cues);
    let startInPending = pendingIdx.findIndex((i) => i >= startIdx);
    if (startInPending < 0) startInPending = 0;
    const pendingCues = pendingIdx.map((i) => ({ text: cues[i].text }));
    const chunks = L.buildChunkPlan(pendingCues, startInPending, MAX_CHUNK_CUES, MAX_CHUNK_CHARS).map((ch) =>
      ch.map((p) => pendingIdx[p])
    );
    const priorityNote = startIdx > 0 ? ' · ' + trDyn('현재 위치 우선') : '';
    const resumeNote = resumedCount ? ' · ' + trDyn(`이미 ${resumedCount}줄 완료`) : '';
    const translations = state.translations.slice();
    let done = 0;
    let completedLines = 0;
    let failed = null;
    let next = 0;

    if (progEl) progEl.classList.remove('err');
    setStatus(`번역 준비 중… 남은 ${pendingIdx.length}줄 · ${chunks.length}묶음${resumeNote}${priorityNote}`, 'busy');
    setProgressText(`AI 자막 번역 중… 0/${chunks.length}묶음 · 남은 ${pendingIdx.length}줄${priorityNote}`);

    const failedChunks = [];
    let lastChunkError = '';

    async function translateIndices(indices, depth) {
      const localChunk = indices.map((gi, j) => ({ i: j, text: cues[gi].text }));
      const expectedLocal = indices.map((_, j) => j);
      const messages = L.buildMessages(localChunk, targetName, sourceName, styleSpec);
      let lastErr = '';
      let maxAttempts = 2;
      const salvaged = {};

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (isStale() || failed) throw new Error(lastErr || 'cancelled');
        if (!hasExtensionContext()) {
          throw new Error('확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.');
        }
        let resp = null;
        try {
          resp = await chrome.runtime.sendMessage({
            type: 'LLM_TRANSLATE',
            payload: {
              apiUrl: jobSettings.apiUrl,
              apiKey: jobSettings.apiKey,
              model: jobSettings.model,
              messages,
              jobId
            }
          });
        } catch (e) {
          const em = String((e && e.message) || e);
          if (
            !hasExtensionContext() ||
            /Extension context invalidated|Cannot read properties of undefined|reading 'sendMessage'|undefined.*sendMessage/i.test(em)
          ) {
            resp = {
              ok: false,
              error: '확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.'
            };
          } else {
            resp = { ok: false, error: '확장 백그라운드 통신 실패: ' + em };
          }
        }
        if (isStale()) throw new Error('cancelled');
        if (!resp || !resp.ok) {
          lastErr = (resp && resp.error) || 'LLM 응답이 없습니다.';
          if (/Failed to fetch|연결하지 못했습니다|NetworkError|Load failed/i.test(lastErr)) {
            maxAttempts = 3;
            await sleep(700 * (attempt + 1));
            continue;
          }
          if (/확장 연결이 끊겼습니다|Extension context invalidated/i.test(lastErr)) break;
          if (/HTTP 401|HTTP 402|HTTP 403|HTTP 404|HTTP 422|API 키|모델 이름|API 주소|Insufficient Balance|insufficient_balance|quota|credit/i.test(lastErr)) break;
          // 429 / 5xx / timeout: back off, then split below if still failing.
          await sleep(/HTTP 429/.test(lastErr) ? 2500 * (attempt + 1) : 900);
          continue;
        }
        if (resp.creditsUnlimited) {
          state.creditsUnlimited = true;
          updateCreditInfo();
        } else if (typeof resp.creditsLeft === 'number' && Number.isFinite(resp.creditsLeft)) {
          state.creditsLeft = resp.creditsLeft;
          state.creditsUnlimited = false;
          updateCreditInfo();
        }
        const parsed = L.parseLLMResponse(resp.content, expectedLocal);
        if (parsed.ok) {
          const out = {};
          for (let j = 0; j < indices.length; j++) out[indices[j]] = parsed.map[j];
          return out;
        }
        lastErr = parsed.error;
        if (parsed.map && parsed.missing && parsed.missing.length < indices.length) {
          for (const j of Object.keys(parsed.map)) salvaged[indices[Number(j)]] = parsed.map[j];
          const rest = parsed.missing.map((j) => indices[j]);
          if (rest.length && depth < 3) {
            const tail = await translateIndices(rest, depth + 1);
            return Object.assign({}, salvaged, tail);
          }
        }
        await sleep(500);
      }

      if (Object.keys(salvaged).length) return salvaged;
      // A big chunk that keeps failing (truncated JSON, upstream cut) is
      // retried as two halves instead of failing the whole video.
      const fatal = /HTTP 401|HTTP 402|HTTP 403|HTTP 404|HTTP 422|API 키|모델 이름|API 주소|Insufficient Balance|insufficient_balance|quota|credit|확장 연결이 끊겼습니다/i.test(lastErr);
      if (!fatal && indices.length > 8 && depth < 3 && !isStale() && !failed) {
        const half = Math.ceil(indices.length / 2);
        const a = await translateIndices(indices.slice(0, half), depth + 1);
        const b = await translateIndices(indices.slice(half), depth + 1);
        return Object.assign({}, a, b);
      }
      throw new Error(lastErr || '번역에 실패했습니다.');
    }

    async function worker() {
      while (true) {
        if (isStale() || failed) return;
        const idx = next++;
        if (idx >= chunks.length) return;
        const indices = chunks[idx];
        try {
          const translated = await translateIndices(indices, 0);
          for (const i of indices) {
            const v = translated[i];
            if (typeof v === 'string' && v) translations[i] = v;
          }
          if (indices.some((i) => !translations[i])) {
            failedChunks.push(idx);
            lastChunkError = '일부 줄 번역 누락';
          } else {
            recordChunkSuccess();
          }
        } catch (e) {
          if (isStale()) return;
          const em = String((e && e.message) || e);
          if (/HTTP 401|HTTP 402|HTTP 403|Insufficient Balance|insufficient_balance|quota|credit|확장 연결이 끊겼습니다/i.test(em)) {
            failed = em;
            return;
          }
          // One bad chunk no longer kills the rest of the video; the
          // missing lines stay pending and resume on the next run.
          failedChunks.push(idx);
          lastChunkError = em;
        }
        done++;
        completedLines = pendingIdx.reduce((n, i) => n + (translations[i] ? 1 : 0), 0);
        const remainingLines = pendingIdx.length - completedLines;
        state.translations = translations;
        lastRenderKey = '';
        queueSavePartial(cacheKey, cues, translations);
        const failNote = failedChunks.length
          ? ' · ' + trDyn(`실패 ${failedChunks.length}묶음 (${String(lastChunkError).slice(0, 80)})`)
          : '';
        setStatus(
          trDyn(`번역 중… ${done}/${chunks.length}묶음 · 남은 ${remainingLines}줄`) + `${failNote}${resumeNote}${priorityNote}`,
          failedChunks.length ? 'err' : 'busy'
        );
        setProgressText(
          `AI 자막 번역 중… ${done}/${chunks.length}묶음 · 남은 ${remainingLines}줄${failNote}${priorityNote}`,
          !!failedChunks.length
        );
      }
    }

    const workers = [];
    for (let w = 0; w < Math.min(TRANSLATE_CONCURRENCY, chunks.length); w++) workers.push(worker());
    await Promise.all(workers);
    if (isStale()) return finishJob(jobId);

    if (failed) {
      state.translations = translations;
      lastRenderKey = '';
      if (/확장 연결이 끊겼습니다|Extension context invalidated/i.test(failed)) {
        setStatus('확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.', 'err');
        setProgressText('');
        finishJob(jobId, true);
        return;
      }
      let errMsg = failed;
      if (/크레딧이 부족|insufficient_credits/i.test(errMsg)) {
        errMsg = errMsg.replace(/^LLM 요청 실패 \(HTTP 402\):\s*/, '') + ' — 확장 패널의 "크레딧 충전"에서 충전한 뒤 다시 시도하세요.';
      } else if (/라이선스 키/i.test(errMsg) && /HTTP 401/.test(errMsg)) {
        errMsg = '라이선스 키가 올바르지 않거나 비활성 상태입니다. 패널에서 충전한 키를 다시 확인하세요.';
      } else if (/HTTP 402|Insufficient Balance|insufficient_balance/i.test(errMsg)) {
        errMsg = 'API 잔액/크레딧 부족 (HTTP 402) — 이 API 키로는 번역할 수 없습니다. 충전했거나 OpenCode Go 같은 구독 키를 선택하세요.';
      }
      await partialSaveChain.catch(() => {});
      if (isStale()) return finishJob(jobId);
      setStatus('번역 오류: ' + errMsg, 'err');
      setProgressText('번역 오류 · ' + errMsg.slice(0, 90), true);
      finishJob(jobId, true);
      return;
    }

    state.translations = translations;
    lastRenderKey = '';
    await partialSaveChain.catch(() => {});
    if (isStale()) return finishJob(jobId);
    if (failedChunks.length) {
      const left = translations.filter((t) => !t).length;
      const allFailed = failedChunks.length >= chunks.length;
      setStatus(
        `${allFailed ? '번역 오류' : '번역 일부 실패'} · ${failedChunks.length}/${chunks.length}묶음 실패, ${left}줄 남음 (${String(lastChunkError).slice(0, 120)}) — “번역 다시 실행”을 누르면 남은 줄만 이어서 번역합니다.`,
        'err'
      );
      setProgressText(
        `${allFailed ? '번역 오류' : '번역 일부 실패'} · 실패 ${failedChunks.length}묶음 · ${left}줄 남음 (${String(lastChunkError).slice(0, 60)})`,
        true
      );
      finishJob(jobId, true);
      return;
    }
    await saveCache(cacheKey, cues, translations);
    if (isStale()) return finishJob(jobId);
    await clearPartial(cacheKey);
    if (isStale()) return finishJob(jobId);
    applySubtitleStyle();
    updateCreditInfo();
    setStatus(`번역 완료 · 자막 ${cues.length}줄 (${sourceName} → ${targetName})`, 'ok');
    recordTranslateUse();
    setProgressText('');
    finishJob(jobId);
  }

  // ---------------------------------------------------------------------------
  // UI construction
  // ---------------------------------------------------------------------------
  const PANEL_CSS = `
    :host {
      all: initial;
      position: fixed;
      right: 18px;
      top: 76px;
      z-index: 2147483647;
      pointer-events: auto;
      --ink: #e9f0fd;
      --muted: #9fb0cb;
      --line: rgba(150, 175, 220, 0.18);
      --accent: #5b9dff;
      --accent-soft: rgba(91, 157, 255, 0.16);
      --ok: #5fe0a0;
      --warn: #ffcf72;
      --danger: #ff8390;
      font-family: "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif;
      color: var(--ink);
      line-height: 1.45;
    }
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    .panel {
      width: 392px;
      max-width: calc(100vw - 24px);
      max-height: calc(100vh - 96px);
      overflow-y: auto;
      background: linear-gradient(180deg, rgba(16, 24, 41, 0.985), rgba(11, 17, 31, 0.99));
      border: 1px solid rgba(140, 170, 230, 0.24);
      border-radius: 18px;
      box-shadow: 0 26px 70px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      padding: 16px 16px 0;
      scrollbar-width: thin;
      scrollbar-color: rgba(140, 170, 230, 0.32) transparent;
    }
    .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .dlbar {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      margin: 0 0 12px; padding: 9px 10px; border-radius: 12px;
      background: rgba(91, 157, 255, 0.10); border: 1px solid rgba(132, 170, 255, 0.30);
    }
    .dl-info { flex: 1 1 100%; min-width: 0; }
    .dl-title { font-size: 12.5px; font-weight: 800; color: #dbe8ff; line-height: 1.3; word-break: keep-all; }
    .dl-url {
      font-size: 10.5px; color: #8fa3c4; margin-top: 2px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .dl-open {
      flex: none; height: 34px; padding: 0 12px; border-radius: 10px;
      display: inline-flex; align-items: center; gap: 4px; text-decoration: none;
      background: linear-gradient(180deg, #3b7dff, #2a63e0); color: #fff;
      font: 700 12.5px/1 "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif;
      box-shadow: 0 4px 12px rgba(42, 99, 224, 0.35);
    }
    .dl-open:hover { filter: brightness(1.08); }
    .dl-open:focus-visible { outline: 2px solid #8fc1ff; outline-offset: 2px; }
    .dl-copy { height: 34px; }
    .brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .mark {
      width: 38px; height: 38px; flex: none; border-radius: 12px;
      display: grid; place-items: center;
      background: linear-gradient(140deg, #2c6bff, #35c7c0);
      color: #fff; font-weight: 800; font-size: 17px;
      box-shadow: 0 6px 16px rgba(44, 107, 255, 0.35);
    }
    .t1 { font-size: 17px; font-weight: 800; letter-spacing: -0.01em; }
    .t2 { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
    .iconbtn {
      width: 34px; height: 34px; flex: none; border-radius: 10px; cursor: pointer;
      border: 1px solid var(--line); background: rgba(255, 255, 255, 0.04); color: var(--muted);
      font-size: 14px; line-height: 1; display: grid; place-items: center;
    }
    .iconbtn:hover { color: var(--ink); background: rgba(255, 255, 255, 0.08); }
    .iconbtn:focus-visible, .mini:focus-visible, .primary:focus-visible, .ghost:focus-visible,
    input:focus-visible, select:focus-visible {
      outline: 2px solid #8fc1ff; outline-offset: 2px;
    }
    .status {
      display: flex; align-items: flex-start; gap: 8px;
      margin-top: 12px; padding: 10px 12px;
      border: 1px solid var(--line); border-radius: 12px;
      background: rgba(255, 255, 255, 0.035);
      font-size: 13px; color: #d1ddf5; word-break: keep-all; overflow-wrap: anywhere;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; flex: none; margin-top: 5px; background: #7d8ca6; }
    .status[data-kind="busy"] .dot { background: #6db2ff; box-shadow: 0 0 0 4px rgba(109, 178, 255, 0.14); }
    .status[data-kind="ok"] .dot { background: var(--ok); }
    .status[data-kind="warn"] .dot { background: var(--warn); }
    .status[data-kind="err"] .dot { background: var(--danger); }
    .ratebar {
      display: flex; align-items: center; gap: 8px;
      margin-top: 10px; padding: 9px 11px;
      border: 1px solid rgba(255, 196, 92, 0.32); border-radius: 12px;
      background: rgba(255, 176, 64, 0.09);
    }
    .ratebar[hidden] { display: none; }
    .rate-text { flex: 1; min-width: 0; font-size: 12.5px; color: #ffe0ae; font-weight: 700; word-break: keep-all; }
    .rate-go { flex: none; border-color: rgba(255, 196, 92, 0.45); color: #ffd493; }
    .rate-x { flex: none; background: transparent; border: 0; color: #91a4c4; cursor: pointer; font-size: 12px; padding: 2px 4px; }
    .rate-foot { flex: 0 0 100%; display: flex; align-items: center; justify-content: center; gap: 7px; margin-top: 1px; }
    .rate-stars { display: inline-flex; gap: 1px; text-decoration: none; cursor: pointer; }
    .rate-stars .st { color: #54678a; font-size: 15px; line-height: 1; transition: color 0.12s; }
    .rate-stars:hover .st, .rate-stars:focus-visible .st { color: #ffc45c; }
    .rate-foot a.rate-label { color: #9fb0cb; font-size: 11.5px; font-weight: 700; text-decoration: none; cursor: pointer; }
    .rate-foot a.rate-label:hover { color: #ffd493; text-decoration: underline; }
    section { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); }
    h4 {
      margin: 0 0 9px; font-size: 12.5px; font-weight: 800; letter-spacing: 0.08em;
      color: #a9c2ee; text-transform: uppercase; display: flex; align-items: center; gap: 7px;
    }
    h4::before { content: ""; width: 3px; height: 12px; border-radius: 2px; background: var(--accent); }
    .field { display: block; font-size: 12.5px; color: var(--muted); margin: 0 0 8px; }
    .field > input, .field > select, .keyrow > input, select {
      display: block; width: 100%; margin-top: 5px;
      background: rgba(6, 12, 24, 0.72);
      color: var(--ink);
      border: 1px solid rgba(140, 170, 230, 0.22);
      border-radius: 10px;
      padding: 9px 10px;
      font: 500 14px/1.35 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
      min-height: 38px;
    }
    select { appearance: auto; cursor: pointer; }
    input::placeholder { color: #6f819e; }
    .keyrow { display: flex; gap: 6px; margin-top: 5px; }
    .keyrow > input { margin-top: 0; flex: 1; min-width: 0; }
    .provedit { display: flex; gap: 6px; margin: -1px 0 9px; }
    .provedit .mini.stretch { flex: 1; }
    .provedit .mini.danger { color: #ffb3bb; border-color: rgba(255, 131, 144, 0.34); }
    .mini {
      flex: none; height: 38px; padding: 0 10px; border-radius: 10px; cursor: pointer;
      background: rgba(255, 255, 255, 0.05); color: #cfe0ff; border: 1px solid var(--line);
      font: 600 12px/1 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
    }
    .mini:hover { background: rgba(255, 255, 255, 0.09); }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .grid2 .field { margin-bottom: 0; }
    .hint { margin: 2px 0 8px; font-size: 12px; color: #9bb0d1; line-height: 1.5; word-break: keep-all; }
    #syncPreview { color: #cfe0ff; background: rgba(91, 157, 255, 0.10); border: 1px solid rgba(91, 157, 255, 0.22); border-radius: 8px; padding: 6px 8px; margin: 4px 0 8px; }
    .range { margin: 8px 0 10px; }
    .rlab { display: flex; justify-content: space-between; align-items: baseline; font-size: 12.5px; color: var(--muted); margin-bottom: 3px; }
    .rlab b { color: #e0ebff; font-size: 13px; font-weight: 700; }
    input[type="range"] { width: 100%; accent-color: #6ea0ff; height: 22px; cursor: pointer; }
    .check { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: #d7e3f8; cursor: pointer; margin-top: 4px; }
    .check input { width: 17px; height: 17px; accent-color: #6ea0ff; margin: 0; }
    .donate { margin: 14px 0 2px; padding: 12px; border: 1px solid rgba(255, 196, 92, 0.28); border-radius: 12px; background: rgba(255, 176, 64, 0.07); }
    .donate-title { color: #ffd493; font-size: 12.5px; font-weight: 700; margin-bottom: 5px; }
    .donate-desc { margin: 0 0 8px; color: #b9c8e2; font-size: 12px; line-height: 1.55; word-break: keep-all; }
    .donate-desc a { color: #9cc4ff; }
    .sol-row { display: flex; align-items: center; gap: 6px; }
    .sol-row code { flex: 1; min-width: 0; overflow-wrap: anywhere; font-size: 11px; padding: 6px 7px; border-radius: 7px; background: rgba(8, 14, 27, 0.72); color: #dce9ff; border: 1px solid rgba(140, 170, 230, 0.18); user-select: all; }
    .sol-row .ghost { flex: 0 0 auto; padding: 7px 9px; font-size: 12px; }
    .donate-note { margin: 7px 0 0; color: #91a4c4; font-size: 11px; line-height: 1.45; word-break: keep-all; }
    .credit-steps {
      margin: 2px 0 10px; padding: 11px 11px 10px; border-radius: 12px;
      border: 1px solid rgba(255, 196, 92, 0.30); background: rgba(255, 176, 64, 0.07);
    }
    .credit-step { display: flex; gap: 8px; align-items: flex-start; font-size: 12.5px; color: #e2e9f7; line-height: 1.5; margin-bottom: 7px; word-break: keep-all; }
    .credit-step .n {
      flex: none; width: 19px; height: 19px; border-radius: 50%; margin-top: 1px;
      display: grid; place-items: center; background: #ffc45c; color: #241505;
      font: 800 11px/1 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
    }
    .buybtn {
      display: block; text-align: center; margin-top: 9px; padding: 11px 12px; border-radius: 10px;
      background: linear-gradient(180deg, #ffb03c, #f08a1e); color: #241505;
      font: 800 13.5px/1.2 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
      text-decoration: none; box-shadow: 0 6px 16px rgba(240, 138, 30, 0.25);
    }
    .buybtn:hover { filter: brightness(1.06); }
    .actions {
      position: sticky; bottom: 0; z-index: 2;
      display: flex; flex-wrap: wrap; gap: 8px; margin: 10px -16px 0; padding: 12px 16px 10px;
      border-top: 1px solid var(--line);
      background: linear-gradient(180deg, rgba(11, 17, 31, 0.86), rgba(11, 17, 31, 0.99) 42%);
      backdrop-filter: blur(8px);
    }
    .actions .ver {
      flex: 0 0 100%; text-align: center; margin-top: 2px;
      color: #8fa3c4; font: 600 11px/1.2 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
      letter-spacing: 0.03em; user-select: text;
    }
    .primary {
      flex: 1; height: 42px; border-radius: 12px; border: 1px solid rgba(126, 176, 255, 0.65);
      background: linear-gradient(180deg, #397dff, #2c66e0); color: #fff; cursor: pointer;
      font: 800 14px/1 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
      box-shadow: 0 8px 20px rgba(44, 102, 224, 0.28);
    }
    .primary:hover { filter: brightness(1.06); }
    .ghost {
      flex: none; height: 42px; padding: 0 14px; border-radius: 12px; cursor: pointer;
      background: rgba(255, 255, 255, 0.04); color: #c6d5ee; border: 1px solid var(--line);
      font: 600 13px/1 "Pretendard", "Malgun Gothic", system-ui, sans-serif;
    }
    .ghost:hover { background: rgba(255, 255, 255, 0.08); }
  `;

  const VIDEO_CSS = `
    :host {
      all: initial;
      position: fixed;
      z-index: 2147483646;
      pointer-events: none;
      font-family: "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif;
    }
    .layer { position: absolute; inset: 0; pointer-events: none; }
    .subs {
      position: absolute; left: 50%; transform: translateX(-50%); width: var(--subw, 95%);
      bottom: var(--bottom, 8%);
      display: flex; justify-content: center; text-align: center; pointer-events: none;
    }
    .sub-box { display: flex; flex-direction: column; align-items: center; gap: 4px; max-width: 100%; }
    .sub-line {
      display: none; max-width: 100%;
      background: rgba(0, 0, 0, var(--bg-alpha, 0.62));
      color: #fff; padding: 0.16em 0.52em; border-radius: 10px;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.95), 0 0 6px rgba(0, 0, 0, 0.55);
      word-break: keep-all; overflow-wrap: anywhere; white-space: pre-wrap;
      line-height: 1.36; font-weight: 650; letter-spacing: -0.01em;
    }
    .sub-line.trans { font-size: var(--fs, 26px); }
    .sub-line.orig { font-size: var(--ofs, 20px); font-weight: 500; opacity: 0.92; }
    .fab {
      position: absolute; right: 12px; top: 12px; pointer-events: auto;
      display: inline-flex; align-items: center; gap: 7px; height: 38px;
      padding: 0 14px 0 11px; border-radius: 999px; cursor: pointer;
      border: 1px solid rgba(132, 170, 255, 0.45);
      background: rgba(10, 17, 30, 0.84); color: #eaf1ff;
      font: 700 14px/1 "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.38);
      backdrop-filter: blur(10px);
      transition: opacity 0.18s ease, transform 0.16s ease, background 0.16s ease, border-color 0.16s ease;
    }
    .fab:hover { background: rgba(22, 37, 66, 0.94); border-color: rgba(132, 170, 255, 0.78); transform: translateY(-1px); }
    .fab:focus-visible { outline: 2px solid #8fc1ff; outline-offset: 2px; }
    .fab svg { width: 17px; height: 17px; flex: none; }
    /* Floating buttons are hidden during playback; they appear only when paused. */
    :host(.playing) .fab, :host(.playing) .pill-toggle { opacity: 0; pointer-events: none; }
    .pill-toggle {
      position: absolute; right: 118px; top: 12px; pointer-events: auto;
      height: 38px; padding: 0 13px; border-radius: 999px; cursor: pointer;
      border: 1px solid rgba(132, 170, 255, 0.34);
      background: rgba(10, 17, 30, 0.80); color: #dce9ff;
      font: 700 13px/1 "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32);
      backdrop-filter: blur(10px);
      transition: opacity 0.18s ease, background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
    }
    .pill-toggle:hover { background: rgba(22, 37, 66, 0.94); border-color: rgba(132, 170, 255, 0.78); }
    .pill-toggle:focus-visible { outline: 2px solid #8fc1ff; outline-offset: 2px; }
    .pill-toggle.off { border-color: rgba(255, 207, 114, 0.55); color: #ffcf72; }
    .prog {
      position: absolute; left: 50%; top: 12px; transform: translateX(-50%);
      max-width: calc(100% - 24px); pointer-events: none;
      padding: 7px 13px; border-radius: 999px;
      background: rgba(9, 15, 28, 0.86); border: 1px solid rgba(132, 170, 255, 0.36);
      color: #dce9ff; font: 700 13px/1.25 "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42); backdrop-filter: blur(10px);
      opacity: 0; transition: opacity 0.18s ease;
    }
    .prog[hidden] { display: none !important; }
    .prog.show { opacity: 1; }
    .prog.err {
      display: inline-flex; align-items: center; gap: 8px;
      pointer-events: auto; padding-right: 7px;
      border-color: rgba(255, 131, 144, 0.55); color: #ffd0d5;
    }
    .prog-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .prog-close {
      display: none; flex: none; width: 22px; height: 22px; padding: 0; border-radius: 50%;
      border: 1px solid rgba(255, 131, 144, 0.5); background: rgba(255, 131, 144, 0.16);
      color: #ffd0d5; cursor: pointer; font: 700 11px/1 system-ui, sans-serif;
      align-items: center; justify-content: center;
    }
    .prog-close:hover { background: rgba(255, 131, 144, 0.34); color: #fff; }
    .prog-close:focus-visible { outline: 2px solid #8fc1ff; outline-offset: 2px; }
    .prog.err .prog-close { display: inline-flex; }
  `;

  const VIDEO_HTML = `
    <style>${VIDEO_CSS}</style>
    <div class="layer">
      <div class="subs" aria-live="polite">
        <div class="sub-box">
          <div class="sub-line orig"></div>
          <div class="sub-line trans"></div>
        </div>
      </div>
      <button class="fab" type="button" title="AI 자막 설정 열기" aria-label="AI 자막 설정 열기">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 5.5h16a1 1 0 0 1 1 1v9.2a1 1 0 0 1-1 1h-7.2l-3.6 2.8a.6.6 0 0 1-1-.47V16.7H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1Z" stroke="#8fc1ff" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M7 9.2h10M7 12.3h6.5" stroke="#eaf2ff" stroke-width="1.6" stroke-linecap="round"/>
          <circle cx="18.3" cy="12.4" r="1.3" fill="#42d3c8"/>
        </svg>
        <span>AI 자막</span>
      </button>
      <button class="pill-toggle" type="button" title="번역 자막 숨기기">자막 끄기</button>
      <div class="prog" id="progPill" hidden><span class="prog-text"></span><button class="prog-close" id="progCloseBtn" type="button" aria-label="닫기" title="닫기">✕</button></div>
    </div>
  `;

  function buildPanelHTML() {
    const targetOptions = [['user', globalThis.YTSubI18n ? YTSubI18n.t('사용자 언어 자동') : '사용자 언어 자동']].concat(TARGET_LANGS);
    const opts = (list, sel) =>
      list
        .map(
          ([v, label]) =>
            `<option value="${v}"${v === sel ? ' selected' : ''}>${label}</option>`
        )
        .join('');
    return `
      <style>${PANEL_CSS}</style>
      <div class="panel" id="panel" role="dialog" aria-label="AI 자막 설정">
        <div class="dlbar" id="dlBar">
          <div class="dl-info">
            <div class="dl-title" id="dlTitle">Chrome 웹 스토어에서 받기</div>
            <div class="dl-url" id="dlUrl">chromewebstore.google.com/detail/lcnnjnpklglmiialealiahhmibmnjadf</div>
          </div>
          <button class="mini dl-copy" id="storeCopyBtn" type="button" title="스토어 주소를 클립보드에 복사">링크 복사</button>
          <a class="dl-open" id="storeOpenBtn" href="${STORE_URL}" target="_blank" rel="noopener" title="${STORE_URL}">스토어 열기 →</a>
        </div>
        <div class="head">
          <div class="brand">
            <div class="mark" aria-hidden="true">자</div>
            <div>
              <div class="t1">AI 자막 리번역</div>
              <div class="t2">내 LLM으로 유튜브 자막 다시 입히기</div>
            </div>
          </div>
          <button class="iconbtn" id="closeBtn" type="button" aria-label="설정 닫기" title="닫기">✕</button>
        </div>
        <div class="status" id="statusBox" data-kind="idle">
          <span class="dot" id="statusDot"></span>
          <span id="statusText">준비 중…</span>
        </div>
        <div class="ratebar" id="rateBar" hidden>
          <span class="rate-text">★ 도움됐다면 별점 한 번</span>
          <button class="mini rate-go" id="rateGoBtn" type="button">별점 남기기</button>
          <button class="rate-x" id="rateCloseBtn" type="button" aria-label="닫기" title="닫기">✕</button>
        </div>
        <section>
          <h4 id="llmSectionTitle">LLM 연결</h4>
          <label class="field"><span id="providerLabel">LLM 선택</span>
            <select id="providerSelect"><option value="custom">직접 입력 (커스텀)</option></select>
          </label>
          <div class="provedit" id="presetEdit">
            <button id="savePresetBtn" class="mini stretch" type="button">＋ 현재 설정을 내 LLM으로 저장</button>
            <button id="deletePresetBtn" class="mini danger" type="button" hidden>삭제</button>
          </div>
          <p class="hint" id="providerHint">LLM을 고르면 API 주소와 기본 모델이 채워집니다. 직접 입력 후 내 LLM으로 저장할 수도 있습니다.</p>
          <div id="techFields">
            <label class="field">API 주소 (OpenAI 호환)
              <input id="apiUrl" type="url" spellcheck="false" autocomplete="off" placeholder="https://api.openai.com/v1">
            </label>
            <p class="hint">…/v1 까지 넣으면 /chat/completions가 붙습니다. 전체 경로를 넣어도 됩니다.</p>
            <label class="field">모델
              <input id="model" type="text" list="modelList" spellcheck="false" autocomplete="off" placeholder="gpt-4o-mini, deepseek-chat 등">
              <datalist id="modelList"></datalist>
            </label>
          </div>
          <div class="credit-steps" id="creditSteps" hidden>
            <div class="credit-step"><span class="n">1</span><span>크레딧 충전 페이지에서 원하는 금액을 결제합니다.</span></div>
            <div class="credit-step"><span class="n">2</span><span>결제 후 화면에 나오는 라이선스 키(ytk_…)를 복사해 아래 칸에 붙여넣습니다.</span></div>
            <div class="credit-step"><span class="n">3</span><span>영상에서 “번역 다시 실행”을 누르면 바로 번역이 시작됩니다.</span></div>
            <a id="buyLink2" class="buybtn" href="https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy?utm_source=ext&utm_medium=in-extension&utm_campaign=yt-llm-subtitle&utm_content=panel_buy" target="_blank" rel="noopener">크레딧 충전 페이지 열기 →</a>
            <p class="hint" style="margin:8px 0 0">비용 감각: 토큰 1K당 0.2크레딧 · ₩1,000 ≈ 100시간 · ₩3,000(3,200크레딧) ≈ 300시간</p>
          </div>
          <label class="field"><span id="apiKeyLabel">API 키</span>
            <div class="keyrow">
              <input id="apiKey" type="password" spellcheck="false" autocomplete="off" placeholder="sk-...">
              <button id="keyToggle" class="mini" type="button">보기</button>
            </div>
          </label>
          <p class="hint" id="keyHint">키는 이 브라우저의 확장 저장소에만 보관됩니다.</p>
        </section>
        <section>
          <h4>언어 · 스타일</h4>
          <div class="grid2">
            <label class="field">원본 자막 언어<select id="sourceLang">${opts([LANGS[0]], DEFAULTS.sourceLang)}</select></label>
            <label class="field">번역 언어<select id="targetLang">${opts(targetOptions, DEFAULTS.targetLang)}</select></label>
          </div>
          <label class="field" style="margin-top:8px">번역 스타일
            <select id="translationStyle">${opts(TRANSLATION_STYLES, DEFAULTS.translationStyle)}</select>
          </label>
          <label class="field" id="styleCustomField" hidden>직접 스타일 지시
            <input id="styleCustom" type="text" spellcheck="false" autocomplete="off" placeholder="예: 예능 자막처럼 재치있게, 10대 말투로">
          </label>
          <p class="hint" id="styleHint">기본: 자연스럽고 읽기 편한 자막 말투</p>
          <p class="hint" id="trackHint">자막 트랙 정보가 없습니다.</p>
        </section>
        <section>
          <h4>자막 조정</h4>
          <label class="field">표시 방식
            <select id="displayMode">
              <option value="both">원문 + 번역</option>
              <option value="translated">번역만</option>
              <option value="original">원문만</option>
            </select>
          </label>
          <div class="range">
            <div class="rlab"><span>글자 크기</span><b id="fontSizeVal">26px</b></div>
            <input id="fontSize" type="range" min="14" max="56" step="1">
          </div>
          <div class="range">
            <div class="rlab"><span>자막 최대 너비</span><b id="subWidthVal">영상 폭에 맞춤</b></div>
            <input id="subWidth" type="range" min="0" max="100" step="5">
          </div>
          <p class="hint">0이면 영상 폭에 맞추고, 오른쪽으로 끌면 자막이 영상 프레임 밖 화면 폭까지 넓어집니다.</p>
          <div class="range">
            <div class="rlab"><span>한 줄 최대 글자 수</span><b id="maxCharsVal">48자</b></div>
            <input id="maxChars" type="range" min="16" max="80" step="4">
          </div>
          <p class="hint">짧게 자를수록 자막이 자주 바뀌고, 길게 하면 한 줄이 오래 남아 읽기 편합니다.</p>
          <div class="range">
            <div class="rlab"><span>아래에서 띄운 위치</span><b id="bottomPosVal">8%</b></div>
            <input id="bottomPos" type="range" min="0" max="60" step="1">
          </div>
          <div class="range">
            <div class="rlab"><span>배경 농도</span><b id="bgOpacityVal">62%</b></div>
            <input id="bgOpacity" type="range" min="0" max="100" step="2">
          </div>
          <div class="range">
            <div class="rlab"><span>싱크 조정</span><b id="syncMsVal">0.0초</b></div>
            <input id="syncMs" type="range" min="-5000" max="5000" step="100">
          </div>
          <p class="hint">싱크는 +면 자막이 더 늦게, −면 더 빨리 나옵니다.</p>
          <p class="hint" id="syncPreview"></p>
          <label class="check"><input id="preciseSync" type="checkbox"> 정밀 싱크 (긴 자막을 문장·구간별로 나눠 표시)</label>
          <label class="check"><input id="enabled" type="checkbox"> 자막 표시 (끄면 번역 자막을 영상에서 숨김)</label>
          <label class="check"><input id="autoRun" type="checkbox"> 영상 열면 자동으로 번역</label>
        </section>
        <div class="donate" aria-label="크레딧 충전" id="creditCard">
          <div class="donate-title">⚡ 내 API 키 없이 쓰기 — 크레딧 충전</div>
          <p class="donate-desc">크레딧을 충전하면 이 확장에서 바로 번역됩니다. LLM 선택에서 <b>AI 자막 크레딧 서버</b>를 고르고 라이선스 키를 붙여넣으세요.<br>비용 감각: 토큰 1K당 0.2크레딧 · ₩1,000 ≈ 100시간 · ₩3,000(3,200크레딧) ≈ 300시간</p>
          <div class="sol-row">
            <a id="buyLink" href="https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy?utm_source=ext&utm_medium=in-extension&utm_campaign=yt-llm-subtitle&utm_content=panel_buy" target="_blank" rel="noopener" style="color:#ffd493;font-weight:700;font-size:12.5px;text-decoration:none;">크레딧 충전 페이지 열기 →</a>
          </div>
          <p class="donate-note">PayApp(원화) · PayPal(USD) · 결제 확인 후 라이선스 키(ytk_…)가 발급됩니다.</p>
        </div>
        <div class="donate" aria-label="후원과 문의">
          <div class="donate-title">☕ 무료로 쓰고 계시다면 후원해 주세요</div>
          <p class="donate-desc">이 확장은 무료입니다. 후원해 주시면 큰 힘이 됩니다.<br>문의·수정 요청은 <a href="mailto:sovit79@gmail.com">sovit79@gmail.com</a>으로 보내주시면 반영해 드리겠습니다.</p>
          <div class="sol-row">
            <code id="solAddr">7ezFFRe8fvEPPFySXcgUZoh9sHWN7De7gDCEVceVgDGm</code>
            <button id="copySolBtn" type="button" class="ghost">복사</button>
          </div>
          <p class="donate-note">SOL · USDC · USDT (SPL 전용) · 다른 네트워크로 보내면 복구되지 않습니다.</p>
        </div>
        <p class="hint" id="creditInfo" style="display:none"></p>
        <div class="actions">
          <button id="runBtn" class="primary" type="button">번역 다시 실행</button>
          <button id="clearCacheBtn" class="ghost" type="button">캐시 삭제</button>
          <div class="rate-foot">
            <a class="rate-stars" id="rateStars" href="${REVIEW_URL}" target="_blank" rel="noopener" title="스토어에서 별점 남기기" aria-label="스토어에서 별점 남기기"><span class="st">★</span><span class="st">★</span><span class="st">★</span><span class="st">★</span><span class="st">★</span></a>
            <a class="rate-label" id="rateLabel" href="${REVIEW_URL}" target="_blank" rel="noopener">별점</a>
          </div>
          <div class="ver" id="versionLine"></div>
        </div>
      </div>
    `;
  }

  function buildUI() {
    // Subtitle overlay + floating button host
    videoHost = document.createElement('div');
    videoHost.id = 'ytllm-sub-video-host';
    videoHost.style.display = 'none';
    document.documentElement.appendChild(videoHost);
    videoShadow = videoHost.attachShadow({ mode: 'open' });
    videoShadow.innerHTML = VIDEO_HTML;
    subsEl = videoShadow.querySelector('.subs');
    origEl = videoShadow.querySelector('.sub-line.orig');
    transEl = videoShadow.querySelector('.sub-line.trans');
    fabBtn = videoShadow.querySelector('.fab');
    toggleSubsBtn = videoShadow.querySelector('.pill-toggle');
    progEl = videoShadow.querySelector('.prog');
    progTextEl = videoShadow.querySelector('.prog-text');
    progCloseBtn = videoShadow.querySelector('.prog-close');
    try {
      if (globalThis.YTSubI18n) YTSubI18n.localizeDom(videoShadow);
    } catch (e) {
      /* ignore */
    }
    if (progCloseBtn) {
      progCloseBtn.setAttribute('aria-label', trDyn('닫기'));
      progCloseBtn.setAttribute('title', trDyn('닫기'));
      progCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dismissProgressPill();
      });
    }

    // Settings panel host
    panelHost = document.createElement('div');
    panelHost.id = 'ytllm-sub-panel-host';
    panelHost.style.display = 'none';
    document.documentElement.appendChild(panelHost);
    panelShadow = panelHost.attachShadow({ mode: 'open' });
    panelShadow.innerHTML = buildPanelHTML();
    panelEl = panelShadow.querySelector('.panel');

    // Stop YouTube keyboard shortcuts / player clicks while using our UI.
    const stop = (e) => e.stopPropagation();
    const mouseEvents = [
      'click',
      'dblclick',
      'mousedown',
      'mouseup',
      'pointerdown',
      'pointerup',
      'pointermove',
      'mousemove',
      'touchstart',
      'touchend',
      'contextmenu',
      'wheel'
    ];
    for (const host of [videoHost, panelHost]) {
      for (const t of mouseEvents) host.addEventListener(t, stop);
      for (const t of ['keydown', 'keypress', 'keyup']) {
        host.addEventListener(t, (e) => {
          if (t === 'keydown' && e.key === 'Escape' && panelOpen) {
            closePanel();
          }
          e.stopPropagation();
        });
      }
    }

    // Clicking anywhere outside the panel (and outside our floating
    // buttons) closes it, so the X button is not the only way out.
    // Capture phase + composedPath: clicks inside either shadow host
    // (panel controls, dropdowns, fab, subtitle toggle) never close it.
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!panelOpen) return;
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        if (path.includes(panelHost) || path.includes(videoHost)) return;
        closePanel();
      },
      true
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && panelOpen) closePanel();
      },
      true
    );

    fabBtn.addEventListener('click', (e) => {
      e.preventDefault();
      togglePanel();
    });
    toggleSubsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      setEnabled(!settings.enabled);
    });

    wirePanel();
    wireRateBar();
    rebuildProviderSelect();
    syncPanelFromSettings();
    applySubtitleStyle();
    try {
      const verEl = q('#versionLine');
      const mv = chrome.runtime && chrome.runtime.getManifest ? chrome.runtime.getManifest().version : '';
      if (verEl && mv) verEl.textContent = `v${mv}`;
    } catch (e) {
      /* ignore */
    }
    try {
      if (globalThis.YTSubI18n) YTSubI18n.localizeDom(panelShadow);
    } catch (e) {
      /* ignore */
    }
    if (panelOpen) openPanel();
  }

  function q(sel) {
    return panelShadow ? panelShadow.querySelector(sel) : null;
  }

  function syncPanelFromSettings() {
    q('#apiUrl').value = settings.apiUrl;
    q('#model').value = settings.model;
    q('#apiKey').value = settings.apiKey;
    rebuildSourceLangOptions();
    q('#targetLang').value = settings.targetLang;
    q('#translationStyle').value = settings.translationStyle;
    q('#styleCustom').value = settings.styleCustom;
    q('#displayMode').value = settings.displayMode;
    q('#autoRun').checked = !!settings.autoRun;
    q('#enabled').checked = !!settings.enabled;
    q('#fontSize').value = settings.fontSize;
    q('#subWidth').value = settings.subWidth;
    q('#maxChars').value = settings.maxChars;
    q('#bottomPos').value = settings.bottomPos;
    q('#bgOpacity').value = settings.bgOpacity;
    q('#syncMs').value = settings.syncMs;
    q('#preciseSync').checked = settings.preciseSync !== false;
    updateRangeLabels();
    updateStyleUI();
    updateTrackHint();
    updateEnabledUI();
    updateProviderUI();
    renderStatus();
  }

  const STYLE_HINTS = {
    default: '기본: 자연스럽고 읽기 편한 자막 말투',
    cute: '귀엽게: 애교 있고 발랄한 말투로 번역합니다',
    ssangnamja: '쌍남자(상남자): 짧고 직설적이며 터프한 말투로 번역합니다',
    casual: '반말·친근하게: 친구에게 말하듯 편안한 말투로 번역합니다',
    polite: '존댓말·격식 있게: 공식적인 자리처럼 정중하게 번역합니다',
    witty: '재치·밈 말투: 위트 있고 유머러스하게 번역합니다',
    concise: '초간결: 핵심만 남겨 짧게 번역합니다',
    custom: '직접 입력한 지시를 번역 프롬프트에 넣습니다. (비우면 기본 스타일)'
  };

  function updateStyleUI() {
    const isCustom = settings.translationStyle === 'custom';
    const field = q('#styleCustomField');
    if (field) field.hidden = !isCustom;
    const inp = q('#styleCustom');
    if (inp) inp.value = settings.styleCustom;
    const hint = q('#styleHint');
    if (hint) hint.textContent = STYLE_HINTS[settings.translationStyle] || STYLE_HINTS.default;
  }

  // ---------------------------------------------------------------------------
  // Hermes LLM catalog + user presets
  // ---------------------------------------------------------------------------
  function catalogProvider(id) {
    return (hermesCatalog.providers || []).find((p) => p && p.id === id) || null;
  }

  function activeHermesProvider() {
    const pid = String(settings.providerId || 'custom');
    if (!pid.startsWith('hermes:')) return null;
    return catalogProvider(pid.slice(7));
  }

  function activeSavedPreset() {
    const pid = String(settings.providerId || 'custom');
    if (!pid.startsWith('saved:')) return null;
    const id = pid.slice(6);
    return (settings.savedPresets || []).find((p) => p.id === id) || null;
  }

  function findProviderValue(id) {
    if (id === 'custom') return 'custom';
    if (id.startsWith('hermes:')) {
      if (catalogProvider(id.slice(7))) return id;
      // Catalog not loaded (startup/background failure): keep the saved
      // selection instead of silently demoting it to "custom".
      const loaded = !!(hermesCatalog && Array.isArray(hermesCatalog.providers) && hermesCatalog.providers.length);
      return loaded ? 'custom' : id;
    }
    if (id.startsWith('saved:')) {
      const sid = id.slice(6);
      if ((settings.savedPresets || []).some((p) => p.id === sid)) return id;
    }
    return 'custom';
  }

  // Catalog base URLs can change between extension versions (e.g. OpenCode Go's
  // legacy /zen/go/v1 -> official /inference/go/openai/v1). When a named provider
  // is selected, keep its API URL aligned with the current catalog.
  function alignProviderBaseUrl() {
    const pid = String(settings.providerId || 'custom');
    if (!pid.startsWith('hermes:')) return;
    const p = catalogProvider(pid.slice(7));
    if (p && p.baseUrl && settings.apiUrl !== p.baseUrl) {
      settings.apiUrl = p.baseUrl;
      saveSettings();
    }
  }

  function rebuildProviderSelect() {
    const sel = q('#providerSelect');
    if (!sel) return;
    const cur = findProviderValue(String(settings.providerId || 'custom'));
    sel.innerHTML = '';
    const providers = hermesCatalog.providers || [];
    if (providers.length) {
      const g = document.createElement('optgroup');
      g.label = trDyn('LLM 목록');
      for (const p of providers) {
        const o = document.createElement('option');
        o.value = 'hermes:' + p.id;
        o.textContent = p.label || p.id;
        g.appendChild(o);
      }
      sel.appendChild(g);
    }
    if ((settings.savedPresets || []).length) {
      const g = document.createElement('optgroup');
      g.label = trDyn('내 프리셋');
      for (const sp of settings.savedPresets) {
        const o = document.createElement('option');
        o.value = 'saved:' + sp.id;
        o.textContent = sp.name;
        g.appendChild(o);
      }
      sel.appendChild(g);
    }
    const g2 = document.createElement('optgroup');
    g2.label = trDyn('직접 입력');
    const o2 = document.createElement('option');
    o2.value = 'custom';
    o2.textContent = trDyn('직접 입력 (OpenAI 호환 주소·모델·키)');
    g2.appendChild(o2);
    sel.appendChild(g2);
    if (cur && !Array.from(sel.options).some((o) => o.value === cur)) {
      const o3 = document.createElement('option');
      o3.value = cur;
      o3.textContent = trDyn('선택 유지 (LLM 목록 없음)');
      sel.appendChild(o3);
    }
    sel.value = cur;
    settings.providerId = cur;
    updateProviderUI();
  }

  function updateProviderUI() {
    const sel = q('#providerSelect');
    if (sel) {
      const cur = findProviderValue(String(settings.providerId || 'custom'));
      if (sel.value !== cur) sel.value = cur;
    }
    const p = activeHermesProvider();
    const sp = activeSavedPreset();
    const del = q('#deletePresetBtn');
    if (del) del.hidden = !sp;
    const dl = q('#modelList');
    if (dl) {
      dl.textContent = '';
      const list = p && Array.isArray(p.models) ? p.models : [];
      for (const m of list) {
        const o = document.createElement('option');
        o.value = m;
        dl.appendChild(o);
      }
    }
    const hint = q('#providerHint');
    if (hint) {
      if (isCreditMode()) {
        hint.textContent = trDyn('AI 자막 크레딧 서버를 사용 중입니다. 라이선스 키만 붙여넣으면 바로 번역됩니다.');
      } else if (p) {
        const keyNote = p.keyEnv
          ? trDyn(`API 키는 .env의 ${p.keyEnv} 값.`)
          : p.keyHint
            ? trDyn(p.keyHint + '.')
            : trDyn('API 키를 입력하세요.');
        const modelNote = p.defaultModel
          ? trDyn('주소와 기본 모델을 채웠습니다.')
          : trDyn('주소를 채웠습니다. 모델을 입력하세요.');
        hint.textContent = trDyn(`${p.label} 선택됨 · ${modelNote} ${keyNote}`);
      } else if (String(settings.providerId || '').startsWith('hermes:')) {
        hint.textContent = trDyn('LLM 목록을 불러오지 못했습니다. 저장된 주소·모델·키로 계속 사용할 수 있습니다.');
      } else if (sp) {
        hint.textContent = trDyn(`내 프리셋 “${sp.name}” 사용 중. 모델·키를 수정하고 저장하면 업데이트됩니다.`);
      } else {
        hint.textContent = trDyn('LLM을 고르면 API 주소와 기본 모델이 채워집니다. 직접 입력 후 내 LLM으로 저장할 수도 있습니다.');
      }
    }
    // Paid credit-server mode: hide technical API URL / model fields and the
    // preset editor; show plain 1-2-3 steps with a big top-up button instead.
    const credit = isCreditMode();
    const tech = q('#techFields');
    if (tech) tech.hidden = credit;
    const presetEdit = q('#presetEdit');
    if (presetEdit) presetEdit.hidden = credit;
    const steps = q('#creditSteps');
    if (steps) steps.hidden = !credit;
    const creditCard = q('#creditCard');
    if (creditCard) creditCard.hidden = credit;
    const secTitle = q('#llmSectionTitle');
    if (secTitle) secTitle.textContent = credit ? trDyn('번역 이용 방법') : trDyn('LLM 연결');
    const provLabel = q('#providerLabel');
    if (provLabel) provLabel.textContent = credit ? trDyn('이용 방법') : trDyn('LLM 선택');
    const keyLabel = q('#apiKeyLabel');
    if (keyLabel) keyLabel.textContent = credit ? trDyn('라이선스 키') : trDyn('API 키');
    const ak = q('#apiKey');
    if (ak) {
      ak.placeholder = credit
        ? trDyn('ytk_로 시작하는 라이선스 키를 붙여넣으세요')
        : 'sk-...';
    }
    const kh = q('#keyHint');
    if (kh) {
      kh.textContent = credit
        ? trDyn('라이선스 키는 이 브라우저에만 저장되며, 크레딧 충전·잔액 확인에 쓰입니다.')
        : trDyn('키는 이 브라우저의 확장 저장소에만 보관됩니다.');
    }
  }

  function applyProviderFields(fields) {
    const f = fields || {};
    settings.apiUrl = String(f.apiUrl || '').trim();
    settings.model = String(f.model || '').trim();
    settings.apiKey = String(f.apiKey || '').trim();
    const au = q('#apiUrl');
    const mo = q('#model');
    const ak = q('#apiKey');
    if (au) au.value = settings.apiUrl;
    if (mo) mo.value = settings.model;
    if (ak) {
      ak.value = settings.apiKey;
      ak.type = 'password';
    }
    const kt = q('#keyToggle');
    if (kt) kt.textContent = '보기';
  }

  function saveActiveProviderState() {
    const pid = String(settings.providerId || 'custom');
    if (!pid) return;
    settings.providerStates = settings.providerStates || {};
    settings.providerStates[pid] = {
      apiUrl: settings.apiUrl,
      model: settings.model,
      apiKey: settings.apiKey
    };
  }

  function onProviderChange(value) {
    const oldPid = String(settings.providerId || 'custom');
    if (value === oldPid) return;
    saveActiveProviderState();
    let nextPid = value;
    let fields = null;
    if (value === 'custom') {
      nextPid = 'custom';
      fields = settings.providerStates['custom'] || {
        apiUrl: settings.apiUrl,
        model: settings.model,
        apiKey: settings.apiKey
      };
    } else if (value.startsWith('hermes:')) {
      const p = catalogProvider(value.slice(7));
      if (!p) nextPid = 'custom';
      else {
        const st = settings.providerStates[value] || {};
        fields = {
          apiUrl: p.baseUrl || st.apiUrl || '',
          model: st.model || p.defaultModel || '',
          apiKey: st.apiKey || ''
        };
      }
    } else if (value.startsWith('saved:')) {
      const sp = activeSavedPresetFor(value);
      if (!sp) nextPid = 'custom';
      else fields = { apiUrl: sp.apiUrl, model: sp.model, apiKey: sp.apiKey };
    }
    settings.providerId = nextPid;
    if (fields) applyProviderFields(fields);
    saveSettings();
    syncPanelFromSettings();
    updateCreditInfo();
    refreshCreditBalance(true);
    if (state.videoId) {
      setStatus(
        isCreditMode()
          ? '크레딧 충전을 쓰도록 선택했습니다. 충전 후 받은 라이선스 키를 붙여넣고 “번역 다시 실행”을 누르세요.'
          : 'LLM 선택을 바꿨습니다. 모델·API 키를 확인하고 “번역 다시 실행”을 누르세요.',
        'idle'
      );
    }
  }

  function activeSavedPresetFor(pid) {
    if (!String(pid).startsWith('saved:')) return null;
    const id = String(pid).slice(6);
    return (settings.savedPresets || []).find((p) => p.id === id) || null;
  }

  function readLLMInputsToSettings() {
    const au = q('#apiUrl');
    const mo = q('#model');
    const ak = q('#apiKey');
    if (au) settings.apiUrl = String(au.value || '').trim();
    if (mo) settings.model = String(mo.value || '').trim();
    if (ak) settings.apiKey = String(ak.value || '').trim();
  }

  function saveCurrentAsPreset() {
    readLLMInputsToSettings();
    if (!settings.apiUrl || !settings.model) {
      setStatus('API 주소와 모델을 입력한 뒤 내 LLM으로 저장하세요.', 'warn');
      return;
    }
    const existing = activeSavedPreset();
    if (existing) {
      existing.apiUrl = settings.apiUrl;
      existing.model = settings.model;
      existing.apiKey = settings.apiKey;
      saveActiveProviderState();
      saveSettings();
      updateProviderUI();
      setStatus(`내 프리셋 “${existing.name}”을(를) 업데이트했습니다.`, 'ok');
      return;
    }
    saveActiveProviderState();
    let host = '';
    try {
      host = new URL(settings.apiUrl).host;
    } catch (e) {
      host = 'custom';
    }
    const baseName = `${settings.model} @ ${host}`;
    let name = baseName;
    let n = 2;
    while ((settings.savedPresets || []).some((p) => p.name === name)) name = `${baseName} (${n++})`;
    const id = 'u' + Date.now().toString(36);
    settings.savedPresets.push({
      id,
      name,
      apiUrl: settings.apiUrl,
      model: settings.model,
      apiKey: settings.apiKey
    });
    settings.providerId = 'saved:' + id;
    saveSettings();
    rebuildProviderSelect();
    syncPanelFromSettings();
    setStatus(`내 LLM “${name}”으로 저장했습니다.`, 'ok');
  }

  function deleteCurrentPreset() {
    const sp = activeSavedPreset();
    if (!sp) return;
    settings.savedPresets = (settings.savedPresets || []).filter((p) => p.id !== sp.id);
    delete settings.providerStates['saved:' + sp.id];
    settings.providerId = 'custom';
    const st = settings.providerStates['custom'];
    if (st) applyProviderFields(st);
    saveSettings();
    rebuildProviderSelect();
    syncPanelFromSettings();
    setStatus(`내 프리셋 “${sp.name}” 삭제했습니다.`, 'idle');
  }

  function subWidthLabel() {
    const v = settings.subWidth;
    return v > 0 ? trDyn(`화면의 ${v}%`) : trDyn('영상 폭에 맞춤');
  }

  function updateRangeLabels() {
    q('#fontSizeVal').textContent = `${settings.fontSize}px`;
    q('#subWidthVal').textContent = subWidthLabel();
    q('#maxCharsVal').textContent = trDyn(`${settings.maxChars}자`);
    q('#bottomPosVal').textContent = `${settings.bottomPos}%`;
    q('#bgOpacityVal').textContent = `${settings.bgOpacity}%`;
    q('#syncMsVal').textContent = trDyn(`${(settings.syncMs / 1000).toFixed(1)}초`);
  }

  function wirePanel() {
    const bindApiField = (sel, key) => {
      const el = q(sel);
      el.addEventListener('change', () => {
        settings[key] = String(el.value || '').trim();
        if (settings.providerId) saveActiveProviderState();
        saveSettings();
        if (key === 'apiKey' || key === 'apiUrl') {
          updateCreditInfo();
          refreshCreditBalance(true);
        }
        if (state.cues.length) {
          setStatus('LLM 설정이 바뀌었습니다. “번역 다시 실행”을 누르면 새 설정으로 번역합니다.', 'idle');
        }
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          q('#runBtn').click();
        }
      });
    };
    bindApiField('#apiUrl', 'apiUrl');
    bindApiField('#model', 'model');
    bindApiField('#apiKey', 'apiKey');

    q('#providerSelect').addEventListener('change', (e) => {
      onProviderChange(e.target.value);
    });
    q('#savePresetBtn').addEventListener('click', (e) => {
      e.preventDefault();
      saveCurrentAsPreset();
    });
    q('#deletePresetBtn').addEventListener('click', (e) => {
      e.preventDefault();
      deleteCurrentPreset();
    });

    q('#keyToggle').addEventListener('click', () => {
      const el = q('#apiKey');
      const show = el.type === 'password';
      el.type = show ? 'text' : 'password';
      q('#keyToggle').textContent = show ? '숨기기' : '보기';
    });

    q('#sourceLang').addEventListener('change', (e) => {
      settings.sourceLang = e.target.value;
      saveSettings();
      updateTrackHint();
      if (state.videoId) scheduleProcess(250);
    });
    q('#targetLang').addEventListener('change', (e) => {
      settings.targetLang = e.target.value;
      saveSettings();
      updateTrackHint();
      if (state.videoId) scheduleProcess(250);
    });
    q('#translationStyle').addEventListener('change', (e) => {
      settings.translationStyle = STYLE_IDS.includes(e.target.value) ? e.target.value : 'default';
      saveSettings();
      updateStyleUI();
      if (state.videoId) {
        setStatus('번역 스타일이 바뀌었습니다. “번역 다시 실행”을 누르면 새 스타일로 번역합니다.', 'idle');
      }
    });
    q('#styleCustom').addEventListener('change', (e) => {
      settings.styleCustom = String(e.target.value || '').trim().slice(0, 300);
      saveSettings();
      if (state.videoId) {
        setStatus('스타일 지시가 바뀌었습니다. “번역 다시 실행”을 누르면 반영됩니다.', 'idle');
      }
    });
    q('#styleCustom').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const sc = q('#styleCustom');
        if (sc) settings.styleCustom = String(sc.value || '').trim().slice(0, 300);
        q('#runBtn').click();
      }
    });
    q('#displayMode').addEventListener('change', (e) => {
      settings.displayMode = e.target.value;
      saveSettings();
      lastRenderKey = '';
      if (settings.displayMode === 'original') {
        if (state.loading) {
          cancelCurrentJob();
          state.loading = false;
          setProgressText('');
          setStatus('원문만 표시 — 번역을 중지했습니다.', 'ok');
        }
        return;
      }
      if (
        settings.enabled &&
        state.videoId &&
        state.cues.length &&
        !state.sameLang &&
        hasLLMConfig() &&
        (state.translations.length < state.cues.length || state.translations.some((t) => !t))
      ) {
        scheduleProcess(150);
      }
    });

    q('#fontSize').addEventListener('input', (e) => {
      settings.fontSize = clampNum(e.target.value, 14, 56, DEFAULTS.fontSize);
      saveSettings();
      updateRangeLabels();
      applySubtitleStyle();
    });
    q('#subWidth').addEventListener('input', (e) => {
      settings.subWidth = clampNum(e.target.value, 0, 100, DEFAULTS.subWidth);
      saveSettings();
      updateRangeLabels();
      layout();
    });
    q('#maxChars').addEventListener('input', (e) => {
      settings.maxChars = clampNum(e.target.value, 16, 80, DEFAULTS.maxChars);
      saveSettings();
      updateRangeLabels();
      // Re-split the current cues for display only: no re-translation needed.
      lastRenderKey = '';
    });
    q('#bottomPos').addEventListener('input', (e) => {
      settings.bottomPos = clampNum(e.target.value, 0, 60, DEFAULTS.bottomPos);
      saveSettings();
      updateRangeLabels();
      applySubtitleStyle();
    });
    q('#bgOpacity').addEventListener('input', (e) => {
      settings.bgOpacity = clampNum(e.target.value, 0, 100, DEFAULTS.bgOpacity);
      saveSettings();
      updateRangeLabels();
      applySubtitleStyle();
    });
    q('#syncMs').addEventListener('input', (e) => {
      settings.syncMs = clampNum(e.target.value, -5000, 5000, DEFAULTS.syncMs);
      saveSettings();
      updateRangeLabels();
      // Adjusting sync is a request to *see* the change. If subtitles are
      // currently hidden, silently updating settings looks like "sync does
      // nothing" — turn them back on right away.
      if (!settings.enabled) setEnabled(true);
      lastRenderKey = '';
    });
    q('#preciseSync').addEventListener('change', (e) => {
      settings.preciseSync = !!e.target.checked;
      saveSettings();
      if (state.videoId) {
        setStatus(settings.preciseSync ? '정밀 싱크로 다시 번역합니다…' : '원본 묶음으로 다시 번역합니다…', 'busy');
        scheduleProcess(150);
      }
    });

    q('#autoRun').addEventListener('change', (e) => {
      settings.autoRun = !!e.target.checked;
      saveSettings();
      if (settings.autoRun && hasLLMConfig() && state.videoId && !state.cues.length) {
        scheduleProcess(200);
      }
    });

    q('#enabled').addEventListener('change', (e) => {
      setEnabled(!!e.target.checked);
    });

    q('#runBtn').addEventListener('click', () => {
      readLLMInputsToSettings();
      const sc = q('#styleCustom');
      if (sc) settings.styleCustom = String(sc.value || '').trim().slice(0, 300);
      if (settings.providerId) saveActiveProviderState();
      saveSettings();
      if (isCreditMode()) {
        const k = String(settings.apiKey || '').trim();
        const ak = q('#apiKey');
        if (!k) {
          setStatus('라이선스 키가 없습니다. “크레딧 충전 페이지”에서 충전 후 받은 ytk_… 키를 붙여넣으세요.', 'warn');
          if (ak) ak.focus();
          return;
        }
        if (!/^ytk_/.test(k)) {
          setStatus('라이선스 키는 ytk_로 시작해야 합니다. 복사한 키를 그대로 붙여넣어 주세요.', 'warn');
          if (ak) ak.focus();
          return;
        }
      }
      const vid = getVideoIdFromUrl();
      if (!vid) {
        setStatus('유튜브 영상 페이지에서 실행하세요.', 'warn');
        return;
      }
      if (!state.videoId) {
        state.videoId = vid;
        lastVideoId = vid;
      }
      if (!settings.enabled) setEnabled(true);
      scheduleProcess(0);
    });

    q('#clearCacheBtn').addEventListener('click', async () => {
      try {
        await clearAllTranslationStorage();
        setStatus('번역 캐시와 진행 기록을 삭제했습니다.', 'ok');
      } catch (e) {
        setStatus('캐시 삭제 실패: ' + ((e && e.message) || e), 'err');
      }
    });

    const copySolBtn = q('#copySolBtn');
    if (copySolBtn) {
      copySolBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const btn = q('#copySolBtn');
        const addr = String((q('#solAddr') && q('#solAddr').textContent) || '').trim();
        let ok = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(addr);
            ok = true;
          }
        } catch (err) {
          ok = false;
        }
        if (!ok) {
          try {
            const ta = document.createElement('textarea');
            ta.value = addr;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            (document.body || document.documentElement).appendChild(ta);
            ta.focus();
            ta.select();
            ok = document.execCommand('copy');
            ta.remove();
          } catch (err) {
            ok = false;
          }
        }
        if (btn) {
          btn.textContent = ok ? '복사됨!' : '길게 눌러 복사';
          setTimeout(() => {
            if (btn.isConnected) btn.textContent = '복사';
          }, 1600);
        }
      });
    }

    const storeCopyBtn = q('#storeCopyBtn');
    if (storeCopyBtn) {
      let resetTimer = null;
      storeCopyBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const btn = q('#storeCopyBtn');
        let ok = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(STORE_URL);
            ok = true;
          }
        } catch (err) {
          ok = false;
        }
        if (!ok) {
          try {
            const ta = document.createElement('textarea');
            ta.value = STORE_URL;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            (document.body || document.documentElement).appendChild(ta);
            ta.focus();
            ta.select();
            ok = document.execCommand('copy');
            ta.remove();
          } catch (err) {
            ok = false;
          }
        }
        if (btn) {
          btn.textContent = ok ? trDyn('복사됨!') : trDyn('길게 눌러 복사');
          btn.dataset.copyState = ok ? 'ok' : 'fail';
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (btn.isConnected) {
              btn.textContent = trDyn('링크 복사');
              btn.dataset.copyState = '';
            }
          }, 1800);
        }
      });
    }

    const storeOpenBtn = q('#storeOpenBtn');
    if (storeOpenBtn) {
      storeOpenBtn.setAttribute('href', STORE_URL);
      storeOpenBtn.setAttribute('title', STORE_URL);
    }
    const dlUrlEl = q('#dlUrl');
    if (dlUrlEl) dlUrlEl.textContent = STORE_URL.replace(/^https?:\/\//, '');

    q('#closeBtn').addEventListener('click', () => closePanel());
  }

  // Source-language picker shows only languages this video actually has
  // caption tracks for (plus auto). A saved language with no track here is
  // displayed as auto; the saved setting is not overwritten.
  function rebuildSourceLangOptions() {
    const sel = q('#sourceLang');
    if (!sel) return;
    const options = L.sourceLangOptions(state.tracks);
    const selected = L.pickSourceLangOptionValue(options, settings.sourceLang);
    sel.textContent = '';
    const add = (value, label) => {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = label;
      sel.appendChild(o);
    };
    add('auto', LANGS[0][1]);
    for (const o of options) {
      const suffix = o.asr ? trDyn(' (자동 자막)') : o.hasAsr ? trDyn(' (자동 자막 포함)') : '';
      add(o.value, langLabel(o.value) + suffix);
    }
    sel.value = selected;
  }

  function updateTrackHint() {
    const el = q('#trackHint');
    if (!el) return;
    if (!state.tracks.length) {
      el.textContent = trDyn('자막 트랙 정보가 없습니다. 유튜브 영상에서 확인됩니다.');
      return;
    }
    if (state.track) {
      const chosen = `${langLabel(state.track.languageCode)}${state.track.kind === 'asr' ? trDyn(' (자동 자막)') : ''}`;
      el.textContent = trDyn(`원본 ${chosen} → ${targetLangLabel(settings.targetLang)} · 자막 트랙 ${state.tracks.length}개`);
    } else {
      el.textContent = trDyn(`자막 트랙 ${state.tracks.length}개 · 원본 언어를 선택하세요`);
    }
  }

  function renderStatus() {
    const box = q('#statusBox');
    const text = q('#statusText');
    if (!box || !text) return;
    box.dataset.kind = state.statusKind || 'idle';
    text.textContent = trDyn(state.status);
  }

  function trDyn(s) {
    try {
      return globalThis.YTSubI18n ? YTSubI18n.translate(String(s)) : s;
    } catch (e) {
      return s;
    }
  }

  function setStatus(text, kind) {
    state.status = String(text || '');
    state.statusKind = kind || 'idle';
    renderStatus();
  }

  function setProgressText(text, isError) {
    if (!progEl) return;
    if (!text) {
      lastProgRaw = '';
      dismissedProgErr = '';
      progEl.classList.remove('show', 'err');
      progEl.hidden = true;
      if (progTextEl) progTextEl.textContent = '';
      return;
    }
    const raw = String(text);
    if (isError) {
      // A dismissed error stays hidden until a different error or a new job arrives.
      if (dismissedProgErr && dismissedProgErr === raw) {
        progEl.classList.remove('show', 'err');
        progEl.hidden = true;
        if (progTextEl) progTextEl.textContent = '';
        return;
      }
    } else {
      dismissedProgErr = '';
    }
    lastProgRaw = raw;
    progEl.hidden = false;
    if (progTextEl) progTextEl.textContent = trDyn(raw);
    else progEl.textContent = trDyn(raw);
    progEl.classList.toggle('err', !!isError);
    progEl.classList.add('show');
  }

  function dismissProgressPill() {
    if (!progEl) return;
    if (progEl.classList.contains('err')) dismissedProgErr = lastProgRaw;
    progEl.classList.remove('show', 'err');
    progEl.hidden = true;
  }

  function isCreditProxy() {
    return /yt-llm-subtitle-proxy\.sovit79\.workers\.dev/i.test(String(settings.apiUrl || ''));
  }

  // True when the user is on the paid credit-server path (selected from the
  // catalog, or an API URL pointing at the credit proxy).
  function isCreditMode() {
    const p = activeHermesProvider();
    if (p && p.id === 'ytllm-credits') return true;
    return isCreditProxy();
  }

  function updateCreditInfo() {
    const el = q('#creditInfo');
    if (!el) return;
    if (!isCreditProxy()) {
      el.style.display = 'none';
      el.textContent = '';
      return;
    }
    const parts = [];
    const cues = state.cues || [];
    const tr = state.translations || [];
    if (cues.length) {
      const pendingIdx = [];
      for (let i = 0; i < cues.length; i++) if (!tr[i]) pendingIdx.push(i);
      if (pendingIdx.length) {
        const startIdx = getPriorityCueIndex(cues);
        let startInPending = pendingIdx.findIndex((i) => i >= startIdx);
        if (startInPending < 0) startInPending = 0;
        const pendingCues = pendingIdx.map((i) => ({ text: cues[i].text }));
        const chunkCount = L.buildChunkPlan(pendingCues, startInPending, MAX_CHUNK_CUES, MAX_CHUNK_CHARS).length;
        parts.push(
          state.creditsUnlimited
            ? `미번역 ${pendingIdx.length}줄 · ${chunkCount}묶음`
            : `예상 비용: 약 ${chunkCount}크레딧 (미번역 ${pendingIdx.length}줄 · ${chunkCount}묶음)`
        );
      } else {
        parts.push('번역 완료 — 추가 크레딧 없음');
      }
    }
    if (state.creditsUnlimited) parts.push('무한사용');
    else if (state.creditsLeft != null) parts.push(`잔액 ${Number(state.creditsLeft).toLocaleString()}크레딧`);
    el.textContent = parts.map((x) => trDyn(x)).join(' · ');
    el.style.display = parts.length ? '' : 'none';
  }

  let lastBalanceAt = 0;
  async function refreshCreditBalance(force) {
    if (!isCreditProxy() || !String(settings.apiKey || '').trim()) return;
    const now = Date.now();
    if (!force && now - lastBalanceAt < 5000) return;
    lastBalanceAt = now;
    if (!hasExtensionContext()) return;
    try {
      const r = await chrome.runtime.sendMessage({
        type: 'CREDIT_BALANCE',
        apiUrl: settings.apiUrl,
        apiKey: settings.apiKey
      });
      if (r && r.ok && typeof r.credits === 'number') {
        state.creditsLeft = r.credits;
        state.creditsUnlimited = !!r.unlimited;
        updateCreditInfo();
      }
    } catch (e) {
      /* ignore */
    }
  }

  function applySubtitleStyle() {
    if (!videoHost) return;
    videoHost.style.setProperty('--fs', `${settings.fontSize}px`);
    videoHost.style.setProperty('--ofs', `${Math.max(12, Math.round(settings.fontSize * 0.78))}px`);
    videoHost.style.setProperty('--bottom', `${settings.bottomPos}%`);
    videoHost.style.setProperty('--bg-alpha', String(clampNum(settings.bgOpacity / 100, 0, 1, 0.62)));
  }

  function updateEnabledUI() {
    if (toggleSubsBtn) {
      toggleSubsBtn.textContent = trDyn(settings.enabled ? '자막 끄기' : '자막 켜기');
      toggleSubsBtn.title = trDyn(settings.enabled ? '번역 자막 숨기기' : '번역 자막 다시 표시');
      toggleSubsBtn.classList.toggle('off', !settings.enabled);
    }
    const cb = q('#enabled');
    if (cb) cb.checked = !!settings.enabled;
  }

  function setEnabled(on) {
    const next = !!on;
    if (settings.enabled === next) {
      updateEnabledUI();
      return;
    }
    settings.enabled = next;
    saveSettings();
    updateEnabledUI();
    lastRenderKey = '';
    if (!next) {
      cancelCurrentJob();
      if (scheduledTimer) {
        clearTimeout(scheduledTimer);
        scheduledTimer = null;
      }
      state.loading = false;
      setProgressText('');
      setStatus('자막 표시가 꺼져 있습니다. “자막 켜기”를 누르면 다시 표시합니다.', 'idle');
      renderStatus();
      return;
    }
    if (state.videoId) {
      const pending = state.cues.length && state.translations.some((t) => !t);
      if (state.cues.length && !pending) {
        setStatus(`자막 표시를 켰습니다 · 자막 ${state.cues.length}줄`, 'ok');
      } else if (!state.cues.length || (hasLLMConfig() && (pending || settings.autoRun))) {
        // After a page reload the saved translation cache is only loaded by
        // processVideo(). Clicking "자막 켜기" must not be a silent no-op.
        setStatus(
          !state.cues.length ? '저장된 번역을 불러오는 중…' : pending ? '이어서 번역 중…' : '번역을 준비하는 중…',
          'busy'
        );
        scheduleProcess(120);
      } else {
        setStatus('자막을 켰습니다. “번역 다시 실행”을 누르세요.', 'idle');
      }
      renderStatus();
      applySubtitleStyle();
    }
  }

  // ---------------------------------------------------------------------------
  // Panel open/close
  // ---------------------------------------------------------------------------
  function openPanel() {
    panelOpen = true;
    if (!panelHost) return;
    ensureParents();
    panelHost.style.display = 'block';
    renderStatus();
    updateTrackHint();
    updateCreditInfo();
    refreshCreditBalance(true);
    maybeShowRateBar();
  }

  function closePanel() {
    panelOpen = false;
    if (panelHost) panelHost.style.display = 'none';
  }

  function togglePanel() {
    if (!panelHost) {
      panelOpen = true;
      return;
    }
    if (panelOpen) closePanel();
    else openPanel();
  }

  // ---------------------------------------------------------------------------
  // Layout + subtitle rendering
  // ---------------------------------------------------------------------------
  function ensureParents() {
    if (!videoHost || !panelHost) return;
    const fs = document.fullscreenElement;
    const target = fs && fs.tagName !== 'VIDEO' && fs.appendChild ? fs : document.documentElement;
    if (videoHost.parentElement !== target) target.appendChild(videoHost);
    if (panelHost.parentElement !== target) target.appendChild(panelHost);
  }

  function layout() {
    if (!videoHost) return;
    const v = getVideoEl();
    if (!v) {
      if (videoHost.style.display !== 'none') videoHost.style.display = 'none';
      ensureParents();
      return;
    }
    const r = v.getBoundingClientRect();
    const playing = !!(v && !v.paused);
    if (playing !== lastPlaying) {
      lastPlaying = playing;
      videoHost.classList.toggle('playing', playing);
    }
    const l = Math.max(0, Math.round(r.left));
    const t = Math.max(0, Math.round(r.top));
    const w = Math.max(0, Math.round(Math.min(r.width, window.innerWidth - l)));
    const h = Math.max(0, Math.round(Math.min(r.height, window.innerHeight - t)));
    if (l !== lastRect.l || t !== lastRect.t || w !== lastRect.w || h !== lastRect.h) {
      lastRect = { l, t, w, h };
      if (w < 80 || h < 60) {
        videoHost.style.opacity = '0';
      } else {
        videoHost.style.opacity = '1';
      }
      videoHost.style.left = `${l}px`;
      videoHost.style.top = `${t}px`;
      videoHost.style.width = `${w}px`;
      videoHost.style.height = `${h}px`;
    }
    // Subtitle width: 0 = fit the video width (old look); >0 = % of the browser
    // window, so text can spill outside a narrow/portrait video frame. Always
    // clamped to the viewport around the video's center line.
    if (subsEl) {
      const cx = l + w / 2;
      // Window edges, narrowed to the panel's left edge while the settings
      // panel is open over the video so subtitle text never hides behind it.
      let lLim = 6;
      let rLim = window.innerWidth - 6;
      if (panelOpen && panelEl) {
        const pr = panelEl.getBoundingClientRect();
        if (pr.width > 0 && pr.height > 0 && pr.top < t + h && pr.bottom > t && pr.left - 8 - cx > 160) {
          rLim = Math.min(rLim, pr.left - 8);
        }
      }
      const maxFit = Math.max(80, Math.floor(2 * Math.min(cx - lLim, rLim - cx)));
      let sw = settings.subWidth > 0 ? Math.round((window.innerWidth * settings.subWidth) / 100) : Math.round(w * 0.95);
      sw = Math.max(80, Math.min(sw, maxFit));
      if (sw !== lastSubW) {
        lastSubW = sw;
        subsEl.style.width = `${sw}px`;
      }
    }
    if (videoHost.style.display === 'none') videoHost.style.display = 'block';
    ensureParents();
  }

  function updateSyncPreview(cue, o, tr, mode) {
    const el = q('#syncPreview');
    if (!el) return;
    const sec = settings.syncMs / 1000;
    const off = trDyn(`${sec > 0 ? '+' : ''}${sec.toFixed(1)}초`);
    let msg;
    if (!state.cues.length) {
      msg = trDyn(`현재 싱크 ${off} · 자막 데이터를 불러오면 여기에 미리보기가 표시됩니다.`);
    } else if (!cue) {
      msg = trDyn(`현재 위치 ${off}: 표시할 자막이 없습니다.`);
    } else {
      const line = mode === 'original' ? o : mode === 'both' ? (tr ? `${o} → ${tr}` : o) : tr || o;
      const short = line.length > 70 ? line.slice(0, 70) + '…' : line;
      msg = trDyn(`현재 위치 ${off}: “${short}”`);
    }
    if (msg !== lastSyncPreview) {
      lastSyncPreview = msg;
      el.textContent = msg;
    }
  }

  const displayPlanCache = new WeakMap();

  function getDisplayPlan(cue, tr) {
    const trs = String(tr || '');
    const mc = settings.maxChars;
    const hit = displayPlanCache.get(cue);
    if (hit && hit.tr === trs && hit.mc === mc) return hit.plan;
    const plan = L.buildDisplayPlan(cue, trs, mc);
    displayPlanCache.set(cue, { tr: trs, mc, plan });
    return plan;
  }

  function renderSubtitleNow() {
    if (!origEl || !transEl) return;
    if (!settings.enabled) {
      if (lastRenderKey !== 'off') {
        lastRenderKey = 'off';
        origEl.style.display = 'none';
        transEl.style.display = 'none';
      }
      return;
    }
    const mode = state.sameLang ? 'original' : settings.displayMode;
    const playerEl = document.getElementById('movie_player');
    const adShowing = !!(playerEl && (playerEl.classList.contains('ad-showing') || playerEl.classList.contains('ad-interrupting')));
    let cue = null;
    let ci = -1;
    let tMs = null;
    const cues = state.cues;
    if (!adShowing && cues && cues.length) {
      const v = getVideoEl();
      if (v) {
        const t = v.currentTime * 1000 - settings.syncMs;
        tMs = t;
        let lo = 0;
        let hi = cues.length - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (cues[mid].start <= t) {
            ci = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
        if (ci >= 0) {
          const c = cues[ci];
          if (t >= c.start && t < c.end) cue = c;
          else ci = -1;
        }
      }
    }

    let key;
    const oFull = cue ? cue.text || '' : '';
    const trFull = cue ? (state.translations && state.translations[ci]) || '' : '';
    let o = oFull;
    let tr = trFull;
    let segKey = '';
    // Show one sentence at a time when a translated cue bundles several
    // sentences: split its [start, end] by text weight (no re-translation).
    if (cue && settings.preciseSync && tMs != null) {
      const plan = getDisplayPlan(cue, trFull);
      if (plan.count > 1) {
        const sl = L.displaySliceAt(plan, tMs);
        o = sl.o;
        tr = sl.tr;
        segKey = `|s${sl.index}`;
      }
    }
    if (!cue) {
      key = 'none';
    } else {
      key = `${mode}|${ci}|${o}|${tr}${segKey}`;
    }
    if (key === lastRenderKey) return;
    lastRenderKey = key;
    updateSyncPreview(cue, oFull, trFull, mode);

    if (!cue) {
      origEl.style.display = 'none';
      transEl.style.display = 'none';
      return;
    }
    if (mode === 'original') {
      origEl.textContent = o;
      origEl.style.display = 'inline-block';
      transEl.style.display = 'none';
    } else if (mode === 'translated') {
      if (tr) {
        transEl.textContent = tr;
        transEl.style.display = 'inline-block';
      } else {
        transEl.style.display = 'none';
      }
      origEl.style.display = 'none';
    } else {
      origEl.textContent = o;
      origEl.style.display = 'inline-block';
      if (tr) {
        transEl.textContent = tr;
        transEl.style.display = 'inline-block';
      } else {
        transEl.style.display = 'none';
      }
    }
  }

  function frame() {
    layout();
    renderSubtitleNow();
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------------------
  // Video change detection / auto run
  // ---------------------------------------------------------------------------
  function checkVideoChange() {
    const vid = getVideoIdFromUrl();
    if (!vid) {
      if (lastVideoId) {
        lastVideoId = null;
        resetForVideo(null);
        state.videoId = null;
        state.status = '유튜브 영상을 열면 번역을 시작합니다.';
        state.statusKind = 'idle';
        renderStatus();
      }
      return;
    }
    if (vid === lastVideoId) return;
    lastVideoId = vid;
    resetForVideo(vid);
    if (!hasExtensionContext()) {
      setStatus('확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.', 'err');
      return;
    }
    if (!settings.enabled) {
      setStatus('자막 표시가 꺼져 있습니다. “자막 켜기”를 누르면 다시 표시합니다.', 'idle');
      return;
    }
    if (settings.autoRun && hasLLMConfig()) {
      setStatus('자막을 준비하는 중…', 'busy');
      scheduleProcess(400);
    } else {
      if (isCreditProxy() && hasLLMConfig() && settings.enabled) {
        // Credit mode: load cues once so the panel can show the estimated cost before the user pays anything.
        state.estimateOnly = true;
        setStatus('번역 비용을 계산하는 중…', 'busy');
        scheduleProcess(400);
        return;
      }
      setStatus(
        settings.autoRun
          ? 'LLM 주소·모델·키를 입력하고 “번역 다시 실행”을 누르세요.'
          : '자동 번역이 꺼져 있습니다. “번역 다시 실행”을 누르세요.',
        'idle'
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Messaging from the background/toolbar action
  // ---------------------------------------------------------------------------
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg && msg.type === 'YT_SUB_TOGGLE') {
        togglePanel();
        sendResponse({ ok: true });
      }
      return undefined;
    });
  } catch (e) {
    /* ignore */
  }

  document.addEventListener('fullscreenchange', ensureParents);
  document.addEventListener('yt-navigate-finish', () => checkVideoChange());
  document.addEventListener('yt-page-data-updated', () => checkVideoChange());
  window.addEventListener('popstate', () => checkVideoChange());

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  async function init() {
    await Promise.all([loadSettings(), loadHermesCatalog()]);
    alignProviderBaseUrl();
    prunePartials();
    buildUI();
    checkVideoChange();
    if (!state.status || state.status === '준비 중…') {
      setStatus('LLM 설정을 입력하고 “번역 다시 실행”을 누르세요.', 'idle');
    }
    setInterval(checkVideoChange, 800);
    requestAnimationFrame(frame);
  }

  init();
})();
