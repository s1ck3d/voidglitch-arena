import * as THREE from 'three';

const markerGeometry = new THREE.BoxGeometry(1, 1, 1);
const markerMaterials = {
  ivory: new THREE.MeshStandardMaterial({ color: 0xf3efe2 }),
  coral: new THREE.MeshStandardMaterial({ color: 0xff6a3d }),
  ember: new THREE.MeshStandardMaterial({ color: 0xffb36b }),
};

for (const material of Object.values(markerMaterials)) {
  material.roughness = 0.96;
  material.metalness = 0;
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -1;
}

// Ein Strich als Box mit Längsachse entlang der beiden XZ-Endpunkte.
function stroke(x1, z1, x2, z2, width) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  return [(x1 + x2) / 2, (z1 + z2) / 2, width, Math.hypot(dx, dz), Math.atan2(dx, dz)];
}

export function createFloorMarker(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Wegmarkierung';

  const plate = new THREE.Object3D();

  function addPlates(material, plates) {
    const mesh = new THREE.InstancedMesh(markerGeometry, material, plates.length);

    plates.forEach(([x, z, width, length, yaw = 0], index) => {
      plate.position.set(x, 0.005, z);
      plate.rotation.y = yaw;
      plate.scale.set(width, 0.002, length);
      plate.updateMatrix();
      mesh.setMatrixAt(index, plate.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  switch (variant) {
    case 'b': {
      // Korallfarbener Rahmen, 0,60 × 1,20 m. Die Platten überlappen nicht.
      addPlates(markerMaterials.coral, [
        [0, -0.5725, 0.6, 0.055],
        [0,  0.5725, 0.6, 0.055],
        [-0.2725, 0, 0.055, 1.09],
        [ 0.2725, 0, 0.055, 1.09],
      ]);

      const stripes = [];
      for (let i = -3; i <= 3; i++) {
        const offset = i * 0.205;
        const x1 = Math.max(-0.22, offset - 0.51);
        const x2 = Math.min( 0.22, offset + 0.51);
        stripes.push(stroke(x1, offset - x1, x2, offset - x2, 0.065));
      }

      addPlates(markerMaterials.ember, stripes);
      break;
    }

    case 'c':
      // Kantenlinie auf z = 0, T-Strich zur Anlaufseite (+Z).
      addPlates(markerMaterials.ivory, [
        [0, 0, 0.6, 0.075],
        [0, 0.175, 0.075, 0.26],
      ]);
      break;

    case 'a':
    default:
      // Segmentierter Richtungspfeil nach −Z, ca. 0,60 × 1,20 m.
      addPlates(markerMaterials.ivory, [
        stroke(0, 0.59, 0, -0.32, 0.10),
        stroke(-0.25, -0.15, -0.05, -0.58, 0.085),
        stroke( 0.25, -0.15,  0.05, -0.58, 0.085),
      ]);
      break;
  }

  return group;
}
