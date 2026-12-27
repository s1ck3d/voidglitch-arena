/* Kleine, klassische OrbitControls-Alternative (ohne ES-Module) für die Offline-Demos unter
   Models/Examples/. Setzt das globale THREE (three.min.js r152) voraus und stellt
   window.OrbitControls bereit. Unterstützt den Ausschnitt der three-Addons-API, den
   KORVAX-7 Sturmstahl und ODRA Vantil nutzen:
     target, enableDamping, dampingFactor, enablePan, minDistance, maxDistance,
     minPolarAngle, maxPolarAngle, autoRotate, autoRotateSpeed, rotateSpeed, zoomSpeed,
     update(dt?), saveState(), reset()
   Bedienung: Ziehen (Maus/Touch) dreht um target, Mausrad/Pinch zoomt. */
(function () {
  if (window.OrbitControls || !window.THREE) return;
  const T = window.THREE;
  const TWO_PI = Math.PI * 2;

  class OrbitControlsLite {
    constructor(camera, domElement) {
      this.camera = camera;
      this.domElement = domElement;
      this.target = new T.Vector3();

      this.enabled = true;
      this.enableDamping = false;
      this.dampingFactor = 0.05;
      this.enablePan = true;
      this.minDistance = 0;
      this.maxDistance = Infinity;
      this.minPolarAngle = 0;
      this.maxPolarAngle = Math.PI;
      this.autoRotate = false;
      this.autoRotateSpeed = 2.0;
      this.rotateSpeed = 1.0;
      this.zoomSpeed = 1.0;

      this._spherical = new T.Spherical();
      this._offset = new T.Vector3();
      this._dTheta = 0;
      this._dPhi = 0;
      this._scale = 1;
      this._pointers = new Map();
      this._pinch = 0;

      const el = domElement;
      if (el) {
        el.style.touchAction = 'none';
        el.addEventListener('pointerdown', (e) => {
          if (!this.enabled) return;
          if (this._pointers.size === 0 && el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
          this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (this._pointers.size === 2) this._pinch = this._pinchDist();
        });
        el.addEventListener('pointermove', (e) => {
          const p = this._pointers.get(e.pointerId);
          if (!this.enabled || !p) return;
          const dx = e.clientX - p.x, dy = e.clientY - p.y;
          p.x = e.clientX; p.y = e.clientY;
          if (this._pointers.size === 1) {
            const h = el.clientHeight || 1;
            this._dTheta -= TWO_PI * dx / h * this.rotateSpeed;
            this._dPhi -= TWO_PI * dy / h * this.rotateSpeed;
          } else if (this._pointers.size === 2) {
            const d = this._pinchDist();
            if (this._pinch > 0 && d > 0) this._scale *= this._pinch / d;
            this._pinch = d;
          }
        });
        const up = (e) => {
          this._pointers.delete(e.pointerId);
          if (this._pointers.size < 2) this._pinch = 0;
        };
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('wheel', (e) => {
          if (!this.enabled) return;
          e.preventDefault();
          const k = Math.pow(0.95, this.zoomSpeed);
          this._scale *= e.deltaY < 0 ? k : 1 / k;
        }, { passive: false });
        el.addEventListener('contextmenu', (e) => e.preventDefault());
      }

      this._state = { target: new T.Vector3(), position: new T.Vector3() };
      this.saveState();
    }

    _pinchDist() {
      const a = Array.from(this._pointers.values());
      return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    }

    saveState() {
      this._state.target.copy(this.target);
      this._state.position.copy(this.camera.position);
    }

    reset() {
      const auto = this.autoRotate;
      this.autoRotate = false;
      this.target.copy(this._state.target);
      this.camera.position.copy(this._state.position);
      this._dTheta = 0; this._dPhi = 0; this._scale = 1;
      this.update();
      this.autoRotate = auto;
    }

    update(dt) {
      const cam = this.camera;
      const step = dt == null ? 1 / 60 : Math.min(Math.max(dt, 0), 0.1);
      const s = this._spherical;
      this._offset.copy(cam.position).sub(this.target);
      s.setFromVector3(this._offset);

      if (this.autoRotate && this._pointers.size === 0) this._dTheta -= (TWO_PI / 60) * this.autoRotateSpeed * step;

      s.theta += this._dTheta;
      s.phi += this._dPhi;
      s.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, s.phi));
      s.makeSafe();

      s.radius *= this._scale;
      s.radius = Math.max(this.minDistance, Math.min(this.maxDistance, s.radius));
      this._scale = 1;

      this._offset.setFromSpherical(s);
      cam.position.copy(this.target).add(this._offset);
      cam.lookAt(this.target);

      if (this.enableDamping) {
        const f = 1 - this.dampingFactor;
        this._dTheta *= f;
        this._dPhi *= f;
      } else {
        this._dTheta = 0;
        this._dPhi = 0;
      }
      return true;
    }
  }

  window.OrbitControlsLite = OrbitControlsLite;
  window.OrbitControls = OrbitControlsLite;
})();
