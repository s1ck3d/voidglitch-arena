/* Capture the Flag für alle CTF-Karten: Teams Rot und Blau, Flaggen, Punkte, Abgleich, Anzeige.
   Die Karte liefert nur world.flags (zwei Standorte) und Spawns; adopt() ordnet ihnen Rot (erste
   Flagge) und Blau zu. Jede Flagge gibt es in der Szene genau einmal: Sie steht an der Basis, hängt
   am Rücken des Trägers oder liegt am Boden, kann also nie doppelt zu sehen sein.
   Abgleich im Mehrspieler: Jeder Rechner entscheidet nur über seine eigene Figur (und seine Bots).
   Jede Änderung zählt die Fassung der Flagge (rev) hoch, der Stand läuft im Positionsabgleich mit;
   die höhere Fassung gilt, bei Gleichstand entscheidet auf allen Rechnern dieselbe Textordnung.
   o: { T, scene, camera, hud, fighters() -> [{ f, own }], me(), nameOf(f), byId(id), toast, t, sound, support(x, y, z) } */
(function () {
  'use strict';
  const TEAMS = ['rot', 'blau'], COLOR = { rot: '#ff3b30', blau: '#2f8cff' }, BACK_S = 25;
  function other(team) { return team === 'rot' ? 'blau' : 'rot'; }

  function create(o) {
    const T = o.T, t = o.t;
    const S = { active: false, team: 'rot', teams: TEAMS, epoch: 0, flags: {}, points: { rot: 0, blau: 0 }, radius: 2.2, last: null };
    let world = null, now = 0; const lost = {}, vis = {}, v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
    const label = function (team) { return t('ctf.team.' + team, null, team === 'rot' ? 'Rot' : 'Blau'); };

    function adopt(w) {
      if (!w || !w.ctf || !w.ctf.enabled || !w.flags || w.flags.length < 2) return false;
      world = w; const f = w.flags;
      f.forEach(function (x, i) { x.team = TEAMS[i]; x.color = COLOR[TEAMS[i]]; });
      (w.spawns || []).forEach(function (s) { const a = Math.hypot(s.x - f[0].x, s.z - f[0].z), b = Math.hypot(s.x - f[1].x, s.z - f[1].z); s.team = a <= b ? 'rot' : 'blau'; });
      document.body.classList.add('ctf'); S.active = true; S.radius = w.ctf.captureRadius || 2.2;
      f.forEach(function (x) { const y = o.support(x.x, x.y + 0.4, x.z); S.flags[x.team] = { state: 'base', carrierId: null, x: x.x, y: y, z: x.z, rev: 0, baseX: x.x, baseY: y, baseZ: x.z, since: 0 }; vis[x.team] = build(x.team); });
      // vorhandene Lampen an den Basen in Teamfarbe
      w.group && w.group.traverse(function (l) { if (!l.isPointLight) return; l.getWorldPosition(v); f.forEach(function (x) { if (Math.hypot(v.x - x.x, v.z - x.z) < 5) l.color.set(x.color); }); });
      hudBuild(); return true;
    }

    /* ---------------------------------------------------------------- Regeln */
    function put(team, state, id, x, y, z) { const f = S.flags[team]; f.state = state; f.carrierId = id; f.x = +x.toFixed(2); f.y = +y.toFixed(2); f.z = +z.toFixed(2); f.rev++; f.since = now; S.last = { kind: state, team: team, at: now }; }
    function home(team) { const f = S.flags[team]; put(team, 'base', null, f.baseX, f.baseY, f.baseZ); }
    function carried(id) { for (let i = 0; i < 2; i++) { const f = S.flags[TEAMS[i]]; if (f && f.state === 'carried' && f.carrierId === id) return TEAMS[i]; } return null; }
    function drop(f) { if (!S.active || !f) return; const team = carried(f.id); if (team) { put(team, 'dropped', null, f.pos.x, o.support(f.pos.x, f.pos.y + 0.5, f.pos.z), f.pos.z); say('drop', team, f); } }
    function near(p, x, y, z, r) { return Math.hypot(p.x - x, p.z - z) < r && Math.abs(p.y - y) < 2.4; }
    function say(kind, team, f) {
      const n = f ? o.nameOf(f) : '', T1 = label(team);
      o.toast(kind === 'take' ? t('ctf.take', { name: n, team: T1 }, n + ' hat die Flagge von Team ' + T1 + '.')
        : kind === 'drop' ? t('ctf.drop', { team: T1 }, 'Die Flagge von Team ' + T1 + ' liegt am Boden.')
        : kind === 'home' ? t('ctf.home', { team: T1 }, 'Die Flagge von Team ' + T1 + ' ist zurück an der Basis.')
        : t('ctf.score', { team: T1, a: S.points.rot, b: S.points.blau }, 'Punkt für Team ' + T1 + '! ' + S.points.rot + ' : ' + S.points.blau));
      const mine = team === S.team; o.sound(kind === 'point' ? 'kill' : kind === 'take' ? (mine ? 'hurt' : 'head') : 'hit', 0.8);
    }
    // Nur Figuren dieses Rechners (eigene Figur, Bots); fremde Spieler melden ihren Stand selbst.
    function rules() {
      const list = o.fighters();
      for (let i = 0; i < list.length; i++) {
        const f = list[i]; if (!f.alive || !f.team) continue;
        const own = S.flags[f.team], foeT = other(f.team), foe = S.flags[foeT];
        if (own.state === 'dropped' && near(f.pos, own.x, own.y, own.z, 1.7)) { home(f.team); say('home', f.team); }
        if (foe.state !== 'carried' && near(f.pos, foe.x, foe.y, foe.z, foe.state === 'base' ? S.radius : 1.7)) { put(foeT, 'carried', f.id, foe.x, foe.y, foe.z); say('take', foeT, f); }
        else if (foe.state === 'carried' && foe.carrierId === f.id && own.state === 'base' && near(f.pos, own.baseX, own.baseY, own.baseZ, S.radius)) { S.points[f.team]++; f.captures = (f.captures || 0) + 1; o.onCapture(f); home(foeT); say('point', f.team, f); }
      }
      TEAMS.forEach(function (team) {
        const f = S.flags[team];
        if (f.state === 'dropped' && now - f.since > BACK_S) { home(team); say('home', team); }
        // Träger weg (Verbindung verloren, Bot entfernt): Flagge bleibt liegen
        if (f.state === 'carried' && !o.byId(f.carrierId)) { lost[team] = lost[team] || now; if (now - lost[team] > 3) { lost[team] = 0; put(team, 'dropped', null, f.x, f.y, f.z); } } else lost[team] = 0;
      });
    }

    /* ---------------------------------------------------------------- Abgleich */
    function snapshot() { const out = { e: S.epoch, p: [S.points.rot, S.points.blau], f: {} }; TEAMS.forEach(function (n) { const f = S.flags[n]; out.f[n] = [f.rev, f.state, f.carrierId, f.x, f.y, f.z]; }); return out; }
    function merge(s) {
      if (!S.active || !s || !s.f || !Array.isArray(s.p)) return;
      const e0 = s.e | 0; if (e0 < S.epoch) return;
      const fresh = e0 > S.epoch; if (fresh) { S.epoch = e0; S.points.rot = s.p[0] | 0; S.points.blau = s.p[1] | 0; }
      TEAMS.forEach(function (n) {
        const r = s.f[n], f = S.flags[n]; if (!Array.isArray(r) || ['base', 'carried', 'dropped'].indexOf(r[1]) < 0 || ![r[3], r[4], r[5]].every(Number.isFinite)) return;
        if (!fresh && (r[0] < f.rev || (r[0] === f.rev && JSON.stringify(r) >= JSON.stringify([f.rev, f.state, f.carrierId, f.x, f.y, f.z])))) return;
        const was = f.state; f.rev = r[0] | 0; f.state = r[1]; f.carrierId = r[2]; f.x = r[3]; f.y = r[4]; f.z = r[5]; f.since = now;
        if (was !== f.state) { if (f.state === 'carried') say('take', n, o.byId(f.carrierId)); else if (f.state === 'dropped') say('drop', n); else if (was === 'dropped') say('home', n); }
      });
      if (!fresh) TEAMS.forEach(function (n, i) { if (s.p[i] > S.points[n]) { S.points[n] = s.p[i] | 0; say('point', n); } });
    }
    // Neustand, z. B. wenn aus dem Spiel gegen Bots ein Spiel gegen Menschen wird
    function reset() { if (!S.active) return; S.epoch++; S.points.rot = S.points.blau = 0; TEAMS.forEach(home); }

    /* ---------------------------------------------------------------- Darstellung */
    function cloth(team) {
      const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 384, 256); g.addColorStop(0, team === 'rot' ? '#ff5146' : '#4aa0ff'); g.addColorStop(1, team === 'rot' ? '#b3140f' : '#1156c4'); x.fillStyle = g; x.fillRect(0, 0, 384, 256);
      x.globalAlpha = 0.12; x.fillStyle = '#000'; for (let i = 0; i < 256; i += 4) x.fillRect(0, i, 384, 1.4); for (let i = 0; i < 384; i += 4) x.fillRect(i, 0, 1.2, 256); x.globalAlpha = 1;
      x.strokeStyle = '#f3efe2'; x.lineWidth = 9; x.strokeRect(17, 17, 350, 222); x.fillStyle = '#f3efe2';
      x.translate(192, 128); if (team === 'rot') { for (let k = -1; k < 2; k += 2) { x.beginPath(); x.moveTo(0, -58 + k * 24 + 20); x.lineTo(62, 8 + k * 24 + 20); x.lineTo(62, 34 + k * 24 + 20); x.lineTo(0, -32 + k * 24 + 20); x.lineTo(-62, 34 + k * 24 + 20); x.lineTo(-62, 8 + k * 24 + 20); x.closePath(); x.fill(); } }
      else { x.rotate(Math.PI / 4); x.fillRect(-52, -52, 104, 104); x.fillStyle = '#1a62d2'; x.fillRect(-30, -30, 60, 60); x.fillStyle = '#f3efe2'; x.fillRect(-14, -14, 28, 28); }
      const m = new T.CanvasTexture(c); m.encoding = T.sRGBEncoding; m.anisotropy = 4; return m;
    }
    function build(team) {
      const g = new T.Group(); g.name = 'CTF_Flagge_' + team; g.userData.gxDyn = true;
      const steel = new T.MeshStandardMaterial({ color: 0x9aa4ab, roughness: 0.3, metalness: 0.9 }), glow = new T.MeshStandardMaterial({ color: COLOR[team], emissive: COLOR[team], emissiveIntensity: 1.6, roughness: 0.4 });
      const add = function (geo, mat, y) { const m = new T.Mesh(geo, mat); m.position.y = y; m.castShadow = true; g.add(m); return m; };
      add(new T.CylinderGeometry(0.03, 0.036, 2.5, 10), steel, 1.25); add(new T.CylinderGeometry(0.045, 0.045, 0.1, 10), glow, 0.95); add(new T.ConeGeometry(0.06, 0.2, 6), glow, 2.6);
      const map = cloth(team), geo = new T.PlaneGeometry(1.35, 0.9, 14, 6); geo.translate(0.7, 0, 0);
      const flag = add(geo, new T.MeshStandardMaterial({ map: map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.85, side: T.DoubleSide }), 1.98);
      // Lichtsäule über der Flagge, weithin sichtbar
      const bc = document.createElement('canvas'); bc.width = 4; bc.height = 64; const bx = bc.getContext('2d'), bg = bx.createLinearGradient(0, 0, 0, 64); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(255,255,255,1)'); bx.fillStyle = bg; bx.fillRect(0, 0, 4, 64);
      const beam = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 9, 12, 1, true), new T.MeshBasicMaterial({ map: new T.CanvasTexture(bc), color: COLOR[team], transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.position.y = 4.5; beam.userData.gxSkip = true; g.add(beam);
      o.scene.add(g); return { g: g, flag: flag, geo: geo, rest: geo.attributes.position.array.slice(), beam: beam };
    }
    function draw(dt) {
      TEAMS.forEach(function (n, i) {
        const f = S.flags[n], m = vis[n], g = m.g, c = f.state === 'carried' ? o.byId(f.carrierId) : null; let sway = 1;
        if (c) {
          // am Rücken: Stange schräg neben dem Rückenmodul
          const h = c.holder; h.updateWorldMatrix(true, false); q.setFromRotationMatrix(h.matrixWorld); g.position.set(0.16, 0.62, -0.36).applyQuaternion(q).add(h.position); g.quaternion.setFromEuler(e.set(-0.34, 0, 0.2)).premultiply(q); g.quaternion.multiply(q.setFromEuler(e.set(0, Math.PI / 2, 0)));
          g.scale.setScalar(0.72); f.x = +c.pos.x.toFixed(2); f.y = +c.pos.y.toFixed(2); f.z = +c.pos.z.toFixed(2); g.visible = c.alive !== false && h.visible; sway = 1.6; m.beam.visible = false;
        } else {
          g.visible = true; g.scale.setScalar(1); g.position.set(f.x, f.y, f.z); m.beam.visible = true; m.beam.material.opacity = 0.4 * Math.min(1, Math.max(0, (o.camera.position.distanceTo(g.position) - 5) / 7)); const flat = f.state === 'dropped';
          g.quaternion.setFromEuler(e.set(0, f.x < 0 ? 0 : Math.PI, flat ? 0.35 : 0));
        }
        const p = m.geo.attributes.position, a = p.array, r = m.rest;
        for (let k = 0; k < r.length; k += 3) { const u = r[k] / 1.35; a[k + 2] = 0.17 * Math.pow(u, 1.2) * Math.sin(now * 4.4 * sway - u * 5.4 + r[k + 1] * 1.3 + i * 2); a[k + 1] = r[k + 1] - 0.09 * u * u * (1 + 0.3 * Math.sin(now * 2 + i)); }
        p.needsUpdate = true; m.geo.computeVertexNormals();
      });
    }
    // Kennzeichen über den Figuren: Pfeil in Teamfarbe, beim eigenen Team durch Wände sichtbar
    const tagMat = {};
    function tag(f, me) {
      if (!f.team || f === me) return; const key = f.team + (f.team === S.team ? '+' : '');
      if (!tagMat[key]) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.beginPath(); x.moveTo(8, 14); x.lineTo(56, 14); x.lineTo(32, 48); x.closePath(); x.lineWidth = 7; x.strokeStyle = 'rgba(5,12,16,.9)'; x.stroke(); x.fillStyle = COLOR[f.team]; x.fill(); tagMat[key] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthTest: f.team !== S.team, depthWrite: false, fog: false, toneMapped: false, opacity: 0.95 }); }
      if (!f.tag) { f.tag = new T.Sprite(tagMat[key]); f.tag.scale.setScalar(0.34); f.tag.userData.gxSkip = true; f.tag.renderOrder = 30; f.holder.add(f.tag); }
      f.tag.material = tagMat[key]; f.tag.position.y = ((f.model && f.model.height) || 1.9) + 0.42 + 0.04 * Math.sin(now * 3);
    }

    /* ---------------------------------------------------------------- Anzeige */
    let bar = null; const marks = {}, shown = {};
    function set(el, k, val, fn) { if (shown[k] !== val) { shown[k] = val; fn(el, val); } }
    const txt = function (el, s) { el.textContent = s; };
    function hudBuild() {
      bar = document.createElement('div'); bar.id = 'ctfBar';
      bar.innerHTML = TEAMS.map(function (n) { return '<div class="side ' + n + '"><b></b><span class="n"></span><i class="st"></i></div>'; }).join('<em>:</em>') + '<small></small>';
      o.hud.querySelector('.topCenter').appendChild(bar);
      TEAMS.forEach(function (n) { const m = document.createElement('div'); m.className = 'ctfMark ' + n; m.innerHTML = '<i></i><span></span>'; o.hud.appendChild(m); marks[n] = m; });
    }
    function hudDraw(me) {
      const W = innerWidth, H = innerHeight;
      TEAMS.forEach(function (n) {
        const f = S.flags[n], el = bar.querySelector('.' + n), own = n === S.team;
        set(el.querySelector('b'), n + 'p', S.points[n], txt); set(el.querySelector('.n'), n + 'n', label(n) + (own ? ' · ' + t('hud.you', null, 'DU') : ''), txt);
        set(el, n + 'o', own, function (x, y) { x.classList.toggle('own', y); });
        const who = f.state === 'carried' ? o.byId(f.carrierId) : null, st = f.state === 'base' ? t('ctf.st.base', null, 'An der Basis') : f.state === 'dropped' ? t('ctf.st.dropped', null, 'Am Boden') : who ? o.nameOf(who) : t('ctf.st.carried', null, 'Unterwegs');
        set(el.querySelector('.st'), n + 's', st, txt); set(el, n + 'x', f.state, function (x, y) { x.dataset.state = y; });
        // Wegweiser zur Flagge: Abstand und Aufgabe
        const m = marks[n], mine = f.carrierId === me.id; v.set(f.x, f.y + (who ? 2.6 : 3.1), f.z); const d = Math.hypot(f.x - me.pos.x, f.z - me.pos.z); v.project(o.camera); const back = v.z > 1;
        let x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * H; if (back) { x = W - x; y = H - 90; }
        x = Math.max(60, Math.min(W - 60, x)); y = Math.max(140, Math.min(H - 110, y));
        const task = own ? (f.state === 'base' ? (carried(me.id) ? t('ctf.go.home', null, 'Hierher bringen') : t('ctf.go.own', null, 'Deine Basis')) : f.state === 'dropped' ? t('ctf.go.return', null, 'Zurückholen') : t('ctf.go.stop', null, 'Dieb stoppen')) : f.state === 'carried' ? t('ctf.go.escort', null, 'Beschützen') : t('ctf.go.take', null, 'Flagge holen');
        const hide = mine || !me.alive || (own && f.state === 'base' && !carried(me.id) && d < 12); set(m, n + 'v', hide, function (z, y1) { z.style.display = y1 ? 'none' : ''; }); if (hide) return;
        m.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)'; set(m.lastChild, n + 't', task + ' · ' + Math.round(d) + ' m', txt);
      });
      const c = carried(me.id); set(bar.querySelector('small'), 'hint', c ? (S.flags[S.team].state === 'base' ? t('ctf.hint.bring', null, 'Bring die Flagge zu deiner Basis') : t('ctf.hint.wait', null, 'Deine eigene Flagge fehlt: Erst zurückholen, dann punkten')) : t('ctf.hint.switch', null, 'T: Team wechseln'), txt);
    }

    return {
      state: S, TEAMS: TEAMS, COLOR: COLOR, other: other, label: label, adopt: adopt, carried: carried, drop: drop, home: home, reset: reset, snapshot: snapshot, merge: merge, visuals: vis,
      update: function (dt, elapsed) { now = elapsed; if (!S.active) return; const me = o.me(); if (!me) return; rules(); draw(dt); o.all().forEach(function (f) { tag(f, me); }); hudDraw(me); }
    };
  }
  window.ArenaCTF = { create: create };
})();
