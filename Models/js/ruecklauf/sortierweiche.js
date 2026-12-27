import * as THREE from 'three';

const LANDMARK_NAMES = Object.freeze({
  a: 'Nord – Kompassrose',
  b: 'Mitte – Rollbanduhr',
  c: 'Süd – Kofferanhänger',
});

const ROUTE_COLORS = Object.freeze({
  west: 0x3562ff,
  east: 0xffbd38,
  neutral: 0x9ca6ac,
});

const BELT_Y = 1;
const HALF_LANE = 1.2;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function hasKey(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function standard(color, roughness = 0.65, metalness = 0.15) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  parent.add(result);
  return result;
}

function box(parent, name, material, x, y, z, width, height, depth) {
  return mesh(parent, name, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
}

function group(parent, name, x = 0, y = 0, z = 0, yaw = 0) {
  const result = new THREE.Group();
  result.name = name;
  result.position.set(x, y, z);
  result.rotation.y = yaw;
  parent.add(result);
  return result;
}

function polygon(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(...points[i]);
  shape.closePath();
  return shape;
}

function relief(parent, name, shape, material, x = 0, y = 0, depth = 0.022) {
  return mesh(
    parent,
    name,
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }),
    material,
    x, y, 0,
  );
}

function bar(parent, name, material, x1, y1, x2, y2, width, depth, z) {
  const result = box(
    parent, name, material,
    (x1 + x2) / 2, (y1 + y2) / 2, z,
    Math.hypot(x2 - x1, y2 - y1), width, depth,
  );
  result.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  return result;
}

function makeRun(parent, name, materials, x, z, yaw, length, isReturn = false) {
  const run = group(parent, name, x, 0, z, yaw);
  const housing = isReturn ? materials.dark : materials.paint;

  box(run, 'Unterbau', housing, 0, 0.68, 0, 2.4, 0.36, length);
  box(run, 'Bandbett', materials.rubber, 0, 0.895, 0, 2.16, 0.09, length);

  for (const side of [-1, 1]) {
    box(run, 'Führungsschiene', materials.steel, side * 1.14, 0.93, 0, 0.12, 0.23, length);
    box(run, 'Schienenkante', materials.trim, side * 1.14, 1.049, 0, 0.07, 0.008, length);
    for (const offset of [-length / 2 + 0.42, length / 2 - 0.42]) {
      box(run, 'Stütze', materials.dark, side * 0.83, 0.26, offset, 0.22, 0.52, 0.26);
      box(run, 'Bodenplatte', materials.steel, side * 0.83, 0.035, offset, 0.39, 0.07, 0.40);
    }
  }

  const count = Math.ceil(length / 0.20);
  const rollers = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.038, 0.038, 2.10, 12),
    isReturn ? materials.returnRoller : materials.roller,
    count,
  );
  rollers.name = 'Tragrollen';
  rollers.receiveShadow = true;

  const transform = new THREE.Object3D();
  transform.rotation.z = Math.PI / 2;
  for (let i = 0; i < count; i += 1) {
    transform.position.set(0, BELT_Y - 0.038, length * ((i + 0.5) / count - 0.5));
    transform.updateMatrix();
    rollers.setMatrixAt(i, transform.matrix);
  }
  rollers.instanceMatrix.needsUpdate = true;
  rollers.computeBoundingSphere();
  run.add(rollers);
  return run;
}

function makeCompass(face, materials) {
  const ring = mesh(face, 'Kompassring', new THREE.RingGeometry(0.279, 0.302, 48), materials.trim);
  ring.position.z = 0.018;

  for (let i = 0; i < 8; i += 1) {
    const ray = relief(
      face, 'Kompassstrahl',
      polygon([[0, 0.05], [-0.067, 0.12], [0, i % 2 === 0 ? 0.338 : 0.241], [0.067, 0.12]]),
      i === 0 ? materials.accent : i % 2 === 0 ? materials.ivory : materials.steel,
    );
    ray.rotation.z = i * Math.PI / 4;
  }

  mesh(face, 'Kompassnabe', new THREE.CircleGeometry(0.066, 24), materials.trim, 0, 0, 0.025);
}

