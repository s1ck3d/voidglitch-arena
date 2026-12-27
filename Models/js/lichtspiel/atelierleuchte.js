// lichtspiel-studio-lamp.js
import * as THREE from 'three';

export function createLichtspielStudioLamp(variant = 'a') {
  const lamp = new THREE.Group();
  lamp.name = 'Lichtspiel · Atelierleuchte';
  lamp.userData.collidable = false;

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x302d2c,
    metalness: 0.55,
    roughness: 0.52,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1d1b1a,
    metalness: 0.48,
    roughness: 0.6,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0x7f6651,
    metalness: 0.63,
    roughness: 0.46,
  });
  const ivory = new THREE.MeshStandardMaterial({
    color: 0xffedd1,
    emissive: 0xffca87,
    emissiveIntensity: 0.42,
    roughness: 0.38,
  });

  function add(name, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    lamp.add(mesh);
    return mesh;
  }

  // Each profile specifies height, half-width, half-depth, and corner cut.
  function loft(profiles) {
    const rings = profiles.map(([y, w, d, c]) => [
      [-w + c, y, -d], [w - c, y, -d],
      [w, y, -d + c], [w, y, d - c],
      [w - c, y, d], [-w + c, y, d],
      [-w, y, d - c], [-w, y, -d + c],
    ]);
    const positions = [];
    const triangle = (a, b, c) => positions.push(...a, ...b, ...c);
    const bottom = rings[0];
    const top = rings[rings.length - 1];
    const bottomCenter = [0, bottom[0][1], 0];
    const topCenter = [0, top[0][1], 0];

    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      triangle(bottomCenter, bottom[i], bottom[j]);
      triangle(topCenter, top[j], top[i]);
      for (let k = 1; k < rings.length; k++) {
        const lower = rings[k - 1];
        const upper = rings[k];
        triangle(lower[i], upper[i], upper[j]);
        triangle(lower[i], upper[j], lower[j]);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  // The origin sits at the center of the underside. Envelope: 1.6 × 0.65 × 0.8 m.
  add('Elfenbein-Diffusor', loft([
    [0, 0.721, 0.321, 0.064],
    [0.032, 0.747, 0.347, 0.075],
  ]), ivory);
  add('Bördelrand', loft([
    [0.018, 0.776, 0.376, 0.084],
    [0.041, 0.800, 0.400, 0.096],
    [0.068, 0.800, 0.400, 0.096],
    [0.085, 0.783, 0.383, 0.092],
  ]), darkMetal);
  add('Schirm', loft([
    [0.085, 0.783, 0.383, 0.092],
    [0.370, 0.650, 0.250, 0.070],
    [0.405, 0.590, 0.215, 0.062],
  ]), graphite);

  if (variant !== 'b') {
    function ribProfile(y, relief) {
      const t = (y - 0.085) / (0.370 - 0.085);
      return [
        y,
        THREE.MathUtils.lerp(0.783, 0.650, t) + relief,
        THREE.MathUtils.lerp(0.383, 0.250, t) + relief,
        THREE.MathUtils.lerp(0.092, 0.070, t),
      ];
    }

    for (const y of [0.133, 0.197, 0.261, 0.325]) {
      add('Schirmrippe', loft([
        ribProfile(y - 0.012, -0.002),
        ribProfile(y - 0.005, 0.014),
        ribProfile(y + 0.005, 0.014),
        ribProfile(y + 0.012, -0.002),
      ]), graphite);
    }
  }

  add('Deckenplatte', new THREE.BoxGeometry(0.76, 0.05, 0.23), darkMetal, 0, 0.625, 0);
  const rod = new THREE.CylinderGeometry(0.018, 0.018, 0.20, 12);
  const socket = new THREE.CylinderGeometry(0.049, 0.061, 0.04, 16);
  for (const x of [-0.27, 0.27]) {
    add('Aufhängestange', rod, darkMetal, x, 0.514, 0);
    add('Aufhängungsfassung', socket, bronze, x, 0.418, 0);
  }

  return lamp;
}
