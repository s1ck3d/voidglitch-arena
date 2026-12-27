// tiefbecken-changing-arch.js
import * as THREE from 'three';

export function createTiefbeckenChangingArch(variant = 'a') {
  const arch = new THREE.Group();
  arch.name = 'Tiefbecken – Umkleidebogen';

  // Außenmaß: 4,6 × 3,4 × 0,7 m. Ursprung mittig auf der Aufstellfläche.
  // Die lichte Breite beträgt bis zum Bogenansatz bei y = 2,35 m genau 3,6 m.
  const enamel = variant === 'b';
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.48 });
  const terrazzo = new THREE.MeshStandardMaterial({ color: 0xc59190, roughness: 0.78 });
  const petrol = new THREE.MeshStandardMaterial({ color: 0x174749, roughness: 0.55 });
  const tile = new THREE.MeshStandardMaterial({ color: 0xdddccd, roughness: 0.34 });
  const enamelPaint = new THREE.MeshStandardMaterial({
    color: 0x125457,
    roughness: 0.24,
    metalness: 0.12,
  });

  const outline = new THREE.Shape();
  outline.moveTo(-2.3, 0);
  outline.lineTo(-2.3, 2.65);
  outline.absellipse(0, 2.65, 2.3, 0.75, Math.PI, 0, true);
  outline.lineTo(2.3, 0);
  outline.lineTo(1.8, 0);
  outline.lineTo(1.8, 2.35);
  outline.absellipse(0, 2.35, 1.8, 0.53, 0, Math.PI, false);
  outline.lineTo(-1.8, 0);
  outline.closePath();

  const bodyGeometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.66,
    bevelEnabled: false,
    curveSegments: 32,
  });
  bodyGeometry.translate(0, 0, -0.33);
  const body = new THREE.Mesh(bodyGeometry, porcelain);
  body.castShadow = true;
  body.receiveShadow = true;
  arch.add(body);

  const plinthGeometry = new THREE.BoxGeometry(0.5, 0.18, 0.7);
  for (const x of [-2.05, 2.05]) {
    const plinth = new THREE.Mesh(plinthGeometry, terrazzo);
    plinth.position.set(x, 0.09, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    arch.add(plinth);
  }

  // Das Petrolband folgt der Innenkante, ohne in den Durchgang zu ragen.
  const band = new THREE.Shape();
  band.moveTo(-1.94, 0.18);
  band.lineTo(-1.94, 2.35);
  band.absellipse(0, 2.35, 1.94, 0.67, Math.PI, 0, true);
  band.lineTo(1.94, 0.18);
  band.lineTo(1.87, 0.18);
  band.lineTo(1.87, 2.35);
  band.absellipse(0, 2.35, 1.87, 0.60, 0, Math.PI, false);
  band.lineTo(-1.87, 0.18);
  band.closePath();
  const bandGeometry = new THREE.ShapeGeometry(band, 32);

  function roundedPlate(width, height, radius) {
    const x = width / 2;
    const y = height / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-x + radius, -y);
    shape.lineTo(x - radius, -y);
    shape.quadraticCurveTo(x, -y, x, -y + radius);
    shape.lineTo(x, y - radius);
    shape.quadraticCurveTo(x, y, x - radius, y);
    shape.lineTo(-x + radius, y);
    shape.quadraticCurveTo(-x, y, -x, y - radius);
    shape.lineTo(-x, -y + radius);
    shape.quadraticCurveTo(-x, -y, -x + radius, -y);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  const frameGeometry = enamel
    ? roundedPlate(1.76, 0.29, 0.12)
    : new THREE.PlaneGeometry(1.76, 0.29);
  const insertGeometry = enamel
    ? roundedPlate(1.71, 0.245, 0.10)
    : new THREE.PlaneGeometry(0.16, 0.116);

  // 5 × 7 Rasterbuchstaben: keine Schriftdatei und kein DOM nötig.
  const glyphs = {
    U: [17, 17, 17, 17, 17, 17, 14],
    M: [17, 27, 21, 21, 17, 17, 17],
    K: [17, 18, 20, 24, 20, 18, 17],
    L: [16, 16, 16, 16, 16, 16, 31],
    E: [31, 16, 16, 30, 16, 16, 31],
    I: [31, 4, 4, 4, 4, 4, 31],
    D: [30, 17, 17, 17, 17, 17, 30],
  };
  const label = 'UMKLEIDE';
  const step = 0.023;
  const pixels = [];
  for (let i = 0; i < label.length; i++) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyphs[label[i]][row] & (1 << (4 - col))) {
          pixels.push([(i * 6 + col - 23) * step, (3 - row) * step]);
        }
      }
    }
  }

  const pixelGeometry = new THREE.PlaneGeometry(step, step);
  const pixelTransform = new THREE.Matrix4();
  for (const side of [1, -1]) {
    const face = new THREE.Group();
    face.position.z = side * 0.331;
    face.rotation.y = side === 1 ? 0 : Math.PI;
    arch.add(face);
    face.add(new THREE.Mesh(bandGeometry, petrol));

    const sign = new THREE.Group();
    sign.position.y = 3.17;
    face.add(sign);

    const frame = new THREE.Mesh(frameGeometry, enamel ? terrazzo : petrol);
    frame.position.z = 0.007;
    sign.add(frame);

    if (enamel) {
      const insert = new THREE.Mesh(insertGeometry, enamelPaint);
      insert.position.z = 0.012;
      sign.add(insert);
    } else {
      for (let col = 0; col < 10; col++) {
        for (const row of [-1, 1]) {
          const insert = new THREE.Mesh(insertGeometry, tile);
          insert.position.set((col - 4.5) * 0.17, row * 0.063, 0.012);
          sign.add(insert);
        }
      }
    }

    const lettering = new THREE.InstancedMesh(
      pixelGeometry,
      enamel ? porcelain : petrol,
      pixels.length,
    );
    pixels.forEach(([x, y], i) => {
      lettering.setMatrixAt(i, pixelTransform.makeTranslation(x, y, 0.016));
    });
    lettering.instanceMatrix.needsUpdate = true;
    sign.add(lettering);
  }

  return arch;
}
