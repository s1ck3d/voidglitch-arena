import * as THREE from 'three';

export function createPulsaderTallCover(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Schieferschirm: Variante muss 'a' oder 'b' sein.");
  }

  const group = new THREE.Group();
  group.name = `PULSADER_Schieferschirm_${variant}`;

  const matte = (color, roughness = 0.9, metalness = 0.06) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const graphite = matte(0x25262d);
  const armor = matte(0x383941, 0.82, 0.12);
  const slate = matte(0x46434d);
  const shadow = matte(0x17171d);
  const berry = matte(0x49283f);
  const lime = new THREE.MeshStandardMaterial({
    color: 0xa5cb40,
    roughness: 0.78,
    emissive: 0x9ad12f,
    emissiveIntensity: 0.22,
  });

  function relief(name, points, back, front, material, castsShadow = false) {
    const profile = new THREE.Shape();
    const contour = variant === 'a'
      ? points
      : points.map(([x, y]) => [-x, y]).reverse();

    profile.moveTo(...contour[0]);
    for (let i = 1; i < contour.length; i++) profile.lineTo(...contour[i]);
    profile.closePath();

    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: front - back,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, back);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Außenmaß X/Y/Z: 1,80 × 2,45 × 0,80 m. Bodenmitte bei (0, 0, 0).
  relief('Graphitsockel', [
    [-0.83, 0], [0.83, 0], [0.90, 0.07], [0.90, 0.23],
    [0.79, 0.32], [-0.79, 0.32], [-0.90, 0.23], [-0.90, 0.07],
  ], -0.40, 0.40, graphite, true);

  // Geschlossener Kern: Die versetzte Fuge ist nur ein Frontrelief.
  relief('Deckungskern', [
    [-0.81, 0.22], [0.81, 0.22], [0.87, 0.46], [0.87, 1.94],
    [0.72, 2.22], [0.44, 2.45], [-0.58, 2.45], [-0.87, 2.13],
    [-0.87, 0.53],
  ], -0.30, 0.316, graphite, true);

  // Stirnseite +Z: zwei Schieferplatten über einer geknickten Brombeerader.
  relief('Frontbett', [
    [-0.75, 0.33], [0.75, 0.33], [0.83, 0.49], [0.83, 1.93],
    [0.69, 2.19], [0.419, 2.40], [-0.553, 2.40], [-0.83, 2.11],
    [-0.83, 0.55],
  ], 0.315, 0.350, shadow);

  relief('Brombeerader', [
    [-0.29, 0.37], [-0.15, 0.37], [-0.075, 1.04], [0.235, 1.47],
    [0.391, 2.36], [0.274, 2.36], [0.116, 1.56], [-0.197, 1.12],
  ], 0.349, 0.358, berry);

  relief('Schieferplatte_Links', [
    [-0.798, 0.58], [-0.54, 0.37], [-0.24, 0.37], [-0.16, 1.10],
    [0.15, 1.54], [0.31, 2.37], [-0.54, 2.37], [-0.798, 2.09],
  ], 0.349, 0.373, armor);

  relief('Schieferplatte_Rechts', [
    [-0.175, 0.37], [0.70, 0.37], [0.80, 0.56], [0.80, 1.91],
    [0.66, 2.16], [0.398, 2.37], [0.365, 2.37], [0.208, 1.50],
    [-0.100, 1.07],
  ], 0.349, 0.373, armor);

  relief('Kantenfacette_Links', [
    [-0.785, 0.63], [-0.722, 0.69], [-0.722, 2.037],
    [-0.497, 2.29], [-0.523, 2.355], [-0.785, 2.075],
  ], 0.372, 0.384, slate);

  relief('Kantenfacette_Rechts', [
    [0.642, 0.411], [0.782, 0.594], [0.782, 1.88],
    [0.726, 1.945], [0.726, 0.654], [0.590, 0.445],
  ], 0.372, 0.384, slate);

  relief('Brombeerfassung', [
    [0.334, 1.79], [0.596, 1.79], [0.658, 1.858],
    [0.541, 2.034], [0.383, 2.034],
  ], 0.372, 0.388, berry);

  if (variant === 'a') {
    relief('Limettenzeichen_Splitter', [
      [0.424, 1.837], [0.523, 1.837], [0.560, 1.875], [0.461, 1.994],
    ], 0.387, 0.397, lime);
  } else {
    relief('Limettenzeichen_Strich_1', [
      [0.409, 1.847], [0.436, 1.847], [0.468, 1.985], [0.441, 1.985],
    ], 0.387, 0.397, lime);
    relief('Limettenzeichen_Strich_2', [
      [0.478, 1.847], [0.505, 1.847], [0.537, 1.985], [0.510, 1.985],
    ], 0.387, 0.397, lime);
  }

  relief('Limettenkerbe', [
    [-0.664, 0.675], [-0.632, 0.707], [-0.632, 0.837], [-0.664, 0.805],
  ], 0.372, 0.381, lime);

  // Rückseite: flache Verstärkung mit farbiger Kennlinie.
  relief('Rueckenplatte', [
    [-0.69, 0.39], [0.68, 0.39], [0.76, 0.55], [0.76, 1.42],
    [0.50, 1.68], [-0.54, 1.68], [-0.76, 1.46], [-0.76, 0.56],
  ], -0.359, -0.299, armor);

  relief('Rueckenader', [
    [-0.63, 1.26], [-0.49, 1.40], [0.52, 1.40], [0.63, 1.29],
    [0.48, 1.29], [0.446, 1.324], [-0.446, 1.324], [-0.51, 1.26],
  ], -0.375, -0.358, berry);

  return group;
}
