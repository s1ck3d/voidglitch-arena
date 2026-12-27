/* NULLSPUR · Eingabe
   Tastatur- und Maus-Steuerung für den Spieler.
   Klassisches Skript: window.InputManager */
(function () {
  function InputManager(canvas) {
    this.canvas = canvas;
    this.keys = Object.create(null);
    this.mouse = { x: 0, y: 0, down: false };
    this.pointerLocked = false;
    this.yaw = 0;
    this.pitch = 0;
    this.onShoot = null;
    this.onDodge = null;
    this.onJump = null;
    this.onAim = null;
    this.onTaunt = null;   // F = Taunt-Tanz (in der Arena sonst nicht belegt)
    this.enabled = true;
    this.aiming = false;
    // Doppel-Tap-Erkennung für A/A (Dodge links) und D/D (Dodge rechts)
    this._tapKey = '';
    this._tapTime = 0;
    this.tapWindow = 280; // ms

    this._bind();
  }

  InputManager.prototype._bind = function () {
    const self = this;

    window.addEventListener('keydown', function (e) {
      if (!self.enabled) return;
      const k = e.key.toLowerCase();
      self.keys[k] = true;
      if (k === ' ') e.preventDefault();
      // Dodge nur per Doppel-Tap von A/A und D/D (Q/E lösen keinen Dodge mehr aus).
      // Die Third-Person-Kamera steht hinter der Figur, deshalb ist +1 links und -1 rechts.
      // Doppel-Tap A/A = Dodge links (+1), D/D = Dodge rechts (-1).
      // e.repeat (Tastenwiederholung beim Halten) wird ignoriert; ein zweiter
      // keydown ohne repeat setzt ein keyup dazwischen voraus.
      if ((k === 'a' || k === 'd') && !e.repeat) {
        const now = performance.now();
        if (self._tapKey === k && now - self._tapTime <= self.tapWindow) {
          self._tapKey = '';
          self._tapTime = 0;
          if (self.onDodge) self.onDodge(k === 'a' ? 1 : -1);
        } else {
          self._tapKey = k;
          self._tapTime = now;
        }
      }
      // Tastenwiederholung beim Halten ignorieren: sonst würde ein gehaltener
      // Sprung als Doppeldruck gelten und den Boost-Sprung sofort auslösen.
      if (k === ' ' && !e.repeat && self.onJump) self.onJump();
      // F = Taunt-Tanz (nur einmal pro Tastendruck; Halten wiederholt den Tanz nicht).
      if (k === 'f' && !e.repeat) { e.preventDefault(); if (self.onTaunt) self.onTaunt(); }
      if (k === 'tab') e.preventDefault();
    });

    window.addEventListener('keyup', function (e) {
      self.keys[e.key.toLowerCase()] = false;
    });

    window.addEventListener('blur', function () {
      for (const k in self.keys) self.keys[k] = false;
      self.mouse.down = false;
      self._tapKey = '';
      self._tapTime = 0;
    });

    this.canvas.addEventListener('mousedown', function (e) {
      if (!self.enabled) return;
      if (e.button === 0) {
        self.mouse.down = true;
        if (self.onShoot) self.onShoot();
      }
      if (e.button === 2) {
        self.aiming = true;
        if (self.onAim) self.onAim(true);
      }
      if (document.pointerLockElement !== self.canvas && self.canvas.requestPointerLock) {
        self.canvas.requestPointerLock();
      }
    });

    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) self.mouse.down = false;
      if (e.button === 2) {
        self.aiming = false;
        if (self.onAim) self.onAim(false);
      }
    });

    document.addEventListener('pointerlockchange', function () {
      self.pointerLocked = document.pointerLockElement === self.canvas;
    });

    document.addEventListener('mousemove', function (e) {
      if (!self.pointerLocked) return;
      self.yaw -= e.movementX * 0.0022;
      // Maus nach oben (movementY < 0) senkt pitch -> die Kamera in game.js schaut nach oben
      // (negatives pitch hebt den Blick: lookAt.y = cam.y - sin(pitch) * dist).
      self.pitch += e.movementY * 0.0022;
      // Blick-/Zielbereich ±85° (früher ±0,5 rad ≈ ±28,6°): steil nach oben/unten zielen.
      self.pitch = Math.max(-InputManager.PITCH_LIMIT, Math.min(InputManager.PITCH_LIMIT, self.pitch));
    });

    this.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // Tastatur: R = Zielen (halten)
    window.addEventListener('keydown', function (e) {
      if (!self.enabled) return;
      if (e.key.toLowerCase() === 'r' && !e.repeat) {
        self.aiming = true;
        if (self.onAim) self.onAim(true);
      }
    });
    window.addEventListener('keyup', function (e) {
      if (e.key.toLowerCase() === 'r') {
        self.aiming = false;
        if (self.onAim) self.onAim(false);
      }
    });
  };

  InputManager.prototype.getMoveInput = function () {
    let x = 0, z = 0;
    if (this.keys['w'] || this.keys['arrowup']) z += 1;
    if (this.keys['s'] || this.keys['arrowdown']) z -= 1;
    if (this.keys['a'] || this.keys['arrowleft']) x -= 1;
    if (this.keys['d'] || this.keys['arrowright']) x += 1;
    // Normalisieren
    const len = Math.sqrt(x * x + z * z);
    if (len > 1) { x /= len; z /= len; }
    return {
      moveX: x,
      moveZ: z,
      sprint: !!(this.keys['shift']),
      jump: false
    };
  };

  InputManager.prototype.consumeJump = function () {
    const j = !!this.keys[' '];
    this.keys[' '] = false;
    return j;
  };

  InputManager.prototype.setEnabled = function (v) {
    this.enabled = v;
    if (!v) {
      for (const k in this.keys) this.keys[k] = false;
      this.mouse.down = false;
      this._tapKey = '';
      this._tapTime = 0;
    }
  };

  // Maximaler Pitch (rad): ±85° nach oben/unten (vorher ±0,5 rad ≈ ±28,6°).
  InputManager.PITCH_LIMIT = 85 * Math.PI / 180;

  window.InputManager = InputManager;
})();
