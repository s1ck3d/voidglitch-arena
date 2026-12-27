// lichtspiel-passage-frame.js
import * as THREE from 'three';

export function createLichtspielPassageFrame(variant = 'a') {
  const frame = new THREE.Group();
  frame.name = 'Lichtspiel-Durchgangsrahmen';

  const width = 4;
  const height = 3.5;
  const depth = 0.8;
  const clearWidth = 3.4;
  const lintelHeight = 0.55;
  const clearHeight = height - lintelHeight;
  const postWidth = (width - clearWidth) / 2;
  const lintelDepth = 0.76;

  const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const graphite = matte(0x302c2b);
  const sepia = matte(0x78604b);
  const ivory = matte(0xeadbb9);

  function timber(w, h, d, x, y, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    frame.add(mesh);
  }

  // Lokaler Ursprung: mittig in der Öffnung, auf Höhe des Bodens.
  const postX = (clearWidth + postWidth) / 2;
  timber(postWidth, clearHeight, depth, -postX, clearHeight / 2, graphite);
  timber(postWidth, clearHeight, depth, postX, clearHeight / 2, graphite);
  timber(width, lintelHeight, lintelDepth, 0, clearHeight + lintelHeight / 2, sepia);

  const sign = new THREE.Group();

  function panel(w, h, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    sign.add(mesh);
  }

  function silhouette(shape, z, material) {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
    mesh.position.z = z;
    sign.add(mesh);
  }

  if (variant === 'b') {
    // Abwechselnde Stoffstreifen; der gewellte Saum bleibt vor dem Sturz.
    const fabric = [matte(0x702b3c), matte(0xad855f)];
    const stripeWidth = 0.27;
    const stripeCount = 12;
    const leftEdge = -(stripeCount * stripeWidth) / 2;

    for (let i = 0; i < stripeCount; i++) {
      const left = leftEdge + i * stripeWidth;
      const right = left + stripeWidth;
      const stripe = new THREE.Shape();
      stripe.moveTo(left, 0.18);
      stripe.lineTo(left, -0.12);
      stripe.quadraticCurveTo((left + right) / 2, -0.27, right, -0.12);
      stripe.lineTo(right, 0.18);
      stripe.closePath();
      silhouette(stripe, 0, fabric[i % fabric.length]);
    }
    panel(3.24, 0.028, 0, 0.166, 0.001, graphite);
  } else {
    // Filmklappe mit schrägen Streifen und der geometrisch gezeichneten Nummer 04.
    panel(1.14, 0.27, 0, -0.065, 0, graphite);
    panel(1.14, 0.11, 0, 0.14, 0, graphite);

    for (let i = 0; i < 6; i++) {
      const x = -0.54 + i * 0.18;
      const stripe = new THREE.Shape();
      stripe.moveTo(x, 0.085);
      stripe.lineTo(x + 0.09, 0.085);
      stripe.lineTo(x + 0.17, 0.195);
      stripe.lineTo(x + 0.08, 0.195);
      stripe.closePath();
      silhouette(stripe, 0.001, ivory);
    }

    const segments = {
      top:    [0, 0.078, 0.092, 0.018],
      middle: [0, 0, 0.092, 0.018],
      bottom: [0, -0.078, 0.092, 0.018],
      ul:     [-0.052, 0.039, 0.018, 0.062],
      ur:     [0.052, 0.039, 0.018, 0.062],
      ll:     [-0.052, -0.039, 0.018, 0.062],
      lr:     [0.052, -0.039, 0.018, 0.062],
    };

    function digit(centerX, strokes) {
      for (const stroke of strokes) {
        const [x, y, w, h] = segments[stroke];
        panel(w, h, centerX + x, -0.055 + y, 0.001, ivory);
      }
    }

    digit(-0.085, ['top', 'ul', 'ur', 'll', 'lr', 'bottom']);
    digit(0.085, ['ul', 'ur', 'middle', 'lr']);
  }

  sign.position.set(0, clearHeight + lintelHeight / 2, lintelDepth / 2 + 0.001);
  const reverse = sign.clone();
  reverse.position.z = -sign.position.z;
  reverse.rotation.y = Math.PI;
  frame.add(sign, reverse);

  return frame;
}
