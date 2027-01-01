/* Lightweight UI localizer.
   Data: i18n-data.js (globalThis.YTSubI18nData = {langs, keys, d}).
   Korean strings in the code (panel labels, status templates with `{}` placeholders)
   are the source keys; this module picks the browser UI language and translates. */
(function () {
  const DATA = globalThis.YTSubI18nData || { langs: ['en'], keys: [], d: {} };
  const uiLang = (function () {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
        const l = chrome.i18n.getUILanguage();
        if (l) return l;
      }
    } catch (e) {
      /* ignore */
    }
    return (typeof navigator !== 'undefined' && navigator.language) || 'en';
  })();

  function pick(locale) {
    const raw = String(locale || 'en').replace(/_/g, '-');
    const low = raw.toLowerCase();
    if (low === 'ko' || low.indexOf('ko-') === 0) return 'ko';
    const langs = DATA.langs || [];
    if (langs.indexOf(raw) >= 0) return raw;
    const base = low.split('-')[0];
    if (base === 'ko') return 'ko';
    if (base === 'zh') return /tw|hk|mo|hant/i.test(raw) ? 'zh-TW' : 'zh-CN';
    if (base === 'pt') return 'pt';
    if (base === 'he' || base === 'iw') return 'he';
    if (base === 'nb' || base === 'nn') return 'no';
    if (base === 'tl' || base === 'fil') return 'fil';
    const ci = langs.find((x) => x.toLowerCase() === low);
    if (ci) return ci;
    const b2 = langs.find((x) => x.toLowerCase().split('-')[0] === base);
    return b2 || 'en';
  }

  const lang = pick(uiLang);
  const K = DATA.keys || [];
  const current = (DATA.d && DATA.d[lang]) || (DATA.d && DATA.d.en) || [];
  const enArr = (DATA.d && DATA.d.en) || [];
  const dict = new Map();
  if (lang !== 'ko') {
    for (let i = 0; i < K.length; i++) {
      const v = current[i] || enArr[i];
      if (v && v !== K[i]) dict.set(K[i], v);
    }
  }

  function escRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  const PREFIX = [];
  const TEMPLATES = [];
  for (const [src, dst] of dict) {
    if (src.indexOf('{}') >= 0) {
      const parts = src.split('{}');
      let reStr = '';
      for (let i = 0; i < parts.length; i++) {
        reStr += escRe(parts[i]);
        if (i < parts.length - 1) reStr += '(.*?)';
      }
      TEMPLATES.push({ len: src.length, re: new RegExp('^' + reStr + '$'), dst });
    } else if (/(: |· |… |…|\s)$/.test(src) && src.length <= 30) {
      PREFIX.push([src, dst]);
    }
  }
  TEMPLATES.sort((a, b) => b.len - a.len);
  PREFIX.sort((a, b) => b[0].length - a[0].length);

  function t(s) {
    if (typeof s !== 'string' || !s) return s;
    const v = dict.get(s);
    return v || s;
  }

  function translate(text) {
    if (!text || typeof text !== 'string') return text;
    if (lang === 'ko') return text;
    const direct = dict.get(text);
    if (direct) return direct;
    for (const [src, dst] of PREFIX) {
      if (text.startsWith(src)) return dst + text.slice(src.length);
    }
    for (const tpl of TEMPLATES) {
      const m = tpl.re.exec(text);
      if (m) {
        let i = 1;
        return tpl.dst.replace(/\{\}/g, () => (m[i] !== undefined ? m[i++] : ''));
      }
    }
    return text;
  }

  function localizeDom(root) {
    if (lang === 'ko' || !root) return;
    try {
      const doc = root.ownerDocument || document;
      const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const n of nodes) {
        const raw = n.nodeValue;
        if (!raw || !/[가-힣]/.test(raw)) continue;
        const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
        const core = m[2];
        const tr = translate(core);
        if (tr && tr !== core) n.nodeValue = m[1] + tr + m[3];
      }
      const els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
      for (const el of els) {
        for (const attr of ['placeholder', 'title', 'aria-label']) {
          const v = el.getAttribute(attr);
          if (v && /[가-힣]/.test(v)) {
            const tr = translate(v.trim());
            if (tr && tr !== v.trim()) el.setAttribute(attr, tr);
          }
        }
      }
    } catch (e) {
      /* ignore */
    }
  }

  let displayNames = null;
  try {
    displayNames = new Intl.DisplayNames([uiLang], { type: 'language' });
  } catch (e) {
    displayNames = null;
  }
  function displayLangName(code) {
    const c = String(code || '');
    if (!c) return '';
    if (c === 'auto') return t('원본 언어 자동');
    if (c === 'user') return t('사용자 언어 자동');
    try {
      const key = c === 'zh' ? 'zh-Hans' : c;
      const n = displayNames && displayNames.of(key);
      if (n) return n;
    } catch (e) {
      /* ignore */
    }
    return c;
  }
  let enNames = null;
  try {
    enNames = new Intl.DisplayNames(['en'], { type: 'language' });
  } catch (e) {
    enNames = null;
  }
  function promptLangName(code) {
    try {
      const key = code === 'zh' ? 'zh-Hans' : code;
      const n = enNames && enNames.of(key);
      if (n) return n;
    } catch (e) {
      /* ignore */
    }
    return String(code || '');
  }

  globalThis.YTSubI18n = {
    lang,
    uiLang,
    t,
    translate,
    localizeDom,
    localizeDocument() {
      try {
        if (document.title) document.title = translate(document.title);
        if (document.body) localizeDom(document.body);
      } catch (e) {
        /* ignore */
      }
    },
    displayLangName,
    promptLangName
  };
})();
