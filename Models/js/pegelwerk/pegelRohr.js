import * as THREE from 'three';

const TEAM = {
  petrol: { color: '#007F86', symbol: 'Dreieck' },
  koralle: { color: '#FF795E', symbol: 'Quadrat' },
};

// Segmentfolge: oben, rechts oben, rechts unten, unten,
// links unten, links oben, Mitte.
const DIGITS = ['1111110', '0110000', '1101101', '1111001', '0110011'];

/**
 * Pegelrohr, 0,6 × 0,6 × 3,5 m, mit Standfläche bei y = 0.
 * a = Westportal (Petrol), b = Ostportal (Koralle).
 * Die Anzeigen sind aus beiden Richtungen entlang der lokalen X-Achse lesbar.
 * Die Platzierung an der Portalaußenseite übernimmt das Level.
 *
 * Zu Beginn und während der Spielzeit bleibt das Rohr neutral.
 * Nur bei der Auswertung showResult(petrolGebot, koralleGebot) aufrufen.
 * Vor der nächsten Spielzeit clearResult() aufrufen.
 */
export function createPegelRohr(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Pegelrohr: Variante muss 'a' oder 'b' sein.");
  }

  const ownTeam = variant === 'a' ? 'petrol' : 'koralle';
  const root = new THREE.Group();
  root.name = `Pegelrohr_${variant === 'a' ? 'West' : 'Ost'}`;

  const steel = new THREE.MeshStandardMaterial({
    color: '#45565B',
    metalness: 0.65,
    roughness: 0.42,
  });
  const fittings = new THREE.MeshStandardMaterial({
    color: '#708185',
    metalness: 0.55,
    roughness: 0.38,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: '#26353A',
    metalness: 0.4,
    roughness: 0.55,
  });
  const panel = new THREE.MeshBasicMaterial({ color: '#111A1E' });
  const idle = new THREE.MeshBasicMaterial({ color: '#405054' });
  const white = new THREE.MeshBasicMaterial({ color: '#F2F5F3' });
  const teamMaterial = {
    petrol: new THREE.MeshBasicMaterial({ color: TEAM.petrol.color }),
    koralle: new THREE.MeshBasicMaterial({ color: TEAM.koralle.color }),
  };

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function cylinder(radius, height, y, material) {
    return addMesh(
      root,
      new THREE.CylinderGeometry(radius, radius, height, 32),
      material,
      0,
      y,
    );
  }

  cylinder(0.30, 0.16, 0.08, fittings);
  cylinder(0.27, 0.13, 0.205, housing);
  cylinder(0.238, 2.48, 1.40, steel);
  cylinder(0.275, 0.09, 0.35, fittings);
  cylinder(0.275, 0.09, 2.51, fittings);
  cylinder(0.29, 0.13, 2.65, fittings);

  addMesh(root, new THREE.BoxGeometry(0.56, 0.74, 0.56), housing, 0, 3.06);
  addMesh(root, new THREE.BoxGeometry(0.60, 0.08, 0.60), fittings, 0, 3.46);

  function polygon(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }

  const segmentGeometry = polygon([
    [-0.071, 0],
    [-0.056, -0.014],
    [0.056, -0.014],
    [0.071, 0],
    [0.056, 0.014],
    [-0.056, 0.014],
  ]);
  const triangleGeometry = polygon([
    [-0.091, -0.063],
    [0.091, -0.063],
    [0, 0.095],
  ]);
  const squareGeometry = new THREE.PlaneGeometry(0.148, 0.148);
  const equalsGeometry = new THREE.PlaneGeometry(0.151, 0.026);
  const displayGeometry = new THREE.PlaneGeometry(0.46, 0.62);
  const gaugeGeometry = new THREE.BoxGeometry(0.214, 1.80, 0.072);
  const barGeometry = new THREE.PlaneGeometry(0.154, 0.105);

  function createFace(direction) {
    const face = new THREE.Group();
    face.rotation.y = direction * Math.PI / 2;
    root.add(face);

    const display = new THREE.Group();
    display.position.set(0, 3.06, 0.281);
    face.add(display);
    addMesh(display, displayGeometry, panel);

    const digit = new THREE.Group();
    digit.position.set(0, 0.109, 0.003);
    display.add(digit);

    const segmentPositions = [
      [0, 0.144, 0],
      [0.079, 0.072, Math.PI / 2],
      [0.079, -0.072, Math.PI / 2],
      [0, -0.144, 0],
      [-0.079, -0.072, Math.PI / 2],
      [-0.079, 0.072, Math.PI / 2],
      [0, 0, 0],
    ];
    const segments = segmentPositions.map(([x, y, rotation]) => {
      const segment = addMesh(digit, segmentGeometry, white, x, y);
      segment.rotation.z = rotation;
      return segment;
    });

    const symbols = new THREE.Group();
    symbols.position.set(0, -0.18, 0.003);
    display.add(symbols);

    const petrol = addMesh(symbols, triangleGeometry, teamMaterial.petrol);
    petrol.name = TEAM.petrol.symbol;
    const koralle = addMesh(symbols, squareGeometry, teamMaterial.koralle);
    koralle.name = TEAM.koralle.symbol;
    const tie = new THREE.Group();
    tie.name = 'Gleichstand';
    addMesh(tie, equalsGeometry, white, 0, 0.030);
    addMesh(tie, equalsGeometry, white, 0, -0.030);
    symbols.add(tie);

    addMesh(face, gaugeGeometry, housing, 0, 1.43, 0.235);
    const bars = Array.from({ length: 4 }, (_, index) =>
      addMesh(face, barGeometry, idle, 0, 0.80 + index * 0.42, 0.273),
    );

    return { segments, petrol, koralle, tie, bars };
  }

  const faces = [createFace(-1), createFace(1)];

  function clearResult() {
    for (const face of faces) {
      for (const segment of face.segments) segment.visible = false;
      face.petrol.visible = false;
      face.koralle.visible = false;
      face.tie.visible = false;
      for (const bar of face.bars) bar.material = idle;
    }
  }

  function showResult(petrolBid, koralleBid) {
    if (
      ![petrolBid, koralleBid].every(
        (bid) => Number.isInteger(bid) && bid >= 0 && bid <= 4,
      )
    ) {
      throw new RangeError('Pegelrohr: Beide Gebote müssen Ganzzahlen von 0 bis 4 sein.');
    }

    const value = ownTeam === 'petrol' ? petrolBid : koralleBid;
    const digit = DIGITS[value];

    for (const face of faces) {
      face.segments.forEach((segment, index) => {
        segment.visible = digit[index] === '1';
      });
      face.petrol.visible = petrolBid > koralleBid;
      face.koralle.visible = koralleBid > petrolBid;
      face.tie.visible = petrolBid === koralleBid;
      face.bars.forEach((bar, index) => {
        bar.material = index < value ? teamMaterial[ownTeam] : idle;
      });
    }
  }

  root.userData.team = ownTeam;
  root.userData.showResult = showResult;
  root.userData.clearResult = clearResult;
  clearResult();

  return root;
}
