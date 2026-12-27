import * as THREE from 'three';

/**
 * rueckgabemulde.js — Baustein 10, 4 × 2 × 3 m (X × Y × Z).
 * Der Ursprung liegt mittig auf der Standfläche (Y = 0).
 * Variante 'a': West / Saphir / Raute, Einlauf bei X = +2.
 * Variante 'b': Ost / Safran / Dreieck, Einlauf bei X = −2.
 *
 * Pro Station je eine Mulde pro Team platzieren. Die Spielsteuerung ruft
 * userData.pulse() nach einer extern verbuchten Wertung auf und führt
 * userData.update(deltaSeconds) im Spiel-Loop aus. Die Mulde wertet nicht selbst.
 */
export function createRuecklaufRueckgabemulde(variant = 'a') {
  const ost = variant === 'b';
  const teamfarbe = ost ? '#FFBD38' : '#3562FF';
  const mulde = new THREE.Group();
  mulde.name = ost ? 'Rückgabemulde Ost – Safran' : 'Rückgabemulde West – Saphir';

  const aufbau = new THREE.Group();
  aufbau.rotation.y = ost ? Math.PI : 0;
  mulde.add(aufbau);

  const material = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const rahmen = material('#28343E', 0.62, 0.35);
  const verkleidung = material('#53616B', 0.54, 0.32);
  const innenblech = material('#687882', 0.61, 0.25);
  const gummi = material('#1C242A', 0.93);
  const kante = material('#A3ADB2', 0.46, 0.48);
  const schild = material('#121B24', 0.75);

  // Diese beiden Materialien gehören nur dieser Instanz.
  const symbollicht = new THREE.MeshStandardMaterial({
    color: teamfarbe,
    emissive: teamfarbe,
    emissiveIntensity: 0.32,
    roughness: 0.44,
  });
  const impulslicht = new THREE.MeshStandardMaterial({
    color: teamfarbe,
    emissive: teamfarbe,
    emissiveIntensity: 0.12,
    roughness: 0.48,
  });

  function mesh(name, geometry, oberflaeche, x, y, z) {
    const teil = new THREE.Mesh(geometry, oberflaeche);
    teil.name = name;
    teil.position.set(x, y, z);
    aufbau.add(teil);
    return teil;
  }

  function box(name, breite, hoehe, tiefe, x, y, z, oberflaeche) {
    return mesh(name, new THREE.BoxGeometry(breite, hoehe, tiefe), oberflaeche, x, y, z);
  }

  box('Bodenrahmen', 4, 0.16, 3, 0, 0.08, 0, rahmen);
  box('Unterbau', 3.78, 0.42, 2.84, -0.02, 0.37, 0, rahmen);
  box('Rückwand', 0.20, 1.84, 2.90, -1.90, 1.08, 0, verkleidung);
  box('Prallpolster', 0.14, 0.89, 2.58, -1.73, 1.07, 0, gummi);
  box('Obere Rückwandkante', 0.11, 0.08, 2.78, -1.74, 1.91, 0, kante);
  box('Rückwand-Impulsleiste', 0.05, 0.07, 2.54, -1.76, 1.79, 0, impulslicht);

  // Das Aufnahmeblech fällt vom offenen Einlauf zur gepolsterten Rückwand ab.
  const aufnahme = box('Geneigtes Aufnahmeblech', 3.46, 0.10, 2.66,
    0.02, 0.70, 0, innenblech);
  aufnahme.rotation.z = 0.105;

  for (const seite of [-1, 1]) {
    box('Seitenwand', 3.68, 1.22, 0.16, 0.02, 0.77, seite * 1.40, verkleidung);
    box('Seitlicher Kantenschutz', 3.70, 0.12, 0.20,
      0.04, 1.41, seite * 1.40, rahmen);
    box('Seitliche Impulsleiste', 3.36, 0.04, 0.08,
      0.02, 1.49, seite * 1.40, impulslicht);
    box('Symbolträger', 0.96, 0.77, 0.014, -0.32, 0.94, seite * 1.487, schild);
  }

  box('Einlauftraverse', 0.21, 0.15, 2.64, 1.89, 0.745, 0, rahmen);
  const einlaufrolle = mesh('Einlaufrolle',
    new THREE.CylinderGeometry(0.09, 0.09, 2.60, 20),
    gummi, 1.87, 0.91, 0);
  einlaufrolle.rotation.x = Math.PI / 2;

  const symbolform = new THREE.Shape();
  symbolform.moveTo(0, 0.28);
  if (ost) {
    symbolform.lineTo(-0.29, -0.23);
    symbolform.lineTo(0.29, -0.23);
  } else {
    symbolform.lineTo(-0.25, 0);
    symbolform.lineTo(0, -0.28);
    symbolform.lineTo(0.25, 0);
  }
  symbolform.closePath();

  const symbolgeometrie = new THREE.ShapeGeometry(symbolform);
  for (const seite of [-1, 1]) {
    const teamsymbol = mesh(ost ? 'Safran-Dreieck' : 'Saphir-Raute',
      symbolgeometrie, symbollicht, -0.32, 0.94, seite * 1.497);
    teamsymbol.rotation.y = seite < 0 ? Math.PI : 0;
  }

  const volleHelligkeit = 0.10;
  const impulsdauer = 0.85;
  let impulszeit = impulsdauer;

  function setzeImpuls(staerke) {
    symbollicht.emissiveIntensity = 0.32 + 1.65 * staerke;
    impulslicht.emissiveIntensity = 0.12 + 2.10 * staerke;
  }

  mulde.userData.team = ost ? 'ost' : 'west';
  mulde.userData.pulse = () => {
    impulszeit = 0;
    setzeImpuls(1);
  };
  mulde.userData.update = (deltaSeconds) => {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || impulszeit >= impulsdauer) {
      return;
    }

    impulszeit = Math.min(impulsdauer, impulszeit + deltaSeconds);
    const rest = 1 - THREE.MathUtils.clamp(
      (impulszeit - volleHelligkeit) / (impulsdauer - volleHelligkeit), 0, 1,
    );
    setzeImpuls(rest * rest * (3 - 2 * rest));
  };

  return mulde;
}
