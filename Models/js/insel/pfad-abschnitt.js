import * as THREE from 'three';

const WEGE = {
  kueste: {
    breite: 2.3,
    // Pfad dunkler als der Sand: klare Leading Line (Guide 1.7).
    farbe: [175, 133, 88],
    geschlossen: true,
    punkte: [
      [-24, 7], [-16, 3], [-17, -4], [-23, -10], [-23, -15],
      [-16, -19], [-7, -23], [1, -21], [9, -15], [16, -14],
      [23, -17], [27, -12], [22, -7], [16, -2], [17, 5],
      [23, 10], [26, 15], [22, 19], [14, 20], [7, 18],
      [0, 23], [-8, 22], [-16, 17], [-23, 18], [-27, 12],
    ],
  },
  dschungel: {
    breite: 1.7,
    farbe: [121, 89, 58],
    geschlossen: false,
    punkte: [
      [1, -21], [-4, -16], [-5, -10], [-1, -4],
      [3, 3], [1, 9], [-6, 14], [-8, 22],
    ],
  },
};

const plankurven = new Map();
const materialien = new Map();
const weich = THREE.MathUtils.smoothstep;

class Musterkurve extends THREE.Curve {
  constructor(variante, spiegeln) {
    super();
    this.variante = variante;
    this.seite = spiegeln ? -1 : 1;
    this.arcLengthDivisions = 512;
  }

  getPoint(t, ziel = new THREE.Vector3()) {
    if (this.variante === 'a') {
      const r = 8.2;
      const w = t * Math.PI / 3;
      return ziel.set(this.seite * r * (1 - Math.cos(w)), 0, r * Math.sin(w));
    }

    const s = t ** 3 * (10 + t * (-15 + 6 * t));
    return ziel.set(this.seite * 3.4 * s, 0, 9 * t);
  }

  getTangent(t, ziel = new THREE.Vector3()) {
    if (this.variante === 'a') {
      const w = t * Math.PI / 3;
      return ziel.set(this.seite * Math.sin(w), 0, Math.cos(w));
    }

    const dx = this.seite * 3.4 * 30 * t ** 2 * (1 - t) ** 2;
    return ziel.set(dx, 0, 9).normalize();
  }
}

function plankurve(weg) {
  if (!plankurven.has(weg)) {
    const daten = WEGE[weg];
    const kurve = new THREE.CatmullRomCurve3(
      daten.punkte.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      daten.geschlossen,
      'centripetal',
    );
    kurve.arcLengthDivisions = 4096;
    plankurven.set(weg, kurve);
  }
  return plankurven.get(weg);
}

function korn(x, y) {
  let n = Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

function pfadmaterial(weg) {
  if (materialien.has(weg)) return materialien.get(weg);

  const n = 128;
  const pixel = new Uint8Array(n * n * 4);
  const farbe = WEGE[weg].farbe;

  for (let y = 0; y < n; y++) {
    const phase = 2 * Math.PI * (y + 0.5) / n;

    for (let x = 0; x < n; x++) {
      const quer = 2 * (x + 0.5) / n - 1;
      const rand = 1 - Math.abs(quer);
      const saum = 0.025 * Math.sin(5 * phase + 2 * quer)
                 + 0.015 * Math.sin(13 * phase - 4 * quer);
      const zufall = korn(x, y);
      const fleck = Math.sin(3 * phase + 6 * quer)
                  * Math.cos(5 * phase - 9 * quer);
      const ton = 15 * (zufall - 0.5) + 10 * fleck
                + (zufall > 0.967 ? 31 : zufall < 0.035 ? -23 : 0)
                - 17 * (1 - weich(rand, 0.02, 0.46));
      const i = 4 * (y * n + x);

      for (let c = 0; c < 3; c++) {
        pixel[i + c] = Math.round(THREE.MathUtils.clamp(farbe[c] + ton, 0, 255));
      }
      pixel[i + 3] = Math.round(255 * weich(rand, 0.03 + saum, 0.165 + saum));
    }
  }

  const map = new THREE.DataTexture(pixel, n, n, THREE.RGBAFormat);
  map.name = `Pfadtextur_${weg}`;
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.96,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  materialien.set(weg, material);
  return material;
}

// Erwartet die fertig skalierte, geschlossene Uferkurve, keine Stützpunktliste.
function uferpolygon(kurve) {
  if (!kurve) return null;
  if (typeof kurve.getPoint !== 'function') {
    throw new TypeError('uferkontur muss eine geschlossene THREE-Kurve sein.');
  }
  return Array.from({ length: 512 }, (_, i) => {
    const p = kurve.getPoint(i / 512);
    return [p.x, p.z ?? p.y];
  });
}

function uferabstand(x, z, polygon) {
  let innen = false;
  let minQuadrat = Infinity;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[j];
    const [bx, bz] = polygon[i];
    const dx = bx - ax;
    const dz = bz - az;
    const q = dx * dx + dz * dz;
    const t = q > 0
      ? THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1)
      : 0;
    minQuadrat = Math.min(minQuadrat, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);

    if ((az > z) !== (bz > z) && x < ax + (z - az) * dx / dz) {
      innen = !innen;
    }
  }

  return (innen ? 1 : -1) * Math.sqrt(minQuadrat);
}

