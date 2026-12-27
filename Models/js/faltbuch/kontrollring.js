// faltbuch-control-ring.js
import * as THREE from 'three';

export function createFaltbuchControlRing(variant = 'a') {
  const innerRadius = 3.0;
  // 6 m Nenndurchmesser am Innenrand; mit 4 cm Strichbreite außen 6,08 m.
  const outerRadius = innerRadius + 0.04;
  const printHeight = 0.01;
  const fullTurn = Math.PI * 2;

  const ring = new THREE.Group();
  ring.name = 'Faltbuch-Kontrollring';
  ring.userData.collidable = false;

  function createPrint(name, color, sections, coverage, steps) {
    const positions = [];
    const indices = [];
    const sectionAngle = fullTurn / sections;

    for (let section = 0; section < sections; section++) {
      const start = (section - coverage / 2) * sectionAngle;
      const base = positions.length / 3;

      for (let step = 0; step <= steps; step++) {
        const angle = start + (step / steps) * coverage * sectionAngle;
        const x = Math.cos(angle);
        const z = -Math.sin(angle);

        positions.push(
          innerRadius * x, 0, innerRadius * z,
          outerRadius * x, 0, outerRadius * z,
        );

        if (step < steps) {
          const i = base + step * 2;
          indices.push(i, i + 1, i + 3, i, i + 3, i + 2);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);

    const material = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.y = printHeight;
    mesh.userData.collidable = false;
    mesh.raycast = () => {}; // Der Aufdruck fängt keine Zeiger- oder Raycast-Treffer ab.

    return mesh;
  }

  const active = createPrint('Vollring', 0xffc533, 1, 1, 192);
  const inactive = createPrint('Gestrichelter Ring', 0xb39753, 24, 0.62, 8);
  ring.add(active, inactive);

  ring.userData.setAktiv = (aktiv) => {
    ring.userData.aktiv = Boolean(aktiv);
    active.visible = ring.userData.aktiv;
    inactive.visible = !ring.userData.aktiv;
  };

  ring.userData.setAktiv(variant !== 'b');
  return ring;
}