function makeClock(face, materials) {
  mesh(face, 'Zifferblatt', new THREE.CircleGeometry(0.306, 48), materials.ivory);
  mesh(face, 'Uhrenring', new THREE.RingGeometry(0.306, 0.332, 48), materials.trim, 0, 0, 0.012);

  for (let i = 0; i < 12; i += 1) {
    const tick = group(face, 'Stundenmarke', 0, 0, 0.012);
    tick.rotation.z = i * Math.PI / 6;
    box(tick, 'Strich', materials.dark, 0, 0.257, 0, 0.018, i % 3 === 0 ? 0.068 : 0.039, 0.012);
  }

  bar(face, 'Stundenzeiger', materials.dark, 0, 0, -0.125, 0.076, 0.037, 0.020, 0.025);
  bar(face, 'Minutenzeiger', materials.dark, 0, 0, 0.105, 0.191, 0.025, 0.020, 0.029);
  mesh(face, 'Zeigerachse', new THREE.CircleGeometry(0.036, 20), materials.accent, 0, 0, 0.043);
}

function makeTags(face, materials) {
  const tags = [
    { x: -0.31, y: 0.035, angle: -0.32, material: materials.ivory },
    { x: 0, y: -0.02, angle: 0.16, material: materials.accent },
    { x: 0.31, y: 0.035, angle: 0.36, material: materials.trim },
  ];

  for (const { x, y, angle, material } of tags) {
    const tag = group(face, 'Kofferanhänger', x, y);
    tag.rotation.z = angle;
    const shape = polygon([
      [-0.125, -0.215], [0.125, -0.215], [0.125, 0.12],
      [0.058, 0.215], [-0.058, 0.215], [-0.125, 0.12],
    ]);
    const hole = new THREE.Path();
    hole.absarc(0, 0.126, 0.039, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    relief(tag, 'Anhängerplatte', shape, material);
    for (let i = 0; i < 4; i += 1) {
      box(tag, 'Balken', materials.dark, -0.065 + i * 0.042, -0.097, 0.023, i % 2 ? 0.018 : 0.01, 0.11, 0.005);
    }
  }
}

function makeLandmarks(parent, materials) {
  const stand = group(parent, 'Landmarkenträger', 3.48, 0, -2.56);
  box(stand, 'Fundament', materials.dark, 0, 0.09, 0, 1.53, 0.18, 0.71);
  box(stand, 'Standsäule', materials.paint, 0, 0.76, 0, 0.45, 1.34, 0.37);
  box(stand, 'Reliefhalter', materials.steel, 0, 1.49, 0, 0.95, 0.22, 0.40);
  box(stand, 'Rahmen', materials.trim, 0, 1.96, 0, 1.44, 0.88, 0.24);
  box(stand, 'Tafel', materials.dark, 0, 1.96, 0, 1.32, 0.76, 0.258);

  const landmarks = {};
  for (const [key, build] of Object.entries({ a: makeCompass, b: makeClock, c: makeTags })) {
    const insert = group(stand, LANDMARK_NAMES[key], 0, 1.96);
    build(group(insert, 'Südseite', 0, 0, 0.132), materials);
    build(group(insert, 'Nordseite', 0, 0, -0.132, Math.PI), materials);
    landmarks[key] = insert;
  }
  return landmarks;
}

function routeSymbol(route, size) {
  if (route === 'west') return polygon([[0, size], [-size, 0], [0, -size], [size, 0]]);
  if (route === 'east') return polygon([[0, size], [-size, -size * 0.76], [size, -size * 0.76]]);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, size * 0.87, 0, Math.PI * 2);
  return shape;
}

