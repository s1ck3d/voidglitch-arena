import * as THREE from 'three';

// siegbank-spawnfoyer.js — Baustein 03
// Lokal: x = −14…14, z = −5…5, y = 0…5 (Der Builder verdoppelt das Fußmaß
// per scale [2, 1, 2] auf 56 × 20). Blickrichtung: +z.
// Nord: Variante 'a' bei (0, 0, −60).
// Süd: Variante 'b' bei (0, 0, +60), mit rotation.y = Math.PI.
export function createSiegbankSpawnfoyer(variant = 'a') {
  const south = variant === 'b';
  const foyer = new THREE.Group();
  foyer.name = `Siegbank-Spawnfoyer-${south ? 'Sued' : 'Nord'}`;

  const colliders = [];
  const spawnPoints = [-12, -4, 4, 12].map((x) => ({
    position: [x, 0, 0],
    direction: [0, 0, 1],
  }));

  // Kollisionsboxen und Spawnpunkte sind lokal zur Gruppe.
  foyer.userData.colliders = colliders;
  foyer.userData.spawnPoints = spawnPoints;

  const limestone = new THREE.MeshStandardMaterial({
    color: 0xc4b7a1,
    roughness: 0.86,
  });
  const blackStone = new THREE.MeshStandardMaterial({
    color: 0x242326,
    roughness: 0.58,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb58a47,
    metalness: 0.68,
    roughness: 0.34,
  });
  const teamColor = new THREE.MeshBasicMaterial({
    color: south ? 0xeba42b : 0x3762d9,
  });

  function box(name, material, x0, x1, y0, y1, z0, z1) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0),
      material,
    );
    mesh.name = name;
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    foyer.add(mesh);
    return mesh;
  }

  function wall(name, x0, x1, z0, z1) {
    // Sockel, Stein und Messing schließen bündig ab; eine Box genügt.
    box(`${name}-Sockel`, blackStone, x0, x1, 0, 0.32, z0, z1).castShadow = true;
    box(`${name}-Stein`, limestone, x0, x1, 0.32, 3.82, z0, z1).castShadow = true;
    box(`${name}-Messingband`, brass, x0, x1, 3.82, 3.9, z0, z1).castShadow = true;
    box(`${name}-Kopf`, limestone, x0, x1, 3.9, 5, z0, z1).castShadow = true;
    colliders.push({ name, min: [x0, 0, z0], max: [x1, 5, z1] });
  }

  wall('Rueckwand', -14, 14, -5, -4.5);
  wall('Sichtschutz-zur-Kartenmitte', -14, 14, 4.5, 5);
  wall('Aussenwand-West', -14, -13.5, -4.5, 2);
  wall('Aussenwand-Ost', 13.5, 14, -4.5, 2);

  // Bei z < 0.6 geht es seitlich um die Blenden, danach Richtung +z
  // und durch einen der beiden 2,5 m breiten Ausgänge in den Seitenwänden.
  wall('Ausgangsblende-West', -9.9, -9.3, 0.6, 4.5);
  wall('Ausgangsblende-Ost', 9.3, 9.9, 0.6, 4.5);

  // Teamzeichen an der Rückwand, ohne eigene Kollision.
  box('Wappenrahmen', brass, -0.75, 0.75, 2.3, 3.8, -4.5, -4.46);
  box('Wappentafel', blackStone, -0.69, 0.69, 2.36, 3.74, -4.46, -4.43);

  const wallSymbol = new THREE.Mesh(
    south
      ? new THREE.PlaneGeometry(0.72, 0.72)
      : new THREE.CircleGeometry(0.53, 3, Math.PI / 2),
    teamColor,
  );
  wallSymbol.name = 'Teamzeichen';
  wallSymbol.position.set(0, 3.05, -4.429);
  foyer.add(wallSymbol);

  // Markierungen liegen knapp über dem Hauptboden aus Baustein 01.
  const spawnSymbolGeometry = south
    ? new THREE.PlaneGeometry(0.56, 0.56)
    : new THREE.CircleGeometry(0.42, 3, -Math.PI / 2);

  spawnPoints.forEach(({ position: [x, , z] }, index) => {
    const marker = new THREE.Mesh(spawnSymbolGeometry, teamColor);
    marker.name = `Spawnmarkierung-${index + 1}`;
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.006, z);
    foyer.add(marker);
  });

  return foyer;
}
