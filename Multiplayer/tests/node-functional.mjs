/* Funktionstest der Multiplayer-Logik ohne Browser, gegen den echten Broker.
   Prüft: Registry, Create/Join, players-Sync (Punkt 1), Ping (Punkt 2),
   unbekannter Code (Punkt 5), Leave entfernt Eintrag, Registry wird geleert.
   Aufruf: node --experimental-websocket Multiplayer/tests/node-functional.mjs */
import { connectClient, waitStatus, sleep } from './node-harness.mjs';

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
  console.log((ok ? 'PASS' : 'FAIL') + ' · ' + name + (detail ? ' · ' + detail : ''));
}

const tag = Date.now().toString(16);
const A = connectClient('test-a-' + tag);
await waitStatus(A.network, 'connected');
check('Client A verbunden', true);

// --- Punkt 2: Ping wird gemessen (Self-Roundtrip über den Broker) ---
let pingOk = false;
A.lobby.on('ping', () => { pingOk = true; });
await sleep(5000);
check('Ping-Wert erscheint', pingOk && A.network.ping != null, 'ping=' + A.network.ping + 'ms');

// --- Lobby erstellen ---
const created = A.lobby.create('Test-Arena');
const code = created.code;
check('Lobby erstellt', /^TRITON-\d{3}$/.test(code), code);

// --- Client B sieht die Registry ---
const B = connectClient('test-b-' + tag);
await waitStatus(B.network, 'connected');
let registrySeen = null;
B.lobby.on('change', () => {
  const found = B.lobby.publicLobbies().find(l => l.code === code);
  if (found) registrySeen = found;
});
// Retained Registry-Nachricht abwarten (A heartbetet alle 4 s, hat aber sofort publiziert)
for (let i = 0; i < 60 && !registrySeen; i++) await sleep(500);
check('Client B sieht Lobby in Registry', !!registrySeen, registrySeen ? 'Spieler: ' + registrySeen.players : '');

// --- Punkt 5: Unbekannter Code wird abgelehnt ---
const unknownJoin = B.lobby.join('TRITON-000');
check('join() mit unbekanntem Code liefert null', unknownJoin === null);
let notfoundCode = null;
B.lobby.on('notfound', (d) => { notfoundCode = d.code; });
B.lobby.joinDirect('TRITON-000');
for (let i = 0; i < 30 && notfoundCode === null; i++) await sleep(500);
check('joinDirect() mit unbekanntem Code meldet notfound', notfoundCode === 'TRITON-000');

// --- Beitritt per Direktaufruf (wie Umgebung/index.html?lobby=CODE) ---
let joinedB = null;
B.lobby.on('joined', (l) => { joinedB = l; });
B.lobby.joinDirect(code);
for (let i = 0; i < 30 && !joinedB; i++) await sleep(500);
check('Client B tritt der Lobby bei', !!joinedB && joinedB.code === code);

// --- A simuliert seinen Welt-Tab: joinDirect bestätigt über die eigene Registry ---
// (Im echten Ablauf erstellt das Menü die Lobby; die Weltseite tritt per joinDirect bei.)
let joinedA = null;
A.lobby.on('joined', (l) => { joinedA = l; });
A.lobby.joinDirect(code);
for (let i = 0; i < 40 && !joinedA; i++) await sleep(500);
check('Client A tritt als Spieler bei (Welt-Tab)', !!joinedA && joinedA.code === code);

// --- Punkt 1: A erkennt B über die players-Topics ---
let playersA = [];
A.lobby.on('players', (list) => { playersA = list; });
for (let i = 0; i < 30 && playersA.length < 2; i++) await sleep(500);
check('Client A sieht 2 Spieler (players-Sync)', playersA.length >= 2,
  'Spieler: ' + playersA.map(p => p.id.slice(0, 8)).join(', '));
const bInA = playersA.find(p => p.id === B.network.clientId);
check('B ist in A Spielerliste mit Charakter', !!bInA && globalThis.TritonLobby.CHAR_IDS.includes(bInA.charId),
  bInA ? 'charId=' + bInA.charId : '');

// --- Punkt 1 (Teil 2): State-Sync A → B ---
let stateAtB = null;
B.lobby.on('state', (d) => { if (d.senderId === A.network.clientId) stateAtB = d; });
A.lobby.sendState({ x: 1.5, y: 2.5, z: -3.5, rot: 0.75 });
for (let i = 0; i < 20 && !stateAtB; i++) await sleep(300);
check('State von A kommt bei B an', !!stateAtB && stateAtB.state && stateAtB.state.x === 1.5,
  stateAtB ? JSON.stringify(stateAtB.state) : '');

// --- Registry zeigt jetzt 2 Spieler ---
let registryCount = 0;
for (let i = 0; i < 20 && registryCount < 2; i++) {
  const entry = B.lobby.publicLobbies().find(l => l.code === code);
  registryCount = entry ? entry.players : 0;
  if (registryCount < 2) await sleep(500);
}
check('Registry zählt 2 Spieler', registryCount >= 2, 'players=' + registryCount);

// --- Punkt 5: B verlässt die Lobby → A entfernt den Eintrag ---
B.lobby.leave();
for (let i = 0; i < 30 && playersA.some(p => p.id === B.network.clientId); i++) await sleep(500);
check('A entfernt B nach Leave', !playersA.some(p => p.id === B.network.clientId));

// --- A verlässt als letzter Spieler → Registry wird geleert ---
A.lobby.leave();
await sleep(2000);
const C = connectClient('test-c-' + tag);
// Hook sofort setzen (vor dem Connect-Event), damit keine retained Nachricht verpasst wird.
let sawRegistry = false;
C.network.on('message', (m) => {
  if (m.topic === 'nullspur/v1/lobby-registry/' + code && m.data) sawRegistry = true;
});
await waitStatus(C.network, 'connected');
await sleep(6000);
check('Registry nach letztem Leave leer', !sawRegistry,
  sawRegistry ? 'retained Eintrag noch vorhanden!' : 'keine retained Nachricht für ' + code);
C.network.disconnect();

// --- Zusammenfassung ---
const failed = results.filter(r => !r.ok);
console.log('\nErgebnis: ' + (results.length - failed.length) + '/' + results.length + ' bestanden');
A.network.disconnect();
B.network.disconnect();
process.exit(failed.length ? 1 : 0);