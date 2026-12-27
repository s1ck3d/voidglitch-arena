import * as THREE from 'three';

const BREITE = 21;
const TIEFE = 12;
const STAERKE = 0.08;
const TEXTURBREITE = 256;

function createBelagtextur() {
  const pixel = new Uint8Array(TEXTURBREITE * 4);

  for (let x = 0; x < TEXTURBREITE; x++) {
    // Die beiden mittleren Texel ergeben eine ca. 16 cm breite Linie.
    const meridian = x === 127 || x === 128;
    const i = x * 4;
    pixel[i] = meridian ? 232 : 101;
    pixel[i + 1] = meridian ? 225 : 105;
    pixel[i + 2] = meridian ? 207 : 103;
    pixel[i + 3] = 255;
  }

  const textur = new THREE.DataTexture(
    pixel,
    TEXTURBREITE,
    1,
    THREE.RGBAFormat,
  );
  textur.name = 'Platzbelag mit Meridianlinie';
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.magFilter = THREE.NearestFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;

  return textur;
}

export function createMeridianPlatzbelag(variant = 'a') {
  const gruppe = new THREE.Group();
  gruppe.name = 'meridian-platzbelag';
  gruppe.userData.variant = variant;

  const stein = new THREE.MeshStandardMaterial({
    color: 0x656967,
    roughness: 0.94,
  });

  const oberseite = new THREE.MeshStandardMaterial({
    map: createBelagtextur(),
    roughness: 0.94,
    // Zeichnet den Belag vor dem bündigen Feldboden, ohne ihn anzuheben.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  const belag = new THREE.Mesh(
    new THREE.BoxGeometry(BREITE, STAERKE, TIEFE),
    [stein, stein, oberseite, stein, stein, stein],
  );
  belag.name = 'Bündiger Platzbelag';
  belag.position.y = -STAERKE / 2;
  belag.receiveShadow = true;

  // Die Oberkante liegt bei y = 0. Die Linie verläuft entlang der Z-Achse
  // bei x = 0 und ist Teil der Textur, nicht der Kollisionsgeometrie.
  gruppe.add(belag);
  return gruppe;
}
