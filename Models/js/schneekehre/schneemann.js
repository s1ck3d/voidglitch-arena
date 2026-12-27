import * as THREE from 'three';

// Deko: klassischer Dorf-Schneemann (drei Kugeln, Karottennase, Kohleaugen,
// Besen und Topf), 1,65 m hoch. Rostfreies niedriges Solid im Builder.
// Variante a = mit Topf, b = mit Schal (Stoffring).
export function createSchneekehreSnowman(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Schneekehre-Schneemann';

  const snow = new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.55 });
  snow.name = 'Schneemann_Schnee';
  const coal = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.4 });
  coal.name = 'Schneemann_Kohle';
  const carrot = new THREE.MeshStandardMaterial({ color: 0xd8842f, roughness: 0.7 });
  carrot.name = 'Schneemann_Nase';
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5335, roughness: 0.9 });
  wood.name = 'Schneemann_Holz';
  const cloth = new THREE.MeshStandardMaterial({ color: 0x8c3b3b, roughness: 0.95 });
  cloth.name = 'Schneemann_Schal';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Drei Kugeln.
  mesh('Fusskugel', new THREE.SphereGeometry(0.52, 14, 12), snow, null, 0, 0.5, 0);
  mesh('Bauchkugel', new THREE.SphereGeometry(0.38, 14, 12), snow, null, 0, 1.18, 0);
  mesh('Kopf', new THREE.SphereGeometry(0.27, 14, 12), snow, null, 0, 1.72, 0);
  // Knöpfe.
  mesh('Knopf', new THREE.SphereGeometry(0.045, 8, 6), coal, null, 0, 1.3, 0.36);
  mesh('Knopf', new THREE.SphereGeometry(0.045, 8, 6), coal, null, 0, 1.12, 0.37);
  // Augen.
  mesh('Auge', new THREE.SphereGeometry(0.035, 8, 6), coal, null, -0.09, 1.79, 0.24);
  mesh('Auge', new THREE.SphereGeometry(0.035, 8, 6), coal, null, 0.09, 1.79, 0.24);
  // Karottennase.
  mesh('Nase', new THREE.ConeGeometry(0.045, 0.22, 8), carrot, null, 0, 1.7, 0.36).rotation.x = Math.PI / 2;
  // Arme (Äste).
  mesh('Arm links', new THREE.CylinderGeometry(0.03, 0.02, 0.7, 6), wood, null, -0.55, 1.28, 0).rotation.z = 1.1;
  mesh('Arm rechts', new THREE.CylinderGeometry(0.03, 0.02, 0.7, 6), wood, null, 0.55, 1.28, 0).rotation.z = -1.1;

  if (variant === 'b') {
    // Schal um den Hals.
    mesh('Schal', new THREE.TorusGeometry(0.24, 0.06, 8, 14), cloth, null, 0, 1.5, 0).rotation.x = Math.PI / 2;
    mesh('Schalende', new THREE.BoxGeometry(0.12, 0.4, 0.05), cloth, null, 0.2, 1.3, 0.2);
  } else {
    // Alter Topf als Hut.
    mesh('Hutrand', new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12), coal, null, 0, 1.95, 0);
    mesh('Hutkessel', new THREE.CylinderGeometry(0.16, 0.18, 0.18, 12), coal, null, 0, 2.04, 0);
  }
  // Besen an der Seite.
  mesh('Besenstiel', new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), wood, null, 0.48, 0.85, 0.22);
  mesh('Besenkopf', new THREE.CylinderGeometry(0.09, 0.13, 0.28, 8), wood, null, 0.48, 0.24, 0.22);

  return m;
}
