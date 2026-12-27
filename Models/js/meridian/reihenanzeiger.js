import * as THREE from 'three';

const SCREEN_WIDTH = 96;
const SCREEN_HEIGHT = 168;
const SWITCH_SECONDS = 5;

const GLYPHS = {
  A: [14, 17, 17, 31, 17, 17, 17],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  C: [14, 17, 16, 16, 16, 17, 14],
  E: [31, 16, 16, 30, 16, 16, 31],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  V: [17, 17, 17, 17, 17, 10, 4],
  s: [0, 0, 15, 16, 14, 1, 30],
  '0': [14, 17, 17, 17, 17, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 16, 30, 1, 1, 30],
};

function createDisplay() {
  const pixels = new Uint8Array(SCREEN_WIDTH * SCREEN_HEIGHT * 4);
  const texture = new THREE.DataTexture(
    pixels,
    SCREEN_WIDTH,
    SCREEN_HEIGHT,
    THREE.RGBAFormat,
  );

  texture.name = 'Meridian – Reihenanzeige';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;

  const background = [12, 17, 21];
  const foreground = [249, 250, 247];
  const divider = [105, 116, 121];

  function rect(x, y, width, height, color) {
    for (let dy = 0; dy < height; dy += 1) {
      let offset = ((SCREEN_HEIGHT - 1 - y - dy) * SCREEN_WIDTH + x) * 4;
      for (let dx = 0; dx < width; dx += 1) {
        pixels[offset] = color[0];
        pixels[offset + 1] = color[1];
        pixels[offset + 2] = color[2];
        pixels[offset + 3] = 255;
        offset += 4;
      }
    }
  }

  function centeredText(text, y, scale) {
    const width = (text.length * 6 - 1) * scale;
    const left = Math.floor((SCREEN_WIDTH - width) / 2);

    for (let i = 0; i < text.length; i += 1) {
      const glyph = GLYPHS[text[i]];
      if (!glyph) continue;

      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          if (glyph[row] & (1 << (4 - col))) {
            rect(left + (i * 6 + col) * scale, y + row * scale, scale, scale, foreground);
          }
        }
      }
    }
  }

  let lastFrame;

  function draw(row, phase, seconds) {
    const frame = `${row}:${phase}:${seconds}`;
    if (frame === lastFrame) return;

    const isNext = phase === 'next';

    rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT, background);
    rect(7, 7, SCREEN_WIDTH - 14, 3, divider);
    rect(7, 40, SCREEN_WIDTH - 14, 1, divider);
    rect(7, 122, SCREEN_WIDTH - 14, 1, divider);
    centeredText(isNext ? 'NÄCHSTE' : 'AKTIV', 19, 2);
    centeredText(row, 50, 9);
    if (isNext) {
      centeredText(`${seconds} s`, 132, 4);
    } else {
      centeredText('REIHE', 139, 2);
    }

    texture.needsUpdate = true;
    lastFrame = frame;
  }

  return { texture, draw };
}

/**
 * Beidseitiger Reihenanzeiger, 0,9 × 3,2 × 0,9 m, Unterkante bei y = 0.
 * Die Anzeigeflächen zeigen nach ±X. Kartenpositionen (x, z): (−37, 0), (+37, 0).
 * Variante b verwendet wärmeren Stein; Anzeige und Maße bleiben gleich.
 *
 * Startzustand: Nord aktiv. Die Spiellogik setzt den Stand über userData.setState:
 *   setState({ row: 'S', phase: 'next', remainingSeconds: 4.2 })
 *   setState({ row: 'S', phase: 'active' })
 * Die Anzeige rundet die Restzeit auf volle Sekunden auf und schaltet nicht selbst um.
 */
export function createMeridianReihenanzeiger(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Meridian-Reihenanzeiger';

  const stone = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xb9b2a3 : 0xb4b9bc,
    roughness: 0.91,
  });
  const cap = new THREE.MeshStandardMaterial({
    color: variant === 'b' ? 0xf0e9dc : 0xe9edef,
    roughness: 0.62,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: 0x373e43,
    roughness: 0.53,
    metalness: 0.35,
  });
  const bezel = new THREE.MeshStandardMaterial({
    color: 0x171c20,
    roughness: 0.75,
  });

  function box(name, width, height, depth, x, y, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  box('Bodenplatte', 0.9, 0.18, 0.9, 0, 0.09, stone);
  box('Sockelstufe', 0.78, 0.14, 0.78, 0, 0.25, stone);
  box('Standsäule', 0.5, 1.64, 0.54, 0, 1.11, stone);
  box('Gehäuseaufnahme', 0.66, 0.12, 0.73, 0, 1.63, housing);
  box('Tafelgehäuse', 0.64, 1.48, 0.86, 0, 2.39, housing);
  box('Abdeckplatte', 0.7, 0.09, 0.9, 0, 3.155, cap);

  const anchorGeometry = new THREE.CylinderGeometry(0.022, 0.022, 0.016, 6);
  for (const x of [-0.414, 0.414]) {
    for (const z of [-0.414, 0.414]) {
      const anchor = new THREE.Mesh(anchorGeometry, housing);
      anchor.name = 'Bodenanker';
      anchor.position.set(x, 0.188, z);
      group.add(anchor);
    }
  }

  const display = createDisplay();
  const displayMaterial = new THREE.MeshBasicMaterial({
    map: display.texture,
    toneMapped: false,
  });
  const displayGeometry = new THREE.PlaneGeometry(0.77, 1.3475);

  for (const side of [-1, 1]) {
    const direction = side < 0 ? 'West' : 'Ost';
    box(`Anzeigerahmen ${direction}`, 0.03, 1.42, 0.83, side * 0.331, 2.39, bezel);

    const face = new THREE.Mesh(displayGeometry, displayMaterial);
    face.name = `Anzeigefläche ${direction}`;
    face.position.set(side * 0.347, 2.39, 0);
    face.rotation.y = side * Math.PI / 2;
    group.add(face);
  }

  group.userData.setState = ({
    row,
    phase = 'active',
    remainingSeconds = SWITCH_SECONDS,
  }) => {
    if (row !== 'N' && row !== 'M' && row !== 'S') {
      throw new RangeError('Die Reihenkennung muss N, M oder S sein.');
    }
    if (phase !== 'active' && phase !== 'next') {
      throw new RangeError('Die Anzeigephase muss active oder next sein.');
    }

    let seconds = 0;
    if (phase === 'next') {
      if (!Number.isFinite(remainingSeconds)) {
        throw new TypeError('Die Restzeit muss eine endliche Zahl sein.');
      }
      seconds = Math.min(SWITCH_SECONDS, Math.max(0, Math.ceil(remainingSeconds)));
    }

    display.draw(row, phase, seconds);
  };

  group.userData.setState({ row: 'N' });
  return group;
}
