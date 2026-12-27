import * as THREE from 'three';

const VARIANTEN = {
  a: { symbolfarbe: 0x8fffd0, segmente: 64 },
  b: { symbolfarbe: 0xffb388, segmente: 4 },
};

export function createFlaggenstaender(variant = 'a') {
  const basis = String(variant).trim().toLowerCase();
  if (basis !== 'a' && basis !== 'b') {
    throw new RangeError(`Unbekannte Basis "${variant}": erwartet "a" oder "b".`);
  }

  const { symbolfarbe, segmente } = VARIANTEN[basis];
  const gruppe = new THREE.Group();
  gruppe.name = `Flaggenstaender_${basis.toUpperCase()}`;

  // Die Texturen entstehen direkt im Speicher, ohne Canvas oder Bilddateien.
  const aubergine = new THREE.MeshStandardMaterial({
    map: createOberflaeche([76, 45, 71], 8, 0x2317),
    roughness: 0.76,
    metalness: 0.08,
  });
  const anthrazit = new THREE.MeshStandardMaterial({
    map: createOberflaeche([43, 45, 51], 7, 0x3649),
    roughness: 0.86,
    metalness: 0.14,
  });
  const messing = new THREE.MeshStandardMaterial({
    map: createOberflaeche([164, 133, 81], 8, 0x5923, true),
    roughness: 0.64,
    metalness: 0.62,
  });
  const leuchtmaterial = new THREE.MeshStandardMaterial({
    color: symbolfarbe,
    emissive: symbolfarbe,
    emissiveIntensity: 0.9,
    roughness: 0.46,
    metalness: 0,
  });

  function mesh(name, geometrie, material, x = 0, y = 0, z = 0) {
    const objekt = new THREE.Mesh(geometrie, material);
    objekt.name = name;
    objekt.position.set(x, y, z);
    objekt.castShadow = material !== leuchtmaterial;
    objekt.receiveShadow = material !== leuchtmaterial;
    gruppe.add(objekt);
    return objekt;
  }

  function quader(name, b, h, t, material, x, y, z) {
    return mesh(name, new THREE.BoxGeometry(b, h, t), material, x, y, z);
  }

  function sockelstufe(name, breite, ecke, unten, hoehe, material) {
    const r = breite / 2;
    const k = r - ecke;
    const geo = polygon([
      [-k, -r], [k, -r], [r, -k], [r, k],
      [k, r], [-k, r], [-r, k], [-r, -k],
    ], hoehe);
    geo.rotateX(-Math.PI / 2);
    mesh(name, geo, material, 0, unten + hoehe / 2, 0);
  }

  // Abgeschrägte Sockelecken und gestaffelte Art-déco-Profile.
  sockelstufe('Sockel_Grundplatte', 0.65, 0.068, 0, 0.095, anthrazit);
  sockelstufe('Sockel_Messingfuge', 0.605, 0.061, 0.095, 0.017, messing);
  sockelstufe('Sockel_Mittelstufe', 0.56, 0.058, 0.112, 0.078, aubergine);
  sockelstufe('Sockel_Schulter', 0.466, 0.048, 0.19, 0.038, aubergine);
  sockelstufe('Sockel_Kragen', 0.326, 0.034, 0.228, 0.041, anthrazit);

  quader('Schaft', 0.266, 1.218, 0.224, aubergine, 0, 0.862, 0);
  quader('Kopfauflage', 0.314, 0.05, 0.254, anthrazit, 0, 1.449, 0);
  quader('Kopfauflage_Messing', 0.288, 0.019, 0.238, messing, 0, 1.48, 0);

  const kopfkontur = [
    [-0.153, -0.34], [0.153, -0.34], [0.225, -0.262], [0.225, 0.238],
    [0.151, 0.312], [-0.151, 0.312], [-0.225, 0.238], [-0.225, -0.262],
  ];
  mesh('Kopf_Gehaeuse', polygon(kopfkontur, 0.176), aubergine, 0, 1.8, 0);

  quader('Krone_Unterstufe', 0.28, 0.038, 0.18, anthrazit, 0, 2.12, 0);
  quader('Krone_Messingband', 0.22, 0.032, 0.155, messing, 0, 2.153, 0);
  quader('Krone_Abschluss', 0.152, 0.031, 0.128, aubergine, 0, 2.1845, 0);

  const kopfblende = polygon(
    kopfkontur.map(([x, y]) => [x * 0.91, y * 0.93]),
    0.016,
  );
  const fassung = medaillon(0.195, 0.034, segmente);
  const schattenfuge = medaillon(0.174, 0.022, segmente);
  const leuchtzeichen = medaillon(0.153, 0.024, segmente);

  for (const seite of [1, -1]) {
    const ansicht = seite === 1 ? 'Vorn' : 'Hinten';

    quader(`${ansicht}_Schaftfeld`, 0.148, 1.112, 0.016,
      anthrazit, 0, 0.855, seite * 0.116);

    for (const x of [-0.103, 0.103]) {
      quader(`${ansicht}_Messingader_${x < 0 ? 'L' : 'R'}`,
        0.012, 1.076, 0.014, messing, x, 0.855, seite * 0.117);
    }

    mesh(`${ansicht}_Kopfblende`, kopfblende, anthrazit, 0, 1.8, seite * 0.09);
    mesh(`${ansicht}_Symbolfassung`, fassung, messing, 0, 1.836, seite * 0.104);
    mesh(`${ansicht}_Schattenfuge`, schattenfuge, anthrazit, 0, 1.836, seite * 0.123);
    mesh(`${ansicht}_Leuchtsymbol`, leuchtzeichen, leuchtmaterial, 0, 1.836, seite * 0.14);

    // Unter dem Symbol wiederholt ein dreistufiges Relief die Silhouette der Krone.
    for (let i = 0; i < 3; i++) {
      quader(`${ansicht}_Relief_${i + 1}`, 0.088 + i * 0.047, 0.01, 0.009,
        messing, 0, 1.566 + i * 0.026, seite * 0.101);
    }
  }

  // t ist die verstrichene Zeit in Sekunden. Ohne Update leuchtet das Symbol konstant.
  gruppe.userData.update = (t) => {
    if (!Number.isFinite(t)) return;
    leuchtmaterial.emissiveIntensity = 0.9 + 0.13 * Math.sin(t * 2 * Math.PI / 4.6);
  };

  return gruppe;
}

