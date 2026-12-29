/* NULLSPUR · Lobby-Ansicht im Hauptmenü.
   Verbindet die vorhandenen Menü-Events mit dem öffentlichen MQTT-Broker. */
(function () {
  'use strict';

  const UI = window.GameUI;
  if (!UI || !window.TritonNetwork || !window.TritonLobby) return;

  const network = new window.TritonNetwork();
  const lobby = new window.TritonLobby(network);
  const $ = function (selector) { return document.querySelector(selector); };
  /* i18n: t(key, vars, fallback) — ohne js/i18n.js gilt der bisherige deutsche Text. */
  function t(key, vars, fallback) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars, fallback);
    return String(fallback != null ? fallback : key).replace(/\{(\w+)\}/g, function (m, n) {
      return vars && vars[n] != null ? String(vars[n]) : m;
    });
  }
  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }
  const DEFAULT_NAME_FB = 'Arena-Läufer';
  let defaultName = t('mp.defaultName', null, DEFAULT_NAME_FB);
  const storedChar = localStorage.getItem('nullspur-character');
  const storedWeapon = localStorage.getItem('nullspur-weapon');
  const storedName = localStorage.getItem('nullspur-player-name');
  const validChars = window.TritonLobby.CHAR_IDS;
  const validWeapons = ['Wespenstich', 'Drossel', 'Langeder Atempause', 'Donnerkeil'];
  // Karten-/Levelnamen gelten als Eigennamen und werden nicht übersetzt.
  const MAP_NAMES = { moonbase: 'Mondlandschaft', glutwerk: 'Glutwerk 04', wueste: 'Desert Wasteland', insel: 'Insel-Dschungel', nachtprobe: 'CTF-Nachtprobe', wolkenarchiv: 'Wolkenarchiv', pulsader: 'CTF-Pulsader', faltbuch: 'CTF-Faltbuch', tiefbecken: 'Tiefbecken', lichtspiel: 'CTF-Lichtspiel', scherbenhof: 'CTF-Scherbenhof', klanggarten: 'Klanggarten', schneekehre: 'CTF-Schneekehre', siegelbank: 'Siegelbank', meridian: 'Fernmaß', freifahrt: 'Freifahrt', ruecklauf: 'Rücklauf', pegelwerk: 'CTF-Pegelwerk' };
  const storedMap = localStorage.getItem('nullspur-map');
  lobby.setIdentity({
    name: storedName || defaultName,
    charId: validChars.indexOf(storedChar) >= 0 ? storedChar : 'vanta',
    weapon: validWeapons.indexOf(storedWeapon) >= 0 ? storedWeapon : null
  });
  if (window.TritonLobby.MAPS.indexOf(storedMap) >= 0) lobby.setMap(storedMap);
  let lastRender = '';
  let enteringWorld = false; // Übergabe an die Mondlandschaft: Lobby nicht aufräumen/leeren.
  let notice = null; // { key, vars, fallback } – Fehler-/Hinweistext, der nicht vom Ping-Update überschrieben wird.
  let lastStatus = null; // zuletzt gemeldeter Netzwerkstatus (für Neuzeichnen beim Sprachwechsel)

  function resolveNotice() {
    return notice ? t(notice.key, notice.vars, notice.fallback) : '';
  }
  function showNotice(key, vars, fallback) {
    notice = key ? { key: key, vars: vars || null, fallback: fallback != null ? fallback : key } : null;
    const el = $('#mpConnection');
    const txt = resolveNotice();
    if (!el || !txt) return;
    el.textContent = txt;
    el.classList.remove('offline');
  }

  function detailOf(state) {
    if (state.detailKey) return t(state.detailKey, state.detailVars, state.detailFallback || '');
    return state.detail || state.status;
  }

  function statusText(state) {
    if (state) lastStatus = state;
    const el = $('#mpConnection');
    if (!el || !state) return;
    if (state.status !== 'connected') notice = null;
    if (notice && state.status === 'connected') return;
    el.textContent = detailOf(state);
    el.classList.toggle('offline', state.status !== 'connected');
  }

  function renderLobbies(lobbies) {
    const list = $('#mpLobbyList');
    if (!list) return;
    // Signatur nur aus den sichtbaren Feldern, nach Code sortiert (ohne updatedAt und
    // ohne die Sortierung nach updatedAt): Der Heartbeat frischt updatedAt alle ~4 s
    // auf und schiebt die eigene Lobby nach oben. Mit updatedAt/Reihenfolge in der
    // Signatur würde die Liste samt Buttons ständig neu aufgebaut – ein Klick auf
    // „Lobby betreten“ ginge verloren, wenn der Button zwischen Drücken und Loslassen
    // ersetzt wird.
    const signature = JSON.stringify(lobbies.map(function (info) {
      return [info.code, info.name, info.map || 'moonbase', info.players, info.maxPlayers];
    }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }));
    if (signature === lastRender) return;
    lastRender = signature;
    if (!lobbies.length) {
      list.innerHTML = '<div class="mpEmpty">' + escHtml(t('mp.empty', null, 'Noch keine offene Lobby. Erstelle die erste.')) + '</div>';
      return;
    }
    list.innerHTML = '';
    lobbies.forEach(function (lobbyInfo) {
      const row = document.createElement('div');
      row.className = 'mpLobbyRow';
      row.dataset.code = lobbyInfo.code;
      const info = document.createElement('div');
      info.className = 'mpLobbyInfo';
      const name = document.createElement('b');
      name.textContent = lobbyInfo.name;
      const meta = document.createElement('span');
      meta.textContent = (MAP_NAMES[lobbyInfo.map] || MAP_NAMES.moonbase) + ' · ' + t('mp.lobbyMeta', { players: lobbyInfo.players, max: lobbyInfo.maxPlayers, code: lobbyInfo.code }, '{players} / {max} Spieler · Code {code}');
      info.append(name, meta);
      const join = document.createElement('button');
      join.className = 'ctl';
      join.type = 'button';
      join.textContent = t('mp.join', null, 'Lobby betreten');
      join.addEventListener('click', function () { enterLobby(lobbyInfo.code); });
      row.append(info, join);
      list.appendChild(row);
    });
  }

  function enterLobby(code) {
    if (network.status !== 'connected') {
      showNotice('mp.notice.waitBroker', null, 'Warte auf die Broker-Verbindung …');
      return;
    }
    code = lobby.normalizeCode(code);
    const known = lobby.publicLobbies().some(function (info) { return info.code === code; });
    if (!known) {
      showNotice('mp.notice.notFound', { code: code }, 'Lobby {code} nicht gefunden. Bitte Code prüfen.');
      return;
    }
    // Nur die Registry frisch halten; als Spieler tritt die Mondlandschaft mit
    // eigener Client-ID bei (kein Geister-Eintrag durch den Menü-Tab).
    const selected = lobby.prepareRedirect(code);
    if (!selected) {
      showNotice('mp.notice.unavailable', { code: code }, 'Lobby {code} nicht mehr verfügbar. Bitte erneut versuchen.');
      return;
    }
    notice = null;
    try { localStorage.setItem('nullspur-character', lobby.charId); } catch (_) { /* optional */ }
    // Die Lobby bleibt auch ohne weitere Spieler betreten: Solo/Übung ist ausdrücklich erlaubt.
    enteringWorld = true;
    // Die Karte der Lobby (Registry-Feld) bestimmt die Welt: so sieht auch der
    // zweite Spieler dieselbe Karte, ohne den ?map-Parameter manuell zu setzen.
    const map = selected.map || lobby.map || 'moonbase';
    // Relativ vom Wurzel-Dokument (index.html): funktioniert unter http:// und file://.
    // (Ein '../' landet unter file:// außerhalb des Game-Ordners.)
    const target = new URL('Umgebung/index.html?lobby=' + encodeURIComponent(selected.code) + '&map=' + map, location.href).href;
    window.location.href = target;
  }

  lobby.on('status', statusText);
  lobby.on('change', renderLobbies);
  lobby.on('ping', function (ping) { statusText({ status: 'connected', detailKey: 'mp.status.connectedPing', detailVars: { ping: ping }, detailFallback: 'Verbunden · {ping} ms' }); });
  network.on('ping', function (ping) { statusText({ status: 'connected', detailKey: 'mp.status.connectedPing', detailVars: { ping: ping }, detailFallback: 'Verbunden · {ping} ms' }); });

  const createButton = $('#btnCreateLobby');
  if (createButton) createButton.addEventListener('click', function () {
    if (network.status !== 'connected') {
      showNotice('mp.notice.brokerNotConnected', null, 'Broker noch nicht verbunden. Bitte erneut versuchen.');
      return;
    }
    const nameInput = $('#mpLobbyName');
    const created = lobby.create(nameInput.value);
    // Der Ersteller zählt in der Lobby-Liste als erste Spielerin/erster Spieler.
    lobby.joinPlayer();
    nameInput.value = '';
    // Sofort in der eigenen Liste sichtbar; retained Nachricht für andere Tabs.
    renderLobbies(lobby.publicLobbies());
    showNotice('mp.notice.created', { code: created.code }, 'Lobby {code} erstellt · Trete bei …');
    // Auto-Beitritt: die eigene Lobby ohne zusätzliches Auswählen/Klicken betreten.
    // Erst wechseln, wenn die retained-Registry-Nachricht an den Broker raus ist
    // (publishRegistry-Callback), denn der Welt-Tab bestätigt den Beitritt genau
    // über diese Nachricht. Fällt der Callback aus, spätestens nach 900 ms wechseln.
    // Schlägt enterLobby fehl (z. B. Broker weg), bleibt der Nutzer im Menü und die
    // Lobby steht weiterhin in der Liste – dann kann normal über die Liste beigetreten werden.
    let joining = false;
    const joinCreated = function () {
      if (joining) return;
      joining = true;
      enterLobby(created.code);
    };
    lobby.publishRegistry(joinCreated);
    setTimeout(joinCreated, 900);
  });

  const joinButton = $('#btnJoinCode');
  if (joinButton) joinButton.addEventListener('click', function () {
    const input = $('#mpJoinCode');
    const code = lobby.normalizeCode(input.value);
    if (!code) { showNotice('mp.notice.enterCode', null, 'Bitte einen Beitritts-Code eingeben.'); return; }
    enterLobby(code);
  });

  const playerNameInput = $('#mpPlayerName');
  if (playerNameInput) {
    playerNameInput.value = lobby.name;
    playerNameInput.addEventListener('input', function () {
      const name = playerNameInput.value.trim().slice(0, 24) || defaultName;
      lobby.setIdentity({ name: name, charId: lobby.charId, weapon: lobby.weapon });
      try { localStorage.setItem('nullspur-player-name', name); } catch (_) { /* optional */ }
    });
  }

  // Sprachwechsel: Statuszeile, Hinweise und Lobby-Liste sofort neu beschriften.
  if (window.I18N && window.I18N.onChange) window.I18N.onChange(function () {
    const nextDefault = t('mp.defaultName', null, DEFAULT_NAME_FB);
    if (playerNameInput && playerNameInput.value.trim() === defaultName) {
      playerNameInput.value = nextDefault;
      lobby.setIdentity({ name: nextDefault, charId: lobby.charId, weapon: lobby.weapon });
    }
    defaultName = nextDefault;
    const el = $('#mpConnection');
    if (el && notice) el.textContent = resolveNotice();
    else if (lastStatus) statusText(lastStatus);
    lastRender = '';
    renderLobbies(lobby.publicLobbies());
  });

  const nameInput = $('#mpLobbyName');
  if (nameInput) nameInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') { event.preventDefault(); createButton.click(); }
  });

  // Kartenauswahl im Menü: merkt sich die Wahl und gilt für neue Lobbys.
  const mapSelect = $('#mpMapSelect');
  if (mapSelect) {
    mapSelect.value = lobby.map;
    mapSelect.addEventListener('change', function () {
      const map = mapSelect.value; // setMap validiert gegen TritonLobby.MAPS
      lobby.setMap(map);
      try { localStorage.setItem('nullspur-map', map); } catch (_) { /* optional */ }
    });
  }
  const codeInput = $('#mpJoinCode');
  if (codeInput) codeInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') { event.preventDefault(); joinButton.click(); }
  });

  UI.on('multiplayer:open', function () {
    if (!network.client) network.connect();
    renderLobbies(lobby.publicLobbies());
  });

  // Beim Verlassen der Seite: Leave senden (entfernt den Eintrag) oder bei Übergabe
  // an die Welt nur freigeben. Die WebSocket-Verbindung schließt der Browser beim
  // Seitenwechsel selbst; ein sofortiges client.end() würde die letzten Pakete
  // (leave / leere retained Registry / Übergabe-Heartbeat) verschlucken.
  addEventListener('beforeunload', function () {
    if (lobby.current) {
      if (enteringWorld) lobby.release();
      else lobby.leave();
    }
  });

  // Test-/Debug-Haken.
  window.MultiplayerMenu = { network: network, lobby: lobby, enterLobby: enterLobby };
})();
