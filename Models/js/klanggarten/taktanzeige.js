// klanggarten-ring-display.js
import * as THREE from 'three';

const SWEEP_SEGMENTS = 96;
const SECONDS_PER_ECHO = 4;
const COLORS = {
  west: 0x36b8b2,
  east: 0xef67c6,
  neutral: 0xffffff,
};
const DIGITS = [
  'abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg',
  'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg',
];

/**
 * Taktanzeige, vor der Drehung 2,40 × 0,60 × 0,18 m.
 * Der Ursprung liegt mittig an der Unterkante. Die Standardplatzierung
 * gilt im Kartenkoordinatensystem: 3,30 m über der Lauffläche bei y = 0,20 m.
 *
 * Die Moduslogik aktualisiert die Anzeige über group.userData.setState:
 *   { phase: 'neutral' }
 *   { phase: 'activating', team: 'west' | 'east', progress: 0 … 1 }
 *   { phase: 'active', team: 'west' | 'east', remainingSeconds: 0 … 4 }
 */
export function createKlanggartenRingDisplay(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten Taktanzeige';
  group.position.y = 0.20 + 3.30;
  group.rotation.y = Math.PI / 2; // Die beiden Sichtflächen zeigen nach Ost und West.

  const brass = variant === 'b';
  const frame = new THREE.MeshStandardMaterial({
    color: brass ? 0xa78a53 : 0xd8c5a3,
    roughness: brass ? 0.56 : 0.88,
    metalness: brass ? 0.65 : 0,
  });
  const panel = new THREE.MeshStandardMaterial({
    color: 0x211f28,
    roughness: 0.9,
  });

  function box(width, height, depth, material, x, y) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, 0);
    group.add(mesh);
  }

  box(2.40, 0.055, 0.18, frame, 0, 0.0275);
  box(2.40, 0.055, 0.18, frame, 0, 0.5725);
  box(0.055, 0.49, 0.18, frame, -1.1725, 0.30);
  box(0.055, 0.49, 0.18, frame, 1.1725, 0.30);
  box(2.29, 0.49, 0.174, panel, 0, 0.30);

  const ink = new THREE.MeshBasicMaterial({ color: COLORS.neutral, toneMapped: false });
  const outline = new THREE.RingGeometry(0.145, 0.165, SWEEP_SEGMENTS);
  const sweep = new THREE.CircleGeometry(0.145, SWEEP_SEGMENTS, Math.PI / 2);
  const stripe = new THREE.PlaneGeometry(0.25, 0.038);
  const diamond = new THREE.PlaneGeometry(0.15, 0.15);
  const horizontal = new THREE.PlaneGeometry(0.078, 0.016);
  const vertical = new THREE.PlaneGeometry(0.016, 0.076);
  const point = new THREE.CircleGeometry(0.012, 16);

  function mark(parent, geometry, x, y) {
    const mesh = new THREE.Mesh(geometry, ink);
    mesh.position.set(x, y, -0.001);
    parent.add(mesh);
    return mesh;
  }

  function makeDigit(parent, x) {
    const segments = {
      a: mark(parent, horizontal, x, 0.108),
      b: mark(parent, vertical, x + 0.05, 0.054),
      c: mark(parent, vertical, x + 0.05, -0.054),
      d: mark(parent, horizontal, x, -0.108),
      e: mark(parent, vertical, x - 0.05, -0.054),
      f: mark(parent, vertical, x - 0.05, 0.054),
      g: mark(parent, horizontal, x, 0),
    };
    return (value) => {
      for (const [segment, mesh] of Object.entries(segments)) {
        mesh.visible = DIGITS[value].includes(segment);
      }
    };
  }

  const faces = [0, Math.PI].map((angle) => {
    const face = new THREE.Group();
    face.rotation.y = angle;
    face.position.set(0, 0.30, angle === 0 ? 0.09 : -0.09);
    group.add(face);

    mark(face, outline, 0, 0);
    mark(face, sweep, 0, 0);

    const west = new THREE.Group();
    face.add(west);
    mark(west, stripe, -0.74, 0.043);
    mark(west, stripe, -0.74, -0.043);
    const east = mark(face, diamond, -0.74, 0);
    east.rotation.z = Math.PI / 4;

    const clock = new THREE.Group();
    face.add(clock);
    const units = makeDigit(clock, 0.64);
    mark(clock, point, 0.75, -0.108);
    const tenths = makeDigit(clock, 0.86);

    return { west, east, clock, units, tenths };
  });

  function clamp(value, max) {
    return Number.isFinite(value) ? THREE.MathUtils.clamp(value, 0, max) : 0;
  }

  group.userData.setState = ({
    phase = 'neutral',
    team = null,
    progress = 0,
    remainingSeconds = 0,
  } = {}) => {
    const hasTeam = team === 'west' || team === 'east';
    const activating = hasTeam && phase === 'activating';
    const active = hasTeam && phase === 'active';
    const remaining = clamp(remainingSeconds, SECONDS_PER_ECHO);
    const fill = active ? remaining / SECONDS_PER_ECHO : activating ? clamp(progress, 1) : 0;
    const showTeam = activating || active;

    ink.color.setHex(showTeam ? COLORS[team] : COLORS.neutral);
    sweep.setDrawRange(0, 3 * Math.round(fill * SWEEP_SEGMENTS));

    const time = Math.ceil(remaining * 10);
    for (const face of faces) {
      face.west.visible = showTeam && team === 'west';
      face.east.visible = showTeam && team === 'east';
      face.clock.visible = active;
      if (active) {
        face.units(Math.floor(time / 10));
        face.tenths(time % 10);
      }
    }
  };

  group.userData.setState();
  return group;
}