function makeSignals(parent, materials, lamps) {
  const post = group(parent, 'Weichenzustandsanzeige', -3.48, 0, -2.56);
  box(post, 'Fuß', materials.dark, 0, 0.07, 0, 0.70, 0.14, 0.57);
  box(post, 'Mast', materials.paint, 0, 0.81, 0, 0.24, 1.48, 0.24);
  box(post, 'Anzeigengehäuse', materials.steel, 0, 1.77, 0, 0.68, 0.66, 0.30);
  box(post, 'Dunkelblende', materials.dark, 0, 1.77, 0, 0.60, 0.58, 0.32);

  const symbols = {};
  for (const route of Object.keys(ROUTE_COLORS)) {
    const symbol = group(post, route, 0, 1.77);
    const shape = routeSymbol(route, 0.22);
    relief(group(symbol, 'Südseite', 0, 0, 0.163), 'Signal', shape, lamps[route], 0, 0, 0.015);
    relief(group(symbol, 'Nordseite', 0, 0, -0.163, Math.PI), 'Signal', shape, lamps[route], 0, 0, 0.015);
    symbols[route] = symbol;
  }
  return symbols;
}

function makePath(route) {
  const point = (x, z) => new THREE.Vector3(x, BELT_Y, z);
  const path = new THREE.CurvePath();

  if (route === 'neutral') {
    path.add(new THREE.LineCurve3(point(0, -5), point(0, 5)));
  } else {
    const side = route === 'west' ? -1 : 1;
    path.add(new THREE.LineCurve3(point(0, -5), point(0, -HALF_LANE)));
    path.add(new THREE.QuadraticBezierCurve3(
      point(0, -HALF_LANE), point(0, 0), point(side * HALF_LANE, 0),
    ));
    path.add(new THREE.LineCurve3(point(side * HALF_LANE, 0), point(side * 7, 0)));
  }
  return path;
}

/**
 * Sortierweiche, 14 × 2,4 × 10 m. Lokaler Ursprung: Stationsmitte auf Bodenhöhe.
 * Zuführung bei (0, 1, −5); Übergaben bei (−7, 1, 0), (7, 1, 0) und (0, 1, 5).
 * Varianten: a = Nord, b = Mitte, c = Süd. Die Weiche startet neutral.
 * Bedienung, Freigabetakt und Wertung bleiben bei der Stationslogik.
 */
