import * as THREE from 'three';

const HOLD_SECONDS = 2;
const SEGMENTS = 10;

const TEAMS = {
  a: { side: 'west', color: 0x3562ff },
  b: { side: 'east', color: 0xffbd38 },
};

const FONT = {
  '2': [14, 17, 1, 2, 4, 8, 31],
  A: [14, 17, 17, 31, 17, 17, 17],
  Ä: [10, 0, 14, 17, 31, 17, 17],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
};

function addMesh(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function box(parent, material, x, y, z, width, height, depth) {
  return addMesh(parent, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
}

function label(parent, text, material, x, y, z, pixel) {
  const positions = [];
  const halfWidth = (text.length * 6 - 1) * pixel / 2;
  const fill = pixel * 0.86;

  for (let i = 0; i < text.length; i++) {
    const rows = FONT[text[i]];
    if (!rows) continue;

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (!(rows[row] & (1 << (4 - col)))) continue;
        const left = (i * 6 + col) * pixel - halfWidth;
        const bottom = (3 - row) * pixel - fill / 2;
        const right = left + fill;
        const top = bottom + fill;
        positions.push(
          left, bottom, 0, right, bottom, 0, right, top, 0,
          left, bottom, 0, right, top, 0, left, top, 0,
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return addMesh(parent, geometry, material, x, y, z);
}

function teamMark(parent, variant, material, x, y, z, size) {
  const r = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, r);
  if (variant === 'a') {
    shape.lineTo(-r, 0);
    shape.lineTo(0, -r);
    shape.lineTo(r, 0);
  } else {
    shape.lineTo(-r, -r * 0.75);
    shape.lineTo(r, -r * 0.75);
  }
  shape.closePath();
  return addMesh(parent, new THREE.ShapeGeometry(shape), material, x, y, z);
}

/**
 * Bedienpult mit Bodenursprung und Außenmaßen 2 × 1,2 × 1,6 m.
 * a: West/Saphir, Bedienseite −X. b: Ost/Safran, Bedienseite +X.
 *
 * group.setState({ phase, holdSeconds, lockedBy }) übernimmt die Anzeige
 * von der Stationslogik. Phasen: closed, open, contested, locked.
 * holdSeconds ist die laufende, ununterbrochene Haltezeit dieses Pults.
 * lockedBy ist bei locked 'a', 'b' oder null (Team nicht angegeben).
 * Das Modul verarbeitet keine Eingaben, startet keine Timer und wertet nicht.
 * Der benannte Kindknoten „Interaktionspunkt“ markiert die Bedientaste.
 */
export function createRuecklaufBedienpult(variant = 'a') {
  if (variant !== 'a' && variant !== 'b') {
    throw new RangeError("Bedienpult: variant muss 'a' oder 'b' sein.");
  }
  const team = TEAMS[variant];
  const group = new THREE.Group();
  group.name = `RuecklaufBedienpult-${team.side}`;
  group.userData.variant = variant;
  group.userData.teamSide = team.side;

  const housing = new THREE.Group();
  housing.rotation.y = variant === 'b' ? Math.PI : 0;
  group.add(housing);

  const metal = new THREE.MeshStandardMaterial({
    color: 0x344350, roughness: 0.55, metalness: 0.48,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0x19232d, roughness: 0.83, metalness: 0.2,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x778997, roughness: 0.46, metalness: 0.65,
  });
  const teamPaint = new THREE.MeshStandardMaterial({
    color: team.color, emissive: team.color, emissiveIntensity: 0.18, roughness: 0.54,
  });
  const face = new THREE.MeshBasicMaterial({ color: 0x0d151d });
  const lettering = new THREE.MeshBasicMaterial({ color: 0xc3d1dd });
  const symbolInk = new THREE.MeshBasicMaterial({ color: 0x0d1722 });

  box(housing, trim, 0, 0.06, 0, 2, 0.12, 1.6);
  box(housing, steel, 0, 0.145, 0, 1.85, 0.05, 1.47);
  box(housing, metal, 0.11, 0.45, 0, 1.38, 0.56, 1.28);
  box(housing, trim, -0.59, 0.445, 0, 0.05, 0.37, 0.98);
  box(housing, teamPaint, -0.621, 0.57, 0, 0.014, 0.054, 0.91);
  for (let i = 0; i < 6; i++) {
    box(housing, steel, -0.621, 0.4, (i - 2.5) * 0.137, 0.012, 0.11, 0.065);
  }
  box(housing, metal, 0.24, 0.695, 0, 0.62, 0.45, 1.25);
  box(housing, steel, 0.67, 1.165, 0, 0.12, 0.07, 1.32);
  for (const side of [-1, 1]) {
    box(housing, trim, 0.67, 0.8, side * 0.589, 0.12, 0.66, 0.14);
  }

  // Lokales X der Bedienfläche zeigt aus Bedienersicht nach rechts,
  // lokales Y nach oben auf der Schräge, lokales Z aus der Oberfläche.
  const panel = new THREE.Group();
  const angle = THREE.MathUtils.degToRad(23);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  panel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(c, s, 0),
    new THREE.Vector3(-s, c, 0),
  ));
  panel.position.set(-0.13, 0.97, 0);
  housing.add(panel);
  box(panel, metal, 0, 0, 0, 1.46, 0.84, 0.10);
  box(panel, trim, 0, 0, 0.052, 1.414, 0.785, 0.016);
  box(panel, face, 0, 0, 0.061, 1.365, 0.729, 0.010);

  function makeStatus(name, title, x, color) {
    const tile = new THREE.Group();
    tile.name = `Anzeige-${name}`;
    tile.position.set(x, 0.21, 0.07);
    panel.add(tile);
    const background = new THREE.MeshBasicMaterial({ color: 0x18242e });
    const ink = new THREE.MeshBasicMaterial({ color: 0x80929f });
    box(tile, background, 0, 0, 0, 0.427, 0.266, 0.008);
    label(tile, title, ink, 0, -0.065, 0.007, 0.0056);
    return { tile, background, ink, color };
  }

  const open = makeStatus('offen', 'OFFEN', -0.462, 0x63ecd0);
  addMesh(open.tile, new THREE.RingGeometry(0.034, 0.046, 28), open.ink, 0, 0.046, 0.007);

  const contested = makeStatus('umkämpft', 'UMKÄMPFT', 0, 0xff9075);
  for (const sign of [-1, 1]) {
    const stroke = box(contested.tile, contested.ink, 0, 0.046, 0.008, 0.102, 0.013, 0.004);
    stroke.rotation.z = sign * Math.PI / 4;
  }

  const locked = makeStatus('verriegelt', 'VERRIEGELT', 0.462, 0xe6edf5);
  addMesh(
    locked.tile,
    new THREE.RingGeometry(0.020, 0.030, 24, 1, 0, Math.PI),
    locked.ink, -0.042, 0.059, 0.007,
  );
  box(locked.tile, locked.ink, -0.042, 0.039, 0.008, 0.080, 0.046, 0.004);
  const westLock = teamMark(locked.tile, 'a', locked.ink, 0.068, 0.05, 0.007, 0.084);
  const eastLock = teamMark(locked.tile, 'b', locked.ink, 0.068, 0.05, 0.007, 0.084);

  const progressPanel = new THREE.Group();
  progressPanel.name = 'Haltefortschritt';
  progressPanel.position.set(-0.18, -0.19, 0.07);
  panel.add(progressPanel);
  box(progressPanel, face, 0, 0, 0, 0.982, 0.31, 0.008);
  label(progressPanel, 'HALTEZEIT', lettering, 0, 0.094, 0.008, 0.0068);
  const holdTime = label(progressPanel, '2 S', lettering, 0, -0.107, 0.008, 0.0058);
  const closedText = label(progressPanel, 'PULT ZU', lettering, 0, -0.107, 0.008, 0.0058);

  const trough = new THREE.MeshBasicMaterial({ color: 0x2a3947 });
  const progressInk = new THREE.MeshBasicMaterial({ color: team.color });
  const bars = [];
  const barWidth = 0.078;
  for (let i = 0; i < SEGMENTS; i++) {
    const x = (i - (SEGMENTS - 1) / 2) * 0.092;
    box(progressPanel, trough, x, -0.012, 0.007, barWidth, 0.072, 0.006);
    const fill = box(progressPanel, progressInk, x, -0.012, 0.012, barWidth, 0.072, 0.004);
    bars.push({ fill, left: x - barWidth / 2 });
  }

  function buttonPart(material, radius, depth, z) {
    const part = addMesh(
      panel, new THREE.CylinderGeometry(radius, radius, depth, 32),
      material, 0.512, -0.193, z,
    );
    part.rotation.x = Math.PI / 2;
    return part;
  }

  buttonPart(steel, 0.147, 0.030, 0.076);
  buttonPart(trim, 0.127, 0.028, 0.094);
  buttonPart(teamPaint, 0.106, 0.036, 0.11).name = 'Bedientaste';
  teamMark(panel, variant, symbolInk, 0.512, -0.193, 0.129, 0.118);

  const interactionPoint = new THREE.Object3D();
  interactionPoint.name = 'Interaktionspunkt';
  interactionPoint.position.set(0.512, -0.193, 0.129);
  panel.add(interactionPoint);

  housing.traverse((object) => {
    if (object.isMesh && object.material.isMeshStandardMaterial) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  function showStatus(status, active, accent = status.color) {
    status.background.color.setHex(0x18242e);
    if (active) {
      status.background.color.lerp(status.ink.color.setHex(accent), 0.17);
    } else {
      status.ink.color.setHex(0x80929f);
    }
  }

  group.setState = function setState({
    phase = 'closed',
    holdSeconds = 0,
    lockedBy = null,
  } = {}) {
    if (phase !== 'closed' && phase !== 'open' && phase !== 'contested' && phase !== 'locked') {
      throw new RangeError(`Bedienpult: unbekannte Phase '${phase}'.`);
    }
    if (phase === 'locked' && lockedBy !== null && lockedBy !== 'a' && lockedBy !== 'b') {
      throw new RangeError("Bedienpult: lockedBy muss 'a', 'b' oder null sein.");
    }

    const isLocked = phase === 'locked';
    const owner = isLocked && lockedBy !== null ? TEAMS[lockedBy] : null;

    showStatus(open, phase === 'open');
    showStatus(contested, phase === 'contested');
    showStatus(locked, isLocked, owner ? owner.color : locked.color);
    westLock.visible = isLocked && lockedBy === 'a';
    eastLock.visible = isLocked && lockedBy === 'b';
    holdTime.visible = phase !== 'closed';
    closedText.visible = phase === 'closed';

    let progress = 0;
    if (phase === 'open' && Number.isFinite(holdSeconds)) {
      progress = THREE.MathUtils.clamp(holdSeconds / HOLD_SECONDS, 0, 1);
    } else if (isLocked && lockedBy === variant) {
      progress = 1;
    }

    bars.forEach(({ fill, left }, i) => {
      const fraction = THREE.MathUtils.clamp(progress * SEGMENTS - i, 0, 1);
      fill.visible = fraction > 0;
      fill.scale.x = fraction;
      fill.position.x = left + barWidth * fraction / 2;
    });
  };

  group.setState();
  return group;
}