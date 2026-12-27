import * as THREE from 'three';

const PALETTES = {
  a: {
    plinth: 0x262321,
    stone: 0xc5b49b,
    seat: 0x594439,
    back: 0x715446,
    brass: 0xb88c50,
  },
  b: {
    plinth: 0x202726,
    stone: 0x9fa69a,
    seat: 0x33443e,
    back: 0x475a51,
    brass: 0xbca06a,
  },
};

/**
 * Massive, beidseitig nutzbare Sitzinsel für die Außenflügel.
 * Lokaler Ursprung: Mitte der Grundfläche auf y = 0.
 * Außenmaße: 5 × 2 × 1,2 m (Breite × Tiefe × Höhe).
 */
export function createSiegbankBankinsel(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const palette = PALETTES[key];
  const group = new THREE.Group();
  group.name = `SiegbankBankinsel-${key}`;

  const materials = {
    plinth: new THREE.MeshStandardMaterial({
      color: palette.plinth,
      roughness: 0.8,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: palette.stone,
      roughness: 0.69,
    }),
    seat: new THREE.MeshStandardMaterial({
      color: palette.seat,
      roughness: 0.5,
    }),
    back: new THREE.MeshStandardMaterial({
      color: palette.back,
      roughness: 0.62,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: palette.brass,
      roughness: 0.38,
      metalness: 0.65,
    }),
  };

  const width = 5;
  const depth = 2;
  const seatHeight = 0.6;
  const backWidth = 4.8;
  const backDepth = 0.38;
  const top = 1.2;

  function addBand(name, bandWidth, bandDepth, bottom, upper, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bandWidth, upper - bottom, bandDepth),
      material,
    );
    mesh.name = name;
    mesh.position.y = (bottom + upper) / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Durchgehender Sockel ohne Hohlräume oder begehbare Unterseite.
  addBand('Sockelfuß', width, depth, 0, 0.12, materials.plinth);
  addBand('Unteres Messingband', width, depth, 0.12, 0.14, materials.brass);
  addBand('Massiver Steinkörper', width, depth, 0.14, 0.49, materials.stone);
  addBand('Sitzrahmen', width, depth, 0.49, 0.53, materials.plinth);
  addBand('Durchgehende Sitzplatte', width, depth, 0.53, seatHeight, materials.seat);

  // Die mittige Rückenlehne lässt auf Nord- und Südseite gleich tiefe Sitzflächen.
  // Die Messingbänder bleiben bündig und erzeugen keine Vorsprünge.
  addBand('Lehnenfuß', backWidth, backDepth, seatHeight, 0.67, materials.plinth);
  addBand('Massive Rückenlehne', backWidth, backDepth, 0.67, 1.13, materials.back);
  addBand('Oberes Messingband', backWidth, backDepth, 1.13, 1.15, materials.brass);
  addBand('Lehnenabschluss', backWidth, backDepth, 1.15, top, materials.seat);

  // Lokale Kollisionsdaten: Mittelpunkt und volle Kantenlängen in [x, y, z].
  // Die beiden Quader decken den massiven Körper ab; Zierbänder brauchen
  // keine eigenen Kollisionskörper.
  group.userData.colliders = [
    {
      type: 'box',
      center: [0, seatHeight / 2, 0],
      size: [width, seatHeight, depth],
    },
    {
      type: 'box',
      center: [0, (seatHeight + top) / 2, 0],
      size: [backWidth, top - seatHeight, backDepth],
    },
  ];

  return group;
}