/**
 * Einzelstück: createPfadAbschnitt('a')
 * Gespiegelte S-Kurve: createPfadAbschnitt({
 *   variante: 'b', weg: 'dschungel', spiegeln: true
 * })
 * Planabschnitt: createPfadAbschnitt({
 *   plan: true, weg: 'kueste', von: 0, bis: 0.25, uferkontur
 * })
 *
 * von/bis sind Anteile der Bogenlänge. Im Planmodus bestimmt die
 * Routenführung die Form; variante und spiegeln gelten für Einzelstücke.
 */
export function createPfadAbschnitt(variant = 'a') {
  const optionen = typeof variant === 'string' ? { variante: variant } : variant;
  const {
    variante = 'a', weg = 'kueste', spiegeln = false,
    plan = false, von = 0, bis = 1, uferkontur = null,
  } = optionen ?? {};

  if (variante !== 'a' && variante !== 'b') {
    throw new RangeError("variante muss 'a' oder 'b' sein.");
  }
  if (weg !== 'kueste' && weg !== 'dschungel') {
    throw new RangeError("weg muss 'kueste' oder 'dschungel' sein.");
  }
  if (!(Number.isFinite(von) && Number.isFinite(bis)
      && 0 <= von && von < bis && bis <= 1)) {
    throw new RangeError('Benötigt 0 <= von < bis <= 1.');
  }
  if (uferkontur && !plan) {
    throw new RangeError('Die Uferprüfung benötigt einen Planabschnitt in Inselkoordinaten.');
  }

  const { breite, geschlossen } = WEGE[weg];
  const ring = plan && geschlossen;
  const kurve = plan ? plankurve(weg) : new Musterkurve(variante, spiegeln);
  const laenge = kurve.getLength();
  const teillaenge = (bis - von) * laenge;
  const reihen = Math.max(2, Math.ceil(teillaenge / 0.16));
  // Ganze Texturperioden: auch der Ringschluss hat dieselbe Phase.
  const wiederholungen = Math.max(1, Math.round(laenge / 2.6));
  const ufer = uferpolygon(uferkontur);

  const punkt = u => kurve.getPointAt(ring ? THREE.MathUtils.euclideanModulo(u, 1) : u);
  const tangente = u => {
    if (!ring) return kurve.getTangentAt(u);
    // Am Ringschluss von beiden Seiten abtasten, nicht einseitig.
    const eps = 1e-5;
    return punkt(u + eps).sub(punkt(u - eps)).normalize();
  };

  const mitte = punkt((von + bis) / 2);
  const positionen = [];
  const normalen = [];
  const uv = [];
  const farben = [];
  const index = [];
  let minUferabstand = Infinity;

  for (let i = 0; i <= reihen; i++) {
    const u = i === reihen ? bis : von + (bis - von) * i / reihen;
    const p = punkt(u);
    const t = tangente(u);
    const alpha = plan && weg === 'dschungel'
      ? weich(Math.min(u, 1 - u) * laenge, 0, 0.85)
      : 1;

    for (let k = 0; k < 2; k++) {
      const d = (k - 0.5) * breite;
      const x = p.x + d * t.z;
      const z = p.z - d * t.x;

      positionen.push(x - mitte.x, 0, z - mitte.z);
      normalen.push(0, 1, 0);
      uv.push(k, u * wiederholungen);
      farben.push(1, 1, 1, alpha);

      if (ufer) minUferabstand = Math.min(minUferabstand, uferabstand(x, z, ufer));
    }

    if (i < reihen) {
      const a = 2 * i;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometrie.setAttribute('color', new THREE.Float32BufferAttribute(farben, 4));
  geometrie.setIndex(index);

  const band = new THREE.Mesh(geometrie, pfadmaterial(weg));
  band.name = 'Pfadband';
  band.receiveShadow = true;
  band.renderOrder = weg === 'kueste' ? 10 : 11;

  const gruppe = new THREE.Group();
  gruppe.name = `PfadAbschnitt_${weg}_${plan ? 'Plan' : variante}`;
  gruppe.add(band);
  if (plan) gruppe.position.copy(mitte);

  const anschluss = u => {
    const p = punkt(u).sub(mitte);
    const t = tangente(u);
    return { position: [p.x, 0, p.z], winkelY: Math.atan2(t.x, t.z) };
  };

  gruppe.userData.breite = breite;
  gruppe.userData.laenge = teillaenge;
  gruppe.userData.anschluesse = { start: anschluss(von), ende: anschluss(bis) };

  if (ufer) {
    gruppe.userData.uferabstandMin = minUferabstand;
    gruppe.userData.uferabstandUnterSoll = minUferabstand < 2;
  }

  return gruppe;
}
