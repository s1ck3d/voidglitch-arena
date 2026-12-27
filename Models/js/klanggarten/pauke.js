import * as THREE from 'three';

// Deko: Pauke (Kesseltrommel) auf Stellrahmen, 1,05 m hoch, Durchmesser 1,1 m.
// Rostfreies Solid im Builder: hx/hz 0,6, top 1,05, lowCover (man kann
// dahinter in Deckung gehen). Variante a = Kupferkessel, b = helleres
// Messing mit dunklerem Rahmen.
export function createKlanggartenKettleDrum(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Klanggarten-Pauke';

  const metal = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0xc9a76a : 0xa8734b, roughness: 0.28, metalness: 0.85 });
  metal.name = 'Pauke_Kessel';
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x7d5f38, roughness: 0.4, metalness: 0.8 });
  metalDark.name = 'Pauke_Beschlag';
  const hide = new THREE.MeshStandardMaterial({ color: 0xe8e0cd, roughness: 0.75 });
  hide.name = 'Pauke_Fell';
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5a3f, roughness: 0.8 });
  wood.name = 'Pauke_Rahmen';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Kessel (Kegelstumpf, unten schmaler) mit Bodenrand.
  mesh('Kessel', new THREE.CylinderGeometry(0.55, 0.42, 0.4, 16), metal, null, 0, 0.65, 0);
  mesh('Kesselboden', new THREE.CylinderGeometry(0.43, 0.43, 0.06, 16), metalDark, null, 0, 0.47, 0);
  // Trommelfell mit Spannring.
  mesh('Fell', new THREE.CylinderGeometry(0.55, 0.55, 0.05, 16), hide, null, 0, 0.87, 0);
  mesh('Spannring', new THREE.TorusGeometry(0.55, 0.035, 8, 20), metalDark, null, 0, 0.86, 0).rotation.x = Math.PI / 2;
  // Spannschrauben (6 Stück am Umfang).
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI * 2 / 6);
    mesh('Spannschraube', new THREE.BoxGeometry(0.05, 0.12, 0.05), metalDark, null, Math.cos(a) * 0.5, 0.72, Math.sin(a) * 0.5);
  }

  // Drei Beine am Stellrahmen.
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + Math.PI / 6;
    const leg = mesh('Paukenbein', new THREE.BoxGeometry(0.06, 0.5, 0.06), wood, null, Math.cos(a) * 0.34, 0.25, Math.sin(a) * 0.34);
    // Beine stehen leicht nach außen gespreizt.
    leg.rotation.z = -Math.cos(a) * 0.22;
    leg.rotation.x = Math.sin(a) * 0.22;
  }
  // Räder unten (dekorativ, Pauken stehen mobil herum).
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + Math.PI / 6;
    mesh('Paukenrad', new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10), metalDark, null, Math.cos(a) * 0.4, 0.07, Math.sin(a) * 0.4).rotation.z = Math.PI / 2;
  }

  return m;
}
