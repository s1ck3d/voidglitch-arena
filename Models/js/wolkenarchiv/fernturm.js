// wolkenarchiv-fernturm.js
// Ferne/Skyline: Archivturm und Terrassenarchiv als weiche Silhouetten
// außerhalb der Karte (60–110 m), die den Horizont über der Wolkendecke
// brechen. Ton-in-Ton in hellem Flieder/Blassviolett, damit der Nebel sie
// in den Himmel blendet. Variante a: hoher Archivturm mit Leuchtlaterne;
// Variante b: gestaffeltes Terrassenarchiv mit Schüssel.
import * as THREE from 'three';

export function createFarTower(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Fernturm_${kind}`;

  const stone = new THREE.MeshStandardMaterial({ color: 0xc3b9e4, roughness: 0.92 });
  stone.name = 'Fernturm_Blassviolett';
  const mid = new THREE.MeshStandardMaterial({ color: 0xa596d2, roughness: 0.9 });
  mid.name = 'Fernturm_Flieder';
  const dark = new THREE.MeshStandardMaterial({ color: 0x7e70b4, roughness: 0.88 });
  dark.name = 'Fernturm_Iris';
  const light = new THREE.MeshStandardMaterial({ color: 0xfff0d2, emissive: 0xffd79e, emissiveIntensity: 0.75, roughness: 0.6 });
  light.name = 'Fernturm_Laterne';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    (parent || g).add(mesh);
    return mesh;
  }

  if (kind === 'a') {
    // Hoher Archivturm (~36 m): Terrassen, Galerie, Leuchtlaterne, Spitze.
    add('Turm_Terrasse', new THREE.BoxGeometry(9, 10, 9), stone, 0, 5, 0);
    add('Turm_Gesims', new THREE.BoxGeometry(10.4, 0.9, 10.4), mid, 0, 10.2, 0);
    add('Turm_Tier2', new THREE.BoxGeometry(6.4, 8, 6.4), stone, 0, 14.4, 0);
    add('Turm_Galerie', new THREE.CylinderGeometry(3.9, 3.4, 1.3, 12), mid, 0, 18.9, 0);
    add('Turm_Trommel', new THREE.CylinderGeometry(2.6, 2.9, 3.2, 12), dark, 0, 21.0, 0);
    add('Turm_Laterne', new THREE.CylinderGeometry(2.05, 2.05, 1.5, 12), light, 0, 23.3, 0);
    add('Turm_Kranz', new THREE.CylinderGeometry(2.5, 2.1, 0.9, 12), mid, 0, 24.4, 0);
    add('Turm_Kuppel', new THREE.ConeGeometry(2.6, 4.6, 12), dark, 0, 27.0, 0);
    add('Turm_Spitze', new THREE.ConeGeometry(0.55, 7.5, 8), stone, 0, 33.0, 0);
    add('Turm_Wetterring', new THREE.TorusGeometry(2.3, 0.32, 6, 18), mid, 0, 29.3, 0).rotation.x = Math.PI / 2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      add('Turm_Ecknadel_' + sx + '_' + sz, new THREE.ConeGeometry(1.1, 5.5, 6), mid, sx * 4.4, 13.2, sz * 4.4);
    }
    add('Turm_Fahne', new THREE.BoxGeometry(3.2, 1.4, 0.25), light, 1.6, 35.0, 0);
  } else {
    // Gestaffeltes Terrassenarchiv (~24 m) mit Beobachtungsschüssel.
    add('Archiv_Sockel', new THREE.BoxGeometry(15, 7, 9), stone, 0, 3.5, 0);
    add('Archiv_Gesims', new THREE.BoxGeometry(16, 0.7, 10), mid, 0, 7.35, 0);
    add('Archiv_Obergeschoss', new THREE.BoxGeometry(8.5, 5.6, 6.5), stone, 2.4, 10.5, -0.4);
    add('Archiv_Dachplatte', new THREE.BoxGeometry(10.5, 0.7, 7.6), mid, 2.9, 13.65, -0.4);
    add('Archiv_Fenster', new THREE.BoxGeometry(5.6, 1.3, 0.3), light, 2.4, 10.4, 2.9);
    add('Archiv_Seitenfluegel', new THREE.BoxGeometry(4.2, 4.6, 5.4), mid, -6.2, 9.3, 0.4);
    add('Archiv_Fluegelfenster', new THREE.BoxGeometry(2.2, 0.9, 0.25), light, -6.2, 9.6, 3.12);
    // Dachgeschoss mit Laterne, Säulenkranz, Kuppel, Mast und Beobachtungsschüssel.
    add('Archiv_Dachgeschoss', new THREE.BoxGeometry(6.4, 3.2, 5.2), stone, 2.6, 15.6, -0.4);
    add('Archiv_Dachlaterne', new THREE.BoxGeometry(3.2, 1.1, 0.3), light, 2.6, 15.9, 2.26);
    add('Archiv_Dachlaterne_Seite', new THREE.BoxGeometry(0.3, 1.1, 2.6), light, 5.86, 15.9, -0.4);
    for (const sx of [0.6, 1.9, 3.3, 4.6]) {
      add('Archiv_Saeule_vorn_' + sx, new THREE.CylinderGeometry(0.32, 0.36, 3.2, 8), mid, sx, 15.6, 2.5);
      add('Archiv_Saeule_hinten_' + sx, new THREE.CylinderGeometry(0.32, 0.36, 3.2, 8), mid, sx, 15.6, -3.3);
    }
    add('Archiv_Dachgesims', new THREE.BoxGeometry(7.8, 0.5, 6.6), mid, 2.6, 17.45, -0.4);
    add('Archiv_Kuppel', new THREE.ConeGeometry(3.2, 2.8, 12), dark, 2.6, 19.1, -0.4);
    add('Archiv_Kuppelring', new THREE.TorusGeometry(3.1, 0.28, 6, 18), mid, 2.6, 17.8, -0.4).rotation.x = Math.PI / 2;
    add('Archiv_Mast', new THREE.CylinderGeometry(0.22, 0.36, 4.2, 8), dark, 2.6, 22.1, -0.4);
    const dish = add('Archiv_Schuessel', new THREE.SphereGeometry(2.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.5), stone, 2.6, 24.2, 0.0);
    dish.material = stone;
    dish.rotation.x = -0.9;
    add('Archiv_Schuesselkern', new THREE.CylinderGeometry(0.12, 0.16, 2.4, 6), dark, 2.6, 25.0, 0.8).rotation.x = -0.9;
  }

  return g;
}
