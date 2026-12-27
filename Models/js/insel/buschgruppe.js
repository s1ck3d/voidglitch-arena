import * as THREE from 'three';

// Deckung eine Wert-Stufe dunkler als Boden/Wasser, damit Busch-Silhouetten
// vor dem Sand stehen (UNREAL_STYLE_GUIDE 1.2/1.6).
const BLAETTERGRUEN = 0x2c6140;

// Pro Krone: Mittelpunkt x, y, z und Halbachsen rx, ry, rz in Metern.
const KRONEN = {
  a: [
    [-0.69, 0.40,  0.09, 0.61, 0.40, 0.48],
    [ 0.59, 0.43,  0.16, 0.63, 0.43, 0.51],
    [ 0.04, 0.46, -0.40, 0.68, 0.45, 0.54],
    [-0.30, 0.76, -0.08, 0.64, 0.56, 0.56],
    [ 0.40, 0.72, -0.13, 0.59, 0.49, 0.50],
    [ 0.02, 0.36,  0.43, 0.58, 0.36, 0.48],
  ],
  b: [
    [-0.52, 0.20,  0.04, 0.48, 0.20, 0.34],
    [ 0.43, 0.20, -0.06, 0.50, 0.20, 0.36],
    [-0.09, 0.27, -0.10, 0.47, 0.27, 0.39],
    [ 0.12, 0.16,  0.22, 0.40, 0.16, 0.28],
  ],
};

function zufallMitSeed(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function graustufenTextur(grau, n, kacheln = false) {
  const rgba = new Uint8Array(n * n * 4);
  for (let i = 0; i < grau.length; i++) {
    rgba.set([grau[i], grau[i], grau[i], 255], i * 4);
  }
  const map = new THREE.DataTexture(rgba, n, n, THREE.RGBAFormat);
  // Die Textur moduliert die Materialfarbe als linearer Helligkeitsfaktor.
  map.colorSpace = THREE.NoColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  if (kacheln) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

function kronenTextur() {
  const n = 128;
  const grau = new Uint8Array(n * n).fill(162);
  const zufall = zufallMitSeed(7231);

  // Überlappende, gedrehte Blattformen mit angedeuteten Mittelrippen.
  for (let i = 0; i < 320; i++) {
    const x = Math.floor(zufall() * n);
    const y = Math.floor(zufall() * n);
    const winkel = zufall() * Math.PI * 2;
    const c = Math.cos(winkel);
    const s = Math.sin(winkel);
    const laenge = 3 + zufall() * 5;
    const breite = laenge * (0.35 + zufall() * 0.2);
    const ton = 181 + zufall() * 52;
    const rand = Math.ceil(laenge);

    for (let dy = -rand; dy <= rand; dy++) {
      for (let dx = -rand; dx <= rand; dx++) {
        const u = (dx * c + dy * s) / laenge;
        const v = (-dx * s + dy * c) / breite;
        const form = u * u + v * v;
        if (form >= 1) continue;
        const rippe = Math.abs(v) < 0.16 ? 12 * (1 - Math.abs(u)) : 0;
        const px = (x + dx + n) % n;
        const py = (y + dy + n) % n;
        grau[py * n + px] = ton - 22 * form + rippe;
      }
    }
  }
  return graustufenTextur(grau, n, true);
}

function blattTextur() {
  const n = 64;
  const grau = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = Math.abs((x + 0.5) / n * 2 - 1);
      const v = y / (n - 1);
      const mittelrippe = 25 * Math.exp(-u * u * 560) * (1 - 0.65 * v);
      const seitennerven = 8 * Math.pow(
        0.5 + 0.5 * Math.cos((v - u * 0.18) * Math.PI * 18), 8
      );
      grau[y * n + x] = 214 + 11 * v - 21 * u + mittelrippe + seitennerven;
    }
  }
  return graustufenTextur(grau, n);
}

