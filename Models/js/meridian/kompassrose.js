import * as THREE from 'three';

// Kompassrose – bodenbündiger Fokuspunkt für Fernmaß. Rosette r 3.5 aus
// zwei Stein-Tönen mit acht Speichen und Messing-Mitte; liegt flach auf
// TERRASSE-/Feldniveau, Kollisionshöhe ~0.06. Variante a: vollständig mit
// Nordmatic; b: nur Radien und Mittelscheibe (schneller); c: mit
// Ringinschrift-Andeutung (dunkler Ring).
export function createKompassrose(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Kompassrose_' + key;

  const R = 3.5;

  const size = 256;
  function discTexture(name, ringText) {
    const px = new Uint8Array(size * size * 4);
    const stoneA = new THREE.Color(0x9a9484);
    const stoneB = new THREE.Color(0x6f6a5e);
    const dark = new THREE.Color(0x2c3640);
    const brassC = new THREE.Color(0xb08a3e);
    const cx = size / 2, cy = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - cx) / cx, dy = (y - cy) / cy;
        const r = Math.sqrt(dx * dx + dy * dy);
        const a = Math.atan2(dy, dx);
        let c;
        if (r > 0.97) c = dark.clone();
        else if (r > 0.86) c = stoneB.clone().lerp(dark, 0.3);
        else if (ringText && r > 0.7) c = stoneA.clone().lerp(stoneB, (r - 0.7) / 0.16 * 0.5);
        else {
          // Speichen: 8 Radien, abwechselnd hell/dunkel
          const spoke = Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 === 0;
          const base = spoke ? stoneA : stoneB;
          // Strahlen werden zum Rand hin dunkler
          c = base.clone().lerp(dark, Math.min(1, r * 0.55));
        }
        // Messing-Mitte
        if (r < 0.1) c = brassC.clone();
        else if (r < 0.14) c = dark.clone();
        const wear = Math.abs(Math.sin(a * 3 + r * 9)) * 0.12;
        c.lerp(dark, wear);
        c.convertLinearToSRGB();
        const i = (y * size + x) * 4;
        px[i] = Math.round(c.r * 255); px[i + 1] = Math.round(c.g * 255);
        px[i + 2] = Math.round(c.b * 255); px[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(px, size, size);
    tex.name = name + '_' + key;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  const faceMat = new THREE.MeshStandardMaterial({
    name: 'Rose_Flaeche', map: discTexture('Rose_Textur', key === 'c'),
    roughness: 0.9, metalness: 0,
  });
  const rimMat = new THREE.MeshStandardMaterial({ name: 'Rose_Rand', color: 0x5c564a, roughness: 0.85 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Rose_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.receiveShadow = true;
    o.castShadow = false;
    group.add(o);
    return o;
  }

  // Grundplatte: flache Scheibe 0.06 hoch
  const plate = mesh('Rosette', new THREE.CylinderGeometry(R, R, 0.06, 48), rimMat);
  plate.position.y = 0.03;
  // Bemalte Fläche leicht erhöht
  const face = mesh('Rosettenflaeche', new THREE.CylinderGeometry(R * 0.94, R * 0.94, 0.02, 48), faceMat);
  face.position.y = 0.07;

  if (key !== 'b') {
    // Erhabene Speichen als Messing-Kiele (außer Nord-Speiche bei a rot markiert)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const len = i % 2 === 0 ? R * 0.8 : R * 0.62;
      const spoke = mesh('Speiche', new THREE.BoxGeometry(0.09, 0.05, len), i === 0 ? brass : rimMat);
      spoke.position.set(Math.sin(a) * len / 2, 0.09, -Math.cos(a) * len / 2);
      spoke.rotation.y = a;
    }
  }

  if (key === 'a') {
    // Nordsterne-Markierung: roter Pfeil nach +Z (Nord im Level-Sinn)
    const north = mesh('Nordzeiger', new THREE.ConeGeometry(0.22, 0.9, 4),
      new THREE.MeshStandardMaterial({ name: 'Nord_Rot', color: 0x9e3b2c, roughness: 0.7 }));
    north.rotation.x = Math.PI / 2;
    north.rotation.z = Math.PI / 4;
    north.position.set(0, 0.12, R * 0.42);
    north.castShadow = true;
    // Mittelnabe
    const hub = mesh('Nabe', new THREE.SphereGeometry(0.16, 10, 8), brass);
    hub.position.y = 0.12;
    hub.castShadow = true;
  } else {
    const hub = mesh('Nabe', new THREE.CylinderGeometry(0.2, 0.24, 0.1, 12), brass);
    hub.position.y = 0.1;
    hub.castShadow = true;
  }

  if (key === 'c') {
    // Außenring mit Markstein-Andeutung: 16 kleine Blöcke
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const mark = mesh('Winkelmarke', new THREE.BoxGeometry(0.14, 0.08, 0.3), rimMat);
      mark.position.set(Math.sin(a) * (R - 0.2), 0.1, -Math.cos(a) * (R - 0.2));
      mark.rotation.y = a;
      mark.castShadow = true;
    }
  }

  group.updateMatrixWorld(true);
  return group;
}