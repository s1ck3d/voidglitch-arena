// pulsader-flag-plinth.js
import * as THREE from 'three';

export function createPulsaderFlagPlinth(variant = 'a') {
  const east = variant === 'b';
  const plinth = new THREE.Group();
  plinth.name = `PulsaderFlagPlinth-${east ? 'b' : 'a'}`;

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x282b31, roughness: 0.72, metalness: 0.25,
  });
  const blackberry = new THREE.MeshStandardMaterial({
    color: 0x49243d, roughness: 0.62, metalness: 0.3,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x15171c, roughness: 0.82, metalness: 0.15,
  });
  const lime = new THREE.MeshStandardMaterial({
    color: 0xc4f543, emissive: 0xa2d625, emissiveIntensity: 0.3,
    roughness: 0.48,
  });
  const teamColor = east ? 0xff7db9 : 0x9ee8ff;
  const team = new THREE.MeshStandardMaterial({
    color: teamColor, emissive: teamColor, emissiveIntensity: 0.22,
    roughness: 0.5,
  });

  function addMesh(geometry, material, x, y, z, castShadow = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    plinth.add(mesh);
    return mesh;
  }

  // Kontur im XZ-Grundriss; die Extrusion beginnt auf der angegebenen Höhe.
  function plate(points, height, material, y, x = 0, z = 0, castShadow = false) {
    const shape = new THREE.Shape();
    points.forEach(([px, pz], i) => {
      if (i === 0) shape.moveTo(px, -pz);
      else shape.lineTo(px, -pz);
    });
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      steps: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    return addMesh(geometry, material, x, y, z, castShadow);
  }

  function clippedRect(width, depth, cut) {
    const x = width / 2;
    const z = depth / 2;
    return [
      [-x + cut, -z], [x - cut, -z], [x, -z + cut], [x, z - cut],
      [x - cut, z], [-x + cut, z], [-x, z - cut], [-x, -z + cut],
    ];
  }

  // Außenmaß: 1,60 × 0,18 × 1,60 m. Ursprung: unten mittig.
  plate(clippedRect(1.60, 1.60, 0.13), 0.038, dark, 0, 0, 0, true);
  plate(clippedRect(1.56, 1.56, 0.13), 0.074, blackberry, 0.038, 0, 0, true);
  plate(clippedRect(1.52, 1.52, 0.12), 0.056, graphite, 0.112, 0, 0, true);

  // Die ebene Flaggenauflage endet bei Y = 0,18 m.
  plate(clippedRect(0.46, 0.46, 0.065), 0.012, dark, 0.168, 0, 0, true);

  const accentGeometry = new THREE.BoxGeometry(0.022, 0.004, 0.17);
  const boltGeometry = new THREE.CylinderGeometry(0.018, 0.018, 0.005, 12);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      addMesh(accentGeometry, lime, x * 0.666, 0.170, z * 0.35);
      addMesh(boltGeometry, dark, x * 0.598, 0.1705, z * 0.598);
    }
  }

  // Die Teamkennung sitzt auf der Vorderseite der Deckplatte (+Z).
  plate(clippedRect(0.36, 0.25, 0.035), 0.004, dark, 0.168, 0, 0.51);

  if (east) {
    const slash = [
      [-0.044, 0.071], [-0.004, 0.071],
      [0.044, -0.071], [0.004, -0.071],
    ];
    for (const x of [-0.052, 0.052]) {
      plate(slash, 0.003, team, 0.172, x, 0.51);
    }
  } else {
    plate(
      [[0, -0.079], [-0.095, 0.066], [0.095, 0.066]],
      0.003, team, 0.172, 0, 0.51,
    );
  }

  return plinth;
}
