/* Node-Harness: lädt die Browser-Skripte (mqtt.min.js, network.js, lobby.js)
   ohne Browser in Node. Verwendung: node --experimental-websocket node-harness.mjs */
import fs from 'fs';
import vm from 'vm';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');

globalThis.window = globalThis;
globalThis.self = globalThis;
if (!globalThis.navigator) globalThis.navigator = { userAgent: 'Mozilla/5.0 (Node test)', hardwareConcurrency: 4 };
if (!globalThis.crypto) throw new Error('crypto fehlt');

function load(rel) {
  const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  vm.runInThisContext(code, { filename: rel });
}

load('Multiplayer/vendor/mqtt/mqtt.min.js');
if (!globalThis.mqtt || typeof globalThis.mqtt.connect !== 'function') {
  throw new Error('mqtt.min.js hat keinen connect()); Bundle evtl. browser-only');
}
// Im Node erkennt das Bundle die Umgebung nicht als Browser und würde das
// Node-ws-Modell (wirft) wählen. forceNativeWebSocket erzwingt das echte
// WebSocket (via --experimental-websocket in Node 20 verfügbar).
const nativeMqtt = globalThis.mqtt;
globalThis.mqtt = Object.assign(Object.create(null), nativeMqtt, {
  connect: function (url, opts) {
    return nativeMqtt.connect(url, Object.assign({ forceNativeWebSocket: true }, opts || {}));
  }
});
load('Multiplayer/js/network.js');
load('Multiplayer/js/lobby.js');

export function connectClient(name) {
  const network = new globalThis.TritonNetwork({ clientId: name });
  const lobby = new globalThis.TritonLobby(network);
  network.connect();
  return { network, lobby };
}

export function waitStatus(network, status, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    (function poll() {
      if (network.status === status) return resolve(network.status);
      if (Date.now() - started > timeout) return reject(new Error('timeout warte auf ' + status + ', ist ' + network.status));
      setTimeout(poll, 100);
    })();
  });
}

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
