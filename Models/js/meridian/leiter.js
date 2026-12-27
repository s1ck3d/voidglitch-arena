import * as THREE from 'three';

// Meridian-Leiter (Level 15, zweite Etage): 13 m hohe Holme mit Sprossen
// (InstancedMesh) und Metallhalterungen an der Südseite des Hochgerüsts.
// Der Gruppenursprung liegt auf der Leiterachse auf Bodenniveau (der
// Karten-Builder setzt ihn auf Gerüstmitte + mx · 4,6, z = Gerüstmitte);
// die Leiter liegt in der lokalen Ebene x = 0 bei z = 5,14 vor der Deckkante
// (Deck y = 12 m). Die Kletterdaten (localX/localZ/deckTop/…) stehen in
// userData.climb und werden vom Karten-Builder in das ladders-Feld übernommen.
// game.js prüft die Kletterzone relativ zum Gruppenursprung (|localX| ≤ zoneX).

const DECK_TOP = 12;
const LEITER_LZ = 5.14;
const LEITER_DECK_LZ = 4.1;
const HOLM_HOEHE = 13.0;
const HOLM_ABSTAND = 0.29;
const SPROSSE_UNTEN = 0.35;
const SPROSSE_OBEN = 12.3;
const SPROSSE_ABSTAND = 0.35;

// Senkrechte Holzfaserung (128 × 128) für Holme und Sprossen: langgezogene
// Wert-Rauschstreifen plus feine helle/dunkle Poren. DataTexture nach dem
// Muster Klanggarten_Sandsteinkorn (nahtlos kachelnd, Grau 0,78…1,0).
function createHolzTextur() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);

  function hash(ix, iz) {
    const s = Math.sin(ix * 127.1 + iz * 311.7 + 0.53) * 43758.5453;
    return s - Math.floor(s);
  }
  function vnoise(x, z, periodX, periodZ) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const sx = xf * xf * (3 - 2 * xf), sz = zf * zf * (3 - 2 * zf);
    const x0 = ((xi % periodX) + periodX) % periodX, x1 = (x0 + 1) % periodX;
    const z0 = ((zi % periodZ) + periodZ) % periodZ, z1 = (z0 + 1) % periodZ;
    const a = hash(x0, z0), b = hash(x1, z0), c = hash(x0, z1), d = hash(x1, z1);
    return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
  }

  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const u = ix / size, v = iz / size;
      // Faserung: feine Frequenz quer (u), grobe längs (v).
      const n = 0.5 * vnoise(u * 16, v * 4, 16, 4) + 0.3 * vnoise(u * 32, v * 8, 32, 8) + 0.2 * vnoise(u * 64, v * 16, 64, 16);
      let val = 0.84 + 0.16 * n;
      const pore = hash(Math.floor(ix / 2) + 5.3, Math.floor(iz / 6) + 11.9);
      if (pore > 0.975) val = Math.min(1, val + 0.07);
      else if (pore < 0.02) val *= 0.9;
      const c = Math.max(0, Math.min(255, Math.round(val * 255)));
      const i = (iz * size + ix) * 4;
      pixels[i] = c;
      pixels[i + 1] = c;
      pixels[i + 2] = c;
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = 'Meridian_Leiter_Holzkorn';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createMeridianLeiter(variant = 'a') {
  const lx = 0;
  const lz = LEITER_LZ;

  const group = new THREE.Group();
  group.name = 'Meridian-Leiter';
  Object.assign(group.userData, {
    variant,
    hoehe: HOLM_HOEHE,
    holmAbstand: HOLM_ABSTAND,
    sprossenAbstand: SPROSSE_ABSTAND,
    climb: {
      type: 'leiter',
      localX: lx,
      localZ: lz,
      deckLocalX: lx,
      deckLocalZ: LEITER_DECK_LZ,
      deckTop: DECK_TOP,
      deckTopY: DECK_TOP,
      zoneX: 0.6,
      zoneZMin: 5.45,
      zoneZMax: 7.5,
    },
  });

  const holz = new THREE.MeshStandardMaterial({
    name: 'Leiter_Holz',
    color: 0xc29a63,
    map: createHolzTextur(),
    roughness: 0.86,
    metalness: 0,
  });
  const metall = new THREE.MeshStandardMaterial({
    name: 'Leiter_Metall',
    color: 0x7d878d,
    roughness: 0.58,
    metalness: 0.4,
  });

  // Zwei Holme (0,09 × 13,0 × 0,11) bei lokal x ± 0,29.
  for (const s of [-1, 1]) {
    const holm = new THREE.Mesh(new THREE.BoxGeometry(0.09, HOLM_HOEHE, 0.11), holz);
    holm.name = 'Leiter_Holm';
    holm.position.set(lx + s * HOLM_ABSTAND, HOLM_HOEHE / 2, lz);
    holm.castShadow = true;
    holm.receiveShadow = true;
    group.add(holm);
    const holmKappe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.13), metall);
    holmKappe.name = 'Leiter_Holm_Kappe';
    holmKappe.position.set(lx + s * HOLM_ABSTAND, HOLM_HOEHE + 0.02, lz);
    holmKappe.castShadow = true;
    group.add(holmKappe);
  }

  // Sprossen (Rundholz, 0,56 m breit) als ein InstancedMesh.
  const anzahl = Math.floor((SPROSSE_OBEN - SPROSSE_UNTEN) / SPROSSE_ABSTAND + 1e-6) + 1;
  const sprossenGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8);
  sprossenGeo.rotateZ(Math.PI / 2);
  const sprossen = new THREE.InstancedMesh(sprossenGeo, holz, anzahl);
  sprossen.name = 'Leiter_Sprossen';
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < anzahl; i++) {
    m4.makeTranslation(lx, SPROSSE_UNTEN + i * SPROSSE_ABSTAND, lz);
    sprossen.setMatrixAt(i, m4);
  }
  sprossen.instanceMatrix.needsUpdate = true;
  sprossen.castShadow = true;
  sprossen.receiveShadow = true;
  group.add(sprossen);

  // Metallhalterungen an der Deckkante (z = 5,0) und Fußwinkel am Boden.
  for (const s of [-1, 1]) {
    for (const y of [12.12, 12.86]) {
      const halter = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.36), metall);
      halter.name = 'Leiter_Halterung';
      halter.position.set(lx + s * HOLM_ABSTAND, y, 5.06);
      halter.castShadow = true;
      group.add(halter);
    }
    const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.34), metall);
    fuss.name = 'Leiter_Fusswinkel';
    fuss.position.set(lx + s * HOLM_ABSTAND, 0.03, 5.08);
    fuss.castShadow = true;
    fuss.receiveShadow = true;
    group.add(fuss);
  }

  return group;
}
