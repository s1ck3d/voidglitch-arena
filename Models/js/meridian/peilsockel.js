import * as THREE from 'three';

const PALETTEN = new Map([
  ['a', { granit: 0x777a76, flanke: 0x626661, markierung: 0xddd9c9 }],
  ['b', { granit: 0x827b70, flanke: 0x6d665b, markierung: 0xe5dcc9 }],
  ['c', { granit: 0x707980, flanke: 0x5b646b, markierung: 0xdce2df }],
]);

const HOEHE = 0.35;

function quadrat(halbbreite, y) {
  return [
    [-halbbreite, y, -halbbreite],
    [halbbreite, y, -halbbreite],
    [halbbreite, y, halbbreite],
    [-halbbreite, y, halbbreite],
  ];
}

export function createMeridianPeilsockel(variant = 'a') {
  const farben = PALETTEN.get(variant) ?? PALETTEN.get('a');
  const materialien = [
    new THREE.MeshStandardMaterial({ color: farben.granit, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: farben.flanke, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: farben.markierung, roughness: 0.82 }),
  ];

  const geometrie = new THREE.BufferGeometry();
  const positionen = [];
  const indizes = [];

  function viereck(a, b, c, d, materialIndex) {
    const ersterPunkt = positionen.length / 3;
    const ersterIndex = indizes.length;
    positionen.push(...a, ...b, ...c, ...d);
    indizes.push(
      ersterPunkt, ersterPunkt + 1, ersterPunkt + 2,
      ersterPunkt, ersterPunkt + 2, ersterPunkt + 3,
    );
    geometrie.addGroup(ersterIndex, 6, materialIndex);
  }

  function ring(aussen, innen, materialIndex) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      viereck(aussen[i], innen[i], innen[j], aussen[j], materialIndex);
    }
  }

  // 5 × 0,35 × 5 m; der Ursprung liegt mittig auf Bodenniveau.
  const basis = quadrat(2.5, 0);
  // Auf allen vier Seiten steigt der Sockel über 0,85 m ohne Stufe an.
  const plateau = quadrat(1.65, HOEHE);
  const markierungAussen = quadrat(1.52, HOEHE);
  const markierungInnen = quadrat(1.44, HOEHE);

  viereck(basis[0], basis[1], basis[2], basis[3], 1);
  ring(basis, plateau, 1);
  ring(plateau, markierungAussen, 0);
  // Die umlaufende Markierung ist Teil der ebenen Oberfläche.
  ring(markierungAussen, markierungInnen, 2);
  viereck(
    markierungInnen[0], markierungInnen[3],
    markierungInnen[2], markierungInnen[1],
    0,
  );

  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(positionen, 3));
  geometrie.setIndex(indizes);
  geometrie.computeVertexNormals();
  geometrie.computeBoundingBox();
  geometrie.computeBoundingSphere();

  const sockel = new THREE.Mesh(geometrie, materialien);
  sockel.name = 'Meridian-Peilsockel';
  sockel.castShadow = true;
  sockel.receiveShadow = true;

  return sockel;
}
