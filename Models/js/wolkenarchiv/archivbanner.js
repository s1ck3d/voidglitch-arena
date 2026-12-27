// wolkenarchiv-archivbanner.js
// Set-Dressing: Archivbanner an schlanker Iriskrone (4,9 m), über die
// Laufwege ragend als dunkler Vordergrund-Rahmen. Variante a: irisviolettes
// Tuch mit Wolkenemblem, Variante b: fliedernes Tuch mit Prismenemblem.
// Das Tuch (ShapeGeometry mit Schwalbenschwanz) hängt an einer Messingstange
// und schwingt über userData.update(t) minimal – nur ungebacken wirksam.
import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeBannerTexture(kind) {
  const W = 64, H = 192;
  const data = new Uint8Array(W * H * 4);
  const rand = rng(kind === 'a' ? 9137 : 4421);
  const deep = [58, 40, 99];      // Irisviolett
  const mid = [108, 82, 160];     // Iris hell
  const pale = [224, 207, 243];   // Fliederlicht
  const lilac = [185, 166, 221];  // Flieder
  const brass = [205, 164, 92];
  const ink = kind === 'a' ? pale : deep;
  const ground = kind === 'a' ? deep : lilac;
  const ground2 = kind === 'a' ? [48, 32, 86] : [166, 146, 206];

  function emblem(u, v) {
    if (kind === 'a') {
      // Wolke aus drei Kreisen über einem Balken.
      const d1 = Math.hypot(u - 0.40, v - 0.585) - 0.085;
      const d2 = Math.hypot(u - 0.54, v - 0.63) - 0.105;
      const d3 = Math.hypot(u - 0.66, v - 0.58) - 0.078;
      const bar = Math.max(Math.abs(u - 0.52) - 0.25, Math.abs(v - 0.535) - 0.035);
      return Math.min(d1, d2, d3, bar) < 0;
    }
    // Prisma: Dreieck mit Mittelgrat und Lichtstrahl.
    if (Math.abs(v - 0.47) < 0.012 && u > 0.5 && u < 0.74) return true;
    if (Math.abs(v - 0.60) < 0.012 && u > 0.5 && u < 0.68) return true;
    const half = (0.74 - v) * 0.72;           // halbe Breite wächst nach unten
    if (v < 0.44 || v > 0.76) return false;
    const dx = Math.abs(u - 0.5);
    if (dx > half) {
      return v < 0.62 && dx < half + 0.02 && dx > half - 0.012; // Rand
    }
    return dx < 0.014;                         // Mittelgrat
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const v = (y + 0.5) / H;
      let c = ground;
      // Webstreifen
      if ((x + Math.floor(v * 14)) % 9 === 0) c = ground2;
      // Rand einfassung
      const edge = Math.min(u, 1 - u);
      if (v > 0.08 && v < 0.97) {
        if (edge < 0.045) c = ink;
        else if (edge < 0.075) c = mid;
      }
      // Stangenköcher oben (Messing) und Saum
      if (v > 0.945) c = brass;
      else if (v > 0.915) c = mid;
      // Zierbänder
      if (v > 0.24 && v < 0.262) c = ink;
      if (v > 0.275 && v < 0.288) c = mid;
      if (v > 0.862 && v < 0.876) c = ink;
      // Emblemfeld
      const ex = Math.abs(u - 0.5), ey = v - 0.565;
      if (ex < 0.27 && Math.abs(ey) < 0.235) {
        if (ex > 0.245 || Math.abs(ey) > 0.212) c = mid;
        else c = ground2;
        if (emblem(u, v)) c = ink;
      }
      // Fransen unten
      if (v < 0.075) c = (Math.floor(u * 12) % 2 === 0) ? brass : (kind === 'a' ? deep : mid);
      // feine Webkörnung
      const n = (rand() - 0.5) * 10;
      const i = (y * W + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(c[0] + n)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(c[1] + n)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(c[2] + n)));
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.name = 'Archivbanner_Tuch_' + kind;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Tuch als Fläche mit Schwalbenschwanz-Zuschnitt; UVs auf 0…1 normiert.
function clothGeometry(width, height, notch) {
  const w = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w, height);
  shape.lineTo(w, height);
  shape.lineTo(w, 0);
  shape.lineTo(0, notch);
  shape.lineTo(-w, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + w) / width;
    uv[i * 2 + 1] = pos.getY(i) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

export function createArchiveBanner(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Wolkenarchiv_Archivbanner_${kind}`;

  const iris = new THREE.MeshStandardMaterial({ color: 0x3a2863, roughness: 0.55, metalness: 0.3 });
  iris.name = 'Archivbanner_Iris';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4f0f8, roughness: 0.38 });
  porcelain.name = 'Archivbanner_Porzellan';
  const brass = new THREE.MeshStandardMaterial({ color: 0xdfb264, roughness: 0.34, metalness: 0.62 });
  brass.name = 'Archivbanner_Messing';
  const clothMat = new THREE.MeshStandardMaterial({
    map: makeBannerTexture(kind), roughness: 0.82, side: THREE.DoubleSide,
  });
  clothMat.name = 'Archivbanner_Tuch';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (parent || g).add(mesh);
    return mesh;
  }

  const H = 4.95;
  // Porzellanfuß mit Irisfassung.
  add('Fuss', new THREE.CylinderGeometry(0.24, 0.31, 0.26, 8), porcelain, 0, 0.13, 0);
  add('Fusskappe', new THREE.CylinderGeometry(0.27, 0.27, 0.06, 8), iris, 0, 0.30, 0);
  add('Fussring', new THREE.CylinderGeometry(0.13, 0.20, 0.16, 8), iris, 0, 0.40, 0);
  // Stange.
  add('Stange', new THREE.CylinderGeometry(0.045, 0.06, H - 0.48, 10), iris, 0, 0.48 + (H - 0.48) / 2, 0);
  add('Zwinge_unten', new THREE.CylinderGeometry(0.085, 0.085, 0.07, 10), brass, 0, 1.2, 0);
  add('Zwinge_oben', new THREE.CylinderGeometry(0.08, 0.08, 0.07, 10), brass, 0, H - 0.55, 0);
  add('Spitze_Kugel', new THREE.SphereGeometry(0.085, 10, 8), brass, 0, H - 0.06, 0);
  add('Spitze_Kegel', new THREE.ConeGeometry(0.055, 0.26, 8), porcelain, 0, H + 0.10, 0);
  add('Spitze_Halter', new THREE.BoxGeometry(0.03, 0.30, 0.03), brass, 0, H + 0.34, 0);
  add('Spitze_Prisma', new THREE.OctahedronGeometry(0.10), kind === 'a' ? porcelain : brass, 0, H + 0.36, 0).scale.set(0.8, 1.5, 0.8);

  // Querstange und Tuch (schwingt in update()).
  const rodY = H - 0.72;
  add('Querstange', new THREE.CylinderGeometry(0.032, 0.032, 1.2, 8), brass, 0, rodY, 0).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add('Querstange_Kugel_' + s, new THREE.SphereGeometry(0.055, 8, 6), brass, s * 0.60, rodY, 0);

  const cloth = new THREE.Group();
  cloth.name = 'Tuch';
  cloth.position.set(0, rodY - 0.02, 0);
  g.add(cloth);
  const panel = add('Tuchflaeche', clothGeometry(0.92, 2.55, 0.34), clothMat, 0, -2.55, 0.045, cloth);
  panel.castShadow = true;
  // Schmale Seitenbänder aus Porzellan als Beschwerung.
  for (const s of [-1, 1]) add('Tuchband_' + s, new THREE.BoxGeometry(0.035, 2.32, 0.03), porcelain, s * 0.455, -1.16, 0.045, cloth);

  g.userData.update = (t) => {
    cloth.rotation.x = -0.05 + 0.055 * Math.sin(t * 0.9 + (kind === 'a' ? 0 : 1.3));
    cloth.rotation.z = 0.025 * Math.sin(t * 0.6 + (kind === 'a' ? 0.8 : 0));
  };
  return g;
}
