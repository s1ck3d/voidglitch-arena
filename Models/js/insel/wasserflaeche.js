import * as THREE from 'three';

const GROESSE = 128;
const WASSER_Y = -0.12;
const KONTURFLAECHE = 2560;
const TEXTURGROESSE = 256;
const DISTANZLIMIT = 18;

const STUETZPUNKTE = [
  [-17, -26], [-8, -30], [3, -28], [9, -22], [15, -20], [24, -24],
  [31, -19], [33, -12], [27, -5], [22, -2], [23, 4], [30, 8],
  [34, 16], [28, 23], [17, 26], [8, 24], [1, 30], [-9, 28],
  [-18, 23], [-25, 24], [-32, 18], [-34, 10], [-28, 5], [-22, 2],
  [-23, -4], [-30, -10], [-30, -17], [-24, -22],
];

let standardDistanzdaten;

function polygonflaeche(punkte) {
  let doppelteFlaeche = 0;

  for (let i = 0; i < punkte.length; i++) {
    const [ax, az] = punkte[i];
    const [bx, bz] = punkte[(i + 1) % punkte.length];
    doppelteFlaeche += ax * bz - bx * az;
  }

  return Math.abs(doppelteFlaeche) * 0.5;
}

function createStandardkontur() {
  const kurve = new THREE.CatmullRomCurve3(
    STUETZPUNKTE.map(([x, z]) => new THREE.Vector3(x * 0.94, 0, z * 0.94)),
    true,
    'centripetal',
  );

  const samples = kurve.getPoints(STUETZPUNKTE.length * 8);
  samples.pop(); // Bei der geschlossenen Kurve ist der Endpunkt doppelt.

  const punkte = samples.map(({ x, z }) => [x, z]);
  const faktor = Math.sqrt(KONTURFLAECHE / polygonflaeche(punkte));
  return punkte.map(([x, z]) => [x * faktor, z * faktor]);
}

function createDistanzdaten(punkte) {
  const segmente = [];

  for (let i = 0; i < punkte.length; i++) {
    const [ax, az] = punkte[i];
    const [bx, bz] = punkte[(i + 1) % punkte.length];
    const dx = bx - ax;
    const dz = bz - az;
    const laenge2 = dx * dx + dz * dz;

    if (laenge2 > 0) {
      segmente.push({ ax, az, bz, dx, dz, invLaenge2: 1 / laenge2 });
    }
  }

  const daten = new Uint8Array(TEXTURGROESSE * TEXTURGROESSE);
  const schritt = GROESSE / TEXTURGROESSE;

  for (let zeile = 0; zeile < TEXTURGROESSE; zeile++) {
    const z = (zeile + 0.5) * schritt - GROESSE / 2;

    for (let spalte = 0; spalte < TEXTURGROESSE; spalte++) {
      const x = (spalte + 0.5) * schritt - GROESSE / 2;
      let innen = false;
      let naechsteDistanz2 = DISTANZLIMIT * DISTANZLIMIT;

      for (const { ax, az, bz, dx, dz, invLaenge2 } of segmente) {
        const rx = x - ax;
        const rz = z - az;

        if ((az > z) !== (bz > z) && rx < (rz * dx) / dz) {
          innen = !innen;
        }

        const t = Math.max(0, Math.min(1, (rx * dx + rz * dz) * invLaenge2));
        const ex = rx - t * dx;
        const ez = rz - t * dz;
        naechsteDistanz2 = Math.min(naechsteDistanz2, ex * ex + ez * ez);
      }

      // Negativ auf Land, positiv im Wasser. Die Küstenlinie liegt bei 0,5.
      const distanz = Math.sqrt(naechsteDistanz2) * (innen ? -1 : 1);
      daten[zeile * TEXTURGROESSE + spalte] =
        Math.round(255 * (0.5 + 0.5 * distanz / DISTANZLIMIT));
    }
  }

  return daten;
}

function variantenphase(variant) {
  if (variant === 'a') return 0;

  let hash = 0;
  for (const zeichen of String(variant)) {
    hash = (Math.imul(hash, 31) + zeichen.codePointAt(0)) >>> 0;
  }
  return (hash % 1024) * (2 * Math.PI / 1024);
}

