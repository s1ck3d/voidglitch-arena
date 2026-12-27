// wolkenarchiv-windrose.js
// Set-Dressing/Wegweiser: Windrose als flaches Boden-Intarsien-Medaillon
// (Ø 1,9 m, 2 cm hoch, begehbar, keine Kollision). Variante a: 8-Spitzen-
// Kompassrose mit Iris- und Fliederstrahlen; Variante b: Messingrose mit
// Prismensymbol im Zentrum.
import * as THREE from 'three';

function makeRoseTexture(kind) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  const porcelain = [242, 238, 249];
  const lilac = [190, 172, 226];
  const iris = [70, 50, 120];
  const deep = [48, 33, 86];
  const brass = [212, 172, 100];
  const PI = Math.PI;

  function angDist(a, b) {
    let d = Math.abs(a - b) % (2 * PI);
    return d > PI ? 2 * PI - d : d;
  }

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5) / N - 0.5;
      const dy = (y + 0.5) / N - 0.5;
      const rr = Math.hypot(dx, dy) * 2;        // 0 Mitte … 1 Rand
      const th = Math.atan2(dy, dx);
      let c = porcelain;
      if (rr > 0.955) c = iris;
      else if (rr > 0.90) c = brass;
      else if (rr > 0.855) c = lilac;
      else {
        // Teilkreis-Kerben.
        for (let k = 0; k < 24; k++) {
          const a = k * PI / 12;
          if (angDist(th, a) < 0.035 && rr > (k % 6 === 0 ? 0.70 : 0.78) && rr < 0.84) { c = iris; break; }
        }
        // Kompassrose: acht Spitzen, abwechselnd Iris (Haupt) und Flieder (diagonal).
        if (c === porcelain) {
          for (let i = 0; i < 8; i++) {
            const a = i * PI / 4 + (kind === 'b' ? PI / 8 : 0);
            const d = angDist(th, a);
            const half = PI / 8;
            if (d < half) {
              const reach = (i % 2 === 0 ? 0.82 : 0.60) * (1 - d / half);
              if (rr < reach) {
                const side = Math.sin(th - a - (kind === 'b' ? PI / 8 : 0)) > 0;
                if (i % 2 === 0) c = side ? iris : (kind === 'b' ? brass : lilac);
                else c = side ? lilac : deep;
                break;
              }
            }
          }
        }
        if (rr < (kind === 'b' ? 0.20 : 0.17)) c = brass;
        if (rr < 0.12) c = iris;
        if (kind === 'b' && rr < 0.12) {
          // Prismen-Glyphe im Zentrum.
          const tri = Math.abs(dx) * 1.9 + (dy + 0.05);
          if (dy > -0.05 && dy < 0.07 && Math.abs(dx) < (0.07 - dy) * 0.95 && tri > 0.02) c = porcelain;
        } else if (kind === 'a' && rr < 0.12) {
          if (Math.abs(dx) < 0.022 || Math.abs(dy) < 0.022) c = brass;
        }
      }
      const i = (y * N + x) * 4;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.name = 'Windrose_Medaillon_' + kind;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createWindRose(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Windrose_${kind}`;

  const side = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.36, metalness: 0.6 });
  side.name = 'Windrose_Rand';
  const top = new THREE.MeshStandardMaterial({ map: makeRoseTexture(kind), roughness: 0.34, metalness: 0.12 });
  top.name = 'Windrose_Feld';
  const bottom = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.7 });
  bottom.name = 'Windrose_Sockel';

  // Flaches achteckiges Medaillon, Oberfläche bei y = 0,022.
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.022, 8), [side, top, bottom]);
  disc.name = 'Medaillon';
  disc.position.y = 0.011;
  disc.rotation.y = Math.PI / 8;
  disc.castShadow = false;
  disc.receiveShadow = true;
  g.add(disc);

  // Vier Messing-Nadeln an den Hauptachsen als kleine Reliefakzente.
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.3, metalness: 0.7 });
  pinMat.name = 'Windrose_Nadel';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 4), pinMat);
    pin.name = 'Nadel_' + i;
    pin.position.set(Math.cos(a) * 0.62, 0.026, Math.sin(a) * 0.62);
    pin.rotation.y = -a;
    pin.rotation.z = -Math.PI / 2;
    pin.scale.set(0.5, 1, 1);
    pin.castShadow = false;
    pin.receiveShadow = false;
    g.add(pin);
  }

  return g;
}
