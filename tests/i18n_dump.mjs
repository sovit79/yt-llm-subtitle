// Headless en-US UI i18n dump (T2933).
// Usage: node tests/i18n_dump.mjs [urlMatch] [outJson]
// Connects to the headless test browser on 9335 (built-in WebSocket, no deps).
import fs from 'node:fs';

const PORT = process.env.YT_CDP_PORT || '9335';
const BASE = `http://127.0.0.1:${PORT}`;
const arg = process.argv[2] || 'youtube';
const outJson = process.argv[3] || '';

async function targets() {
  const r = await fetch(`${BASE}/json/list`);
  return (await r.json()).filter((t) => t.type === 'page');
}

function rpc(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res } = pending.get(m.id);
      pending.delete(m.id);
      res(m);
    }
  });
  const ready = new Promise((res, rej) => {
    ws.addEventListener('open', res);
    ws.addEventListener('error', rej);
  });
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id;
      pending.set(i, { res });
      ws.send(JSON.stringify({ id: i, method, params }));
      setTimeout(() => {
        if (pending.has(i)) {
          pending.delete(i);
          res({ error: { message: 'timeout ' + method } });
        }
      }, 30000);
    });
  return { ready, send, close: () => ws.close() };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dumpExpr = `(() => {
  const H = /[\\uac00-\\ud7a3]/;
  const out = { url: location.href, title: document.title, lang: null, nodes: [], hangul: [] };
  try { out.lang = chrome.i18n.getUILanguage(); } catch (e) { out.lang = 'ERR:' + e.message; }
  const scan = (root, label) => {
    if (!root) return;
    const walker = document.createTreeWalker(root, 4, null);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      const v = (n.nodeValue || '').trim();
      if (!v) continue;
      out.nodes.push([label, v.slice(0, 120)]);
      if (H.test(v)) out.hangul.push([label, 'text', v.slice(0, 120)]);
    }
    for (const el of root.querySelectorAll('[title],[aria-label],[placeholder]')) {
      for (const a of ['title', 'aria-label', 'placeholder']) {
        const v = el.getAttribute(a);
        if (v && H.test(v)) out.hangul.push([label, a, v.slice(0, 120)]);
      }
    }
  };
  const vh = document.querySelector('#ytllm-sub-video-host');
  const ph = document.querySelector('#ytllm-sub-panel-host');
  out.hosts = { video: !!vh, panel: !!ph };
  const vs = vh && vh.shadowRoot;
  const ps = ph && ph.shadowRoot;
  if (ps) {
    const fab = vs && vs.querySelector('.fab');
    if (fab) fab.click();
  }
  scan(vs, 'video');
  scan(ps, 'panel');
  const q = (sel) => (ps ? ps.querySelector(sel) : null);
  const sels = ['#trackHint', '#providerHint', '#syncPreview', '#syncMsVal', '#rateLabel', '#creditInfo', '#status', '#statusLine'];
  out.fields = {};
  for (const s of sels) {
    const el = q(s);
    if (el) out.fields[s] = (el.textContent || '').trim().slice(0, 160);
  }
  out.opts = ps ? Array.from(ps.querySelectorAll('select option')).slice(0, 16).map((o) => o.textContent) : [];
  out.groups = ps ? Array.from(ps.querySelectorAll('optgroup')).map((g) => g.label) : [];
  out.sourceOpts = ps ? Array.from(ps.querySelectorAll('#sourceLang option')).slice(0, 5).map((o) => o.textContent) : [];
  out.attrs = {};
  for (const [sel, root] of [
    ['.fab', vs], ['.pill-toggle', vs], ['.fab', vs],
    ['#rateStars', ps], ['#rateLabel', ps], ['#sourceLang', ps],
  ]) {
    const el = sel && root ? root.querySelector(sel) : null;
    if (el) out.attrs[sel] = { title: el.getAttribute('title'), aria: el.getAttribute('aria-label') };
  }
  return out;
})()`;

const pages = await targets();
console.log('pages:', pages.map((p) => p.url).join(' | '));
const page = pages.find((p) => p.url.includes(arg)) || pages[0];
if (!page) throw new Error('no page target');
const c = rpc(page.webSocketDebuggerUrl);
await c.ready;
let data = null;
for (let i = 0; i < 20 && !data; i++) {
  const r = await c.send('Runtime.evaluate', { expression: dumpExpr, returnByValue: true });
  const val = r.result && r.result.result && r.result.result.value;
  if (val && val.hosts && (val.hosts.panel || val.hosts.video)) data = val;
  else {
    if (i === 0) console.log('waiting for extension UI...', JSON.stringify(r).slice(0, 400));
    await sleep(3000);
  }
}
c.close();
if (!data) {
  console.log('no extension UI found');
  process.exit(1);
}
console.log(
  JSON.stringify(
    {
      url: data.url,
      lang: data.lang,
      hangulCount: data.hangul.length,
      hangul: data.hangul,
      fields: data.fields,
      opts: data.opts,
      groups: data.groups,
      attrs: data.attrs,
      nodeCount: data.nodes.length,
    },
    null,
    2
  )
);
if (outJson) fs.writeFileSync(outJson, JSON.stringify(data, null, 2));
