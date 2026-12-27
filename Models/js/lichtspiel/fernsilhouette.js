// lichtspiel-fernsilhouette.js
// Set-Dressing (Ferne): dunkle Silhouetten des Filmgeländes, die außerhalb
// der Mauer im Dunst stehen (MeshBasicMaterial mit Nebel, ohne Schatten,
// kollisionsfrei, Ursprung mittig auf dem Boden).
// Variante a: riesige Tonhallen-Studiohalle mit gestuftem Dach, beleuchteten
// Fensterreihen, Anbau und Wasserturm.
// Variante b: Giebelzeile mit Schornstein und Reklametafel auf dem Dach.
import * as THREE from 'three';

const CACHE = {};
function mat(key, color) {
  if (!CACHE[key]) {
    const m = new THREE.MeshBasicMaterial({ color: color, fog: true });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function gable(w, h, d) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  return geo;
}

export function createLichtspielFarSilhouette(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Fernsilhouette_${kind}`;
  g.userData.collidable = false;

  const dark = mat('Fernsilhouette_Dunkel', 0x231e2c);
  const mid = mat('Fernsilhouette_Mittel', 0x2d2637);
  const deep = mat('Fernsilhouette_Tiefe', 0x1a1624);
  const amber = mat('Fernsilhouette_Fenster_warm', 0x9a6238);
  const amberDim = mat('Fernsilhouette_Fenster_gedimmt', 0x6a4632);
  const unlit = mat('Fernsilhouette_Fenster_dunkel', 0x181524);

  if (kind === 'a') {
    // Tonhalle
    add(g, 'Haupthalle', new THREE.BoxGeometry(36, 13, 16), mid, 0, 6.5, 0);
    add(g, 'Lichthof', new THREE.BoxGeometry(28, 4.6, 10), mid, 0, 15.3, 0);
    add(g, 'Dachstufe_1', new THREE.BoxGeometry(30.5, 1.5, 11.8), dark, 0, 18.35, 0);
    add(g, 'Dachstufe_2', new THREE.BoxGeometry(22, 1.4, 9), dark, 0, 19.7, 0);
    add(g, 'Dachstufe_3', new THREE.BoxGeometry(12, 1.3, 6.2), dark, 0, 20.9, 0);
    add(g, 'Sockel', new THREE.BoxGeometry(40, 1.2, 18), deep, 0, 0.6, 0);
    for (let i = 0; i < 7; i++) {
      const x = -15 + i * 5;
      add(g, 'Pfeiler_' + i, new THREE.BoxGeometry(1.1, 13, 0.9), dark, x, 6.5, 8.25);
    }
    add(g, 'Traufe', new THREE.BoxGeometry(37, 0.9, 0.8), dark, 0, 13.2, 8.2);
    // Fensterreihen vorn
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 6; i++) {
        const x = -12.5 + i * 5;
        const pick = (i * 7 + r * 3) % 5;
        const m = pick === 0 ? amber : pick === 1 || pick === 2 ? amberDim : unlit;
        add(g, `Fenster_${r}_${i}`, new THREE.BoxGeometry(2.4, r === 0 ? 3.2 : 2.4, 0.14), m, x, r === 0 ? 5.4 : 10.4, 8.04);
      }
    }
    for (let i = 0; i < 5; i++) {
      const m = i % 2 ? amberDim : unlit;
      add(g, 'Lichthoffenster_' + i, new THREE.BoxGeometry(2.2, 2.4, 0.14), m, -11 + i * 5.5, 15.2, 5.04);
    }
    // Lichttafel über dem Eingang
    add(g, 'Lichttrafel', new THREE.BoxGeometry(13, 2.6, 0.7), dark, 0, 15.1, 5.6);
    add(g, 'Lichttrafel_Schrift', new THREE.BoxGeometry(9.5, 0.7, 0.12), amberDim, 0, 15.1, 5.99);
    // Anbau
    add(g, 'Anbau', new THREE.BoxGeometry(11, 8.4, 13), dark, -23, 4.2, -1.5);
    add(g, 'Anbau_Dach', new THREE.BoxGeometry(12, 0.9, 14), deep, -23, 8.85, -1.5);
    add(g, 'Anbau_Fenster_1', new THREE.BoxGeometry(1.8, 2.4, 0.12), amberDim, -20.5, 3.4, 5.04);
    add(g, 'Anbau_Fenster_2', new THREE.BoxGeometry(1.8, 2.4, 0.12), unlit, -25.5, 3.4, 5.04);
    // Wasserturm
    const tx = 24;
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        add(g, 'Turmbein_' + sx + '_' + sz, new THREE.BoxGeometry(0.55, 9.5, 0.55), deep, tx + sx, 5.3, sz);
      }
    }
    add(g, 'Turmplattform', new THREE.BoxGeometry(5.2, 0.5, 5.2), dark, tx, 10.15, 0);
    add(g, 'Turmbehaelter', new THREE.CylinderGeometry(3.7, 3.7, 5.2, 14), mid, tx, 13.0, 0);
    add(g, 'Turmhaube', new THREE.CylinderGeometry(0.25, 4.1, 2.4, 14), dark, tx, 16.8, 0);
    add(g, 'Turmspitze', new THREE.BoxGeometry(0.18, 1.8, 0.18), deep, tx, 18.7, 0);
    add(g, 'Turmband', new THREE.CylinderGeometry(3.78, 3.78, 0.3, 14), deep, tx, 13.6, 0);
  } else {
    // Giebelzeile
    const houses = [
      { x: -19, w: 10, h: 11.5, rh: 5.6, d: 10, c: mid },
      { x: -8, w: 11.5, h: 14, rh: 6.2, d: 10.5, c: dark },
      { x: 5, w: 8.5, h: 10, rh: 5.2, d: 9.5, c: mid },
      { x: 15.5, w: 10.5, h: 12.5, rh: 6, d: 10, c: dark },
    ];
    houses.forEach((hs, hi) => {
      add(g, 'Haus_' + hi, new THREE.BoxGeometry(hs.w, hs.h, hs.d), hs.c, hs.x, hs.h / 2, 0);
      add(g, 'Giebel_' + hi, gable(hs.w + 0.7, hs.rh, hs.d + 0.5), deep, hs.x, hs.h, 0);
      const rows = [hs.h * 0.38, hs.h * 0.72];
      const cols = hs.w > 9.5 ? 3 : 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < cols; c++) {
          const x = hs.x + (c - (cols - 1) / 2) * (hs.w / (cols + 0.6));
          const pick = (hi * 5 + r * 3 + c * 2) % 4;
          const m = pick === 0 ? amber : pick === 1 ? amberDim : unlit;
          add(g, `Fenster_${hi}_${r}_${c}`, new THREE.BoxGeometry(1.25, 1.9, 0.14), m, x, rows[r], hs.d / 2 + 0.04);
        }
      }
      // Dachgaube
      add(g, 'Gaube_' + hi, new THREE.BoxGeometry(1.6, 1.5, 1.2), deep, hs.x + hs.w * 0.18, hs.h + hs.rh * 0.42, hs.d / 2 - 1.2);
      add(g, 'Gaubenfenster_' + hi, new THREE.BoxGeometry(0.8, 0.9, 0.1), hi % 2 ? amberDim : unlit, hs.x + hs.w * 0.18, hs.h + hs.rh * 0.42, hs.d / 2 - 0.58);
      add(g, 'Schornstein_' + hi, new THREE.BoxGeometry(0.9, 2.8, 0.9), deep, hs.x - hs.w * 0.24, hs.h + hs.rh * 0.78, -1);
    });
    // Großer Fabrikschornstein
    add(g, 'Schornstein_Schaft', new THREE.CylinderGeometry(1.1, 1.7, 22, 12), deep, -2, 11, -5);
    add(g, 'Schornstein_Kranz', new THREE.CylinderGeometry(1.45, 1.35, 1.1, 12), dark, -2, 22.1, -5);
    // Reklametafel auf dem Dach von Haus 0
    add(g, 'Reklame_Geruest_a', new THREE.BoxGeometry(0.35, 5.2, 0.35), deep, -22.5, 15.2, 3.2);
    add(g, 'Reklame_Geruest_b', new THREE.BoxGeometry(0.35, 5.2, 0.35), deep, -15.5, 15.2, 3.2);
    add(g, 'Reklame_Tafel', new THREE.BoxGeometry(9.6, 3.9, 0.4), dark, -19, 17.4, 3.2);
    add(g, 'Reklame_Rahmen', new THREE.BoxGeometry(10.1, 0.35, 0.5), deep, -19, 19.45, 3.2);
    add(g, 'Reklame_Schrift_1', new THREE.BoxGeometry(7, 0.75, 0.14), amberDim, -19, 18.3, 3.47);
    add(g, 'Reklame_Schrift_2', new THREE.BoxGeometry(5.2, 0.6, 0.14), amber, -19.4, 16.95, 3.47);
  }

  return g;
}
