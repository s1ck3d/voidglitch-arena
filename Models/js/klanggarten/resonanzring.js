// klanggarten-resonance-ring.js
import * as THREE from 'three';

export function createKlanggartenResonanceRing(variant = 'a') {
  const ring = new THREE.Group();
  ring.name = 'Klanggarten – Resonanzring';

  // Den Ursprung auf die Lauffläche setzen (im Level: y = 0,20 m).
  // Die Einlage reicht von lokal y = −0,02 m bis y = 0.
  const outerRadius = 1.80;
  const rimInnerRadius = 1.62;
  const thickness = 0.02;
  const segments = 192;

  const brass = new THREE.MeshStandardMaterial({
    color: 0xb69859,
    metalness: 0.45,
    roughness: 0.55,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  function flatMaterial(color, offset = -1) {
    return new THREE.MeshBasicMaterial({
      color,
      polygonOffset: true,
      polygonOffsetFactor: offset,
      polygonOffsetUnits: offset,
    });
  }

  function addFlatMesh(parent, geometry, material, y = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }

  function addBand(inner, outer, material, y = 0, startAngle = 0) {
    return addFlatMesh(
      ring,
      new THREE.RingGeometry(inner, outer, segments, 1, startAngle),
      material,
      y,
    );
  }

  addBand(rimInnerRadius, outerRadius, brass);
  addBand(rimInnerRadius, outerRadius, brass, -thickness);

  for (const radius of [rimInnerRadius, outerRadius]) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, thickness, segments, 1, true),
      brass,
    );
    wall.position.y = -thickness / 2;
    ring.add(wall);
  }

  if (variant === 'b') {
    // Schmale Hell-Dunkel-Facetten zeichnen die Riffelung bündig ins Messing.
    const positions = [];
    const colors = [];
    const inner = 1.645;
    const outer = 1.775;
    const pitch = (2 * Math.PI) / 144;
    const highlight = new THREE.Color(0xd3b578);
    const shadow = new THREE.Color(0x80683e);

    function addFacet(from, to, color) {
      const corners = [[inner, from], [outer, from], [outer, to], [inner, to]];
      for (const index of [0, 1, 2, 0, 2, 3]) {
        const [radius, angle] = corners[index];
        positions.push(radius * Math.cos(angle), 0, -radius * Math.sin(angle));
        colors.push(color.r, color.g, color.b);
      }
    }

    for (let i = 0; i < 144; i += 1) {
      const angle = i * pitch;
      addFacet(angle, angle + pitch * 0.12, highlight);
      addFacet(angle + pitch * 0.12, angle + pitch * 0.30, shadow);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const flutes = brass.clone();
    flutes.color.set(0xffffff);
    flutes.vertexColors = true;
    flutes.polygonOffsetFactor = flutes.polygonOffsetUnits = -2;
    ring.add(new THREE.Mesh(geometry, flutes));
  }

  addBand(1.565, rimInnerRadius, flatMaterial(0x38333d));
  addBand(1.577, 1.608, flatMaterial(0xffffff, -2));

  const track = addBand(1.41, 1.565, flatMaterial(0x514b55));
  const teamMaterial = flatMaterial(0xffffff, -2);
  const fill = addBand(1.41, 1.565, teamMaterial, 0, Math.PI / 2);

  const westSymbol = new THREE.Group();
  for (const z of [-0.12, 0.12]) {
    const stroke = addFlatMesh(westSymbol, new THREE.PlaneGeometry(0.62, 0.10), teamMaterial);
    stroke.position.z = z;
  }
  ring.add(westSymbol);

  const diamond = new THREE.Shape();
  diamond.moveTo(0, 0.35);
  diamond.lineTo(0.29, 0);
  diamond.lineTo(0, -0.35);
  diamond.lineTo(-0.29, 0);
  diamond.closePath();
  const eastSymbol = addFlatMesh(ring, new THREE.ShapeGeometry(diamond), teamMaterial);

  // fraction: Füllstand 0…1, bei Aktivierung steigend, beim Nachhall fallend.
  // Interaktion, Zeitmessung und Punktwertung bleiben in der Moduslogik.
  ring.userData.setState = ({
    phase = 'neutral',
    team = null,
    fraction = phase === 'active' ? 1 : 0,
  } = {}) => {
    const west = team === 'west';
    const east = team === 'east';
    const showTeam = (phase === 'activating' || phase === 'active') && (west || east);
    const amount = Number.isFinite(fraction) ? THREE.MathUtils.clamp(fraction, 0, 1) : 0;
    const filled = showTeam ? Math.ceil(amount * segments) : 0;

    track.visible = showTeam;
    fill.visible = filled > 0;
    westSymbol.visible = showTeam && west;
    eastSymbol.visible = showTeam && east;

    if (showTeam) teamMaterial.color.set(west ? 0x16787f : 0xc93482);
    // Jeder Sektor hat sechs Indizes. Vom Nordpunkt aus im Uhrzeigersinn füllen.
    fill.geometry.setDrawRange((segments - filled) * 6, filled * 6);
  };

  ring.userData.setState();
  return ring;
}
