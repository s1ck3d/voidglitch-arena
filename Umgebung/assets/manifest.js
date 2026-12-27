/* Manifest der Mondlandschaft-Assets. Reine Daten; Build via window.MOON_ASSETS[id](THREE, opts).
   Alle Assets: Ursprung unten in der Mitte, Dreieckszahlen gemessen mit load-test.mjs (Stand 25.12.2026).
   footprint = [x, z] in Welteneinheiten, höhe = y-Ausdehnung über Grund. */
(function () {
  'use strict';

  window.MOON_ASSET_MANIFEST = [
    {
      id: 'habitat-dome',
      name: 'Mondbasis-Habitat',
      datei: 'habitat-dome.js',
      footprint: [10.6, 9.4],
      höhe: 5.5,
      dreiecke: 1518,
      update: true,
      interaktion: {
        kind: 'base',
        prompt: 'Habitat betreten',
        enterPoints: ['Schleuse (0, 0.28, 4.6)', 'Luiz (0, 0.55, 2.8)'],
        seat: [0, 0.85, -1.6],
        exit: [0, 0, 5.4],
        consoles: ['Lebenserhaltung (1.9, 1.05, 1.6)', 'Strom/Solar (-2.2, 1.05, -0.8)']
      },
      hinweis: 'Blinkende Lichter (Beacon, Bodenleuchten, Bildschirm) laufen über userData.update(dt, t).'
    },
    {
      id: 'lander',
      name: 'Landefähre mit Stützen',
      datei: 'lander.js',
      footprint: [4.6, 5.1],
      höhe: 5.1,
      dreiecke: 892,
      update: true,
      interaktion: {
        kind: 'ship',
        prompt: 'Landefähre besteigen',
        enterPoints: ['Leiter unten (0, 0.05, 2.9)', 'Trägerplattform (0, 1.7, 2.0)', 'Kabine hinten/Luke (0, 3.1, -1.6)'],
        seat: [0, 3.55, -0.1],
        exit: [0, 0, 3.4],
        consoles: ['Steuerpult (0.8, 3.4, 0.7)']
      },
      hinweis: 'Betretbar über vordere Trittleiter; Ausstieg unten vor der Leiter.'
    },
    {
      id: 'rover',
      name: 'Mondrover',
      datei: 'rover.js',
      footprint: [2.5, 3.3],
      höhe: 2.45,
      dreiecke: 998,
      update: true,
      interaktion: {
        kind: 'vehicle',
        prompt: 'Rover besteigen',
        enterPoints: ['Trittbrett seitlich (1.5, 0.1, -0.4)', 'Front (0, 0.1, 2.2)'],
        seat: [0, 1.45, -0.55],
        exit: [1.8, 0, -0.4],
        consoles: ['Steuerstand (0, 1.55, 0.75)']
      },
      hinweis: 'Fahrbar: userData.interaction.wheels (6 Räder, rotation.x radeln) und userData.speed setzen; eine PointLight als Scheinwerfer.'
    },
    {
      id: 'radar-tower',
      name: 'Antennen-/Radarturm',
      datei: 'radar-tower.js',
      footprint: [3.4, 3.4],
      höhe: 9.6,
      dreiecke: 1104,
      update: true,
      interaktion: {
        kind: 'structure',
        prompt: 'Radarkonsole benutzen',
        enterPoints: ['Konsole (0, 0, 2.1)', 'Leiter unten (0, 0.35, -1.5)', 'Plattform (0, 7.5, -0.8)'],
        seat: null,
        exit: [0, 0, 2.4],
        consoles: ['Radarscan starten (0, 1.25, 1.75)', 'Signale justieren (0.9, 1.0, 1.2)']
      },
      hinweis: 'Blinkendes Korall-Licht + Konsole; userData.interaction.dish für rotierende Schüssel, userData.dishSpin setzen.'
    },
    {
      id: 'rocks',
      name: 'Felsgruppe / Kraterrand-Set',
      datei: 'rocks.js',
      footprint: [11.4, 7.7],
      höhe: 5.7,
      dreiecke: 480,
      update: false,
      interaktion: {
        kind: 'static',
        prompt: 'Felsen erklettern',
        enterPoints: ['Felsgruppe (0, 0, 0)'],
        seat: null, exit: null, consoles: []
      },
      hinweis: '3 InstancedMeshes (flach/mittel/spitz), opts.count + opts.seed + opts.spread; leicht zu replatzieren.'
    },
    {
      id: 'markers',
      name: 'Markierungsset (Fahne, Bake, Wegweiser)',
      datei: 'markers.js',
      footprint: [5.9, 1.4],
      höhe: 3.1,
      dreiecke: 516,
      update: true,
      interaktion: {
        kind: 'marker-set',
        prompt: 'Markierungen setzen',
        enterPoints: ['Set-Position (0, 0, 0.8)'],
        seat: null, exit: null,
        consoles: ['Markierungsbake (0, 1.2, 0.4)']
      },
      hinweis: 'Einzelteile auch als marker-fahne (152 Dreiecke), marker-bake (260), marker-wegweiser (104) registriert; Set liefert userData.interaction.parts.'
    }
  ];
})();