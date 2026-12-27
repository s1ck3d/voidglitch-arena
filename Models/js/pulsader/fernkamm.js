// pulsader-far-ridge.js
// Ferne/Skyline: Fernkamm – gezackte Schieferkämme außerhalb der Karte
// (55–95 m), die den Horizont über der Gesteinsfalte brechen, mit einer
// dünnen glimmenden Limettenader in der Stirnflanke. Dunkles Indigo,
// damit der Nebel sie weich in den Nachthimmel blendet.
// Variante a: hoher Kamm aus fünf Gipfeln; Variante b: breiter, niedriger Kamm.
import * as THREE from 'three';

export function createFarRidge(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Pulsader_Fernkamm_${kind}`;

  const rock = new THREE.MeshStandardMaterial({ color: 0x1b2036, roughness: 0.95, metalness: 0.05, flatShading: true });
  rock.name = 'Fernkamm_Indigo';
  const rockFar = new THREE.MeshStandardMaterial({ color: 0x252b48, roughness: 0.95, metalness: 0.05, flatShading: true });
  rockFar.name = 'Fernkamm_Indigohell';
  const seam = new THREE.MeshStandardMaterial({
    color: 0x8fc22e, emissive: 0xa8e82a, emissiveIntensity: 0.55, roughness: 0.5,
  });
  seam.name = 'Fernkamm_Limettader';

  function add(name, geo, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    (parent || g).add(mesh);
    return mesh;
  }

  // [x, Höhe, Radius, Drehung, Tiefe(z-Skalierung), Material, Breite(x-Skalierung)]
  const peaks = kind === 'a'
    ? [
        [-26, 26, 15, 0.4, 0.75, 1.0, rock],
        [-8, 42, 18, 1.1, 0.8, 0.9, rockFar],
        [9, 34, 15, 0.2, 0.7, 1.05, rock],
        [24, 24, 14, 0.9, 0.8, 0.95, rockFar],
        [40, 18, 12, 0.5, 0.7, 1.0, rock],
        [-40, 17, 12, 1.4, 0.75, 1.0, rockFar],
      ]
    : [
        [-44, 15, 15, 0.3, 0.7, 1.05, rock],
        [-26, 22, 16, 1.0, 0.68, 1.0, rockFar],
        [-8, 20, 15, 0.5, 0.7, 1.1, rock],
        [10, 26, 17, 0.2, 0.72, 0.95, rockFar],
        [28, 19, 15, 1.2, 0.68, 1.05, rock],
        [46, 16, 14, 0.7, 0.7, 1.0, rockFar],
        [62, 13, 13, 0.4, 0.7, 1.0, rock],
      ];
  for (let i = 0; i < peaks.length; i++) {
    const [x, h, r, ry, depth, width, mat] = peaks[i];
    const m = add('Gipfel_' + i, new THREE.ConeGeometry(r, h, 5), mat, x, h * 0.42, -Math.abs(x) * 0.08);
    m.rotation.y = ry;
    m.scale.set(width, 1, depth);
  }
  // Glimmende Ader in der Stirnflanke des Hauptgipfels.
  const main = kind === 'a' ? peaks[1] : peaks[3];
  const fissure = add('Ader_gross', new THREE.BoxGeometry(0.7, main[1] * 0.42, 0.5), seam, main[0] + 1.2, main[1] * 0.34, main[2] * 0.30);
  fissure.rotation.z = 0.18;
  const fissure2 = add('Ader_klein', new THREE.BoxGeometry(0.45, main[1] * 0.22, 0.4), seam, main[0] - 3.4, main[1] * 0.24, main[2] * 0.42);
  fissure2.rotation.z = -0.22;

  g.userData.pulse = [{ mat: seam, base: 0.55, amp: 0.22, speed: 0.8, phase: 0.7 }];
  return g;
}