export function createRuecklaufSortierweiche(variant = 'a') {
  if (!hasKey(LANDMARK_NAMES, variant)) {
    throw new RangeError(`Unbekannte Landmarkenvariante: ${variant}`);
  }

  const root = new THREE.Group();
  root.name = 'RuecklaufSortierweiche';
  const materials = {
    paint: standard(0x2d505a, 0.56, 0.38),
    steel: standard(0x697c82, 0.45, 0.65),
    dark: standard(0x242c30),
    rubber: standard(0x202629, 0.91, 0.03),
    roller: standard(0x9faeb1, 0.43, 0.67),
    returnRoller: standard(0x667477, 0.60, 0.50),
    trim: standard(0xc1cbc7, 0.51, 0.30),
    ivory: standard(0xe9e3ca, 0.66, 0.05),
    accent: standard(0xe27f4a, 0.58, 0.12),
  };
  const lamps = {};
  for (const [route, color] of Object.entries(ROUTE_COLORS)) {
    lamps[route] = new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: 0.42, roughness: 0.48,
    });
  }

  makeRun(root, 'Zuführung', materials, 0, -3.1, Math.PI, 3.8);
  makeRun(root, 'Auslauf West', materials, -4.1, 0, -Math.PI / 2, 5.8);
  makeRun(root, 'Auslauf Ost', materials, 4.1, 0, Math.PI / 2, 5.8);
  const returnRun = makeRun(root, 'Neutralrücklauf', materials, 0, 3.1, 0, 3.8, true);

  for (const side of [-1, 1]) {
    box(returnRun, 'Rücklaufportal – Pfosten', materials.dark, side * 1.13, 1.28, 1.54, 0.14, 0.70, 0.72);
  }
  box(returnRun, 'Rücklaufportal – Blende', materials.paint, 0, 1.72, 1.54, 2.4, 0.19, 0.72);
  for (const [z, yaw] of [[1.174, Math.PI], [1.906, 0]]) {
    const sign = group(returnRun, 'Neutralzeichen', 0, 1.72, z, yaw);
    relief(sign, 'Grauer Kreis', routeSymbol('neutral', 0.092), lamps.neutral, 0, 0, 0.008);
  }

  box(root, 'Weichensockel', materials.dark, 0, 0.27, 0, 1.72, 0.54, 1.72);
  box(root, 'Weichenkasten', materials.paint, 0, 0.66, 0, 2.4, 0.46, 2.4);
  box(root, 'Umlenkplatte', materials.rubber, 0, 0.945, 0, 2.4, 0.11, 2.4);

  const dial = group(root, 'Richtungsanzeiger', 0, BELT_Y + 0.003);
  const rim = mesh(dial, 'Skalenring', new THREE.RingGeometry(0.803, 0.825, 48), materials.steel);
  rim.rotation.x = -Math.PI / 2;
  rim.castShadow = false;
  const arrow = mesh(
    dial, 'Richtungspfeil',
    new THREE.ShapeGeometry(polygon([
      [0, -0.70], [0.29, -0.17], [0.115, -0.17], [0.115, 0.48],
      [-0.115, 0.48], [-0.115, -0.17], [-0.29, -0.17],
    ])),
    lamps.neutral, 0, 0.001, 0,
  );
  arrow.rotation.x = -Math.PI / 2;
  arrow.castShadow = false;

  const landmarks = makeLandmarks(root, materials);
  const signals = makeSignals(root, materials, lamps);
  const paths = { west: makePath('west'), east: makePath('east'), neutral: makePath('neutral') };
  let activeRoute = 'neutral';
  let activeLandmark = variant;

  function checkRoute(route) {
    if (!hasKey(ROUTE_COLORS, route)) throw new RangeError(`Unbekannter Weichenweg: ${route}`);
  }

  function setRoute(route) {
    checkRoute(route);
    activeRoute = route;
    dial.rotation.y = route === 'west' ? -Math.PI / 2 : route === 'east' ? Math.PI / 2 : 0;
    arrow.material = lamps[route];
    for (const key of Object.keys(signals)) signals[key].visible = key === route;
  }

  function setLandmark(key) {
    if (!hasKey(LANDMARK_NAMES, key)) throw new RangeError(`Unbekannte Landmarkenvariante: ${key}`);
    activeLandmark = key;
    for (const id of Object.keys(landmarks)) landmarks[id].visible = id === key;
  }

  root.userData.setRoute = setRoute;
  root.userData.getRoute = () => activeRoute;
  root.userData.setLandmark = setLandmark;
  root.userData.getLandmark = () => activeLandmark;

  // Eigene Kurveninstanz für die Übergabe an ein externes Transportsystem.
  root.userData.getRoutePath = (route = activeRoute) => {
    checkRoute(route);
    return makePath(route);
  };

  // Gepäck als direktes Kind der Weiche, mit Ursprung an der Unterkante und +Z
  // nach vorn. Den bei der Freigabe gelesenen Weg bis zur Übergabe mitgeben.
  root.userData.placeLuggage = (luggage, progress, route = activeRoute) => {
    checkRoute(route);
    if (luggage.parent !== root) throw new Error('Gepäck muss ein direktes Kind der Weiche sein.');
    if (!Number.isFinite(progress)) throw new TypeError('Gepäckfortschritt muss endlich sein.');

    const t = THREE.MathUtils.clamp(progress, 0, 1);
    const path = paths[route];
    const tangent = path.getTangent(t);
    path.getPoint(t, luggage.position);
    luggage.quaternion.setFromAxisAngle(Y_AXIS, Math.atan2(tangent.x, tangent.z));
    return luggage;
  };

  setLandmark(variant);
  setRoute('neutral');
  return root;
}
