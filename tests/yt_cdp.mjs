// Tiny CDP CLI for the headless test browser on port 9335.
// Usage:
//   node tests/yt_cdp.mjs list
//   node tests/yt_cdp.mjs open <url>
//   node tests/yt_cdp.mjs eval <urlMatch> <jsFile>
//   node tests/yt_cdp.mjs shot <urlMatch> <pngPath>
import fs from 'node:fs';
import WebSocket from 'ws';

const PORT = process.env.YT_CDP_PORT || '9335';
const BASE = `http://127.0.0.1:${PORT}`;

async function listPages() {
  const r = await fetch(`${BASE}/json/list`);
  const all = await r.json();
  return all.filter((t) => t.type === 'page');
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.id && pending.has(m.id)) {
        const { res } = pending.get(m.id);
        pending.delete(m.id);
        res(m);
      }
    });
    ws.on('open', () => {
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
      resolve({ ws, send });
    });
    ws.on('error', reject);
  });
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'list') {
  const pages = await listPages();
  for (const p of pages) console.log(p.id, '|', (p.title || '').slice(0, 50), '|', (p.url || '').slice(0, 120));
  process.exit(0);
}
if (cmd === 'open') {
  const url = args[0];
  const r = await fetch(`${BASE}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  const j = await r.json();
  console.log(JSON.stringify({ id: j.id, url: j.url, ws: j.webSocketDebuggerUrl }));
  process.exit(0);
}
const match = args[0];
const pages = await listPages();
const page = pages.find((p) => (p.url || '').includes(match) || (p.title || '').includes(match));
if (!page) {
  console.error('no page matching ' + match + ' :: ' + pages.map((p) => p.url).join(', '));
  process.exit(1);
}
const { ws, send } = await connect(page.webSocketDebuggerUrl);
await send('Runtime.enable');
await send('Page.enable');
if (cmd === 'call') {
  // node tests/yt_cdp.mjs call <urlMatch> <CDP method> '<json params>'
  const method = args[1];
  const params = args[2] ? JSON.parse(args[2]) : {};
  const r = await send(method, params);
  console.log(JSON.stringify(r).slice(0, 1200));
} else if (cmd === 'eval') {
  const expr = fs.readFileSync(args[1], 'utf8');
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result && r.result.exceptionDetails) console.log('EXC:', JSON.stringify(r.result.exceptionDetails).slice(0, 800));
  const val = r.result && r.result.result ? r.result.result.value : r;
  console.log(typeof val === 'string' ? val : JSON.stringify(val, null, 1));
} else if (cmd === 'shot') {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  if (r.result && r.result.data) {
    fs.writeFileSync(args[1], Buffer.from(r.result.data, 'base64'));
    console.log('wrote', args[1]);
  } else {
    console.log('shot failed', JSON.stringify(r).slice(0, 300));
  }
}
process.exit(0);
