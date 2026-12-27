import { chromium } from '/Users/djcm/Desktop/ai-workspace2/projects/Jarvis/.jarvis/node/node_modules/playwright/index.mjs';
const EXE = '/Users/djcm/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'], executablePath: EXE });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8765/');
const endpoints = [
  { url: 'wss://broker.hivemq.com:8884/mqtt', protocol: 'mqtt', keepalive: 60 },
  { url: 'wss://test.mosquitto.org:8081', protocol: 'mqtt', keepalive: 60 }
];
const results = [];
for (let i = 0; i < endpoints.length; i++) {
  const ep = endpoints[i];
  const result = await page.evaluate(({ url, protocol, keepalive, id }) => new Promise(resolve => {
    const started = performance.now();
    const ws = new WebSocket(url, protocol);
    const timer = setTimeout(() => { try { ws.close(); } catch (_) {} resolve({ id, connected: false, stage: 'timeout', ms: Math.round(performance.now() - started) }); }, 12000);
    const bytes = new Uint8Array(10);
    const view = new DataView(bytes.buffer);
    const text = (n) => new TextDecoder().decode(bytes.subarray(0, n));
    function encodeRemainingLength(n) { const bytes = []; do { let digit = n % 128; n = Math.floor(n / 128); if (n > 0) digit |= 128; bytes.push(digit); } while (n > 0); return bytes; }
    function mqttString(s) { const b = new TextEncoder().encode(s); const out = new Uint8Array(b.length + 2); new DataView(out.buffer).setUint16(0, b.length); out.set(b, 2); return out; }
    function packet(typeFlags, body) { const len = encodeRemainingLength(body.length); const out = new Uint8Array(1 + len.length + body.length); out[0] = typeFlags; out.set(len, 1); out.set(body, 1 + len.length); return out; }
    const variableHeader = new Uint8Array(10); variableHeader.set([0, 4, 109, 113, 116, 116, 4, 2, 0, keepalive]);
    const payload = mqttString('nullspur-probe-' + id);
    const body = new Uint8Array(variableHeader.length + payload.length); body.set(variableHeader); body.set(payload, variableHeader.length);
    ws.onopen = () => ws.send(packet(0x10, body));
    ws.onmessage = event => {
      const data = new Uint8Array(event.data);
      if (data[0] >> 4 === 2) {
        clearTimeout(timer);
        resolve({ id, connected: true, connack: Array.from(data), ms: Math.round(performance.now() - started) });
        ws.close();
      }
    };
    ws.onerror = () => { clearTimeout(timer); resolve({ id, connected: false, stage: 'error', ms: Math.round(performance.now() - started) }); };
    ws.onclose = event => { clearTimeout(timer); resolve({ id, connected: false, stage: 'close', code: event.code, reason: event.reason, sent: Array.from(packet(0x10, body)), ms: Math.round(performance.now() - started) }); };
  }), { ...ep, id: i });
  results.push(result);
}
console.log(JSON.stringify(results, null, 2));
await browser.close();
