import * as THREE from 'three';

export function createZuckerwagen(variant = 'a') {
  const wagon = new THREE.Group();
  wagon.name = 'Zuckerwagen';

  // Kollisionsdaten im lokalen Raum des Wagens, in Metern.
  wagon.userData.colliders = [
    { type: 'box', center: [0, 0.55, 0], size: [2.8, 1.1, 1.4] },
  ];

  const model = new THREE.Group();
  model.name = 'Wagenaufbau';
  // Die zweite Instanz ist das um 180° gedrehte Gegenstück.
  // Die Ausrichtung der äußeren Gruppe bleibt für den Levelaufbau frei.
  model.rotation.y = variant === 'b' ? Math.PI : 0;
  wagon.add(model);

  const paint = (color, roughness = 0.65, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const cream = paint(0xffebc5);
  const strawberry = paint(0xc04764);
  const darkRed = paint(0x742e46);
  const teal = paint(0x2d7375);
  const mint = paint(0x9ad5c0);
  const brass = paint(0xd2a354, 0.38, 0.65);
  const steel = paint(0x3d4449, 0.48, 0.45);
  const rubber = paint(0x29252b, 0.95);

  function mesh(parent, name, geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.name = name;
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function box(parent, name, material, w, h, d, x, y, z) {
    return mesh(parent, name, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }

  function cylinderZ(parent, name, geometry, material, x, y, z) {
    const part = mesh(parent, name, geometry, material, x, y, z);
    part.rotation.x = Math.PI / 2;
    return part;
  }

  // Geschlossener Aufbau mit niedriger, vollständig ebener Abdeckung.
  box(model, 'Fahrgestell', steel, 2.68, 0.16, 1.12, 0, 0.34, 0);
  box(model, 'Wagenkasten', strawberry, 2.68, 0.615, 1.18, 0, 0.7275, 0);
  box(model, 'Untere Rahmenleiste', darkRed, 2.72, 0.07, 1.23, 0, 0.445, 0);
  box(model, 'Obere Rahmenleiste', teal, 2.74, 0.065, 1.25, 0, 1.0025, 0);
  box(model, 'Thekenkante', cream, 2.8, 0.048, 1.4, 0, 1.062, 0);
  box(model, 'Thekenauflage', mint, 2.64, 0.014, 1.24, 0, 1.093, 0);

  const tire = new THREE.CylinderGeometry(0.245, 0.245, 0.14, 32);
  const rim = new THREE.CylinderGeometry(0.174, 0.174, 0.014, 28);
  const hub = new THREE.CylinderGeometry(0.056, 0.056, 0.016, 16);
  const axle = new THREE.CylinderGeometry(0.039, 0.039, 1.23, 12);

  for (const x of [-0.94, 0.94]) {
    cylinderZ(model, 'Achse', axle, steel, x, 0.245, 0);
    for (const side of [-1, 1]) {
      cylinderZ(model, 'Reifen', tire, rubber, x, 0.245, side * 0.615);
      cylinderZ(model, 'Felge', rim, cream, x, 0.245, side * 0.685);
      cylinderZ(model, 'Radnabe', hub, brass, x, 0.245, side * 0.692);
    }
  }

  const badge = new THREE.CylinderGeometry(0.135, 0.135, 0.022, 32);
  const candy = new THREE.CylinderGeometry(0.104, 0.104, 0.016, 32);

  const wrapper = new THREE.Shape();
  wrapper.moveTo(0.078, -0.034);
  wrapper.lineTo(0.164, -0.066);
  wrapper.lineTo(0.148, 0);
  wrapper.lineTo(0.164, 0.066);
  wrapper.lineTo(0.078, 0.034);
  wrapper.closePath();
  const wrapperGeometry = new THREE.ExtrudeGeometry(wrapper, {
    depth: 0.009,
    bevelEnabled: false,
  });

  const spiralPoints = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const angle = t * Math.PI * 3.6;
    const radius = 0.008 + t * 0.073;
    spiralPoints.push(
      new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0),
    );
  }
  const spiral = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(spiralPoints),
    48,
    0.009,
    6,
    false,
  );

  for (const side of [-1, 1]) {
    const facade = new THREE.Group();
    facade.name = 'Verzierte Längsseite';
    facade.position.z = side * 0.59;
    facade.rotation.y = side < 0 ? Math.PI : 0;
    model.add(facade);

    box(facade, 'Zierfeldrahmen', cream, 2.39, 0.39, 0.024, 0, 0.733, 0.01);
    box(facade, 'Zierfeld', teal, 2.32, 0.328, 0.014, 0, 0.733, 0.026);

    for (const x of [-0.97, -0.8, -0.63, 0.63, 0.8, 0.97]) {
      box(facade, 'Zuckerstange', cream, 0.065, 0.264, 0.01, x, 0.733, 0.038);
    }

    for (const sign of [-1, 1]) {
      const fold = mesh(
        facade, 'Bonbonpapier', wrapperGeometry, mint, 0, 0.733, 0.043,
      );
      if (sign < 0) fold.rotation.z = Math.PI;
    }

    cylinderZ(facade, 'Medaillonrand', badge, brass, 0, 0.733, 0.049);
    cylinderZ(facade, 'Bonbonmedaillon', candy, strawberry, 0, 0.733, 0.064);
    mesh(facade, 'Zuckerspirale', spiral, cream, 0, 0.733, 0.074);
  }

  // Markisen-Dach (Dezember 2026): vier Eckpfosten, gewölbtes Zelt aus
  // Creme mit strobeerfarbener Borte und warmen Glühbirnen. Rein dekorativ
  // über Kopf (Thekenauflage bleibt die Kollisionsoberkante bei y = 1,1).
  const birneMat = paint(0xffe7b0, 0.35);
  birneMat.emissive = new THREE.Color(0xffbe6e);
  birneMat.emissiveIntensity = 1.25;

  for (const x of [-1.28, 1.28]) {
    for (const z of [-0.55, 0.55]) {
      mesh(model, 'Markisenpfosten', new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), brass, x, 1.54, z);
    }
  }
  const markise = mesh(
    model, 'Markise',
    new THREE.CylinderGeometry(0.95, 0.95, 2.9, 20, 1, true, 0, Math.PI),
    cream, 0, 1.98, 0,
  );
  markise.rotation.z = Math.PI / 2;   // Achse entlang X, Wölbung nach oben
  for (const z of [-0.93, 0.93]) {
    box(model, 'Markisenborte', strawberry, 2.94, 0.1, 0.06, 0, 1.95, z);
  }
  const birnenGeometrie = new THREE.SphereGeometry(0.042, 8, 8);
  for (let i = 0; i < 6; i++) {
    mesh(model, 'Markisenbirne', birnenGeometrie, birneMat, -1.15 + i * 0.46, 1.88, 0.96);
  }

  // Der Schiebegriff sitzt unter der überstehenden Thekenkante.
  for (const z of [-0.34, 0.34]) {
    box(model, 'Griffhalter', brass, 0.055, 0.055, 0.07, 1.3575, 0.77, z);
  }
  cylinderZ(
    model,
    'Schiebegriff',
    new THREE.CylinderGeometry(0.021, 0.021, 0.74, 12),
    brass,
    1.378,
    0.77,
    0,
  );

  return wagon;
}
