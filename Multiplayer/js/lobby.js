/* NULLSPUR · Lobby-Verwaltung für die statische Website.
   Retained Registry-Nachrichten machen neue Lobbys sofort in anderen Tabs sichtbar. */
(function () {
  'use strict';

  const CHAR_IDS = ['vanta', 'korvax', 'nyxa', 'vesper', 'kipp', 'odra'];
  const MAX_PLAYERS = 8;
  const LOBBY_TTL = 1000 * 60 * 10;
  // Der Host erneuert seine Registry etwa alle 4 s. Ältere retained Einträge sind
  // verwaist (abgestürzter Tab, alter Testlauf) und werden ausgeblendet bzw. geleert.
  const REGISTRY_STALE = 1000 * 60 * 2;
  const REGISTRY_PURGE = 1000 * 60 * 15;
  const JOIN_CONFIRM_TIMEOUT = 12000;

  const MAPS = ['moonbase', 'glutwerk', 'wueste', 'insel', 'nachtprobe', 'wolkenarchiv', 'pulsader', 'faltbuch', 'tiefbecken', 'lichtspiel', 'scherbenhof', 'klanggarten', 'schneekehre', 'siegelbank', 'meridian', 'freifahrt', 'ruecklauf', 'pegelwerk'];
  const MAP_NAMES = { moonbase: 'Mondlandschaft', glutwerk: 'Glutwerk 04', wueste: 'Desert Wasteland', insel: 'Insel-Dschungel', nachtprobe: 'CTF-Nachtprobe', wolkenarchiv: 'Wolkenarchiv', pulsader: 'CTF-Pulsader', faltbuch: 'CTF-Faltbuch', tiefbecken: 'Tiefbecken', lichtspiel: 'CTF-Lichtspiel', scherbenhof: 'CTF-Scherbenhof', klanggarten: 'Klanggarten', schneekehre: 'CTF-Schneekehre', siegelbank: 'Siegelbank', meridian: 'Fernmaß', freifahrt: 'Freifahrt', ruecklauf: 'Rücklauf', pegelwerk: 'CTF-Pegelwerk' };

  // i18n: t(key, vars, fallback) — ohne js/i18n.js gilt der bisherige deutsche Text.
  function t(key, vars, fallback) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(key, vars, fallback) : fallback;
  }

  function LobbyService(network) {
    this.network = network;
    this.lobbies = new Map();
    this.current = null;
    this.pendingCode = null;
    this.playerId = network.clientId;
    this.name = t('mp.defaultName', null, 'Arena-Läufer');
    this.charId = 'vanta';
    this.weapon = null;
    this.map = 'moonbase'; // Gewählte Karte; wird pro Lobby im map-Feld übertragen.
    this.listeners = {};
    this.code = null;
    this.heartbeat = null;
    this.cleanup = null;
    this.pendingTimer = null;
    const self = this;
    network.subscribe(network.topics.registry);
    network.subscribe(network.topics.offline);
    network.on('message', function (message) { self.receive(message); });
    network.on('status', function (state) {
      self.emit('status', state);
      if (state.status === 'connected') self.armPendingTimeout();
    });
    network.on('ping', function (ping) { self.emit('ping', ping); });
    network.on('disconnect', function () { self.emit('disconnect', {}); });
  }

  LobbyService.prototype.on = function (event, fn) {
    (this.listeners[event] = this.listeners[event] || []).push(fn);
    return this;
  };

  LobbyService.prototype.emit = function (event, data) {
    (this.listeners[event] || []).forEach(function (fn) {
      try { fn(data); } catch (error) { console.warn('[Lobby]', error); }
    });
  };

  LobbyService.prototype.normalizeCode = function (code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
  };

  LobbyService.prototype.makeCode = function () {
    let code;
    do { code = 'TRITON-' + Math.floor(100 + Math.random() * 900); } while (this.lobbies.has(code));
    return code;
  };

  LobbyService.prototype.startHeartbeat = function () {
    if (this.heartbeat) return;
    const self = this;
    this.heartbeat = setInterval(function () {
      self.publishPlayer();
      self.publishRegistry();
    }, 4000);
    this.cleanup = setInterval(function () { self.removeStale(); }, 5000);
  };

  LobbyService.prototype.stopHeartbeat = function () {
    if (this.heartbeat) clearInterval(this.heartbeat);
    if (this.cleanup) clearInterval(this.cleanup);
    this.heartbeat = null;
    this.cleanup = null;
  };

  LobbyService.prototype.clearPending = function () {
    if (this.pendingTimer) clearTimeout(this.pendingTimer);
    this.pendingTimer = null;
    this.pendingCode = null;
  };

  // Direktaufruf ohne bestätigte Registry: nach der Wartezeit als „nicht gefunden“ melden.
  // Der Code bleibt dabei in Beobachtung: Antwortet der öffentliche Broker verspätet,
  // wird der Beitritt noch nachgeholt (die Meldung ist dann nur ein Hinweis).
  LobbyService.prototype.armPendingTimeout = function () {
    if (!this.pendingCode || this.pendingTimer || this.network.status !== 'connected') return;
    const self = this;
    const code = this.pendingCode;
    this.pendingTimer = setTimeout(function () {
      self.pendingTimer = null;
      if (self.pendingCode === code && !self.current) self.emit('notfound', { code: code });
    }, JOIN_CONFIRM_TIMEOUT);
  };

  LobbyService.prototype.activate = function (lobby) {
    this.current = lobby;
    this.code = lobby.code;
    this.clearPending();
    this.lobbies.set(lobby.code, lobby);
    this.network.subscribe(this.network.topics.players(lobby.code));
    this.network.subscribe(this.network.topics.states(lobby.code));
    this.network.subscribe(this.network.topics.events(lobby.code));
    this.startHeartbeat();
  };

  LobbyService.prototype.create = function (name) {
    const code = this.makeCode();
    const lobby = {
      code: code,
      name: String(name || '').trim().slice(0, 32) || MAP_NAMES[this.map],
      hostId: this.playerId,
      map: this.map,
      players: {},
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    this.activate(lobby);
    this.publishRegistry();
    this.emit('created', lobby);
    this.emit('change', this.publicLobbies());
    return lobby;
  };

  // Beitritt nur aus der bereits empfangenen Registry; unbekannte Codes werden abgelehnt.
  LobbyService.prototype.join = function (code) {
    code = this.normalizeCode(code);
    const existing = this.lobbies.get(code);
    if (!existing) return null;
    this.activate(existing);
    this.joinPlayer();
    this.emit('joined', existing);
    this.emit('change', this.publicLobbies());
    return existing;
  };

  // Direktaufruf: Der Code wird erst nach einer frischen Registry-Nachricht bestätigt.
  LobbyService.prototype.joinDirect = function (code) {
    code = this.normalizeCode(code);
    if (!code) return null;
    this.clearPending();
    this.pendingCode = code;
    this.current = null;
    this.code = null;
    this.armPendingTimeout();
    return code;
  };

  LobbyService.prototype.cancelDirect = function () {
    this.clearPending();
  };

  // Wechsel aus dem Menü in die Mondlandschaft: Der Menü-Client tritt nicht als
  // Spieler ein (die Welt bringt eine eigene Client-ID mit) und hinterlässt keinen
  // Geister-Eintrag. Die Registry wird nur frisch gehalten, damit der neue Tab die
  // Lobby bestätigt bekommt.
  LobbyService.prototype.prepareRedirect = function (code) {
    code = this.normalizeCode(code);
    const existing = this.lobbies.get(code);
    if (!existing) return null;
    this.activate(existing);
    delete this.current.players[this.playerId];
    this.publishRegistry();
    return existing;
  };

  // Menü-Tab wird verlassen, ohne die Lobby zu schließen (Übergabe an die Welt).
  LobbyService.prototype.release = function () {
    if (!this.current) return;
    const code = this.current.code;
    this.stopHeartbeat();
    this.network.unsubscribe(this.network.topics.players(code));
    this.network.unsubscribe(this.network.topics.states(code));
    this.network.unsubscribe(this.network.topics.events(code));
    this.clearPending();
    this.current = null;
    this.code = null;
  };

  LobbyService.prototype.joinPlayer = function () {
    if (!this.current) return;
    this.current.players[this.playerId] = {
      id: this.playerId,
      name: this.name,
      charId: this.charId,
      weapon: this.weapon || null,
      joinedAt: Date.now(),
      lastSeen: Date.now()
    };
    this.publishPlayer();
    this.publishRegistry();
  };

  // done (optional) wird aufgerufen, sobald die Registry-Nachricht an den Broker
  // rausgegangen ist – wichtig vor einem Seitenwechsel (Auto-Beitritt).
  LobbyService.prototype.publishRegistry = function (done) {
    if (!this.current || this.network.status !== 'connected') {
      if (typeof done === 'function') done();
      return;
    }
    const lobby = this.current;
    const now = Date.now();
    lobby.updatedAt = now;
    const players = Object.values(lobby.players).filter(function (p) { return now - p.lastSeen < LOBBY_TTL; });
    const publicLobby = {
      type: 'registry', code: lobby.code, name: lobby.name, hostId: lobby.hostId,
      map: lobby.map || 'moonbase',
      players: players.length, maxPlayers: MAX_PLAYERS, updatedAt: now,
      playerList: players.map(function (p) {
        return { id: p.id, name: p.name, charId: p.charId, weapon: p.weapon || null, joinedAt: p.joinedAt, lastSeen: p.lastSeen };
      })
    };
    this.lobbies.set(lobby.code, lobby);
    this.network.publish(this.network.topics.registryFor(lobby.code), publicLobby, { retain: true }, typeof done === 'function' ? done : undefined);
    this.emit('change', this.publicLobbies());
  };

  LobbyService.prototype.publishPlayer = function () {
    if (!this.current) return;
    const player = this.current.players[this.playerId];
    if (!player) return;
    player.lastSeen = Date.now();
    this.network.publish(this.network.topics.player(this.current.code, this.playerId), {
      type: 'player', player: player
    });
  };

  LobbyService.prototype.setIdentity = function (identity) {
    this.name = String(identity.name || this.name).trim().slice(0, 24) || this.name;
    this.charId = CHAR_IDS.indexOf(identity.charId) >= 0 ? identity.charId : this.charId;
    this.weapon = identity.weapon !== undefined ? identity.weapon : this.weapon;
    if (this.current) {
      this.current.players[this.playerId] = Object.assign(this.current.players[this.playerId] || {}, {
        name: this.name, charId: this.charId, weapon: this.weapon, lastSeen: Date.now()
      });
      this.publishPlayer();
      this.publishRegistry();
    }
  };

  // Kartenauswahl: gilt für neu erstellte Lobbys und (als Host) für die aktuelle.
  LobbyService.prototype.setMap = function (map) {
    if (MAPS.indexOf(map) < 0) map = 'moonbase';
    this.map = map;
    if (this.current) {
      this.current.map = map;
      this.publishRegistry();
    }
  };

  LobbyService.prototype.removeStale = function () {
    const now = Date.now();
    let changed = false;
    const self = this;
    this.lobbies.forEach(function (lobby, code) {
      Object.keys(lobby.players).forEach(function (id) {
        if (now - lobby.players[id].lastSeen > LOBBY_TTL) { delete lobby.players[id]; changed = true; }
      });
      // Verwaiste Registry-Einträge ohne Heartbeat aus der lokalen Liste nehmen.
      if (lobby !== self.current && lobby.updatedAt && now - lobby.updatedAt > REGISTRY_STALE) {
        self.lobbies.delete(code);
        changed = true;
      }
    });
    if (!changed) return;
    if (this.current) this.publishRegistry();
    this.emit('change', this.publicLobbies());
  };

  LobbyService.prototype.publicLobbies = function () {
    return Array.from(this.lobbies.values()).map(function (lobby) {
      return {
        code: lobby.code, name: lobby.name, hostId: lobby.hostId,
        map: lobby.map || 'moonbase',
        players: lobby.remotePlayerCount != null ? lobby.remotePlayerCount : Object.keys(lobby.players).length,
        maxPlayers: MAX_PLAYERS, updatedAt: lobby.updatedAt
      };
    }).sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  };

  LobbyService.prototype.registryLobby = function (data) {
    const lobby = {
      code: this.normalizeCode(data.code),
      name: data.name || MAP_NAMES[this.map],
      hostId: data.hostId || 'registry',
      map: MAPS.indexOf(data.map) >= 0 ? data.map : 'moonbase',
      players: {},
      createdAt: data.createdAt || data.updatedAt || Date.now(),
      updatedAt: data.updatedAt || 0
    };
    if (Array.isArray(data.playerList)) {
      const now = Date.now();
      data.playerList.forEach((player) => {
        if (player && player.id && now - player.lastSeen < LOBBY_TTL) lobby.players[player.id] = player;
      });
    }
    lobby.remotePlayerCount = data.players || 0;
    return lobby;
  };

  LobbyService.prototype.receive = function (message) {
    const data = message.data;
    const topic = message.topic;
    const registryPrefix = this.network.topics.prefix + '/lobby-registry/';
    if (topic.indexOf(registryPrefix) === 0) {
      const code = this.normalizeCode(topic.split('/').pop());
      if (!code) return;
      const isCurrent = this.current && this.current.code === code;
      const isRegistry = data && data.type === 'registry' && this.normalizeCode(data.code) === code;
      // Verwaiste retained Einträge (kein Heartbeat mehr) weder anzeigen noch bestätigen.
      if (isRegistry) {
        const age = Date.now() - (data.updatedAt || 0);
        if (age > REGISTRY_PURGE && !isCurrent && this.network.status === 'connected') {
          this.network.publish(this.network.topics.registryFor(code), '', { retain: true });
        }
        if (age > REGISTRY_STALE) {
          if (this.lobbies.delete(code)) this.emit('change', this.publicLobbies());
          return;
        }
      }
      if (this.pendingCode === code) {
        if (!data || data.type !== 'registry' || this.normalizeCode(data.code) !== code) return;
        const lobby = this.registryLobby(data);
        this.lobbies.set(code, lobby);
        this.activate(lobby);
        this.joinPlayer();
        this.emit('joined', lobby);
        this.emit('change', this.publicLobbies());
        return;
      }
      if (isCurrent && data && data.updatedAt <= this.current.updatedAt) return;
      if (!data || !data.type || data.type === 'empty') {
        this.lobbies.delete(code);
        this.emit('change', this.publicLobbies());
        return;
      }
      if (data.type !== 'registry' || this.normalizeCode(data.code) !== code) return;
      const old = this.lobbies.get(code);
      const lobby = isCurrent ? this.current : (old || this.registryLobby(data));
      lobby.name = data.name || lobby.name;
      lobby.hostId = data.hostId || lobby.hostId;
      if (MAPS.indexOf(data.map) >= 0) lobby.map = data.map;
      lobby.updatedAt = Math.max(lobby.updatedAt || 0, data.updatedAt || 0);
      lobby.remotePlayerCount = data.players || 0;
      // Der aktive Spieler wird über die players-Topics gepflegt, nicht durch
      // eine möglicherweise ältere Retained-Spielerliste überschrieben.
      if (!isCurrent && Array.isArray(data.playerList)) {
        const now = Date.now();
        data.playerList.forEach((player) => {
          if (player && player.id && now - player.lastSeen < LOBBY_TTL) lobby.players[player.id] = player;
        });
      }
      this.lobbies.set(code, lobby);
      this.emit('change', this.publicLobbies());
      return;
    }
    if (!data || !data.type) return;
    if (topic.indexOf(this.network.topics.prefix + '/offline/') === 0 && data.type === 'offline') {
      this.lobbies.forEach(function (lobby) {
        if (lobby.players[data.clientId]) {
          delete lobby.players[data.clientId];
          lobby.updatedAt = Date.now();
        }
      });
      this.emit('change', this.publicLobbies());
      return;
    }
    if (!this.current) return;
    const code = this.current.code;
    const playersPrefix = this.network.topics.players(code).slice(0, -1);
    if (topic.indexOf(playersPrefix) === 0 && data.type === 'player' && data.player) {
      const player = data.player;
      if (CHAR_IDS.indexOf(player.charId) < 0) return;
      this.current.players[player.id] = player;
      this.emit('players', Object.values(this.current.players));
      this.emit('change', this.publicLobbies());
      return;
    }
    if (topic.indexOf(playersPrefix) === 0 && data.type === 'leave' && data.clientId) {
      delete this.current.players[data.clientId];
      if (typeof this.current.remotePlayerCount === 'number') {
        this.current.remotePlayerCount = Math.max(0, this.current.remotePlayerCount - 1);
      }
      this.emit('players', Object.values(this.current.players));
      this.emit('change', this.publicLobbies());
      return;
    }
    const statesPrefix = this.network.topics.states(code).slice(0, -1);
    if (topic.indexOf(statesPrefix) === 0 && data.type === 'state') {
      this.emit('state', data);
      return;
    }
    if (topic === this.network.topics.events(code) && data.type === 'event') {
      this.emit('event', data);
    }
  };

  // done (optional) wird aufgerufen, sobald die Registry-Nachricht raus ist –
  // wichtig, bevor die Seite zur Navigation verlassen wird.
  LobbyService.prototype.leave = function (done) {
    if (!this.current) { if (typeof done === 'function') done(); return; }
    const lobby = this.current;
    const code = lobby.code;
    delete lobby.players[this.playerId];
    this.network.publish(this.network.topics.player(code, this.playerId), {
      type: 'leave', clientId: this.playerId, at: Date.now()
    });
    const remaining = Object.keys(lobby.players).length;
    if (remaining) {
      lobby.updatedAt = Date.now();
      this.publishRegistry();
      if (typeof done === 'function') setTimeout(done, 150);
    } else {
      // Leere retained Nachricht entfernt die Lobby aus fremden Registry-Listen.
      const sent = this.network.publish(this.network.topics.registryFor(code), '', { retain: true }, function () {
        if (typeof done === 'function') setTimeout(done, 150);
      });
      if (!sent && typeof done === 'function') done();
    }
    this.network.unsubscribe(this.network.topics.players(code));
    this.network.unsubscribe(this.network.topics.states(code));
    this.network.unsubscribe(this.network.topics.events(code));
    this.stopHeartbeat();
    this.current = null;
    this.code = null;
    this.clearPending();
    this.emit('left', { code: code });
    this.emit('change', this.publicLobbies());
  };

  LobbyService.prototype.sendState = function (state) {
    if (!this.current || this.network.status !== 'connected') return;
    this.network.publish(this.network.topics.state(this.current.code, this.playerId), {
      type: 'state', senderId: this.playerId, at: Date.now(), state: state
    });
  };

  LobbyService.prototype.sendEvent = function (event) {
    if (!this.current || this.network.status !== 'connected') return;
    this.network.publish(this.network.topics.events(this.current.code), Object.assign({
      type: 'event', senderId: this.playerId, at: Date.now()
    }, event));
  };

  LobbyService.CHAR_IDS = CHAR_IDS;
  LobbyService.MAX_PLAYERS = MAX_PLAYERS;
  LobbyService.MAPS = MAPS;
  window.TritonLobby = LobbyService;
})();
