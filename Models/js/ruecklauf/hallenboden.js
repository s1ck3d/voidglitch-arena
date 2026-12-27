import * as THREE from 'three';

const BREITE = 108;
const HOEHE = 1;
const TIEFE = 84;
const FELDMASS = 3;
const TEXTURGROESSE = 256;

const FARBEN = {
  a: { oberseite: [146, 149, 148], seiten: 0x747875 },
  b: { oberseite: [136, 144, 151], seiten: 0x68737c },
  c: { oberseite: [157, 151, 139], seiten: 0x7c7466 },
};

function createBetontextur(farbe) {
  const groesse = TEXTURGROESSE;
  const pixel = new Uint8Array(groesse * groesse * 4);
  let zustand = 0x16b0de01;

  function zufall() {
    zustand ^= zustand << 13;
    zustand ^= zustand >>> 17;
    zustand ^= zustand << 5;
    return (zustand >>> 0) / 0x100000000;
  }

  for (let z = 0; z < groesse; z++) {
    for (let x = 0; x < groesse; x++) {
      const i = (z * groesse + x) * 4;
      const koernung = (zufall() - 0.5) * 8;
      const einschluss = zufall();
      const zuschlag = einschluss < 0.025 ? -15 : einschluss > 0.985 ? 12 : 0;
      const fuge = x === 0 || z === 0;
      const helligkeit = fuge ? -24 + koernung : koernung + zuschlag;

      for (let kanal = 0; kanal < 3; kanal++) {
        pixel[i + kanal] = Math.max(
          0,
          Math.min(255, Math.round(farbe[kanal] + helligkeit)),
        );
      }
      pixel[i + 3] = 255;
    }
  }

  const textur = new THREE.DataTexture(pixel, groesse, groesse, THREE.RGBAFormat);
  textur.name = 'Rücklauf – Beton mit bündigen Feldfugen';
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.wrapS = THREE.RepeatWrapping;
  textur.wrapT = THREE.RepeatWrapping;
  textur.repeat.set(BREITE / FELDMASS, TIEFE / FELDMASS);
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}

export function createRuecklaufHallenboden(variant = 'a') {
  const farben = Object.hasOwn(FARBEN, variant) ? FARBEN[variant] : FARBEN.a;

  const oberseite = new THREE.MeshStandardMaterial({
    name: 'Rücklauf – Lauffläche',
    map: createBetontextur(farben.oberseite),
    roughness: 0.88,
    metalness: 0,
    // Nur den Tiefenwert verschieben: Markierungen können exakt auf Y = 0 liegen.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const betonflanken = new THREE.MeshStandardMaterial({
    name: 'Rücklauf – Fundament',
    color: farben.seiten,
    roughness: 0.95,
    metalness: 0,
  });

  const geometrie = new THREE.BoxGeometry(BREITE, HOEHE, TIEFE);
  geometrie.translate(0, -HOEHE / 2, 0);

  // Reihenfolge der BoxGeometry-Flächen: +X, -X, +Y, -Y, +Z, -Z.
  const boden = new THREE.Mesh(geometrie, [
    betonflanken,
    betonflanken,
    oberseite,
    betonflanken,
    betonflanken,
    betonflanken,
  ]);
  boden.name = 'Rücklauf – Hallenboden';
  boden.receiveShadow = true;

  return boden;
}