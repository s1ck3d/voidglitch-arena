// scherbenhof-floor-tile.js
import * as THREE from 'three';

// Hofkachel: 4 × 0,20 × 4 m (Breite × Höhe × Tiefe).
// Nahtloser Unterbau für Hof, Umgänge und Spawn-Flächen.
export function createScherbenhofFloorTile(variant = 'a') {
  const hasInlays = variant === 'b';
  const segments = hasInlays ? 16 : 1;
  const geometry = new THREE.BoxGeometry(4, 0.20, 4, segments, 1, segments);

  // Ursprung mittig an der Unterseite; Lauffläche bei y = 0,20 m.
  geometry.translate(0, 0.10, 0);

  // QA-Fix Scherbenhof „Wert-Kollaps“: Boden eine Wert-Stufe dunkler und
  // gesättigter (vorher 0xe4ddca ≈ Wand 0xeee6d6 ≈ Himmel), damit die
  // Deckungs-Silhouetten vor dem hellen Grund stehen (Guide 1.2/1.6).
  const limestone = new THREE.MeshStandardMaterial({
    color: 0xc7b295,
    roughness: 0.92,
  });

  let material = limestone;

  if (hasInlays) {
    const terracotta = new THREE.MeshStandardMaterial({
      color: 0x9d6b52,
      roughness: 0.95,
    });
    material = [limestone, terracotta];

    // Nur die Materialzuordnung auf der Oberseite ändert sich:
    // Die Einlagen liegen bündig und berühren keine Kachelkante.
    const groups = geometry.groups.slice();
    geometry.clearGroups();

    for (const group of groups) {
      if (group.materialIndex !== 2) {
        geometry.addGroup(group.start, group.count, 0);
        continue;
      }

      for (let row = 0; row < segments; row++) {
        for (let col = 0; col < segments; col++) {
          const inlay =
            (row === 4 && col >= 3 && col <= 5) ||
            (row === 11 && col >= 10 && col <= 12) ||
            (row === 10 && col === 12);
          const start = group.start + (row * segments + col) * 6;
          const index = inlay ? 1 : 0;
          const previous = geometry.groups[geometry.groups.length - 1];

          if (previous?.materialIndex === index &&
              previous.start + previous.count === start) {
            previous.count += 6;
          } else {
            geometry.addGroup(start, 6, index);
          }
        }
      }
    }
  }

  const tile = new THREE.Mesh(geometry, material);
  tile.name = 'Hofkachel';
  tile.receiveShadow = true;
  return tile;
}
