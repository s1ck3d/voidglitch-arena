/* NULLSPUR · MQTT über WSS, ohne Account und ohne Build-Schritt.
   Der öffentliche Broker ist nur ein Nachrichtenverteiler; jedes Spiel owns
   seinen eigenen Spielerzustand. Alle Pfade sind für eine statische Website. */
(function () {
  'use strict';

  const DEFAULT_URL = 'wss://broker.hivemq.com:8884/mqtt';
  const PREFIX = 'nullspur/v1';

  // i18n: t(key, vars, fallback) — ohne js/i18n.js gilt der bisherige deutsche Text.
  function t(key, vars, fallback) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars, fallback);
    return String(fallback != null ? fallback : key).replace(/\{(\w+)\}/g, function (m, n) {
      return vars && vars[n] != null ? String(vars[n]) : m;
    });
  }

  function randomId() {
    const bytes = new Uint8Array(8);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }

  function TritonNetwork(options) {
    options = options || {};
    this.url = options.url || DEFAULT_URL;
    this.clientId = options.clientId || randomId();
    this.client = null;
    this.status = 'idle';
    this.ping = null;
    this.lastPingSent = 0;
    this.handlers = {};
    this.subscriptions = new Set();
    this.pingTimer = null;
    this.connectTimer = null;
    this.manualClose = false;
  }

  TritonNetwork.prototype.on = function (event, fn) {
    (this.handlers[event] = this.handlers[event] || []).push(fn);
    return this;
  };

  TritonNetwork.prototype.emit = function (event, data) {
    (this.handlers[event] || []).forEach(function (fn) {
      try { fn(data); } catch (error) { console.warn('[Multiplayer] Handler-Fehler:', error); }
    });
  };

  // setStatus(status, detailKey?, fallbackDetail?, vars?): detail wird in der aktuellen
  // Sprache aufgelöst; detailKey erlaubt lobby-view, die Zeile beim Sprachwechsel neu zu zeichnen.
  TritonNetwork.prototype.setStatus = function (status, detailKey, fallbackDetail, vars) {
    this.status = status;
    var detail = detailKey ? t(detailKey, vars, fallbackDetail || '') : (fallbackDetail || '');
    var payload = { status: status, detail: detail, detailKey: detailKey || null, detailVars: vars || null, detailFallback: fallbackDetail || '', url: this.url };
    this.lastStatus = payload;
    this.emit('status', payload);
  };

  TritonNetwork.prototype.connect = function () {
    if (this.client) return;
    if (!window.mqtt) {
      this.setStatus('error', 'mp.status.noClient', 'MQTT-Client fehlt.');
      return;
    }
    this.manualClose = false;
    this.setStatus('connecting', 'mp.status.connecting', 'Verbinde mit Arena …');
    const self = this;
    const offlineTopic = PREFIX + '/offline/' + this.clientId;
    this.client = mqtt.connect(this.url, {
      clientId: this.clientId,
      clean: true,
      reconnectPeriod: 1500,
      connectTimeout: 10000,
      keepalive: 30,
      protocolVersion: 4,
      will: { topic: offlineTopic, payload: JSON.stringify({ type: 'offline', clientId: this.clientId, at: Date.now() }), qos: 0, retain: true }
    });
    this.client.on('connect', function () {
      // Ping-Anfragen und -Antworten vor der ersten Anfrage abonnieren.
      self.subscriptions.add(PREFIX + '/ping/requests/' + self.clientId);
      self.subscriptions.add(PREFIX + '/ping/responses/' + self.clientId);
      self.setStatus('connected', 'mp.status.connected', 'Verbunden');
      // Die alte Offline-Marke des eigenen Client-ID löschen.
      self.publish(offlineTopic, { type: 'online', clientId: self.clientId, at: Date.now() }, { retain: true });
      Array.from(self.subscriptions).forEach(function (topic) { self.client.subscribe(topic, { qos: 0 }); });
      self.emit('connect', {});
      self.startPing();
    });
    this.client.on('message', function (topic, payload) {
      const raw = payload.toString();
      if (!raw && topic.indexOf(PREFIX + '/lobby-registry/') === 0) {
        self.emit('message', { topic: topic, data: null });
        return;
      }
      let data;
      try { data = JSON.parse(raw); } catch (_) { return; }
      const pingRequest = PREFIX + '/ping/requests/';
      const pingResponse = PREFIX + '/ping/responses/';
      if (topic.indexOf(pingRequest) === 0 && data && data.type === 'ping-request') {
        // Jede Seite beantwortet nur die eigene Ping-Anfrage. So ist der gemessene
        // Wert die Broker-Roundtrip-Zeit, nicht die Zeit bis zu einem anderen Spieler.
        if (data.targetId === self.clientId) {
          self.publish(PREFIX + '/ping/responses/' + self.clientId, {
            type: 'pong', senderId: self.clientId, requestId: data.requestId,
            sentAt: data.sentAt, receivedAt: Date.now()
          });
        }
        return;
      }
      if (topic.indexOf(pingResponse) === 0 && data && data.type === 'pong') {
        const elapsed = Date.now() - data.sentAt;
        if (elapsed >= 0 && elapsed < 60000) {
          self.ping = Math.round(elapsed);
          self.emit('ping', self.ping);
        }
        return;
      }
      // Eigene Nachrichten werden für den lokalen UI-Update und die Tests ebenfalls
      // zugestellt. Die Spiellogik filtert sie bei Zuständen und Schüssen selbst.
      self.emit('message', { topic: topic, data: data });
    });
    this.client.on('reconnect', function () { self.setStatus('reconnecting', 'mp.status.reconnecting', 'Verbindung unterbrochen – versuche erneut …'); });
    this.client.on('close', function () {
      self.stopPing();
      if (!self.manualClose) self.setStatus('reconnecting', 'mp.status.reconnecting', 'Verbindung unterbrochen – versuche erneut …');
      self.emit('disconnect', {});
    });
    this.client.on('offline', function () { self.setStatus('offline', 'mp.status.offline', 'Offline'); });
    this.client.on('error', function (error) {
      // Kein Console-Fehler bei einer vorübergehend nicht erreichbaren öffentlichen Test-Broker.
      self.setStatus('error', null, error && error.message ? error.message : t('mp.status.error', null, 'Verbindungsfehler'));
      self.emit('error', error || new Error('Verbindungsfehler'));
    });
    this.connectTimer = setTimeout(function () {
      if (self.status === 'connecting') self.setStatus('error', 'mp.status.timeout', 'Server antwortet nicht. Bitte erneut versuchen.');
    }, 12000);
  };

  TritonNetwork.prototype.subscribe = function (topic) {
    const alreadySubscribed = this.subscriptions.has(topic);
    this.subscriptions.add(topic);
    if (!alreadySubscribed && this.client && this.status === 'connected') this.client.subscribe(topic, { qos: 0 });
  };

  TritonNetwork.prototype.unsubscribe = function (topic) {
    this.subscriptions.delete(topic);
    if (this.client && this.status === 'connected') this.client.unsubscribe(topic);
  };

  TritonNetwork.prototype.publish = function (topic, data, options, callback) {
    if (!this.client || this.status !== 'connected') return false;
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    const opts = Object.assign({ qos: 0, retain: false }, options || {});
    if (typeof callback === 'function') this.client.publish(topic, payload, opts, callback);
    else this.client.publish(topic, payload, opts);
    return true;
  };

  TritonNetwork.prototype.startPing = function () {
    this.stopPing();
    const self = this;
    function send() {
      if (self.status !== 'connected') return;
      self.lastPingSent = Date.now();
      self.publish(PREFIX + '/ping/requests/' + self.clientId, {
        type: 'ping-request', senderId: self.clientId, targetId: self.clientId,
        requestId: self.lastPingSent, sentAt: self.lastPingSent
      });
    }
    send();
    this.pingTimer = setInterval(send, 2000);
  };

  TritonNetwork.prototype.stopPing = function () {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
  };

  TritonNetwork.prototype.disconnect = function () {
    this.manualClose = true;
    this.stopPing();
    if (this.connectTimer) clearTimeout(this.connectTimer);
    if (this.client) {
      try { this.client.end(true); } catch (_) { /* already closed */ }
    }
    this.client = null;
    this.subscriptions.clear();
    this.setStatus('idle', 'mp.status.disconnected', 'Getrennt');
  };

  TritonNetwork.prototype.topics = {
    prefix: PREFIX,
    registry: PREFIX + '/lobby-registry/+',
    registryFor: function (code) { return PREFIX + '/lobby-registry/' + code; },
    offline: PREFIX + '/offline/+',
    offlineFor: function (id) { return PREFIX + '/offline/' + id; },
    players: function (code) { return PREFIX + '/lobby/' + code + '/players/+'; },
    player: function (code, id) { return PREFIX + '/lobby/' + code + '/players/' + id; },
    states: function (code) { return PREFIX + '/lobby/' + code + '/states/+'; },
    state: function (code, id) { return PREFIX + '/lobby/' + code + '/states/' + id; },
    events: function (code) { return PREFIX + '/lobby/' + code + '/events'; }
  };

  TritonNetwork.randomId = randomId;
  TritonNetwork.DEFAULT_URL = DEFAULT_URL;
  window.TritonNetwork = TritonNetwork;
})();
