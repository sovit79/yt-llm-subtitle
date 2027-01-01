// Close the headless test browser on 9335 via CDP (Browser.close).
const PORT = process.env.YT_CDP_PORT || '9335';
const v = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
const ws = new WebSocket(v.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
setTimeout(() => process.exit(0), 500);
