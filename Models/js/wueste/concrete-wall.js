import * as THREE from 'three';

export function createConcreteWall(variant = 'a') {
  const id = String(variant);
  const wall = new THREE.Group();
  wall.name = `Desert Wasteland / Betonwand mit Stahlrippen / ${id}`;

  const ribXs = [-1.35, -0.45, 0.45, 1.35];

  // Varianten bleiben reproduzierbar, ohne Math.random() zu verändern.
  let seed = 2166136261;
  for (let i = 0; i < id.length; i++) {
    seed = Math.imul(seed ^ id.charCodeAt(i), 16777619);
  }
  let state = seed >>> 0 || 1;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };

  function makeTexture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'), width, height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function stipple(ctx, w, h, color, count, maxWidth, maxHeight) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      ctx.fillRect(
        random() * w,
        random() * h,
        1 + random() * (maxWidth - 1),
        1 + random() * (maxHeight - 1),
      );
    }
  }

  const concreteMap = makeTexture(512, 336, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#9f9b8d');
    base.addColorStop(0.62, '#b4aa94');
    base.addColorStop(1, '#c5a678');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 150; i++) {
      const x = random() * w;
      const y = random() * h;
      const r = 7 + random() * 32;
      const patch = ctx.createRadialGradient(x, y, 0, x, y, r);
      patch.addColorStop(0, i % 2 ? '#4c473229' : '#f2dbad36');
      patch.addColorStop(1, '#a4926d00');
      ctx.fillStyle = patch;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    stipple(ctx, w, h, '#49453930', 4700, 3, 2);
    stipple(ctx, w, h, '#f6e5c448', 3900, 2, 2);

    // Rostfahnen unter den oberen Befestigungspunkten.
    for (const ribX of ribXs) {
      for (const offset of [-0.089, 0.089]) {
        const x = ((ribX + offset + 2) / 4) * w;
        const y = (1 - 2.33 / 2.6) * h;
        const length = 22 + random() * 66;
        const rust = ctx.createLinearGradient(0, y, 0, y + length);
        rust.addColorStop(0, '#783b24a0');
        rust.addColorStop(0.28, '#96553658');
        rust.addColorStop(1, '#96553600');
        ctx.fillStyle = rust;
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + 3, y);
        ctx.lineTo(x + 1 + random() * 3, y + length);
        ctx.lineTo(x - 1, y + length * 0.75);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Feine, unregelmäßige Risse ohne Löcher in der Wandgeometrie.
    ctx.strokeStyle = '#504b408c';
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 5; i++) {
      let x = 20 + random() * (w - 55);
      let y = 36 + random() * (h - 103);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += (random() - 0.48) * 16;
        y += 3 + random() * 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });

  const steelMap = makeTexture(128, 256, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0, '#343d43');
    base.addColorStop(0.46, '#515c62');
    base.addColorStop(1, '#323a40');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    stipple(ctx, w, h, '#1b202955', 1550, 3, 7);
    stipple(ctx, w, h, '#adb6b148', 540, 2, 6);
    stipple(ctx, w, h, '#7c432cab', 300, 5, 10);
    stipple(ctx, w, h, '#b4794966', 190, 3, 6);
  });

  const signalMap = makeTexture(64, 160, (ctx, w, h) => {
    ctx.fillStyle = '#dab535';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c3d36';
    ctx.lineWidth = 15;

    for (let y = -w; y < h + w; y += 41) {
      ctx.beginPath();
      ctx.moveTo(0, y + w);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    stipple(ctx, w, h, '#75533270', 280, 5, 3);
    stipple(ctx, w, h, '#efe0ae77', 140, 3, 2);
  });

  const concrete = new THREE.MeshStandardMaterial({
    map: concreteMap,
    roughness: 0.94,
  });
  const steel = new THREE.MeshStandardMaterial({
    map: steelMap,
    metalness: 0.55,
    roughness: 0.72,
  });
  const signal = new THREE.MeshStandardMaterial({
    map: signalMap,
    roughness: 0.83,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  function polygon(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
    shape.closePath();
    return shape;
  }

  function addMesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Die Fase ist im Sollmaß enthalten; die Betonplatte ist 0,40 m tief.
  const b = 0.035;
  const slabGeometry = new THREE.ExtrudeGeometry(
    polygon([[-2 + b, b], [2 - b, b], [2 - b, 2.6 - b], [-2 + b, 2.6 - b]]),
    {
      depth: 0.4 - 2 * b,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 1,
      steps: 1,
    },
  );
  slabGeometry.translate(0, 0, -0.2 + b);

  const slabPos = slabGeometry.getAttribute('position');
  const slabNorm = slabGeometry.getAttribute('normal');
  const slabUV = slabGeometry.getAttribute('uv');
  for (let i = 0; i < slabPos.count; i++) {
    const x = slabPos.getX(i);
    const y = slabPos.getY(i);
    const z = slabPos.getZ(i);
    const nx = Math.abs(slabNorm.getX(i));
    const ny = Math.abs(slabNorm.getY(i));
    const nz = Math.abs(slabNorm.getZ(i));

    if (ny > nx && ny > nz) {
      slabUV.setXY(i, (x + 2) / 4, 0.65 + (z + 0.2) / 2.6);
    } else if (nx > nz) {
      slabUV.setXY(i, 0.12 + (z + 0.2) / 4, y / 2.6);
    } else {
      slabUV.setXY(i, (x + 2) / 4, y / 2.6);
    }
  }
  addMesh(wall, 'Betonplatte', slabGeometry, concrete);

  // Durchgehendes Hutprofil: breite Flansche, schräge Stege, flacher Rücken.
  // Die Profilrücken bei z = ±0,25 m bestimmen die Gesamttiefe.
  const ribGeometry = new THREE.ExtrudeGeometry(
    polygon([
      [-0.112, 0.185], [-0.112, 0.216], [-0.066, 0.216],
      [-0.048, 0.250], [0.048, 0.250], [0.066, 0.216],
      [0.112, 0.216], [0.112, 0.185], [0.055, 0.185],
      [0.034, 0.222], [-0.034, 0.222], [-0.055, 0.185],
    ]),
    { depth: 2.32, bevelEnabled: false, steps: 1 },
  );
  ribGeometry.rotateX(Math.PI / 2);
  ribGeometry.translate(0, 2.46, 0);

  const ribPos = ribGeometry.getAttribute('position');
  const ribUV = ribGeometry.getAttribute('uv');
  for (let i = 0; i < ribPos.count; i++) {
    ribUV.setXY(i, (ribPos.getX(i) + 0.112) / 0.224, (ribPos.getY(i) - 0.14) / 2.32);
  }

  const boltGeometry = new THREE.CylinderGeometry(0.013, 0.013, 0.012, 6);
  boltGeometry.rotateX(Math.PI / 2);

  const signalGeometry = new THREE.PlaneGeometry(0.084, 0.24);
  const marked = id === 'a' ? [1, 2] : id === 'b' ? [0, 3] : [seed & 3];
  const signalY = id === 'a' ? 1.66 : 0.77 + ((seed >>> 8) & 7) * 0.11;

  for (const rear of [false, true]) {
    const side = new THREE.Group();
    side.name = rear ? 'Stahlrippen hinten' : 'Stahlrippen vorn';
    if (rear) side.rotation.y = Math.PI;
    wall.add(side);

    for (const [i, x] of ribXs.entries()) {
      const rib = addMesh(side, `Stahlrippe ${i + 1}`, ribGeometry, steel, x);

      for (const y of [0.27, 2.33]) {
        for (const dx of [-0.089, 0.089]) {
          addMesh(rib, 'Sechskantkopf', boltGeometry, steel, dx, y, 0.221);
        }
      }

      if (marked.includes(i)) {
        const stripe = addMesh(rib, 'Signalgelbe Warnmarkierung', signalGeometry, signal, 0, signalY, 0.25);
        stripe.castShadow = false;
        stripe.renderOrder = 1;
      }
    }
  }

  return wall;
}
