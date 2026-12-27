// scherbenhof-wall-lantern.js
import * as THREE from 'three';

export function createScherbenhofWallLantern(variant = 'a') {
  const lantern = new THREE.Group();
  lantern.name = 'Scherbenhof Wandlaterne';

  // 0,65 × 0,90 × 0,45 m. Rückseite bei z = 0, Unterkante bei y = 0.
  // Bei der Platzierung zeigt +Z zum Umgang; die Laterne sitzt über der Laufzone.
  const terracotta = variant === 'b';
  const ceramic = new THREE.MeshStandardMaterial({
    color: terracotta ? 0xb56548 : 0x82977a,
    roughness: terracotta ? 0.94 : 0.48,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: terracotta ? 0x92503b : 0x60775a,
    roughness: terracotta ? 0.96 : 0.54,
  });
  const opalGlass = new THREE.MeshStandardMaterial({
    color: 0xffe3aa,
    emissive: 0xffb450,
    emissiveIntensity: 0.65,
    roughness: 0.72,
  });

  function add(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    lantern.add(mesh);
  }

  function box(width, height, depth, material, x, y, z) {
    add(new THREE.BoxGeometry(width, height, depth), material, x, y, z);
  }

  function taperedSection(width, height, depth, topScale, bottomScale, y) {
    const geometry = new THREE.CylinderGeometry(
      Math.SQRT1_2 * topScale,
      Math.SQRT1_2 * bottomScale,
      height,
      4,
    );
    geometry.rotateY(Math.PI / 4);
    geometry.scale(width, 1, depth);
    add(geometry, ceramic, 0, y, 0.24);
  }

  box(0.34, 0.80, 0.06, trim, 0, 0.45, 0.03); // Wandplatte
  taperedSection(0.52, 0.155, 0.34, 1, 0.56, 0.0775);
  box(0.56, 0.065, 0.38, ceramic, 0, 0.1875, 0.24);

  // Warm leuchtendes Opalglas, eingefasst von vier Keramikstreben.
  box(0.46, 0.48, 0.29, opalGlass, 0, 0.46, 0.245);
  const post = new THREE.BoxGeometry(0.045, 0.48, 0.045);
  for (const x of [-0.23, 0.23]) {
    for (const z of [0.10, 0.39]) {
      add(post, trim, x, 0.46, z);
    }
  }

  box(0.65, 0.05, 0.42, trim, 0, 0.725, 0.24);
  taperedSection(0.65, 0.15, 0.42, 0.52, 1, 0.825);

  return lantern;
}
