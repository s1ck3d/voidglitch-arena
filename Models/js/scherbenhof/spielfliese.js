// scherbenhof-claim-tile.js
import * as THREE from 'three';

const RADIUS = 1.5;
const THICKNESS = 0.02;
const SEGMENTS = 128;

const COLORS = {
  neutral: 0x50594f,
  west: 0x253cc7,
  east: 0xe05249,
  progress: 0xb77b2f,
};

function ceramic(color, offset = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    polygonOffset: offset !== 0,
    polygonOffsetFactor: offset,
    polygonOffsetUnits: offset,
  });
}

function ring(inner, outer, start = 0) {
  return new THREE.RingGeometry(
    inner, outer, SEGMENTS, 1, start,
  ).rotateX(-Math.PI / 2);
}

/**
 * Spielfliese Ø 3 m, 2 cm stark. Die Oberseite liegt lokal bei y = 0.
 * Für den bündigen Einbau auf y = 0.20 setzen und den Hofboden dort aussparen.
 *
 * tile.userData.setState({ owner, progress, claimingTeam }) setzt die Anzeige:
 * owner: 'neutral' | 'west' | 'east', progress: 0–1,
 * claimingTeam: 'west' | 'east' | null.
 * Besitz, Interaktion und Wertung verwaltet die Moduslogik.
 */
export function createScherbenhofClaimTile(variant = 'a') {
  const tile = new THREE.Group();
  tile.name = 'Scherbenhof – Spielfliese';
  tile.userData.interactionRadius = RADIUS;

  function add(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    tile.add(mesh);
    return mesh;
  }

  const body = add(
    new THREE.CylinderGeometry(RADIUS, RADIUS, THICKNESS, SEGMENTS),
    ceramic(0xeee5d2),
  );
  body.position.y = -THICKNESS / 2;

  add(ring(1.31, RADIUS), ceramic(0x879478, -1));

  if (variant === 'b') {
    const count = 144;
    const specks = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2),
      ceramic(0xffffff, -2),
      count,
    );
    const stamp = new THREE.Object3D();
    const pigments = [0xc5cbae, 0x606f58, 0xbe8565].map(
      (color) => new THREE.Color(color),
    );

    let seed = 311;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      const angle = (i + random()) / count * Math.PI * 2;
      const radius = 1.34 + random() * 0.13;
      const size = 0.006 + random() * 0.014;
      stamp.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      stamp.rotation.y = random() * Math.PI;
      stamp.scale.set(size, 1, size * (0.55 + random() * 0.45));
      stamp.updateMatrix();
      specks.setMatrixAt(i, stamp.matrix);
      specks.setColorAt(i, pigments[Math.floor(random() * pigments.length)]);
    }

    specks.instanceMatrix.needsUpdate = true;
    specks.instanceColor.needsUpdate = true;
    specks.receiveShadow = true;
    tile.add(specks);
  }

  const signs = {
    neutral: add(ring(0.34, 0.44), ceramic(COLORS.neutral, -1)),
    west: add(
      new THREE.CircleGeometry(0.59, 3, Math.PI / 2).rotateX(-Math.PI / 2),
      ceramic(COLORS.west, -1),
    ),
    east: add(
      new THREE.CircleGeometry(0.55, 4, Math.PI / 4).rotateX(-Math.PI / 2),
      ceramic(COLORS.east, -1),
    ),
  };

  add(ring(1.09, 1.19), ceramic(0xd5ccb8, -1));
  const progressMaterial = ceramic(COLORS.progress, -2);
  const progressArc = add(ring(1.09, 1.19, Math.PI / 2), progressMaterial);
  progressArc.scale.x = -1; // Ab Norden im Uhrzeigersinn.

  tile.userData.setState = ({
    owner = 'neutral',
    progress = 0,
    claimingTeam = null,
  } = {}) => {
    const currentOwner = owner === 'west' || owner === 'east' ? owner : 'neutral';
    for (const [key, sign] of Object.entries(signs)) {
      sign.visible = key === currentOwner;
    }

    const fraction = Number.isFinite(progress)
      ? THREE.MathUtils.clamp(progress, 0, 1)
      : 0;
    const filledSegments = Math.floor(fraction * SEGMENTS);
    progressArc.geometry.setDrawRange(0, filledSegments * 6);
    progressArc.visible = filledSegments > 0;
    progressMaterial.color.setHex(
      claimingTeam === 'west' || claimingTeam === 'east'
        ? COLORS[claimingTeam]
        : COLORS.progress,
    );
  };

  tile.userData.setState();
  return tile;
}
