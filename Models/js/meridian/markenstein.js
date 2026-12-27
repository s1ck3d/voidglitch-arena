import * as THREE from 'three';

// Markenstein – Set-Dressing für Fernmaß. Schiefer Wegstein H ~1.2 mit
// gelbem Band und Meilenschrift-Andeutung. Variante a: klassische
// abgeschrägte Stele; b: rundere Stele mit Kopfstein; c: niedriger
// Findling mit Messing-Bolzen.
export function createMarkenstein(variant = 'a') {
  const key = String(variant);
  const group = new THREE.Group();
  group.name = 'Markenstein_' + key;

  let seed = 60977;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  let idx = 0;
  const rnd = () => hash(seed + ++idx);
  const range = (a, b) => a + (b - a) * rnd();

  const slate = new THREE.MeshStandardMaterial({ name: 'Marken_Schiefer', color: 0x55606b, roughness: 0.85, metalness: 0.05 });
  const slateDark = new THREE.MeshStandardMaterial({ name: 'Marken_Schiefer_Dunkel', color: 0x3e474f, roughness: 0.9 });
  const bandMat = new THREE.MeshStandardMaterial({ name: 'Marken_Band', color: 0xd4af37, roughness: 0.6, metalness: 0.3 });
  const chalk = new THREE.MeshStandardMaterial({ name: 'Marken_Kreide', color: 0xe8e2d2, roughness: 0.95 });
  const brass = new THREE.MeshStandardMaterial({ name: 'Marken_Messing', color: 0xb08a3e, roughness: 0.4, metalness: 0.75 });

  function mesh(name, geo, m) {
    const o = new THREE.Mesh(geo, m);
    o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }

  if (key === 'a') {
    // Abgeschrägte Stele: keilförmiger Querschnitt durch skaliertes Box-Geo
    const H = 1.2;
    const st = mesh('Wegstein', new THREE.CylinderGeometry(0.16, 0.24, H, 4), slate);
    st.position.y = H / 2;
    st.rotation.y = Math.PI / 4;
    st.scale.z = 0.62;
    // Gelbes Band
    const band = mesh('Band', new THREE.BoxGeometry(0.3, 0.09, 0.3), bandMat);
    band.position.y = H * 0.62;
    band.scale.z = 0.62;
    band.rotation.y = Math.PI / 4;
    // Schrift-Andeutung: drei weiße Striche
    for (let i = 0; i < 3; i++) {
      const mark = mesh('Inschrift', new THREE.BoxGeometry(0.14 - i * 0.03, 0.025, 0.02), chalk);
      mark.position.set(0, H * 0.3 + i * 0.09, 0.15);
      mark.scale.z = 1;
    }
    mesh('Sockelplatte', new THREE.BoxGeometry(0.5, 0.12, 0.5), slateDark).position.y = 0.06;
  } else if (key === 'b') {
    // Runde Stele mit Kopfstein
    const H = 1.0;
    const shaft = mesh('Wegstein', new THREE.CylinderGeometry(0.15, 0.2, H, 8), slate);
    shaft.position.y = H / 2 + 0.1;
    const head = mesh('Kopfstein', new THREE.SphereGeometry(0.19, 10, 8), slateDark);
    head.position.y = H + 0.12;
    head.scale.y = 0.8;
    const band = mesh('Band', new THREE.TorusGeometry(0.17, 0.025, 5, 14), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = H * 0.55 + 0.1;
    const mark = mesh('Inschrift', new THREE.BoxGeometry(0.1, 0.16, 0.02), chalk);
    mark.position.set(0, H * 0.35, 0.16);
    mesh('Sockel', new THREE.BoxGeometry(0.44, 0.2, 0.44), slateDark).position.y = 0.1;
  } else {
    // Flaches Fundament mit Messing-Bolzen
    const H = 0.55;
    const rock = mesh('Findling', new THREE.DodecahedronGeometry(0.42, 0), slate);
    rock.position.y = H * 0.45;
    rock.scale.set(1, 0.62, 0.85);
    rock.rotation.y = range(0, Math.PI);
    const bolt = mesh('Messingbolzen', new THREE.CylinderGeometry(0.035, 0.045, 0.22, 8), brass);
    bolt.position.y = H * 0.75 + 0.05;
    const cap = mesh('Bolzenkopf', new THREE.SphereGeometry(0.055, 8, 6), brass);
    cap.position.y = H * 0.75 + 0.18;
    const band = mesh('Band', new THREE.TorusGeometry(0.2, 0.02, 5, 12), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = H * 0.45;
    band.scale.set(1, 1, 0.85);
    const mark = mesh('Inschrift', new THREE.BoxGeometry(0.12, 0.03, 0.02), chalk);
    mark.position.set(0, H * 0.45, 0.36);
  }

  group.updateMatrixWorld(true);
  return group;
}