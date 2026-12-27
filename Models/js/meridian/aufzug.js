import * as THREE from 'three';

// Meridian-Aufzug (Level 15, zweite Etage): offene Fahrstuhlplattform
// 2,6 × 2,6 m mit 0,25 m dickem Boden (Riffelblech) und seitlichen
// Geländern (1,0 m, lokal x = ±1,24); Nord- und Südseite bleiben für Ein-
// und Ausstieg offen. Der Gruppenursprung liegt mittig auf der begehbaren
// Bodenoberseite (lokal y = 0), der Boden reicht bis y = −0,25. Der Builder
// fährt die Gruppe zwischen y = 0,04 (Boden) und y = 12 (Deck des
// Hochgerüsts) und führt die Solids (Boden + Seitengeländer) mit.

const BREITE = 2.6;
const TIEFE = 2.6;
const BODEN_DICKE = 0.25;
const GELAENDER_HOEHE = 1.0;
const GELAENDER_X = 1.24;

// Riffelblech-Muster (64 × 64): 8 × 8 Felder mit versetzt hochgezogenen
// Rauten (Tränenblech), dazu feines Metallkorn. DataTexture nach dem Muster
// Klanggarten_Sandsteinkorn (nahtlos kachelnd, Grau 0,62…0,95).
function createRiffelTextur() {
  const size = 64;
  const felder = 8;
  const feldGroesse = size / felder;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x1b873593;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const cx = Math.floor(ix / feldGroesse);
      const cz = Math.floor(iz / feldGroesse);
      const fx = ((ix % feldGroesse) + 0.5) / feldGroesse - 0.5;
      const fz = ((iz % feldGroesse) + 0.5) / feldGroesse - 0.5;
      const diag = ((cx + cz) & 1) === 0
        ? Math.abs(fx + fz)
        : Math.abs(fx - fz);
      // Raute entlang der Diagonale: 1 auf dem Grat, 0 am Rand (diag ≈ 0,5).
      const grat = Math.max(0, 1 - diag / 0.46);
      const korn = random();
      let val = 0.62 + 0.2 * korn + 0.22 * grat * grat;
      if (grat > 0.82) val = Math.min(1, val + 0.06);
      const c = Math.max(0, Math.min(255, Math.round(val * 255)));
      const i = (iz * size + ix) * 4;
      pixels[i] = c;
      pixels[i + 1] = c;
      pixels[i + 2] = c;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Aufzug_Riffelblech';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Feines Stahlkorn (64 × 64) für Geländer und Pfosten des Aufzugs.
function createStahlTextur() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  let state = 0x2545f491;

  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  for (let i = 0; i < pixels.length; i += 4) {
    const grain = random();
    const fleck = random() < 0.05 ? -22 : 0;
    const v = Math.max(0, Math.min(255, Math.round(208 + 20 * grain + fleck)));
    pixels[i] = v;
    pixels[i + 1] = v;
    pixels[i + 2] = v;
    pixels[i + 3] = 255;
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Aufzug_Stahlkorn';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createMeridianAufzug(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Meridian-Aufzug';
  Object.assign(group.userData, {
    variant,
    breite: BREITE,
    tiefe: TIEFE,
    bodenDicke: BODEN_DICKE,
    bodenUnten: -BODEN_DICKE,
    gelaenderHoehe: GELAENDER_HOEHE,
    gelaenderX: GELAENDER_X,
    offen: ['nord', 'sued'],
  });

  const riffel = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Riffelblech',
    color: 0xc3ccd0,
    map: createRiffelTextur(),
    roughness: 0.56,
    metalness: 0.42,
  });
  const stahlMap = createStahlTextur();
  const stahl = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Stahl',
    color: 0x96a2a9,
    map: stahlMap,
    roughness: 0.6,
    metalness: 0.38,
  });
  const dunkel = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Dunkelstahl',
    color: 0x4f585e,
    map: stahlMap,
    roughness: 0.74,
    metalness: 0.3,
  });
  const markierung = new THREE.MeshStandardMaterial({
    name: 'Aufzug_Markierung',
    color: 0xf2d35b,
    emissive: 0x6b5310,
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });

  // Boden 2,6 × 0,25 × 2,6, Oberseite lokal y = 0 (Riffelblech).
  const bodenGeo = new THREE.BoxGeometry(BREITE, BODEN_DICKE, TIEFE);
  bodenGeo.translate(0, -BODEN_DICKE / 2, 0);
  const boden = new THREE.Mesh(bodenGeo, [stahl, stahl, riffel, dunkel, stahl, stahl]);
  boden.name = 'Aufzug_Boden';
  boden.castShadow = true;
  boden.receiveShadow = true;
  group.add(boden);

  // Geländer an den beiden Längsseiten (x = ±1,24); Nord/Süd bleiben offen.
  for (const s of [-1, 1]) {
    const x = s * GELAENDER_X;
    const halter = [
      [x, 0.5, -1.22], [x, 0.5, 0], [x, 0.5, 1.22],
    ];
    for (let i = 0; i < halter.length; i++) {
      const pfosten = new THREE.Mesh(new THREE.BoxGeometry(0.06, GELAENDER_HOEHE, 0.06), stahl);
      pfosten.name = 'Aufzug_Gelaender_Pfosten';
      pfosten.position.set(halter[i][0], halter[i][1], halter[i][2]);
      pfosten.castShadow = true;
      pfosten.receiveShadow = true;
      group.add(pfosten);
    }
    const handlauf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.5), markierung);
    handlauf.name = 'Aufzug_Gelaender_Handlauf';
    handlauf.position.set(x, GELAENDER_HOEHE, 0);
    handlauf.castShadow = true;
    group.add(handlauf);
    const mittelholm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.5), stahl);
    mittelholm.name = 'Aufzug_Gelaender_Mittelholm';
    mittelholm.position.set(x, 0.55, 0);
    mittelholm.castShadow = true;
    group.add(mittelholm);
    const sockel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 2.5), dunkel);
    sockel.name = 'Aufzug_Gelaender_Sockel';
    sockel.position.set(x, 0.05, 0);
    group.add(sockel);
  }

  // Gelbe Trittkanten an Ein- und Ausstieg (Nord/Süd), 0,015 m über dem Boden.
  for (const s of [-1, 1]) {
    const kante = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.03, 0.08), markierung);
    kante.name = 'Aufzug_Trittkante';
    kante.position.set(0, 0.0, s * 1.22);
    kante.receiveShadow = true;
    group.add(kante);
  }

  return group;
}