function polygon(punkte, tiefe) {
  const form = new THREE.Shape();
  form.moveTo(...punkte[0]);
  for (let i = 1; i < punkte.length; i++) form.lineTo(...punkte[i]);
  form.closePath();

  const geo = new THREE.ExtrudeGeometry(form, {
    depth: tiefe,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -tiefe / 2);
  return geo;
}

function medaillon(radius, tiefe, segmente) {
  // Vier Segmente ergeben nach dem Drehen eine Raute mit senkrechter Spitze.
  return new THREE.CylinderGeometry(radius, radius, tiefe, segmente)
    .rotateX(Math.PI / 2);
}

function createOberflaeche(rgb, koernung, seed, gebuerstet = false) {
  const groesse = 128;
  const daten = new Uint8Array(groesse * groesse * 4);
  let zustand = seed >>> 0;

  function zufall() {
    zustand = (Math.imul(zustand, 1664525) + 1013904223) >>> 0;
    return zustand / 4294967296;
  }

  for (let y = 0; y < groesse; y++) {
    const bürstspur = gebuerstet ? (zufall() - 0.5) * 13 : 0;
    for (let x = 0; x < groesse; x++) {
      const i = (y * groesse + x) * 4;
      const korn = (zufall() - 0.5) * koernung + bürstspur;
      for (let kanal = 0; kanal < 3; kanal++) {
        daten[i + kanal] = Math.max(0, Math.min(255, Math.round(rgb[kanal] + korn)));
      }
      daten[i + 3] = 255;
    }
  }

  const textur = new THREE.DataTexture(daten, groesse, groesse, THREE.RGBAFormat);
  textur.colorSpace = THREE.SRGBColorSpace;
  textur.magFilter = THREE.LinearFilter;
  textur.minFilter = THREE.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.needsUpdate = true;
  return textur;
}
