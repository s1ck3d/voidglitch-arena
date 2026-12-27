import * as THREE from 'three';

// Deko: Art-déco-Stehleuchte (Torchère) mit Alabasterschale, 3,2 m hoch,
// Fuß 0,5² – schlank, kollisionsfrei (kein Solid). Warmweiße Schale mit
// Emissive statt neuem PointLight: Lichtkontrast über Material.
// Variante a = Messing, b = dunklere Bronze mit größerer Schale.
export function createSiegelbankFloorLamp(variant = 'a') {
  const m = new THREE.Group();
  m.name = 'Siegelbank-Stehleuchte';

  const brass = new THREE.MeshStandardMaterial({ color: variant === 'b' ? 0x93703f : 0xb08d57, roughness: 0.28, metalness: 0.85 });
  brass.name = 'Leuchte_Messing';
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x6e5330, roughness: 0.45, metalness: 0.8 });
  brassDark.name = 'Leuchte_Bronze';
  const alabaster = new THREE.MeshStandardMaterial({ color: 0xfff2da, roughness: 0.35, emissive: 0xffedc8, emissiveIntensity: 0.75, transparent: true, opacity: 0.9 });
  alabaster.name = 'Leuchte_Alabast';

  function mesh(name, geometry, surface, parent, x, y, z) {
    const part = new THREE.Mesh(geometry, surface);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    (parent || m).add(part);
    return part;
  }

  // Fuß: gestufte Basis.
  mesh('Fussplatte', new THREE.BoxGeometry(0.5, 0.06, 0.5), brassDark, null, 0, 0.03, 0);
  mesh('Fussstufe', new THREE.BoxGeometry(0.36, 0.07, 0.36), brass, null, 0, 0.09, 0);
  // Schaft: schlanke Säule mit zwei Ringen.
  mesh('Schaft', new THREE.CylinderGeometry(0.045, 0.06, 2.5, 10), brass, null, 0, 1.35, 0);
  mesh('Schafring', new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), brassDark, null, 0, 0.85, 0);
  mesh('Schafring', new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), brassDark, null, 0, 1.9, 0);
  // Kelchboden.
  const bowlR = variant === 'b' ? 0.4 : 0.34;
  mesh('Kelchboden', new THREE.CylinderGeometry(bowlR, 0.09, 0.12, 14), brass, null, 0, 2.68, 0);
  // Alabasterschale (leicht konisch, leuchtend).
  mesh('Alabasterschale', new THREE.CylinderGeometry(bowlR, bowlR * 0.72, 0.34, 14), alabaster, null, 0, 2.9, 0);
  // Deckelring + Fächerkranz als Art-déco-Abschluss.
  mesh('Deckelring', new THREE.TorusGeometry(bowlR * 0.7, 0.035, 8, 16), brassDark, null, 0, 3.08, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI * 2 / 6);
    mesh('Faecherblatt', new THREE.BoxGeometry(0.08, 0.22, 0.02), brass, null, Math.cos(a) * 0.16, 3.14, Math.sin(a) * 0.16).rotation.y = -a;
  }

  return m;
}
