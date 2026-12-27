import * as THREE from 'three';
import * as ufer from './ufer-eckstueck.js';

const WASSER_Y = -0.12;
const SCHRITT = 0.12;
const { euclideanModulo, lerp, smoothstep } = THREE.MathUtils;

const VARIANTEN = {
  a: {
    anker: [-13, -27],
    abschnitte: [[-6, 6]],
    breite: 0.62,
    abstand: 0.07,
    deckkraft: 0.88,
  },
  b: {
    anker: [22, -2],
    abschnitte: [[-2.75, -1.35], [-0.92, 0.63], [1.15, 2.2]],
    breite: 0.33,
    abstand: 0.10,
    deckkraft: 0.64,
  },
};

function lesekontur() {
  const { createInselUferkontur } = ufer;
  if (typeof createInselUferkontur !== 'function') {
    throw new Error('schaumstreifen.js benötigt createInselUferkontur aus ufer-eckstueck.js.');
  }

  const kontur = createInselUferkontur();
  const kurve = kontur?.curve ?? kontur;
  const roh = typeof kurve?.getSpacedPoints === 'function'
    ? kurve.getSpacedPoints(1024)
    : kontur?.points ?? kontur;

  if (!Array.isArray(roh)) {
    throw new TypeError('Die Inselkontur muss eine Kurve oder ein Punktring sein.');
  }

  // [x, z], Vector2(x, z) oder Vector3(x, y, z).
  const ring = [];
  const epsilon = 1e-6;

  for (const p of roh) {
    const [x, z] = Array.isArray(p) ? p : [p?.x, p?.z ?? p?.y];
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      throw new TypeError('Ungültiger XZ-Punkt in der Inselkontur.');
    }

    const punkt = new THREE.Vector2(x, z);
    if (!ring.length || punkt.distanceTo(ring[ring.length - 1]) > epsilon) {
      ring.push(punkt);
    }
  }

  if (ring.length > 1 && ring[0].distanceTo(ring[ring.length - 1]) <= epsilon) {
    ring.pop();
  }
  if (ring.length < 3) {
    throw new Error('Die Inselkontur enthält weniger als drei verschiedene Punkte.');
  }

  const laengen = [0];
  let doppelteFlaeche = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    laengen.push(laengen[i] + a.distanceTo(b));
    doppelteFlaeche += a.cross(b);
  }

  if (Math.abs(doppelteFlaeche) <= epsilon) {
    throw new Error('Die Inselkontur umschließt keine Fläche.');
  }

  const umfang = laengen[ring.length];

  function punktBei(meter) {
    const s = euclideanModulo(meter, umfang);
    let links = 0;
    let rechts = ring.length;

    while (rechts - links > 1) {
      const mitte = (links + rechts) >>> 1;
      if (laengen[mitte] <= s) links = mitte;
      else rechts = mitte;
    }

    const t = (s - laengen[links]) / (laengen[links + 1] - laengen[links]);
    return ring[links].clone().lerp(ring[(links + 1) % ring.length], t);
  }

  function meterNahe([x, z]) {
    const ziel = new THREE.Vector2(x, z);
    const kante = new THREE.Vector2();
    const delta = new THREE.Vector2();
    let besterAbstand = Infinity;
    let bestePosition = 0;

    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      kante.subVectors(ring[(i + 1) % ring.length], a);
      delta.subVectors(ziel, a);
      const t = THREE.MathUtils.clamp(delta.dot(kante) / kante.lengthSq(), 0, 1);
      const abstand = delta.addScaledVector(kante, -t).lengthSq();

      if (abstand < besterAbstand) {
        besterAbstand = abstand;
        bestePosition = lerp(laengen[i], laengen[i + 1], t);
      }
    }

    return bestePosition;
  }

  return { punktBei, meterNahe, umlauf: Math.sign(doppelteFlaeche) };
}