export function createWasserflaeche(variant = 'a') {
  const gruppe = new THREE.Group();
  gruppe.name = `Wasserflaeche_${variant}`;

  standardDistanzdaten ??= createDistanzdaten(createStandardkontur());

  const kuestentextur = new THREE.DataTexture(
    standardDistanzdaten,
    TEXTURGROESSE,
    TEXTURGROESSE,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  kuestentextur.minFilter = THREE.LinearFilter;
  kuestentextur.magFilter = THREE.LinearFilter;
  kuestentextur.generateMipmaps = false;
  kuestentextur.colorSpace = THREE.NoColorSpace;
  kuestentextur.needsUpdate = true;

  const uniforms = Object.assign(
    THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    {
      uKueste: { value: kuestentextur },
      uGroesse: { value: GROESSE },
      uDistanzlimit: { value: DISTANZLIMIT },
      // Wert-Stufen (Guide 1.2): Flachwasser eine Stufe dunkler als der Sand,
      // die Tiefe als dunkelste Fläche, aber nicht mehr pechblau abgesetzt.
      uFlach: { value: new THREE.Color('#33a89b') },
      uTief: { value: new THREE.Color('#2a738c') },
      uGlanz: { value: new THREE.Color('#d3f4ec') },
      uZeit: { value: 0 },
      uPhase: { value: variantenphase(variant) },
    },
  );

  const material = new THREE.ShaderMaterial({
    name: 'Wasserflaeche_Oberflaeche',
    uniforms,
    fog: true,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      #include <fog_pars_vertex>

      void main() {
        vXZ = position.xz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uKueste;
      uniform float uGroesse;
      uniform float uDistanzlimit;
      uniform vec3 uFlach;
      uniform vec3 uTief;
      uniform vec3 uGlanz;
      uniform float uZeit;
      uniform float uPhase;

      varying vec2 vXZ;
      #include <fog_pars_fragment>

      void main() {
        vec2 uvKueste = vXZ / uGroesse + 0.5;
        float distanz = (texture2D(uKueste, uvKueste).r * 2.0 - 1.0)
                        * uDistanzlimit;

        // In der Ostlagune reicht das Flachwasser weiter hinaus.
        vec2 lagune = (vXZ - vec2(28.0, -2.0)) / vec2(12.0, 9.0);
        float flachbreite = mix(8.5, 15.0, exp(-dot(lagune, lagune)));
        // Organische Flachwassergrenze: überlagerte Wellen heben die Breite
        // lokal an und ab, damit die Lagunenkante geschwungen statt als
        // geradlinige Ellipsen-/Rechteckkante verläuft.
        flachbreite += 0.9 * sin(0.42 * vXZ.x + 0.31 * vXZ.y)
                     + 0.6 * sin(0.23 * vXZ.x - 0.55 * vXZ.y + 2.1)
                     + 0.35 * sin(0.77 * vXZ.x + 1.13 * vXZ.y + 4.4);
        // Breiter, weich gestaffelter Übergang: das tiefe Blau ist erst weit
        // draußen voll erreicht, der Horizont bricht nicht hart ab.
        float tiefe = smoothstep(0.6, 2.2 * flachbreite, distanz);
        vec3 farbe = mix(uFlach, uTief, tiefe);

        float a = sin(dot(vXZ, vec2(1.37, 0.81)) + 1.10 * uZeit + uPhase);
        float b = sin(dot(vXZ, vec2(-1.11, 2.16)) - 0.83 * uZeit - uPhase);
        float c = sin(dot(vXZ, vec2(2.46, 0.53)) + 0.67 * uZeit);
        float welle = 0.55 * a + 0.30 * b + 0.15 * c;

        // Feine Details ausblenden, sobald sie kaum noch auflösbar sind.
        float meterProPixel = max(length(dFdx(vXZ)), length(dFdy(vXZ)));
        float detail = 1.0 - smoothstep(0.25, 1.2, meterProPixel);

        float glitzer = smoothstep(0.76, 0.99, a)
                      * smoothstep(0.76, 0.99, b)
                      * smoothstep(0.12, 0.92, c);

        farbe *= 1.0 + 0.045 * welle * detail;
        farbe = mix(farbe, uGlanz, glitzer * detail * mix(0.14, 0.08, tiefe));

        gl_FragColor = vec4(farbe, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });

  const geometrie = new THREE.PlaneGeometry(GROESSE, GROESSE);
  geometrie.rotateX(-Math.PI / 2);

  const oberflaeche = new THREE.Mesh(geometrie, material);
  oberflaeche.name = 'Wasseroberflaeche_128x128';
  oberflaeche.position.y = WASSER_Y;
  gruppe.add(oberflaeche);

  // Absolute Zeit in Sekunden, kein Frame-Delta.
  gruppe.userData.update = (t) => {
    if (Number.isFinite(t)) uniforms.uZeit.value = t;
  };

  // Optional: fertig interpolierte [x, z]-Stützpunkte in lokalen Metern.
  // Der letzte Punkt wird mit dem ersten verbunden; keine Nachskalierung.
  gruppe.userData.setKuestenkontur = (punkte) => {
    if (
      !Array.isArray(punkte) ||
      punkte.length < 3 ||
      !punkte.every((p) =>
        Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])
      ) ||
      !(polygonflaeche(punkte) > 0)
    ) {
      throw new TypeError('Küstenkontur als Liste von [x, z]-Punkten erwartet.');
    }

    kuestentextur.image.data = createDistanzdaten(punkte);
    kuestentextur.needsUpdate = true;
  };

  return gruppe;
}
