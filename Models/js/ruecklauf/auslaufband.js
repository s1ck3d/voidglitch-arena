import * as THREE from 'three';

export function createRuecklaufAuslaufband(variant = 'a') {
  const east = variant === 'b';
  const direction = east ? 1 : -1;
  const length = 10;
  const height = 1;
  const width = 2.4;
  const beltY = 0.82;
  const beltWidth = 1.88;
  const drumRadius = 0.21;
  const drumX = length / 2 - drumRadius;
  const drumY = beltY - drumRadius;
  const flatLength = 2 * drumX;

  const group = new THREE.Group();
  group.name = `Ruecklauf_Auslaufband_${east ? 'Ost' : 'West'}`;
  group.userData = {
    variant: east ? 'b' : 'a',
    dimensions: { x: length, y: height, z: width },
    cargoDirection: { x: direction, y: 0, z: 0 },
    beltSurfaceY: beltY,
    movesPlayers: false,
  };

  // Das Modell läuft intern nach +X. Der Ursprung liegt mittig auf dem Boden.
  const model = new THREE.Group();
  model.rotation.y = east ? 0 : Math.PI;
  group.add(model);

  const frame = new THREE.MeshStandardMaterial({
    color: 0x34434d,
    metalness: 0.48,
    roughness: 0.44,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x8998a0,
    metalness: 0.64,
    roughness: 0.38,
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x20282d,
    roughness: 0.94,
  });
  const tread = new THREE.MeshStandardMaterial({
    color: 0x333e44,
    roughness: 0.92,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: east ? 0xffbd38 : 0x3562ff,
    roughness: 0.55,
  });

  function mesh(geometry, material, x, y, z, castShadow = true) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = castShadow;
    part.receiveShadow = true;
    model.add(part);
    return part;
  }

  function box(sx, sy, sz, x, y, z, material) {
    return mesh(new THREE.BoxGeometry(sx, sy, sz), material, x, y, z);
  }

  // Vier Standfüße, zwei Querträger und zwei durchgehende Längsträger.
  for (const x of [-3.85, 3.85]) {
    box(0.26, 0.15, 2.16, x, 0.43, 0, frame);
    for (const z of [-0.84, 0.84]) {
      box(0.58, 0.06, 0.45, x, 0.03, z, steel);
      box(0.25, 0.46, 0.23, x, 0.29, z, frame);
    }
  }

  const railWidth = 0.14;
  const railZ = (width - railWidth) / 2;
  for (const side of [-1, 1]) {
    const z = side * railZ;
    box(length, 0.18, 0.18, 0, 0.56, side * 1.06, frame);
    for (const x of [-4.65, -2.35, 0, 2.35, 4.65]) {
      box(0.15, 0.31, 0.12, x, 0.79, z, frame);
    }
    box(length, 0.06, railWidth, 0, 0.968, z, steel);
  }

  // Obergurt, Untergurt und Umlenktrommeln lassen beide Stirnseiten offen.
  box(flatLength, 0.055, beltWidth, 0, beltY - 0.0275, 0, rubber);
  box(flatLength, 0.04, beltWidth, 0, drumY - drumRadius + 0.02, 0, rubber);

  const drumGeometry = new THREE.CylinderGeometry(
    drumRadius, drumRadius, beltWidth, 48,
  );
  const hubGeometry = new THREE.CylinderGeometry(0.115, 0.115, 0.11, 24);
  for (const x of [-drumX, drumX]) {
    mesh(drumGeometry, rubber, x, drumY, 0).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      mesh(hubGeometry, steel, x, drumY, side * 0.985).rotation.x = Math.PI / 2;
    }
  }

  // Feststehende Richtungspfeile auf beiden Führungsleisten.
  const arrow = new THREE.Shape();
  arrow.moveTo(-0.27, -0.018);
  arrow.lineTo(0.055, -0.018);
  arrow.lineTo(0.055, -0.048);
  arrow.lineTo(0.27, 0);
  arrow.lineTo(0.055, 0.048);
  arrow.lineTo(0.055, 0.018);
  arrow.lineTo(-0.27, 0.018);
  arrow.closePath();

  const arrowGeometry = new THREE.ShapeGeometry(arrow);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    for (const z of [-railZ, railZ]) {
      mesh(arrowGeometry, accent, x, height, z, false).rotation.x = -Math.PI / 2;
    }
  }

  const stripeCount = 24;
  const stripePitch = flatLength / stripeCount;
  const stripeWidth = 0.032;
  const stripeGeometry = new THREE.PlaneGeometry(1, beltWidth - 0.08);
  stripeGeometry.rotateX(-Math.PI / 2);
  const stripes = Array.from({ length: stripeCount + 1 }, () =>
    mesh(stripeGeometry, tread, 0, beltY + 0.001, 0, false),
  );

  // Optionale Animation: absolute Bandstrecke in Metern, ohne Einfluss auf Figuren.
  group.setBeltTravel = function setBeltTravel(distance = 0) {
    if (!Number.isFinite(distance)) return;
    const offset = THREE.MathUtils.euclideanModulo(distance, stripePitch);
    for (let i = 0; i < stripes.length; i++) {
      const center = -drumX + i * stripePitch + offset - stripePitch / 2;
      const start = Math.max(-drumX, center - stripeWidth / 2);
      const end = Math.min(drumX, center + stripeWidth / 2);
      const stripe = stripes[i];
      stripe.visible = end > start;
      if (stripe.visible) {
        stripe.position.x = (start + end) / 2;
        stripe.scale.x = end - start;
      }
    }
  };

  // Lokaler Gepäckpfad: 0 an der Weiche, 1 an der Rückgabemulde.
  // Der Aufrufer steuert den Fortschritt und setzt die Position des Gepäckstücks.
  group.getCargoPosition = function getCargoPosition(
    progress,
    target = new THREE.Vector3(),
  ) {
    const t = THREE.MathUtils.clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
    return target.set(direction * (t - 0.5) * length, beltY, 0);
  };

  group.setBeltTravel(0);
  return group;
}