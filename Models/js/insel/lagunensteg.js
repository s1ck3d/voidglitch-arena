import * as THREE from 'three';

// Lagunensteg: begehbarer Holzsteg über das Flachwasser der Ostlagune.
// Deck entlang der lokalen X-Achse (Länge ≈ 9 m, Breite ≈ 1,7 m), Oberkante
// y = 0,55. Pfähle ragen ins Wasser; das Level legt den begehbaren Solid.
const PROFILE = {
  a: { laenge: 9.0, breite: 1.7, hoehe: 0.55, planken: 19, seed: 5521 },
  b: { laenge: 6.4, breite: 1.5, hoehe: 0.45, planken: 14, seed: 7309 },
};

const TAU = Math.PI * 2;
let materials;

function zufall(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function textur(groesseW, groesseH, pixel) {
  const daten = new Uint8Array(groesseW * groesseH * 4);
  for (let y = 0; y < groesseH; y++) {
    for (let x = 0; x < groesseW; x++) {
      const i = (y * groesseW + x) * 4;
      const [r, g, b] = pixel((x + 0.5) / groesseW, (y + 0.5) / groesseH);
      daten[i] = THREE.MathUtils.clamp(r, 0, 255);
      daten[i + 1] = THREE.MathUtils.clamp(g, 0, 255);
      daten[i + 2] = THREE.MathUtils.clamp(b, 0, 255);
      daten[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(daten, groesseW, groesseH, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function getMaterials() {
  if (materials) return materials;

  const noise = zufall(311);
  // Verwitterte Dielen: warmes Graubraun mit Faserstreifen und Salzwasserrändern.
  const dielen = textur(128, 128, (u, v) => {
    const faser = 7 * Math.sin(TAU * u * 5 + 2.4 * Math.sin(TAU * v * 2));
    const maserung = 9 * Math.sin(TAU * v * 23 + faser * 0.2);
    const fleck = 16 * (noise() - 0.5);
    const salz = v < 0.08 || v > 0.92 ? -14 : 0;
    const ton = faser + maserung * 0.5 + fleck + salz;
    return [128 + ton, 106 + ton, 78 + ton * 0.8];
  });

  const pfahlNoise = zufall(607);
  // Pfähle: dunkler, nassgrünlich im unteren Bereich (via vertexColors gefärbt).
  const pfahl = textur(64, 128, (u, v) => {
    const ring = 8 * Math.sin(TAU * u * 9);
    const ton = ring + (pfahlNoise() - 0.5) * 14;
    return [96 + ton, 78 + ton, 56 + ton];
  });

  materials = {
    deck: new THREE.MeshStandardMaterial({ map: dielen, roughness: 0.88 }),
    pfahl: new THREE.MeshStandardMaterial({ map: pfahl, roughness: 0.95 }),
    seil: new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 0.97 }),
  };
  return materials;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createLagunensteg(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const p = PROFILE[key];
  const mat = getMaterials();
  const rand = zufall(p.seed);

  const steg = new THREE.Group();
  steg.name = `Lagunensteg_${key}`;

  // --- Deck: Einzelplanken mit Fugen und leichter Höhenstreuung -------------
  const plankenGeo = new THREE.BoxGeometry(1, 1, 1);
  const plankBreite = p.breite / 5;
  const plankLaenge = p.laenge / p.planken;
  for (let i = 0; i < p.planken; i++) {
    for (let j = 0; j < 5; j++) {
      const plank = mesh(`Planke_${i * 5 + j + 1}`, plankenGeo, mat.deck);
      plank.scale.set(
        plankLaenge * 0.93,
        0.055,
        plankBreite * 0.9,
      );
      plank.position.set(
        -p.laenge / 2 + plankLaenge * (i + 0.5),
        p.hoehe - 0.03 + (rand() - 0.5) * 0.012,
        -p.breite / 2 + plankBreite * (j + 0.5),
      );
      plank.rotation.y = (rand() - 0.5) * 0.012;
      steg.add(plank);
    }
  }

  // --- Zwei Längsträger unter dem Deck ---------------------------------------
  const traegerGeo = new THREE.BoxGeometry(p.laenge * 0.97, 0.12, 0.14);
  for (const seite of [-1, 1]) {
    const traeger = mesh(`Laengstraeger_${seite > 0 ? 'Ost' : 'West'}`, traegerGeo, mat.deck);
    traeger.position.set(0, p.hoehe - 0.12, seite * (p.breite / 2 - 0.14));
    steg.add(traeger);
  }

  // --- Pfähle: Paare, die ins Wasser ragen -----------------------------------
  const pfahlPaare = key === 'a' ? 5 : 4;
  const pfahlGeo = new THREE.CylinderGeometry(0.09, 0.11, 1, 8);
  for (let i = 0; i < pfahlPaare; i++) {
    const x = -p.laenge / 2 + (i + 0.5) * (p.laenge / pfahlPaare);
    for (const seite of [-1, 1]) {
      const pfahl = mesh(`Pfahl_${i * 2 + (seite > 0 ? 2 : 1)}`, pfahlGeo, mat.pfahl);
      // Vom Deckboden (≈ hoehe − 0,18) bis unter die Wasserlinie (−0,45).
      const oben = p.hoehe - 0.15;
      const unten = -0.45;
      pfahl.scale.y = oben - unten;
      pfahl.position.set(x + (rand() - 0.5) * 0.05, (oben + unten) / 2, seite * (p.breite / 2 - 0.12));
      pfahl.rotation.z = (rand() - 0.5) * 0.035;
      steg.add(pfahl);

      // Pfahlkappe: abgesägter Abschluss.
      const kappe = mesh(`Pfahlkappe_${i * 2 + (seite > 0 ? 2 : 1)}`, pfahlGeo, mat.pfahl);
      kappe.scale.set(1.14, 0.045, 1.14);
      kappe.position.set(pfahl.position.x, oben + 0.01, pfahl.position.z);
      steg.add(kappe);
    }
  }

  // --- Seilschlingen an den Endpfählen (Detail, keine Barriere) --------------
  const seilGeo = new THREE.TorusGeometry(0.11, 0.024, 6, 14);
  for (const seite of [-1, 1]) {
    const x = seite * (p.laenge / 2 - 0.35);
    for (const z of [-1, 1]) {
      const schlinge = mesh(`Seilschlinge_${seite > 0 ? 'Ost' : 'West'}${z > 0 ? 'Nord' : 'Sued'}`, seilGeo, mat.seil);
      schlinge.position.set(x, p.hoehe - 0.1, z * (p.breite / 2 - 0.12));
      schlinge.rotation.x = Math.PI / 2;
      steg.add(schlinge);
    }
  }

  return steg;
}
