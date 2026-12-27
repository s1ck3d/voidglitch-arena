// scherbenhof-wave-relief.js
import * as THREE from 'three';

/**
 * Südlandmarke aus glasierter Keramik, 6 × 3,2 × 0,45 m.
 * Lokaler Ursprung: mittig in X und Z, Unterkante bei Y = 0.
 * Die Sichtseite zeigt nach +Z. An der Südwand um Math.PI um Y drehen;
 * bei z = 25,775 m liegt die Rückseite bündig an der Wand bei z = 26 m.
 */
export function createScherbenhofWaveRelief(variant = 'a') {
  const relief = new THREE.Group();
  relief.name = 'Scherbenhof – Wellenrelief';

  const stone = new THREE.MeshStandardMaterial({
    color: 0xe4ddc6,
    roughness: 0.92,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0xb78060,
    roughness: 0.84,
  });
  const grout = new THREE.MeshStandardMaterial({
    color: 0x52634e,
    roughness: 0.94,
  });
  const glazes = [0x8ca281, 0x9eb391, 0xaabd9b, 0x829b78, 0xb1c2a3].map(
    (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.38 }),
  );

  function addBox(width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material,
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    relief.add(mesh);
  }

  addBox(6, 3.2, 0.24, 0, 1.6, -0.105, stone);
  for (const y of [0.16, 3.04]) {
    addBox(5.8, 0.1, 0.06, 0, y, 0.045, frame);
  }
  for (const x of [-2.85, 2.85]) {
    addBox(0.1, 2.78, 0.06, x, 1.6, 0.045, frame);
  }

  const columns = 10;
  const rows = 5;
  const pitchX = 5.55 / columns;
  const pitchY = 2.75 / rows;
  const field = new THREE.InstancedMesh(
    new THREE.BoxGeometry(pitchX - 0.014, pitchY - 0.014, 0.024),
    new THREE.MeshStandardMaterial({ roughness: 0.8 }),
    columns * rows,
  );
  const fieldColors = [0xf0eadb, 0xe9e2d0, 0xece5d6, 0xf4eee0].map(
    (color) => new THREE.Color(color),
  );
  const transform = new THREE.Matrix4();

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      transform.makeTranslation(
        (column + 0.5 - columns / 2) * pitchX,
        1.6 + (row + 0.5 - rows / 2) * pitchY,
        0.027,
      );
      field.setMatrixAt(index, transform);
      field.setColorAt(index, fieldColors[(column * 3 + row * 7 + column * row) % 4]);
    }
  }
  field.instanceMatrix.needsUpdate = true;
  field.instanceColor.needsUpdate = true;
  field.receiveShadow = true;
  relief.add(field);

  function addWave(centerY, width, amplitude, shadeOffset) {
    const halfSpan = 2.58;
    const tileCount = 16;

    function edge(u, side) {
      const wave = Math.sin(2 * Math.PI * u - 0.65);
      const taper = 0.48 + 0.52 * Math.sin(Math.PI * u);
      return centerY + amplitude * wave + side * width * taper / 2;
    }

    function ribbon(start, end, samples, inset = 0) {
      const shape = new THREE.Shape();
      for (let i = 0; i <= samples; i++) {
        const u = start + (end - start) * i / samples;
        const x = (2 * u - 1) * halfSpan;
        const y = edge(u, 1) - inset;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      for (let i = samples; i >= 0; i--) {
        const u = start + (end - start) * i / samples;
        shape.lineTo((2 * u - 1) * halfSpan, edge(u, -1) + inset);
      }
      shape.closePath();
      return shape;
    }

    function addExtrusion(shape, options, z, material) {
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, options), material);
      mesh.position.z = z;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      relief.add(mesh);
    }

    addExtrusion(ribbon(0, 1, 64), {
      depth: 0.088,
      bevelEnabled: false,
    }, 0.039, grout);

    const seam = 0.038 / (2 * halfSpan);
    for (let i = 0; i < tileCount; i++) {
      const start = i / tileCount + seam / 2;
      const end = (i + 1) / tileCount - seam / 2;
      const glaze = glazes[(i * 3 + Math.floor(i / 4) + shadeOffset) % glazes.length];
      addExtrusion(ribbon(start, end, 4, 0.018), {
        depth: 0.09,
        bevelEnabled: true,
        bevelSize: 0.01,
        bevelThickness: 0.01,
        bevelSegments: 2,
      }, 0.125, glaze);
    }
  }

  if (variant === 'b') {
    addWave(1.21, 0.34, 0.39, 0);
    addWave(1.99, 0.34, 0.39, 2);
  } else {
    addWave(1.6, 1.05, 0.52, 0);
  }

  return relief;
}
