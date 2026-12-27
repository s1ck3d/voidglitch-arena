/* Löscht alle retained Registry-Lobbys und offline-Marker im öffentlichen Broker,
   indem leere retained Nachrichten auf die jeweiligen Topics veröffentlicht werden. */
import './node-harness.mjs';
import { waitStatus, sleep } from './node-harness.mjs';

function makeClient(name) {
  const network = new globalThis.TritonNetwork({ clientId: name });
  new globalThis.TritonLobby(network);
  const found = { registry: new Set(), offline: new Set() };
  network.connect();
  // Listener VOR dem Verbinden setzen: Retained Nachrichten kommen direkt nach
  // dem Subscribe im connect-Handler und wären sonst schon vorbei.
  network.client.on('message', (topic) => {
    if (topic.startsWith('nullspur/v1/lobby-registry/')) found.registry.add(topic.split('/').pop());
    else if (topic.startsWith('nullspur/v1/offline/')) found.offline.add(topic.split('/').pop());
  });
  return { network, found };
}

async function cleanEnd(network) {
  // Eigene Online-/Will-Marke entfernen und sauber trennen (DISCONNECT statt
  // Socket-Kill), sonst hinterlässt der Client selbst wieder einen retained Marker.
  network.publish('nullspur/v1/offline/' + network.clientId, '', { retain: true });
  await sleep(1500);
  network.manualClose = true;
  network.stopPing();
  network.client.end(false);
  await sleep(1000);
}

const { network, found } = makeClient('nullspur-cleanup-' + Date.now().toString(16));
await waitStatus(network, 'connected');

// Retained Nachrichten kommen nach dem Subscribe; kurz warten.
await sleep(6000);

const registryCodes = Array.from(found.registry);
const offlineIds = Array.from(found.offline);
console.log('Registry-Lobbys gefunden:', registryCodes);
console.log('Offline-Marker gefunden:', offlineIds.length);

for (const code of registryCodes) {
  network.publish('nullspur/v1/lobby-registry/' + code, '', { retain: true });
  console.log('Registry gelöscht:', code);
}
for (const id of offlineIds) {
  network.publish('nullspur/v1/offline/' + id, '', { retain: true });
}
console.log('Offline-Marker gelöscht:', offlineIds.length);

// Kurz warten, damit die Publishes den Broker erreichen.
await sleep(2000);
await cleanEnd(network);

// Prüfen: erneut verbinden und schauen, was noch retained ist.
await sleep(1000);
const { network: check, found: remaining } = makeClient('nullspur-check-' + Date.now().toString(16));
await waitStatus(check, 'connected');
await sleep(6000);
console.log('Verbleibend Registry:', Array.from(remaining.registry));
console.log('Verbleibend Offline:', remaining.offline.size, Array.from(remaining.offline));
await cleanEnd(check);
process.exit(0);
