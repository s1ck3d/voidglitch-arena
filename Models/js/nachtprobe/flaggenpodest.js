import * as THREE from 'three';

function createTexturedCanvas(width, height, color, seed, grain, brush = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);

  const image = ctx.getImageData(0, 0, width, height);
  const { data } = image;
  let state = seed >>> 0;

  function noise() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296 - 0.5;
  }

  for (let y = 0; y < height; y++) {
    const row = noise() * brush;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const delta = noise() * grain + row;
      data[i] += delta;
      data[i + 1] += delta;
      data[i + 2] += delta;
    }
  }

  ctx.putImageData(image, 0, 0);
  return { canvas, ctx };
}

function asTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createVelvetTexture(accent) {
  const size = 512;
  const { canvas, ctx } = createTexturedCanvas(
    size, size, '#49304c', 147, 11, 1.5,
  );

  // Doppelrahmen und vier symmetrische Art-déco-Fächer.
  ctx.strokeStyle = '#a28a60';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(29, 29, 454, 454);

  for (let corner = 0; corner < 4; corner++) {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(corner * Math.PI / 2);
    ctx.translate(-size / 2, -size / 2);

    ctx.strokeStyle = '#a28a60';
    ctx.lineWidth = 2;
    for (const radius of [18, 32, 46]) {
      ctx.beginPath();
      ctx.arc(47, 47, radius, 0, Math.PI / 2);
      ctx.stroke();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(47, 47);
    ctx.lineTo(85, 85);
    ctx.stroke();
    ctx.restore();
  }

  // Flache Stellmarke für die Flagge, nur in der Textur.
  for (const [radius, color, width] of [
    [40, '#a28a60', 2],
    [29, accent, 3],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(256, 256 - radius);
    ctx.lineTo(256 + radius, 256);
    ctx.lineTo(256, 256 + radius);
    ctx.lineTo(256 - radius, 256);
    ctx.closePath();
    ctx.stroke();
  }

  return asTexture(canvas);
}

function createRiserTexture(accent) {
  const { canvas, ctx } = createTexturedCanvas(
    512, 64, '#342036', 281, 8, 2,
  );

  // Durchgehende Linien treffen sich an den vier Seitenkanten.
  ctx.fillStyle = '#8d7652';
  ctx.fillRect(0, 8, 512, 2);
  ctx.fillRect(0, 54, 512, 2);

  ctx.strokeStyle = '#694667';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 16; x < 512; x += 16) {
    ctx.moveTo(x, 21);
    ctx.lineTo(x, 43);
  }
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillRect(234, 30, 44, 4);
  return asTexture(canvas);
}

export function createFlaggenpodest(variant = 'a') {
  const isApricot = variant === 'b';
  const accent = isApricot ? '#dda68b' : '#a5c7b4';

  const group = new THREE.Group();
  group.name = isApricot ? 'Flaggenpodest_Apricot' : 'Flaggenpodest_Mint';

  const anthracite = new THREE.MeshStandardMaterial({
    color: '#252429',
    roughness: 0.88,
  });

  const aubergine = new THREE.MeshStandardMaterial({
    map: createRiserTexture(accent),
    roughness: 0.8,
  });

  const velvet = new THREE.MeshStandardMaterial({
    map: createVelvetTexture(accent),
    roughness: 0.96,
  });

  const brassCanvas = createTexturedCanvas(
    256, 64, '#ad9365', 419, 6, 15,
  ).canvas;
  const brass = new THREE.MeshStandardMaterial({
    map: asTexture(brassCanvas),
    metalness: 0.65,
    roughness: 0.62,
  });

  // BoxGeometry-Materialreihenfolge: +X, -X, +Y, -Y, +Z, -Z.
  function addLayer(name, size, height, topY, side, top = side, bottom = side) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, height, size),
      [side, side, top, bottom, side, side],
    );
    mesh.name = name;
    mesh.position.y = topY - height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Von oben nach unten: Samtplatte, Messingkante, Zarge, Sockel.
  addLayer('Samtplatte',    2.96875, 0.03125,   0,         aubergine, velvet);
  addLayer('Messingkante',  2.984375, 0.015625, -0.03125,  brass);
  addLayer('Auberginezarge', 2.90625, 0.140625, -0.046875, aubergine);
  addLayer('Sockel',        3,       0.0625,   -0.1875,   anthracite);

  return group;
}
