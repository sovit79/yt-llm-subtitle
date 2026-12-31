/* Service worker: (1) proxies OpenAI-compatible chat completions to bypass CORS,
   (2) toolbar icon click -> toggle the in-page panel on YouTube. */
importScripts('lib.js');

const L = globalThis.YTSubLib;
const controllers = new Map(); // jobId -> Set<AbortController>
const noReasoningEndpoints = new Set(); // endpoints that rejected reasoning_effort

function addController(jobId, ac) {
  const key = jobId || '_orphan';
  if (!controllers.has(key)) controllers.set(key, new Set());
  controllers.get(key).add(ac);
  return key;
}

function removeController(key, ac) {
  const set = controllers.get(key);
  if (!set) return;
  set.delete(ac);
  if (!set.size && key !== '_orphan') controllers.delete(key);
}

function cancelJob(jobId) {
  const set = controllers.get(jobId || '_orphan');
  if (!set) return;
  for (const ac of set) {
    try { ac.abort(); } catch (e) { /* ignore */ }
  }
  set.clear();
  if (jobId) controllers.delete(jobId);
}

function cleanSecret(s) {
  let v = String(s == null ? '' : s)
    .replace(/[\u200B-\u200D\uFEFF\r\n\t]/g, '')
    .trim();
  for (let i = 0; i < 3; i++) {
    const before = v;
    v = v.replace(/^["']|["']$/g, '').trim();
    v = v.replace(/^Bearer\s+/i, '').trim();
    if (v === before) break;
  }
  return v.replace(/\s+/g, '');
}

function cleanTextInput(s) {
  return String(s == null ? '' : s)
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');
}

async function translate(payload) {
  const p = payload || {};
  const apiUrl = cleanTextInput(p.apiUrl);
  const apiKey = cleanSecret(p.apiKey);
  const model = cleanTextInput(p.model);
  if (!apiUrl) return { ok: false, error: 'LLM API 주소를 입력하세요.' };
  if (!model) return { ok: false, error: '모델 이름을 입력하세요.' };
  if (!apiKey) return { ok: false, error: 'API 키를 입력하세요.' };
  let endpoint = '';
  let endpointHost = '';
  try {
    endpoint = L.buildEndpoint(apiUrl);
    const parsed = new URL(endpoint);
    if (!/^https?:$/.test(parsed.protocol)) throw new Error('bad protocol');
    if (!/^https?:\/\//i.test(endpoint)) throw new Error('bad endpoint');
    endpointHost = parsed.host;
  } catch (e) {
    return { ok: false, error: 'API 주소 형식이 올바르지 않습니다: ' + apiUrl.slice(0, 120) };
  }

  const ac = new AbortController();
  const key = addController(p.jobId, ac);
  const timer = setTimeout(() => ac.abort(), 120000);
  // Transient network failures (DNS hiccup, connection reset, momentary
  // sleep/proxy stall) show up as TypeError: Failed to fetch. Retry once
  // quickly before surfacing an error to the content script.
  async function fetchWithRetry(init) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await fetch(endpoint, init);
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        lastErr = e;
        if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
      }
    }
    throw lastErr;
  }
  try {
    const headers = L.buildRequestHeaders(
      endpoint,
      apiKey,
      p.jobId ? 'ses_' + String(p.jobId).replace(/[^a-zA-Z0-9]/g, '').slice(0, 32) : undefined
    );
    const requestBody = {
      model,
      messages: p.messages,
      stream: false
    };
    // Subtitle translation does not need a thinking trace. Models that accept
    // `reasoning_effort` finish far faster with "none" (OpenCode Go DeepSeek
    // v4.1 Flash: ~13s -> ~5s per 14-line chunk, 0 reasoning tokens).
    // If an endpoint rejects the unknown parameter with HTTP 400, retry once
    // without it and remember that endpoint for this service-worker lifetime.
    if (!noReasoningEndpoints.has(endpoint)) requestBody.reasoning_effort = 'none';

    let res = await fetchWithRetry({
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
      signal: ac.signal
    });
    let text = await res.text();
    if (
      (res.status === 400 || res.status === 422) &&
      requestBody.reasoning_effort &&
      /reasoning_effort|unknown.{0,20}param|unsupported.{0,20}param|unrecognized|extra.{0,10}(field|input)|not.{0,10}support.{0,20}reasoning/i.test(text)
    ) {
      noReasoningEndpoints.add(endpoint);
      delete requestBody.reasoning_effort;
      res = await fetchWithRetry({
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal: ac.signal
      });
      text = await res.text();
    }
    let data = null;
    try { data = JSON.parse(text); } catch (e) { /* non-JSON error body */ }
    const creditsHeader = res.headers.get('x-ytllm-credits');

    if (!res.ok) {
      const msg =
        (data && data.error && (data.error.message || data.error)) ||
        (data && data.message) ||
        text.slice(0, 300) ||
        res.statusText;
      return { ok: false, error: `LLM 요청 실패 (HTTP ${res.status}): ${String(msg).slice(0, 400)}` };
    }
    if (!data) return { ok: false, error: 'LLM 응답이 JSON이 아닙니다: ' + text.slice(0, 200) };

    const choice = data.choices && data.choices[0];
    let content = choice && (choice.message ? choice.message.content : choice.text);
    if (Array.isArray(content)) {
      content = content.map((part) => (typeof part === 'string' ? part : (part && part.text) || '')).join('');
    }
    if (typeof content !== 'string') {
      return { ok: false, error: 'LLM 응답에서 번역 텍스트를 찾지 못했습니다. 응답 형식을 확인하세요.' };
    }
    return {
      ok: true,
      content,
      creditsLeft: creditsHeader != null && creditsHeader !== '' && Number.isFinite(Number(creditsHeader)) ? Number(creditsHeader) : undefined,
      creditsUnlimited: creditsHeader === 'unlimited'
    };
  } catch (e) {
    if (e && e.name === 'AbortError') {
      return { ok: false, error: 'LLM 요청이 취소되었거나 시간 초과(120초)됐습니다.' };
    }
    const rawMsg = String((e && e.message) || e);
    const host = endpointHost || 'LLM 서버';
    return {
      ok: false,
      error:
        `LLM 서버에 연결하지 못했습니다 (${host}): ${rawMsg}. ` +
        '인터넷 연결·VPN/방화벽·광고 차단 확장을 확인하고, 서버 주소가 맞는지 보세요.'
    };
  } finally {
    clearTimeout(timer);
    removeController(key, ac);
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return undefined;
  if (msg.type === 'LLM_TRANSLATE') {
    translate(msg.payload)
      .then((r) => sendResponse(r))
      .catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));
    return true; // async response
  }
  if (msg.type === 'LLM_CANCEL') {
    cancelJob(msg.jobId);
    sendResponse({ ok: true });
    return undefined;
  }
  if (msg.type === 'CREDIT_BALANCE') {
    (async () => {
      try {
        const apiUrl = cleanTextInput(msg.apiUrl);
        const apiKey = cleanSecret(msg.apiKey);
        const base = apiUrl.replace(/\/v1\/?.*$/i, '').replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(base) || !apiKey) return sendResponse({ ok: false });
        const r = await fetch(base + '/api/me', { headers: { Authorization: 'Bearer ' + apiKey } });
        if (!r.ok) return sendResponse({ ok: false, status: r.status });
        const j = await r.json();
        sendResponse({
          ok: true,
          credits: Number(j.credits) || 0,
          unlimited: !!j.unlimited,
          tokens: Number(j.tokens) || 0,
          totalSpent: Number(j.totalSpent) || 0
        });
      } catch (e) {
        sendResponse({ ok: false, error: String((e && e.message) || e) });
      }
    })();
    return true; // async response
  }
  if (msg.type === 'GET_HERMES_LLMS') {
    // Generated by scripts/sync_hermes_llms.py from the Hermes credential pool.
    // Contains provider base URLs/model suggestions only — never API keys.
    fetch(chrome.runtime.getURL('hermes-llms.json'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((catalog) => sendResponse({ ok: true, catalog }))
      .catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));
    return true;
  }
  return undefined;
});

chrome.action.onClicked.addListener(async (tab) => {
  try {
    const url = (tab && tab.url) || '';
    if (tab && tab.id && /^https?:\/\/(www\.|m\.)?youtube\.com\//i.test(url)) {
      await chrome.tabs.sendMessage(tab.id, { type: 'YT_SUB_TOGGLE' });
      return;
    }
  } catch (e) {
    /* fall through to help page */
  }
  chrome.tabs.create({ url: chrome.runtime.getURL('help.html') });
});
