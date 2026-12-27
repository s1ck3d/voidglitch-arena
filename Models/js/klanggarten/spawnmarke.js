import * as THREE from 'three';

export function createKlanggartenSpawnMarker(variant = 'a') {
  const width = 0.8;
  const height = 0.02;
  const depth = 0.8;
  const isDiamond = variant === 'b';

  const marker = new THREE.Group();
  marker.name = 'KlanggartenSpawnMarker';

  // Die Oberseite liegt lokal bei y = 0. Für den bündigen Einbau
  // die Gruppe auf Höhe der Lauffläche platzieren (im Level: y = 0,20 m).
  const stoneMaterial = new THREE.MeshStandardMaterial({
    color: 0xd8c8ad,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    stoneMaterial,
  );
  base.name = 'Sandsteineinlage';
  base.position.y = -height / 2;
  base.receiveShadow = true;
  marker.add(base);

  // Das Zeichen liegt auf derselben Höhe wie der Stein. Der stärkere
  // Tiefenversatz hält es sichtbar, ohne die Einlage zu erhöhen.
  const symbolMaterial = new THREE.MeshStandardMaterial({
    color: isDiamond ? 0x9e216b : 0x005e63,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  function addSymbol(geometry, name, x = 0) {
    const symbol = new THREE.Mesh(geometry, symbolMaterial);
    symbol.name = name;
    symbol.rotation.x = -Math.PI / 2;
    symbol.position.x = x;
    symbol.receiveShadow = true;
    marker.add(symbol);
  }

  if (isDiamond) {
    const halfDiagonal = 0.28;
    const diamond = new THREE.Shape();
    diamond.moveTo(0, halfDiagonal);
    diamond.lineTo(-halfDiagonal, 0);
    diamond.lineTo(0, -halfDiagonal);
    diamond.lineTo(halfDiagonal, 0);
    diamond.closePath();

    addSymbol(new THREE.ShapeGeometry(diamond), 'Raute');
  } else {
    const stripe = new THREE.PlaneGeometry(0.1, 0.5);
    addSymbol(stripe, 'DoppelstrichLinks', -0.11);
    addSymbol(stripe, 'DoppelstrichRechts', 0.11);
  }

  return marker;
}
