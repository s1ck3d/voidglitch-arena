import * as THREE from 'three';

export function createPulsaderEdgeLight(variant = 'a') {
  const edgeLight = new THREE.Group();
  edgeLight.name = 'Pulsader_Kantenlicht_' + (variant === 'b' ? 'b' : 'a');

  // Maße: 2 × 0,08 × 0,12 m (X/Y/Z). Ursprung im Mittelpunkt.
  const length = 2;
  const height = 0.08;
  const depth = 0.12;
  const capWidth = 0.06;
  const innerLength = length - 2 * capWidth;
  const rearRailDepth = 0.022;

  const housing = new THREE.MeshStandardMaterial({
    color: 0x22282a,
    metalness: 0.65,
    roughness: 0.42,
  });

  function lightMaterial(color) {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
      roughness: 0.35,
    });
  }

  function addBar(name, width, barHeight, barDepth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, barHeight, barDepth),
      material,
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    edgeLight.add(mesh);
  }

  const baseHeight = 0.05;
  const upperHeight = height - baseHeight;
  const upperY = height / 2 - upperHeight / 2;
  const capX = length / 2 - capWidth / 2;

  addBar('Sockel', length, baseHeight, depth,
    0, -height / 2 + baseHeight / 2, 0, housing);
  addBar('Endkappe_links', capWidth, upperHeight, depth,
    -capX, upperY, 0, housing);
  addBar('Endkappe_rechts', capWidth, upperHeight, depth,
    capX, upperY, 0, housing);
  addBar('Rueckleiste', innerLength, upperHeight, rearRailDepth,
    0, upperY, -depth / 2 + rearRailDepth / 2, housing);

  // Die Linse ist oben (+Y) und an der Vorderkante (+Z) sichtbar.
  const lensHeight = 0.014;
  const lensDepth = depth - rearRailDepth;
  const lensY = height / 2 - lensHeight / 2;
  const lensZ = rearRailDepth / 2;
  const supportHeight = upperHeight - lensHeight;

  addBar('Linsensockel', innerLength, supportHeight, lensDepth,
    0, height / 2 - lensHeight - supportHeight / 2, lensZ, housing);

  const lime = lightMaterial(0xb7f52b);

  if (variant === 'b') {
    const dividerWidth = 0.012;
    const segmentLength = (innerLength - dividerWidth) / 2;
    const segmentX = (segmentLength + dividerWidth) / 2;
    const teal = lightMaterial(0x29d9ba);

    addBar('Linse_limettengruen', segmentLength, lensHeight, lensDepth,
      -segmentX, lensY, lensZ, lime);
    addBar('Trennsteg', dividerWidth, lensHeight, lensDepth,
      0, lensY, lensZ, housing);
    addBar('Linse_tuerkis', segmentLength, lensHeight, lensDepth,
      segmentX, lensY, lensZ, teal);
  } else {
    addBar('Linse_limettengruen', innerLength, lensHeight, lensDepth,
      0, lensY, lensZ, lime);
  }

  return edgeLight;
}
