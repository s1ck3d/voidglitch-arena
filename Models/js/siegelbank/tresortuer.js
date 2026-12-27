import * as THREE from 'three';

// Deko: massive Art-déco-Tresortür in der Nord-/Südwand – geschlossener
// Panzerriegel mit Runddeckel, Speichenrad und Nietenkranz. 4,4 m hoch,
// 4,4 m breit, 0,7 m tief. Rostfreies Wand-Solid im Builder.
// Variante a = Messing auf Marmor, b = dunklere Bronze auf Marmor.
export function createSiegelbankVaultDoor(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Tresortuer';

  const marble = new THREE.MeshStandardMaterial({ color: 0xcfc4ad, roughness: 0.35 });
  marble.name = 'Tresortuer_Marmor';
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.35, metalness: 0.9 });
  steel.name = 'Tresortuer_Panzerstahl';
  const brass = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x93703f : 0xb08d57, roughness: 0.3, metalness: 0.85 });
  brass.name = 'Tresortuer_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x6e5330, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Tresortuer_Bronze';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Marmorrahmen (Lintel + zwei Pfosten).
  mesh('Tuersturz', new THREE.BoxGeometry(4.4, 0.6, 0.7), marble, null, 0, 4.1, 0);
  mesh('Tuerpfosten', new THREE.BoxGeometry(0.6, 3.8, 0.7), marble, null, -1.9, 2.1, 0);
  mesh('Tuerpfosten', new THREE.BoxGeometry(0.6, 3.8, 0.7), marble, null, 1.9, 2.1, 0);
  // Treppenförmige Art-déco-Bekrönung.
  mesh('Bekroenung', new THREE.BoxGeometry(2.8, 0.35, 0.6), marble, null, 0, 4.55, 0);
  mesh('Bekroenungsspitze', new THREE.BoxGeometry(1.4, 0.3, 0.5), marble, null, 0, 4.85, 0);

  // Türblatt: Platte + großer Runddeckel.
  mesh('Tuerblatt', new THREE.BoxGeometry(3.2, 3.5, 0.35), steel, null, 0, 1.95, 0.18);
  mesh('Runddeckel', new THREE.CylinderGeometry(1.45, 1.45, 0.22, 24), steel, null, 0, 1.95, 0.42).rotation.x = Math.PI / 2;
  // Nietenkranz auf dem Deckel.
  for (let i = 0; i < 12; i++) {
    const a = i * (Math.PI * 2 / 12);
    mesh('Niete', new THREE.SphereGeometry(0.06, 8, 6), brassDark, null, Math.cos(a) * 1.28, 1.95 + Math.sin(a) * 1.28, 0.55);
  }
  // Speichenrad in der Mitte.
  mesh('Radnabe', new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), brass, null, 0, 1.95, 0.56).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 4);
    mesh('Radspoke', new THREE.BoxGeometry(0.09, 1.0, 0.07), brass, null, Math.cos(a + Math.PI / 2) * 0.5, 1.95 + Math.sin(a + Math.PI / 2) * 0.5, 0.57).rotation.z = a;
  }
  // Schließbolzen oben/unten.
  mesh('Schliessbolzen', new THREE.BoxGeometry(0.3, 0.5, 0.2), brassDark, null, 0, 3.9, 0.3);
  mesh('Schliessbolzen', new THREE.BoxGeometry(0.3, 0.5, 0.2), brassDark, null, 0, 0.35, 0.3);
  // Scharnierbänder seitlich.
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, -1.45, 2.9, 0.2);
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, -1.45, 1.0, 0.2);
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, 1.45, 2.9, 0.2);
  mesh('Scharnier', new THREE.BoxGeometry(0.22, 1.0, 0.3), brassDark, null, 1.45, 1.0, 0.2);

  return m;
}
