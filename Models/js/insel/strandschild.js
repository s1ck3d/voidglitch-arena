import * as THREE from 'three';

// Strandschild: Holzschild auf Pfahl mit eingeritztem Richtungspfeil, an den
// Pfadkreuzen. Variante a = Pfeil links, b = Pfeil rechts. Kollisionsfrei
// (Pfahl ist dünn; Level setzt optional einen schmalen Solid).
const TAU = Math.PI * 2;
let mats;

function zufall(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function textur(w, h, pixel) {
  const daten = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const [r, g, b] = pixel((x + 0.5) / w, (y + 0.5) / h);
      daten[i] = THREE.MathUtils.clamp(r, 0, 255);
      daten[i + 1] = THREE.MathUtils.clamp(g, 0, 255);
      daten[i + 2] = THREE.MathUtils.clamp(b, 0, 255);
      daten[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(daten, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function getMats() {
  if (mats) return mats;
  const noise = zufall(12143);
  const brett = textur(128, 64, (u, v) => {
    const maserung = 8 * Math.sin(TAU * v * 6 + 2.2 * Math.sin(TAU * u * 2));
    const wetter = 12 * (noise() - 0.5);
    const randKante = u < 0.04 || u > 0.96 || v < 0.08 || v > 0.92 ? -18 : 0;
    const ton = maserung + wetter + randKante;
    return [142 + ton, 118 + ton, 86 + ton];
  });
  mats = {
    holz: new THREE.MeshStandardMaterial({ map: brett, roughness: 0.9 }),
    pfahl: new THREE.MeshStandardMaterial({ color: 0x6e5c44, roughness: 0.93 }),
    schnitz: new THREE.MeshStandardMaterial({ color: 0x3f3125, roughness: 0.88 }),
  };
  return mats;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createStrandschild(variant = 'a') {
  const key = variant === 'b' ? 'b' : 'a';
  const mat = getMats();
  const rand = zufall(key === 'a' ? 12881 : 13241);

  const gruppe = new THREE.Group();
  gruppe.name = `Strandschild_${key}`;

  // --- Pfahl mit Spitze -------------------------------------------------------
  const pfahl = mesh('Schildpfahl', new THREE.CylinderGeometry(0.045, 0.06, 1.35, 7), mat.pfahl);
  pfahl.position.y = 0.675;
  gruppe.add(pfahl);
  const spitze = mesh('Pfahlspitze', new THREE.ConeGeometry(0.062, 0.14, 7), mat.pfahl);
  spitze.position.y = 1.41;
  gruppe.add(spitze);

  // --- Brett, leicht geneigt, Richtung hängt an der Variante ------------------
  const brett = mesh('Schildbrett', new THREE.BoxGeometry(0.72, 0.26, 0.035), mat.holz);
  brett.position.set(key === 'a' ? -0.3 : 0.3, 1.18, 0);
  brett.rotation.z = (rand() - 0.5) * 0.08;
  brett.rotation.x = -0.06;
  gruppe.add(brett);

  // --- Eingeritzter Pfeil (dünne Boxen, dunkel) ------------------------------
  const richtung = key === 'a' ? -1 : 1;
  const pfeilSchaft = mesh('Pfeilschaft', new THREE.BoxGeometry(0.34, 0.03, 0.012), mat.schnitz);
  pfeilSchaft.position.set(
    brett.position.x - richtung * 0.06,
    brett.position.y + 0.02,
    0.026,
  );
  gruppe.add(pfeilSchaft);
  const pfeilSpitzeL = mesh('Pfeilspitze_L', new THREE.BoxGeometry(0.09, 0.03, 0.012), mat.schnitz);
  pfeilSpitzeL.position.set(brett.position.x - richtung * 0.26, brett.position.y + 0.045, 0.026);
  pfeilSpitzeL.rotation.z = 0.55;
  gruppe.add(pfeilSpitzeL);
  const pfeilSpitzeR = mesh('Pfeilspitze_R', new THREE.BoxGeometry(0.09, 0.03, 0.012), mat.schnitz);
  pfeilSpitzeR.position.set(brett.position.x - richtung * 0.26, brett.position.y - 0.005, 0.026);
  pfeilSpitzeR.rotation.z = -0.55;
  gruppe.add(pfeilSpitzeR);

  // Seilschlinge am Pfahl unter dem Brett (Detail).
  const schlinge = mesh('Seilschlinge', new THREE.TorusGeometry(0.055, 0.011, 5, 12), mat.schnitz);
  schlinge.position.y = 0.96;
  schlinge.rotation.x = Math.PI / 2;
  gruppe.add(schlinge);

  void rand;
  return gruppe;
}