function hash(x, y, seed) {
  let n = Math.imul(x + seed, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Entlang U periodisch, damit die Textur ohne sichtbare Naht treiben kann.
function rauschen(u, v, spalten, zeilen, seed) {
  const x = u * spalten;
  const y = v * zeilen;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const nx = (ix + 1) % spalten;
  const tx = smoothstep(x - ix, 0, 1);
  const ty = smoothstep(y - iy, 0, 1);

  return lerp(
    lerp(hash(ix, iy, seed), hash(nx, iy, seed), tx),
    lerp(hash(ix, iy + 1, seed), hash(nx, iy + 1, seed), tx),
    ty,
  );
}

function createSchaumtextur() {
  const breite = 256;
  const hoehe = 64;
  const pixel = new Uint8Array(breite * hoehe * 4);

  for (let y = 0; y < hoehe; y++) {
    const v = (y + 0.5) / hoehe;
    for (let x = 0; x < breite; x++) {
      const u = (x + 0.5) / breite;
      const versatz = (rauschen(u, v, 9, 3, 17) - 0.5) * 0.25;
      const grob = rauschen(u, v, 22, 7, 43);
      const fein = rauschen(u, v, 87, 23, 71);
      const kamm = 1 - smoothstep(Math.abs(v - 0.27 - versatz), 0.025, 0.18);
      const flocken = 1 - smoothstep(Math.abs(v - 0.57 + versatz), 0.04, 0.26);
      const alpha =
        0.81 * kamm * smoothstep(0.65 * grob + 0.35 * fein, 0.19, 0.68)
        + 0.19 * flocken * smoothstep(0.45 * grob + 0.55 * fein, 0.47, 0.78);

      const i = (y * breite + x) * 4;
      pixel[i] = pixel[i + 1] = pixel[i + 2] = 255;
      pixel[i + 3] = Math.round(255 * alpha);
    }
  }

  const textur = new THREE.DataTexture(pixel, breite, hoehe, THREE.RGBAFormat);
  textur.name = 'Schaumstreifen_Alphamaske';
  textur.wrapS = THREE.RepeatWrapping;
  textur.wrapT = THREE.ClampToEdgeWrapping;
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

export function createSchaumstreifen(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Schaumstreifen: Variante muss 'a' oder 'b' sein.");
  }

  const profil = VARIANTEN[variant];
  const { punktBei, meterNahe, umlauf } = lesekontur();
  const mitte = meterNahe(profil.anker);
  const positionen = [];
  const uvs = [];
  const musterU = [];
  const indizes = [];

  for (const [start, ende] of profil.abschnitte) {
    const laenge = ende - start;
    const schritte = Math.ceil(laenge / SCHRITT);
    const basis = positionen.length / 3;

    for (let i = 0; i <= schritte; i++) {
      const u = i / schritte;
      const lokal = lerp(start, ende, u);
      const s = mitte + lokal;
      const p = punktBei(s);
      const tangente = punktBei(s + 0.06).sub(punktBei(s - 0.06)).normalize();

      // Die Umlaufrichtung entscheidet, welche Seite im Wasser liegt.
      const nx = umlauf * tangente.y;
      const nz = -umlauf * tangente.x;
      const innen = profil.abstand + 0.025 * Math.sin(lokal * 3.2);
      const breite = profil.breite
        * (0.70 + 0.22 * Math.sin(Math.PI * u) + 0.08 * Math.sin(lokal * 2.7));

      for (const v of [0, 1]) {
        const abstand = innen + v * breite;
        positionen.push(p.x + nx * abstand, 0, p.y + nz * abstand);
        uvs.push(u, v);
        musterU.push(lokal / 2.8);
      }

      if (i < schritte) {
        const j = basis + 2 * i;
        if (umlauf > 0) {
          indizes.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
        } else {
          indizes.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
        }
      }
    }
  }

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometrie.setAttribute('patternU', new THREE.Float32BufferAttribute(musterU, 1));
  geometrie.setIndex(indizes);
  geometrie.computeBoundingBox();

  // Lokaler Ursprung: Mitte der Grundfläche, auf Höhe des Schaumbands.
  const ursprung = geometrie.boundingBox.getCenter(new THREE.Vector3());
  geometrie.translate(-ursprung.x, 0, -ursprung.z);

  const zeit = { value: 0 };
  const material = new THREE.ShaderMaterial({
    name: 'Schaumstreifen_Material',
    uniforms: {
      uSchaum: { value: createSchaumtextur() },
      uZeit: zeit,
      uDeckkraft: { value: profil.deckkraft },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    toneMapped: false,
    vertexShader: `
      attribute float patternU;
      varying vec2 vUv;
      varying float vPatternU;

      void main() {
        vUv = uv;
        vPatternU = patternU;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uSchaum;
      uniform float uZeit;
      uniform float uDeckkraft;
      varying vec2 vUv;
      varying float vPatternU;

      void main() {
        // Nur das Muster driftet; Geometrie und Lücken bleiben am Ufer.
        float phase = 6.283185 * vPatternU - 0.9 * uZeit;
        vec2 sampleUv = vec2(
          vPatternU - 0.045 * uZeit,
          vUv.y + 0.035 * sin(phase)
        );
        float schaum = texture2D(uSchaum, sampleUv).a;
        float enden = smoothstep(0.0, 0.17, min(vUv.x, 1.0 - vUv.x));
        float quer = smoothstep(0.0, 0.12, vUv.y)
                   * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float alpha = uDeckkraft * schaum * enden * quer;

        gl_FragColor = vec4(0.94, 0.98, 1.0, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geometrie, material);
  mesh.name = 'Schaumband';
  mesh.renderOrder = 1; // Nach der Wasserfläche bei deren Standardwert 0.

  const group = new THREE.Group();
  group.name = `Schaumstreifen_${variant}`;
  group.position.set(ursprung.x, WASSER_Y, ursprung.z);
  group.add(mesh);

  // Optional aus der Spielschleife aufrufen; ohne Aufruf bleibt der Schaum statisch.
  group.userData.update = (sekunden) => {
    zeit.value = sekunden;
  };

  return group;
}
