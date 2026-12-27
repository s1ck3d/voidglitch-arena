import * as THREE from 'three';

const SPEED = 2;
const PUSH_RADIUS_SQ = 6 ** 2;
const STREET_Y_TOLERANCE = 0.1;

const STATE_COLOR = {
  idle: 0xd1e4f2,
  moving: 0x52eda6,
  contested: 0xffb341,
};

const PALETTES = {
  a: { wood: 0x784627, alternate: 0x95613a, frame: 0x302019 },
  b: { wood: 0x9c754c, alternate: 0xb58e60, frame: 0x473024 },
};

/**
 * Nicht blockierender Zugschlitten (3 × 1,6 × 2,2 m).
 * Ursprung: Schlittenmitte auf Straßenhöhe. X ist die Fahrtrichtung.
 *
 * update(dt, players) erwartet Sekunden und aktive Spielfiguren als Iterable
 * von { team: 'west' | 'east', position: { x, y, z } }. Die Position ist
 * der Fußpunkt in Levelkoordinaten. Der Schlitten hängt direkt im Levelraum.
 *
 * Die Zielbucht wertet position.x aus. Nach Erreichen eines Ziels bleibt
 * der Schlitten bis zum nächsten reset() dort.
 *
 * options.goalX überschreibt die Zielweite (Standard 32; die vergrößerte
 * Karte Schneekehre nutzt 38,4 = 32 × 1,2).
 */
