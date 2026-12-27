import * as THREE from 'three';

// Deko: Messing-Schirmständer mit Regenschirmen und Spazierstöcken
// (Art-déco, Zutrittshalle), 1,15 m hoch, 0,5². Komplett kollisionsfrei.
// Variante a = drei Schirme, b = zwei Schirme + zwei Stöcke.
export function createSiegelbankUmbrellaStand(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Schirmstaender';

  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Schirmstaender_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Schirmstaender_Bronze';
  const clothA = new THREE.MeshStandardMaterial({ color: 0x4a5b66, roughness: 0.8 });
  clothA.name = 'Schirm_Stoff';
  const clothB = new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.8 });
  clothB.name = 'Schirm_Stoff2';
  const wood = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 0.85 });
  wood.name = 'Schirmstaender_Holz';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Kübel: zylindrisch mit Rand und Fuß.
  mesh('Staenderkoerper', new THREE.CylinderGeometry(0.22, 0.19, 0.55, 14), brass, null, 0, 0.32, 0);
  mesh('Staenderrand', new THREE.TorusGeometry(0.23, 0.02, 8, 16), brassDark, null, 0, 0.6, 0).rotation.x = Math.PI / 2;
  mesh('Staenderfuss', new THREE.CylinderGeometry(0.26, 0.28, 0.06, 14), brassDark, null, 0, 0.03, 0);
  // Ziergurt.
  mesh('Ziergurt', new THREE.TorusGeometry(0.215, 0.012, 6, 16), brassDark, null, 0, 0.3, 0).rotation.x = Math.PI / 2;

  // Ein Schirm (Stab + Kegel) an Position (x, z, Neigung).
  function schirm(x, z, lean, surface) {
    const stab = mesh('Schirmstab', new THREE.CylinderGeometry(0.014, 0.014, 0.95, 6), brassDark, null, x, 0.55 + 0.12, z);
    stab.rotation.z = lean * 0.12;
    stab.rotation.x = lean * 0.05;
    mesh('Schirmschirm', new THREE.ConeGeometry(0.16, 0.14, 10), surface, null, x - lean * 0.1, 1.05, z);
    mesh('Schirmknauf', new THREE.SphereGeometry(0.025, 8, 6), brassDark, null, x + lean * 0.05, 1.03 + 0.45, z);
  }
  schirm(-0.08, 0.05, 1, clothA);
  schirm(0.07, -0.04, -1, clothB);
  if (variant === 'a') {
    schirm(0.0, -0.1, 0.6, clothA);
  } else {
    // Zwei Spazierstöcke.
    mesh('Stock', new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), wood, null, -0.02, 0.5, -0.12).rotation.z = 0.06;
    mesh('Stockgriff', new THREE.TorusGeometry(0.035, 0.012, 6, 10), brassDark, null, -0.05, 0.96, -0.12);
    mesh('Stock', new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), wood, null, 0.1, 0.5, 0.08).rotation.z = -0.05;
    mesh('Stockgriff', new THREE.TorusGeometry(0.035, 0.012, 6, 10), brassDark, null, 0.13, 0.96, 0.08);
  }

  return m;
}
