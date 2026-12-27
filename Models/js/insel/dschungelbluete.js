import * as THREE from 'three';

const TAU = Math.PI * 2;

// Dschungelblüte: farbiger Blütenbusch als sparsamer Akzent (10 %-Anteil der
// 60/30/10-Farbregel). Stängel, Blattfächer, Blütenkugel mit Stempelpunkt.
const FARBEN = {
  a: { blueten: 0xe4572e, stempel: 0xffd449 }, // Koralle
  b: { blueten: 0xd6336c, stempel: 0xffe08a }, // Fuchsia
  c: { blueten: 0xff8c42, stempel: 0xfff0b3 }, // Mango
};

let mats;

function zufall(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function getMats() {
  if (mats) return mats;
  mats = {
    staengel: new THREE.MeshStandardMaterial({ color: 0x4a6b33, roughness: 0.85 }),
    blatt: new THREE.MeshStandardMaterial({
      color: 0x3f7034, roughness: 0.8, side: THREE.DoubleSide,
    }),
  };
  for (const [key, farbe] of Object.entries(FARBEN)) {
    mats['bluete' + key] = new THREE.MeshStandardMaterial({
      color: farbe.blueten, roughness: 0.62,
    });
    mats['stempel' + key] = new THREE.MeshStandardMaterial({
      color: farbe.stempel, roughness: 0.55, emissive: new THREE.Color(farbe.stempel), emissiveIntensity: 0.14,
    });
  }
  return mats;
}

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createDschungelbluete(variant = 'a') {
  const key = ['b', 'c'].includes(variant) ? variant : 'a';
  const mat = getMats();
  const rand = zufall(key === 'a' ? 6101 : key === 'b' ? 6689 : 7253);

  const gruppe = new THREE.Group();
  gruppe.name = `Dschungelbluete_${key}`;

  // --- Zwei bis drei Stängel mit Blattfächern und je einer Blüte -------------
  const stängelZahl = 2 + Math.floor(rand() * 2);
  const halmGeo = new THREE.CylinderGeometry(0.016, 0.028, 1, 6);
  const blattGeo = new THREE.SphereGeometry(1, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const knospenGeo = new THREE.SphereGeometry(1, 9, 7);

  for (let i = 0; i < stängelZahl; i++) {
    const winkel = i * (Math.PI * 2 / stängelZahl) + (rand() - 0.5) * 0.6;
    const abstand = 0.06 + rand() * 0.1;
    const x = Math.cos(winkel) * abstand;
    const z = Math.sin(winkel) * abstand;
    const hoehe = 0.42 + rand() * 0.3;
    const neigung = 0.1 + rand() * 0.22;

    const halm = mesh(`Staengel_${i + 1}`, halmGeo, mat.staengel);
    halm.scale.y = hoehe;
    halm.position.set(x + Math.cos(winkel) * hoehe * neigung * 0.5, hoehe / 2, z + Math.sin(winkel) * hoehe * neigung * 0.5);
    halm.rotation.set(Math.sin(winkel) * neigung, 0, -Math.cos(winkel) * neigung);
    gruppe.add(halm);

    // Blattfächer am Stängelfuß (3–4 Blätter als Halbkugelschalen).
    const blaetter = 3 + Math.floor(rand() * 2);
    for (let b = 0; b < blaetter; b++) {
      const bWinkel = b * TAU / blaetter + (rand() - 0.5) * 0.5;
      const blatt = mesh(`Laubblatt_${i + 1}_${b + 1}`, blattGeo, mat.blatt);
      const bGroesse = 0.09 + rand() * 0.05;
      blatt.position.set(
        x + Math.cos(bWinkel) * 0.055,
        0.1 + rand() * 0.12,
        z + Math.sin(bWinkel) * 0.055,
      );
      blatt.scale.set(bGroesse, bGroesse * 0.55, bGroesse);
      blatt.rotation.set(Math.PI * 0.1, bWinkel, Math.sin(bWinkel) * 0.3);
      gruppe.add(blatt);
    }

    // Blüte: Kugel aus Blütenblatt-Schuppen + Stempelkugel.
    const kopfX = x + Math.cos(winkel) * hoehe * neigung;
    const kopfZ = z + Math.sin(winkel) * hoehe * neigung;
    const bluetenGruppe = new THREE.Group();
    bluetenGruppe.name = `Bluete_${i + 1}`;
    bluetenGruppe.position.set(kopfX, hoehe, kopfZ);

    const schuppen = 7;
    const schuppenGeo = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.55);
    for (let s = 0; s < schuppen; s++) {
      const sWinkel = s * TAU / schuppen;
      const schuppe = mesh(`Bluetenblatt_${i + 1}_${s + 1}`, schuppenGeo, mat['bluete' + key]);
      const sGroesse = 0.052 + rand() * 0.014;
      schuppe.position.set(Math.cos(sWinkel) * 0.028, 0, Math.sin(sWinkel) * 0.028);
      schuppe.scale.set(sGroesse, sGroesse * 0.85, sGroesse * 1.35);
      schuppe.rotation.set(-0.5, 0, -sWinkel);
      bluetenGruppe.add(schuppe);
    }

    const stempel = mesh(`Stempel_${i + 1}`, knospenGeo, mat['stempel' + key]);
    stempel.scale.setScalar(0.026);
    stempel.position.y = 0.018;
    bluetenGruppe.add(stempel);
    bluetenGruppe.rotation.y = winkel;
    gruppe.add(bluetenGruppe);
  }

  return gruppe;
}