function kronenGeometrie() {
  const geo = new THREE.SphereGeometry(1, 20, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const f = 1 + 0.055 * Math.sin(8 * x + 3 * y) * Math.cos(7 * z - 2 * y)
                + 0.028 * Math.sin(11 * z + 5 * x);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function blattGeometrie() {
  const position = [];
  const uv = [];
  const index = [];
  const segmente = 6;

  for (let i = 0; i <= segmente; i++) {
    const t = i / segmente;
    const profil = Math.pow(Math.sin(Math.PI * t), 0.8);
    const breite = Math.max(0.002, 0.23 * profil * (1.15 - 0.45 * t));
    const bogen = 0.12 * profil - 0.055 * t * t;
    for (let seite = -1; seite <= 1; seite++) {
      position.push(seite * breite, bogen - Math.abs(seite) * 0.05 * profil, t);
      uv.push((seite + 1) / 2, t);
    }
    if (i < segmente) {
      for (let j = 0; j < 2; j++) {
        const k = i * 3 + j;
        index.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

export function createBuschgruppe(variant = 'a') {
  const typ = variant === 'b' ? 'b' : 'a';
  const niedrig = typ === 'b';
  const kronen = KRONEN[typ];
  const blaetterJeKrone = niedrig ? 22 : 28;
  const zufall = zufallMitSeed(niedrig ? 8417 : 2761);
  const gruppe = new THREE.Group();
  gruppe.name = `Buschgruppe_${typ}`;

  const kronenMesh = new THREE.InstancedMesh(
    kronenGeometrie(),
    new THREE.MeshStandardMaterial({
      color: BLAETTERGRUEN,
      map: kronenTextur(),
      roughness: 0.96,
    }),
    kronen.length
  );
  const blattMesh = new THREE.InstancedMesh(
    blattGeometrie(),
    new THREE.MeshStandardMaterial({
      color: BLAETTERGRUEN,
      map: blattTextur(),
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
    kronen.length * blaetterJeKrone
  );
  kronenMesh.name = 'Laubkronen';
  blattMesh.name = 'Einzelblaetter';

  const transform = new THREE.Object3D();
  const farbe = new THREE.Color();
  const punkt = new THREE.Vector3();
  const grenzen = new THREE.Box3();

  function instanzSetzen(mesh, i, ton) {
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, farbe.setRGB(ton * 0.96, ton, ton * 0.92));
    const p = mesh.geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      punkt.fromBufferAttribute(p, j).applyMatrix4(transform.matrix);
      grenzen.expandByPoint(punkt);
    }
  }

  let blattIndex = 0;
  kronen.forEach(([x, y, z, rx, ry, rz], i) => {
    transform.position.set(x, y, z);
    transform.rotation.set(0, zufall() * Math.PI * 2, 0, 'YXZ');
    transform.scale.set(rx, ry, rz);
    instanzSetzen(kronenMesh, i, 0.86 + 0.14 * zufall());

    // Ansatzpunkte auf derselben gedrehten Krone verteilen.
    const drehung = transform.rotation.y;
    const c = Math.cos(drehung);
    const s = Math.sin(drehung);
    for (let j = 0; j < blaetterJeKrone; j++) {
      const azimut = (j + zufall()) / blaetterJeKrone * Math.PI * 2;
      const hoehenanteil = 0.10 + 0.87 * zufall();
      const ring = 0.96 * Math.sqrt(1 - hoehenanteil * hoehenanteil);
      const dx = rx * Math.sin(azimut) * ring;
      const dz = rz * Math.cos(azimut) * ring;
      const laenge = niedrig ? 0.13 + 0.14 * zufall() : 0.17 + 0.23 * zufall();

      transform.position.set(x + c * dx + s * dz, y + ry * hoehenanteil, z - s * dx + c * dz);
      transform.rotation.set(
        niedrig ? 0.18 - 0.48 * zufall() : 0.16 - 0.72 * zufall(),
        Math.atan2(dx, dz) + drehung + (zufall() - 0.5) * 0.55,
        (zufall() - 0.5) * 0.55,
        'YXZ'
      );
      transform.scale.set(laenge * (0.85 + 0.30 * zufall()), laenge, laenge);
      instanzSetzen(blattMesh, blattIndex++, 0.83 + 0.17 * zufall());
    }
  });

  // X/Z-Mitte der Gesamtform und tiefster Punkt treffen den Gruppenursprung.
  const mitte = grenzen.getCenter(new THREE.Vector3());
  const mass = grenzen.getSize(new THREE.Vector3());
  for (const mesh of [kronenMesh, blattMesh]) {
    mesh.position.set(-mitte.x, -grenzen.min.y, -mitte.z);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    gruppe.add(mesh);
  }

  gruppe.userData.footprintRadius = 0.5 * Math.hypot(mass.x, mass.z);
  return gruppe;
}
