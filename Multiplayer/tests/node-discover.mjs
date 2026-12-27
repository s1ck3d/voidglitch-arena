/* Findet alle retained Registry-Lobbys und offline-Marker im öffentlichen Broker. */
import { connectClient, waitStatus, sleep } from './node-harness.mjs';

const { network } = connectClient('nullspur-discover-' + Date.now().toString(16));
await waitStatus(network, 'connected');

const registry = new Map();
const offline = new Map();
network.client.on('message', (topic, payload) => {
  const raw = payload.toString();
  if (topic.startsWith('nullspur/v1/lobby-registry/')) {
    const code = topic.split('/').pop();
    registry.set(code, raw ? JSON.parse(raw) : null);
  } else if (topic.startsWith('nullspur/v1/offline/')) {
    const id = topic.split('/').pop();
    try { offline.set(id, raw ? JSON.parse(raw) : null); } catch { offline.set(id, raw); }
  }
});

// Retained Nachrichten kommen direkt nach dem Subscribe; das Abo passiert in connect().
await sleep(6000);

console.log(JSON.stringify({
  registry: Array.from(registry.entries()).map(([code, data]) => ({
    code,
    name: data && data.name,
    players: data && data.players,
    updatedAt: data && data.updatedAt,
    ageMin: data && data.updatedAt ? Math.round((Date.now() - data.updatedAt) / 60000) : null
  })),
  offlineCount: offline.size,
  offlineSample: Array.from(offline.keys()).slice(0, 5)
}, null, 2));

network.disconnect();
process.exit(0);