export function createSchneekehreZugschlitten(variant = 'a', options = {}) {
  const GOAL_X = Number.isFinite(options.goalX) ? options.goalX : 32;
  const palette = variant === 'b' ? PALETTES.b : PALETTES.a;
  const sled = new THREE.Group();
  sled.name = 'schneekehre-zugschlitten';
  sled.userData = {
    collidable: false,
    colliders: [],
    state: 'idle',
    direction: 0,
  };

  const wood = new THREE.MeshStandardMaterial({
    color: palette.wood,
    roughness: 0.88,
  });
  const alternateWood = new THREE.MeshStandardMaterial({
    color: palette.alternate,
    roughness: 0.88,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: palette.frame,
    roughness: 0.84,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x526170,
    metalness: 0.65,
    roughness: 0.4,
  });
  const housing = new THREE.MeshStandardMaterial({
    color: 0x18242e,
    roughness: 0.72,
  });
  const signal = new THREE.MeshStandardMaterial({
    color: STATE_COLOR.idle,
    emissive: STATE_COLOR.idle,
    emissiveIntensity: 0.65,
    roughness: 0.55,
  });
  const symbol = new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle });

  function mesh(geometry, material, x, y, z, parent = sled, shadows = true) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = shadows;
    part.receiveShadow = shadows;
    parent.add(part);
    return part;
  }

  function box(w, h, d, material, x, y, z, parent = sled, shadows = true) {
    return mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent, shadows);
  }

  // An beiden Enden gleich aufgebogene Kufen für die Fahrt in beide Richtungen.
  const runner = new THREE.Shape();
  runner.moveTo(-1.5, 0.3);
  runner.quadraticCurveTo(-1.4, 0, -1.18, 0);
  runner.lineTo(1.18, 0);
  runner.quadraticCurveTo(1.4, 0, 1.5, 0.3);
  runner.lineTo(1.5, 0.43);
  runner.quadraticCurveTo(1.38, 0.15, 1.14, 0.15);
  runner.lineTo(-1.14, 0.15);
  runner.quadraticCurveTo(-1.38, 0.15, -1.5, 0.43);
  runner.closePath();

  const runnerGeometry = new THREE.ExtrudeGeometry(runner, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 12,
  });
  runnerGeometry.translate(0, 0, -0.08);

  for (const z of [-1.02, 1.02]) {
    mesh(runnerGeometry, steel, 0, 0, z);
    box(2.08, 0.18, 0.14, frame, 0, 0.54, z);
    for (const x of [-0.85, 0, 0.85]) {
      box(0.19, 0.39, 0.14, frame, x, 0.34, z);
      box(0.23, 0.07, 0.16, steel, x, 0.21, z);
    }
  }

  const boltGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.025, 10);
  for (const x of [-0.94, 0.94]) {
    box(0.21, 0.16, 2.08, frame, x, 0.59, 0);
    for (const z of [-0.76, 0.76]) {
      box(0.14, 0.29, 0.14, steel, x, 0.85, z);
      mesh(boltGeometry, steel, x, 1.0525, z);
    }
    box(0.17, 0.13, 1.72, frame, x, 0.99, 0);
  }

  for (let i = 0; i < 5; i += 1) {
    box(2.31, 0.12, 0.34, i % 2 ? alternateWood : wood, 0, 0.72, (i - 2) * 0.36);
  }

  // Die Leuchte ist rundum sichtbar. Die Zeichen zeigen den Zustand auch
  // ohne Farberkennung: Strich = Stillstand, Pfeil = Fahrt, Kreuz = umkämpft.
  box(0.31, 0.42, 0.3, frame, 0, 0.98, 0);
  box(0.68, 0.32, 0.44, housing, 0, 1.31, 0);
  box(0.5, 0.11, 0.36, signal, 0, 1.465, 0);
  box(0.57, 0.08, 0.42, steel, 0, 1.56, 0);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.24, -0.035);
  arrowShape.lineTo(0.025, -0.035);
  arrowShape.lineTo(0.025, -0.105);
  arrowShape.lineTo(0.24, 0);
  arrowShape.lineTo(0.025, 0.105);
  arrowShape.lineTo(0.025, 0.035);
  arrowShape.lineTo(-0.24, 0.035);
  arrowShape.closePath();
  const arrowGeometry = new THREE.ShapeGeometry(arrowShape);

  const displays = [-1, 1].map((side) => {
    const face = new THREE.Group();
    face.position.set(0, 1.31, side * 0.224);
    face.rotation.y = side === 1 ? 0 : Math.PI;
    sled.add(face);

    const idle = box(0.33, 0.06, 0.01, symbol, 0, 0, 0, face, false);
    const moving = mesh(arrowGeometry, symbol, 0, 0, 0, face, false);
    const contested = new THREE.Group();
    face.add(contested);
    for (const angle of [-Math.PI / 4, Math.PI / 4]) {
      const bar = box(0.27, 0.054, 0.01, symbol, 0, 0, 0, contested, false);
      bar.rotation.z = angle;
    }
    return { side, idle, moving, contested };
  });

  function showState(state, direction = 0) {
    sled.userData.state = state;
    sled.userData.direction = direction;
    const color = STATE_COLOR[state];
    signal.color.setHex(color);
    signal.emissive.setHex(color);
    symbol.color.setHex(color);

    for (const display of displays) {
      display.idle.visible = state === 'idle';
      display.moving.visible = state === 'moving';
      display.contested.visible = state === 'contested';
      display.moving.rotation.z = direction * display.side < 0 ? Math.PI : 0;
    }
  }

  sled.reset = function reset() {
    sled.position.set(0, 0, 0);
    showState('idle');
  };

  sled.update = function update(dt, players = []) {
    if (!Number.isFinite(dt) || dt < 0) return;
    if (Math.abs(sled.position.x) >= GOAL_X) {
      showState('idle');
      return;
    }

    let west = false;
    let east = false;
    for (const player of players) {
      if (!player || player.alive === false) continue;
      const { team, position } = player;
      if (team !== 'west' && team !== 'east') continue;
      if (!position || !Number.isFinite(position.y)) continue;
      if (Math.abs(position.y) > STREET_Y_TOLERANCE) continue;

      const dx = position.x - sled.position.x;
      const dz = position.z - sled.position.z;
      if (!(dx * dx + dz * dz <= PUSH_RADIUS_SQ)) continue;

      if (team === 'west') west = true;
      else east = true;
      if (west && east) break;
    }

    if (west && east) {
      showState('contested');
    } else if (!west && !east) {
      showState('idle');
    } else {
      const direction = west ? 1 : -1;
      sled.position.x = THREE.MathUtils.clamp(
        sled.position.x + direction * SPEED * dt,
        -GOAL_X,
        GOAL_X,
      );
      if (Math.abs(sled.position.x) === GOAL_X) showState('idle');
      else showState('moving', direction);
    }
  };

  sled.reset();
  return sled;
}
