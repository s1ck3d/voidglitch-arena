// lichtspiel-prop-stack.js
import * as THREE from 'three';

// Lokales Maß: 2,4 × 1,3 × 1,4 m. Der Ursprung liegt auf Bodenhöhe.
const STACK = [
  { center: [-0.57, 0.37, 0], size: [1.26, 0.74, 1.40], cloth: 0xb6a488 },
  { center: [0.65, 0.32, 0.02], size: [1.10, 0.64, 1.32], cloth: 0x79565c },
  { center: [-0.60, 1.02, -0.04], size: [1.08, 0.56, 1.04], cloth: 0xc9b89b },
];

function createCrateTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const margin = Math.min(u, 1 - u, v, 1 - v);
      const frame = margin < 0.10;
      const brace = Math.abs(v - (0.16 + 0.68 * u)) < 0.045;
      const plank = Math.floor(v * 5);
      const joint = (v * 5) % 1 < 0.055;
      const grain = Math.sin(0.77 * y + 1.1 * Math.sin(x * 0.053))
        + 0.45 * Math.sin(2.03 * y + x * 0.017);
      const nail = Math.hypot(Math.min(u, 1 - u) - 0.052,
        Math.min(v, 1 - v) - 0.052) < 0.014;
      const stamp = u > 0.17 && u < 0.32 && v > 0.69 && v < 0.76;
      const stripe = stamp && Math.floor((u - 0.17) * 80) % 4 < 2;

      let color = [132 + plank * 3, 96 + plank * 2, 63 + plank * 2];
      let shade = 1 + grain * 0.035;
      if (frame || brace) {
        color = [106, 76, 51];
        if (margin > 0.083 && frame) shade *= 0.76;
      } else if (joint) {
        shade *= 0.55;
      }
      if (stamp) color = stripe ? [76, 64, 51] : [195, 175, 140];
      if (nail) color = [56, 53, 49];

      const i = 4 * (y * size + x);
      pixels[i] = Math.round(color[0] * shade);
      pixels[i + 1] = Math.round(color[1] * shade);
      pixels[i + 2] = Math.round(color[2] * shade);
      pixels[i + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createDrapedGeometry(size, fabric, phase) {
  const geometry = new THREE.BoxGeometry(...size, 36, 28, 36);
  const { position, normal, uv } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color(fabric);

  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const nx = normal.getX(i);
    const ny = normal.getY(i);
    const nz = normal.getZ(i);
    let shade = 1;

    if (ny >= 0) {
      const top = ny > 0;
      const fold = 0.5 + 0.5 * Math.cos(
        2 * Math.PI * (u * (top ? 3 : 5) + 0.24 * Math.sin(v * 5 + phase)),
      );
      // Die Falten liegen innerhalb der gemeinsamen Silhouette.
      const edge = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const inset = edge * (0.004 + (top ? 0.013 : 0.034) * fold ** 2);
      position.setXYZ(i,
        position.getX(i) - nx * inset,
        position.getY(i) - ny * inset,
        position.getZ(i) - nz * inset,
      );
      shade = 1.08 - edge * fold * 0.20;
      if (!top && v < 0.14) {
        shade *= 0.75 + 0.23 * Math.exp(-((v - 0.085) ** 2) / 0.0005);
      }
    }

    colors[3 * i] = color.r * shade;
    colors[3 * i + 1] = color.g * shade;
    colors[3 * i + 2] = color.b * shade;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createLichtspielPropStack(variant = 'a') {
  const draped = variant === 'b';
  const group = new THREE.Group();
  group.name = 'Lichtspiel – Requisitenstapel';

  const material = new THREE.MeshStandardMaterial(draped
    ? { vertexColors: true, roughness: 0.99 }
    : { map: createCrateTexture(), roughness: 0.88 });

  // Beide Varianten liefern dieselben lokalen Kollisionsboxen für die Deckung.
  group.userData.colliderBoxes = STACK.map(({ center, size }) => ({
    center: [...center],
    size: [...size],
  }));

  for (const [index, { center, size, cloth }] of STACK.entries()) {
    const geometry = draped
      ? createDrapedGeometry(size, cloth, index * 1.4)
      : new THREE.BoxGeometry(...size);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${draped ? 'Verhülltes Möbel' : 'Transportkiste'} ${index + 1}`;
    mesh.position.set(...center);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}
