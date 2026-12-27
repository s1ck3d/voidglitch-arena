// lichtspiel-kleiderstaender.js
// Set-Dressing: Garderobenständer mit Stummfilm-Kostümen (ca. 1,9 m hoch).
// Variante a: breite Kleiderstange (1,8 m) mit dunklem Mantel, weinrotem
// Abendkleid und elfenbeinfarbenem Trenchcoat.
// Variante b: Requisitenständer (1,4 m) mit Umhang, Mantel, zwei Schirmen,
// Stiefeln und Hutkassette auf einem Ablagebrett.
import * as THREE from 'three';

const CACHE = {};
function mat(key, color, roughness, metalness) {
  if (!CACHE[key]) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: roughness, metalness: metalness || 0 });
    m.name = key;
    CACHE[key] = m;
  }
  return CACHE[key];
}

function add(parent, name, geo, material, x, y, z, cast) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.position.set(x || 0, y || 0, z || 0);
  const shadow = cast !== false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

export function createLichtspielWardrobeRack(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Kleiderstaender_${kind}`;
  g.userData.collidable = false;

  const iron = mat('Kleiderstaender_Eisen', 0x201d1d, 0.52, 0.5);
  const brass = mat('Kleiderstaender_Messing', 0xa8804f, 0.4, 0.62);
  const graphite = mat('Kleiderstaender_Stoff_dunkel', 0x322d30, 0.86, 0);
  const ivoryCloth = mat('Kleiderstaender_Stoff_elfenbein', 0xcbb894, 0.86, 0);
  const burgundy = mat('Kleiderstaender_Stoff_weinrot', 0x782840, 0.8, 0);
  const wineDark = mat('Kleiderstaender_Stoff_weinrot_tief', 0x53192b, 0.82, 0);
  const cream = mat('Kleiderstaender_Spitze', 0xe6dcc4, 0.8, 0);
  const wood = mat('Kleiderstaender_Holz', 0x5c4334, 0.75, 0.04);

  function hanger(parent, y) {
    const hook = add(parent, 'Buegelhaken', new THREE.TorusGeometry(0.045, 0.011, 5, 12, Math.PI * 1.4), brass, 0, y + 0.02, 0);
    hook.rotation.z = 0.3;
    add(parent, 'Buegelstange', new THREE.BoxGeometry(0.42, 0.03, 0.04), wood, 0, y - 0.07, 0);
    for (const s of [-1, 1]) {
      add(parent, 'Buegelschulter_' + s, new THREE.BoxGeometry(0.2, 0.025, 0.035), wood, s * 0.11, y - 0.035, 0).rotation.z = 0.3 * s;
    }
  }

  function garments(railY, items) {
    for (const item of items) {
      if (item.type === 'coat') {
        const coat = new THREE.Group();
        coat.name = 'Dunkler_Mantel';
        coat.position.set(item.x, railY, 0);
        g.add(coat);
        hanger(coat, 0);
        add(coat, 'Mantel_Oberteil', new THREE.BoxGeometry(0.44, 0.95, 0.075), graphite, 0, -0.59, 0);
        add(coat, 'Mantel_Saum', new THREE.BoxGeometry(0.5, 0.5, 0.1), graphite, 0, -1.07, 0);
        for (const s of [-1, 1]) {
          add(coat, 'Mantel_Aermel_' + s, new THREE.BoxGeometry(0.11, 0.72, 0.095), graphite, s * 0.275, -0.52, 0).rotation.z = 0.045 * s;
          add(coat, 'Mantel_Revers_' + s, new THREE.BoxGeometry(0.05, 0.3, 0.02), ivoryCloth, s * 0.065, -0.4, 0.046).rotation.z = 0.32 * s;
        }
        for (let i = 0; i < 3; i++) add(coat, 'Mantelknopf_' + i, new THREE.SphereGeometry(0.024, 8, 6), brass, 0.02, -0.5 - i * 0.13, 0.046);
      } else if (item.type === 'dress') {
        const dress = new THREE.Group();
        dress.name = 'Abendkleid';
        dress.position.set(item.x, railY, 0.02);
        g.add(dress);
        hanger(dress, 0);
        add(dress, 'Kleid_Oberteil', new THREE.BoxGeometry(0.32, 0.42, 0.075), burgundy, 0, -0.35, 0);
        add(dress, 'Kleid_Schaerpe', new THREE.BoxGeometry(0.35, 0.07, 0.09), cream, 0, -0.58, 0);
        add(dress, 'Kleid_Rock', new THREE.CylinderGeometry(0.165, 0.4, 1.06, 14), wineDark, 0, -1.12, 0);
        add(dress, 'Kleid_Rock_ueberwurf', new THREE.CylinderGeometry(0.2, 0.335, 0.62, 14), burgundy, 0, -0.9, 0);
        add(dress, 'Kleid_Saum', new THREE.CylinderGeometry(0.41, 0.42, 0.06, 14), cream, 0, -1.62, 0);
        for (const s of [-1, 1]) {
          add(dress, 'Kleid_Traeger_' + s, new THREE.BoxGeometry(0.035, 0.24, 0.03), burgundy, s * 0.1, -0.1, 0.0);
        }
      } else if (item.type === 'trench') {
        const trench = new THREE.Group();
        trench.name = 'Trenchcoat';
        trench.position.set(item.x, railY, -0.02);
        g.add(trench);
        hanger(trench, 0);
        add(trench, 'Trench_Oberteil', new THREE.BoxGeometry(0.42, 0.9, 0.07), ivoryCloth, 0, -0.57, 0);
        add(trench, 'Trench_Saum', new THREE.BoxGeometry(0.48, 0.44, 0.09), ivoryCloth, 0, -1.07, 0);
        add(trench, 'Trench_Guertel', new THREE.BoxGeometry(0.44, 0.07, 0.085), wood, 0, -0.72, 0);
        add(trench, 'Trench_Guertelschnalle', new THREE.BoxGeometry(0.07, 0.06, 0.02), brass, 0.06, -0.72, 0.05);
        for (const s of [-1, 1]) {
          add(trench, 'Trench_Aermel_' + s, new THREE.BoxGeometry(0.105, 0.68, 0.09), ivoryCloth, s * 0.265, -0.5, 0).rotation.z = 0.04 * s;
          add(trench, 'Trench_Kragen_' + s, new THREE.BoxGeometry(0.13, 0.1, 0.03), cream, s * 0.09, -0.17, 0.045).rotation.z = 0.4 * s;
        }
        for (let i = 0; i < 3; i++) add(trench, 'Trenchknopf_' + i, new THREE.SphereGeometry(0.02, 8, 6), wood, -0.02, -0.44 - i * 0.14, 0.046);
      } else if (item.type === 'cape') {
        // Kurzer weinroter Opernumhang mit breitem Kragen (endet über dem Ablagebrett)
        const cape = new THREE.Group();
        cape.name = 'Opernumhang';
        cape.position.set(item.x, railY, 0);
        g.add(cape);
        hanger(cape, 0);
        add(cape, 'Umhang_Kragen', new THREE.BoxGeometry(0.62, 0.14, 0.13), wineDark, 0, -0.12, 0);
        add(cape, 'Umhang_Oberteil', new THREE.BoxGeometry(0.56, 0.7, 0.1), burgundy, 0, -0.52, 0);
        add(cape, 'Umhang_Saum', new THREE.CylinderGeometry(0.29, 0.42, 0.62, 10), wineDark, 0, -1.18, 0);
        add(cape, 'Umhang_Schliesse', new THREE.SphereGeometry(0.05, 10, 8), brass, 0, -0.2, 0.08);
        for (const s of [-1, 1]) {
          add(cape, 'Umhang_Futter_' + s, new THREE.BoxGeometry(0.06, 0.62, 0.02), cream, s * 0.08, -0.56, 0.058).rotation.z = 0.08 * s;
        }
      }
    }
  }

  function umbrella(name, x, z, lean, canopyMat, handleMat) {
    const u = new THREE.Group();
    u.name = name;
    u.position.set(x, 0, z);
    u.rotation.z = lean;
    g.add(u);
    add(u, name + '_Stock', new THREE.CylinderGeometry(0.016, 0.016, 1.32, 8), wood, 0, 0.68, 0);
    add(u, name + '_Huelle', new THREE.CylinderGeometry(0.028, 0.075, 0.72, 10), canopyMat, 0, 0.76, 0);
    add(u, name + '_Griff', new THREE.TorusGeometry(0.055, 0.017, 6, 12, Math.PI), handleMat, 0.055, 1.36, 0).rotation.z = 0;
    return u;
  }

  if (kind === 'a') {
    for (const s of [-1, 1]) {
      add(g, 'Staenderpfosten_' + s, new THREE.CylinderGeometry(0.028, 0.032, 1.52, 10), iron, s * 0.86, 1.2, 0);
      add(g, 'Staenderfuss_a_' + s, new THREE.BoxGeometry(0.06, 0.055, 0.66), iron, s * 0.86, 0.065, 0).rotation.y = 0.62;
      add(g, 'Staenderfuss_b_' + s, new THREE.BoxGeometry(0.06, 0.055, 0.66), iron, s * 0.86, 0.065, 0).rotation.y = -0.62;
      add(g, 'Staenderkappe_' + s, new THREE.SphereGeometry(0.048, 10, 8), brass, s * 0.86, 1.98, 0);
      add(g, 'Staendermuffe_' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), brass, s * 0.86, 1.88, 0);
    }
    const rail = add(g, 'Kleiderstange', new THREE.CylinderGeometry(0.027, 0.027, 1.86, 10), iron, 0, 1.89, 0);
    rail.rotation.z = Math.PI / 2;
    const low = add(g, 'Querstrebe', new THREE.CylinderGeometry(0.02, 0.02, 1.72, 8), iron, 0, 0.4, 0);
    low.rotation.z = Math.PI / 2;
    garments(1.89, [{ type: 'coat', x: -0.54 }, { type: 'dress', x: -0.02 }, { type: 'trench', x: 0.5 }]);
  } else {
    for (const s of [-1, 1]) {
      add(g, 'Staenderpfosten_' + s, new THREE.CylinderGeometry(0.026, 0.03, 1.46, 10), iron, s * 0.66, 1.12, 0);
      add(g, 'Staenderfuss_lang_' + s, new THREE.BoxGeometry(0.06, 0.055, 0.56), iron, s * 0.66, 0.065, 0).rotation.y = Math.PI / 2;
      add(g, 'Staenderkappe_' + s, new THREE.SphereGeometry(0.045, 10, 8), brass, s * 0.66, 1.87, 0);
    }
    const rail = add(g, 'Kleiderstange', new THREE.CylinderGeometry(0.025, 0.025, 1.42, 10), iron, 0, 1.79, 0);
    rail.rotation.z = Math.PI / 2;
    add(g, 'Ablagebrett', new THREE.BoxGeometry(1.34, 0.04, 0.46), wood, 0, 0.3, 0);
    add(g, 'Ablagewange_a', new THREE.BoxGeometry(0.05, 0.3, 0.4), wood, -0.64, 0.15, 0);
    add(g, 'Ablagewange_b', new THREE.BoxGeometry(0.05, 0.3, 0.4), wood, 0.64, 0.15, 0);
    garments(1.79, [{ type: 'cape', x: -0.36 }, { type: 'coat', x: 0.06 }]);
    umbrella('Regenschirm_a', 0.46, 0.1, -0.13, graphite, brass);
    umbrella('Regenschirm_b', 0.54, -0.05, -0.09, burgundy, ivoryCloth);
    // Stiefel
    for (const sx of [-0.5, -0.36]) {
      add(g, 'Stiefel_Schaft_' + sx, new THREE.CylinderGeometry(0.052, 0.06, 0.3, 10), wineDark, sx, 0.47, 0.02);
      add(g, 'Stiefel_Fuss_' + sx, new THREE.BoxGeometry(0.095, 0.07, 0.25), wineDark, sx, 0.355, 0.08);
    }
    // Hutkassette
    add(g, 'Hutkassette', new THREE.CylinderGeometry(0.17, 0.17, 0.18, 20), ivoryCloth, 0.12, 0.41, 0.0);
    add(g, 'Hutkassettenband', new THREE.CylinderGeometry(0.174, 0.174, 0.05, 20), burgundy, 0.12, 0.42, 0.0);
    add(g, 'Hutkassettendeckel', new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20), ivoryCloth, 0.12, 0.5, 0.0);
  }

  return g;
}
