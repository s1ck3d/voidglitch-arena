import * as THREE from 'three';

/**
 * Siegelbank, Baustein 12: Messinggitter.
 * Außenmaße: 8 × 0,5 × 3,5 m (Breite × Tiefe × Höhe).
 * Der lokale Ursprung liegt mittig auf der Unterkante. Beide Seiten
 * sind gleich gestaltet; die Drehung erfolgt bei der Platzierung.
 */
export function createSiegbankMessinggitter(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'siegbank-messinggitter';

  const patiniert = variant === 'b';
  const stein = new THREE.MeshStandardMaterial({
    color: patiniert ? 0x34302b : 0x262422,
    roughness: 0.76,
  });
  const dunklesMessing = new THREE.MeshStandardMaterial({
    color: patiniert ? 0x67573b : 0x85602f,
    metalness: 0.66,
    roughness: patiniert ? 0.57 : 0.39,
  });
  const messing = new THREE.MeshStandardMaterial({
    color: patiniert ? 0x9b895d : 0xc59b50,
    metalness: 0.68,
    roughness: patiniert ? 0.49 : 0.32,
  });

  const sockel = new THREE.Group();
  sockel.name = 'massiver-sockel';
  group.add(sockel);

  const gitter = new THREE.Group();
  gitter.name = 'ziergitter';
  group.add(gitter);

  // Nur der Sockel zählt als Deckung. Die Angaben sind im lokalen Raum
  // des Moduls und können beim Platzieren ins Physiksystem übernommen werden.
  group.userData.colliders = [
    { type: 'box', center: [0, 0.6, 0], size: [8, 1.2, 0.5] },
  ];

  const wuerfel = new THREE.BoxGeometry(1, 1, 1);
  const keinStrahlentreffer = () => {};

  function mesh(parent, name, geometry, material) {
    const objekt = new THREE.Mesh(geometry, material);
    objekt.name = name;
    objekt.castShadow = true;
    objekt.receiveShadow = true;
    if (parent === gitter) objekt.raycast = keinStrahlentreffer;
    parent.add(objekt);
    return objekt;
  }

  function quader(parent, name, material, breite, hoehe, tiefe, x, y) {
    const objekt = mesh(parent, name, wuerfel, material);
    objekt.scale.set(breite, hoehe, tiefe);
    objekt.position.set(x, y, 0);
    return objekt;
  }

  // Durchgehender Sockel von y = 0 bis y = 1,2.
  quader(sockel, 'fussleiste', dunklesMessing, 8, 0.12, 0.5, 0, 0.06);
  quader(sockel, 'steinkorpus', stein, 8, 0.94, 0.5, 0, 0.59);
  quader(sockel, 'abschlussband', dunklesMessing, 8, 0.04, 0.5, 0, 1.08);
  quader(sockel, 'schalterkante', messing, 8, 0.10, 0.5, 0, 1.15);

  quader(gitter, 'unterer-rahmen', dunklesMessing, 8, 0.12, 0.28, 0, 1.26);
  quader(gitter, 'linker-rahmenpfosten', messing, 0.20, 1.83, 0.28, -3.90, 2.235);
  quader(gitter, 'rechter-rahmenpfosten', messing, 0.20, 1.83, 0.28, 3.90, 2.235);

  // Gestufter Art-déco-Abschluss; die oberste Kante liegt auf y = 3,5.
  quader(gitter, 'kopfriegel', dunklesMessing, 8, 0.12, 0.28, 0, 3.21);
  quader(gitter, 'kronenstufe', messing, 7.78, 0.08, 0.25, 0, 3.31);
  quader(gitter, 'kronenleiste', dunklesMessing, 7.50, 0.15, 0.22, 0, 3.425);

  // Die Zwischenräume bleiben offen; nur schmale Stäbe füllen den Rahmen.
  const stabpositionen = [0.72, 1.04, 1.36, 1.68, 2.00, 2.32, 2.64, 2.96, 3.28, 3.60];

  for (const seite of [-1, 1]) {
    const richtung = seite < 0 ? 'links' : 'rechts';

    for (let i = 0; i < stabpositionen.length; i += 1) {
      const x = seite * stabpositionen[i];
      const feldpfosten = i === 2 || i === 6;
      const name = `${richtung}-${i + 1}`;

      quader(
        gitter,
        `${feldpfosten ? 'feldpfosten' : 'zierstab'}-${name}`,
        feldpfosten ? dunklesMessing : messing,
        feldpfosten ? 0.10 : 0.045,
        1.83,
        feldpfosten ? 0.16 : 0.085,
        x,
        2.235,
      );

      if (feldpfosten) {
        quader(gitter, `manschette-unten-${name}`, messing, 0.14, 0.07, 0.19, x, 1.49);
        quader(gitter, `manschette-oben-${name}`, messing, 0.14, 0.07, 0.19, x, 2.98);
      }
    }
  }

  // Das rautenförmige Stationszeichen ist von beiden Bedienseiten sichtbar.
  const raute = new THREE.Shape();
  raute.moveTo(0, 0.58);
  raute.lineTo(-0.56, 0);
  raute.lineTo(0, -0.58);
  raute.lineTo(0.56, 0);
  raute.closePath();

  const aussparung = new THREE.Path();
  aussparung.moveTo(0, 0.44);
  aussparung.lineTo(0.42, 0);
  aussparung.lineTo(0, -0.44);
  aussparung.lineTo(-0.42, 0);
  aussparung.closePath();
  raute.holes.push(aussparung);

  const rautenGeometrie = new THREE.ExtrudeGeometry(raute, {
    depth: 0.12,
    bevelEnabled: false,
  });
  rautenGeometrie.translate(0, 0, -0.06);

  const stationszeichen = mesh(gitter, 'stationszeichen-raute', rautenGeometrie, messing);
  stationszeichen.position.y = 2.235;

  // Die Halter greifen knapp über die Spitzen; die Rautenmitte bleibt frei.
  quader(gitter, 'rautenhalter-unten', dunklesMessing, 0.07, 0.33, 0.085, 0, 1.485);
  quader(gitter, 'rautenhalter-oben', dunklesMessing, 0.07, 0.33, 0.085, 0, 2.985);

  return group;
}
