/* ARENA · Themen je Karte für js/gfx.js (window.ArenaThemes).
   sky/yaw: Foto-Himmel und Drehung · sun/sunColor/sunEl/sunAz: Sonne bzw. Mond ·
   ambient: mittlere Himmelshelligkeit · fog: density, falloff (Höhe), color ·
   damp/puddles/rain: Nässe · floor/wall/metal/prop: Texturen aus gfx/tex ·
   rules: Ausnahmen je Material (name-RegExp, color, minArea …; real = Anteil Echtfarbe) ·
   dress: Kulisse aus js/gfx-dress.js */
(function () {
  'use strict';
  const NIGHT = { shadow: 0xc0ccff, high: 0xfff4ea, sat: 1.12, con: 0.35, vig: 0.55 };
  window.ArenaThemes = {
    standard: { sky: 'kloppenheim_02_puresky', sun: 2, ambient: 0.2, floor: 'concfloor', wall: 'concwall', metal: 'paint', prop: 'paint', fog: { color: 0x26323c, density: 0.006 } },

    arena: {
      sky: 'citrus_orchard_road_puresky', env: 'shanghai_bund', skyGain: 0.16, skyTint: 0xa8b4ff, sun: 2.8, sunColor: 0xc4d2ff, sunEl: 42, sunAz: 40, ambient: 0.3, ground: 0x20283a,
      fog: { color: 0x1b2650, density: 0.012, falloff: 0.09, sun: 0.1 }, damp: 0.9, puddles: 0.95, rain: 1, floor: 'asphalt', wall: 'panel', metal: 'panel', prop: 'paint', extra: ['tread', 'darktiles'],
      sat: 0.7, exposure: 1.9, bloom: 0.5, emissive: 2.6, glow: 2.4, shafts: 0.6, grade: NIGHT, dress: { city: true, seed: 3, neon: [0x19e3ff, 0xff2b8a, 0xffa030], groundTex: 'asphalt', beams: true }, bigArea: 90
    },
    moonbase: {
      moon: true, stars: 1.6, sun: 7.5, sunColor: 0xfff3e2, sunEl: 24, sunAz: 145, env: 'kloppenheim_02_puresky', ambient: 0.045, ground: 0x555555,
      fog: { color: 0x05070c, density: 0.0004, horizon: 80, haze: 0, sun: 0 }, floor: 'regolith', wall: 'regolith', metal: 'panel', prop: 'paint', extra: ['concfloor'],
      rules: [{ name: /Mondlandschaft|Felsgruppe/, minArea: 60, top: 'regolith', big: true, real: 0.75, tint: 0xa8a49c, sat: 0.2, grime: 0.3, normal: 1.25, metal: 0, rough: 1 }],
      sat: 0.5, exposure: 1.15, bloom: 0.3, emissive: 2.2, glow: 1.2, shafts: 0, indoor: 0.5, grade: { sat: 0.95, con: 0.35, vig: 0.4, high: 0xfffaf2 }, dress: { moon: true }
    },
    glutwerk: {
      sky: 'belfast_sunset_puresky', skyTint: 0xffe2d0, skyGain: 0.5, sun: 5, sunColor: 0xffa468, sunEl: 26, sunAz: 100, ambient: 0.6, ground: 0x5a4c48,
      fog: { color: 0x3a3436, density: 0.0065, falloff: 0.05, sun: 0.7 }, floor: 'concfloor', wall: 'rustplate', metal: 'rustplate', prop: 'paint', extra: ['tread', 'corr'], damp: 0.25, puddles: 0.35,
      sat: 0.62, grime: 0.9, exposure: 1.6, bloom: 0.45, emissive: 3, glow: 2.2, shafts: 1.6, rules: [{ name: /Gitterrost/, top: 'tread' }, { name: /Frachtcontainer/, top: 'corr' }, { name: /MergeBatch_1\b/, top: 'concfloor', big: true, grime: 1 }],
      grade: { shadow: 0xa8c4ff, high: 0xfff4ea, sat: 1.0, con: 0.35, vig: 0.55 }, dress: { industry: true, embers: 1, smoke: 0x2a1810, fire: true }
    },
    wueste: {
      sky: 'wasteland_clouds_puresky', sun: 7.5, sunColor: 0xffd29a, minEl: 24, ambient: 0.62, ground: 0x8a6a45, nature: true,
      fog: { color: 0xc9a477, density: 0.0055, falloff: 0.035, sun: 0.8 }, floor: 'sand', wall: 'concold', metal: 'rustplate', prop: 'rust', extra: ['rock', 'corr', 'gravel', 'planks'],
      rules: [{ name: /AeussereWueste|Boden_24/, top: 'sand', side: 'rock', real: 0.55, big: true, sat: 0.8, grime: 0.35 }, { name: /Schieferstahl/, top: 'rustplate' }],
      sat: 0.75, grime: 0.8, exposure: 0.82, bloom: 0.25, emissive: 1.5, glow: 0.4, shafts: 0.8, grade: { shadow: 0xd8ddff, high: 0xfff0d8, sat: 1.02, con: 0.35, vig: 0.45 }, dress: { dunes: true, dust: 1, smoke: 0x1c1712, fire: true, flashes: true }
    },
    insel: {
      sky: 'kloofendal_48d_partly_cloudy_puresky', skyGain: 1.1, sun: 8.5, sunColor: 0xfff0d6, ambient: 0.75, ground: 0x6a7a5a, nature: true,
      fog: { color: 0x9fc0d8, density: 0.0028, falloff: 0.05, sun: 0.4 }, floor: 'sand', wall: 'rock', metal: 'rustplate', prop: 'planks', extra: ['grass', 'forest', 'bark', 'rock'],
      rules: [{ name: /Inselgrund/, top: 'sand', side: 'sand', real: 0.55, alt: 'forest', altReal: 0.6, sat: 0.75, big: true, normal: 1.15, grime: 0.4 }, { name: /Dschungelboden|dschungel_Plan/, top: 'forest', real: 0.85, sat: 0.6, big: true, normal: 1.2, grime: 0.5 }, { name: /Pfad/, top: 'sand', real: 0.7 }, { name: /BodenKachel|Nasssaum|Ufer/, top: 'sand', side: 'rock', real: 0.5, alt: 'grass', altReal: 0.8, sat: 0.72, normal: 1.1, grime: 0.45 }],
      sat: 0.85, exposure: 0.85, bloom: 0.22, emissive: 1.4, glow: 0.3, shafts: 0.5, grade: { sat: 1.12, con: 0.32, vig: 0.35, high: 0xfffaf0, shadow: 0xdfe8ff }, dress: { sea: true, isles: true, smoke: 0x23211f, flashes: true, birds: true }
    },
    nachtprobe: {
      sky: 'kloofendal_overcast_puresky', env: 'shanghai_bund', skyGain: 0.17, skyTint: 0xc8a0ff, sun: 2.4, sunColor: 0xcfc8ff, sunEl: 38, sunAz: 200, ambient: 0.46, ground: 0x2a2030, yaw: 40,
      fog: { color: 0x331a44, density: 0.009, falloff: 0.07, sun: 0.1 }, damp: 0.85, puddles: 0.8, rain: 0.8, floor: 'cobble', wall: 'brick', metal: 'panel', prop: 'planks', extra: ['planks', 'carpet', 'plaster'],
      rules: [{ color: 0xffffff, minArea: 3000, top: 'cobble', side: 'brick', big: true, metal: 0 }],
      sat: 0.8, exposure: 2.0, bloom: 0.5, emissive: 2.8, glow: 2.4, shafts: 0.5, grade: NIGHT, dress: { city: true, seed: 5, neon: [0xff2f9e, 0x7a4dff, 0xffb24a] }
    },
    wolkenarchiv: {
      sky: 'qwantani_dusk_2_puresky', skyGain: 0.8, sun: 5, sunColor: 0xffc0a0, minEl: 20, ambient: 0.36, ground: 0x8e8a88, skyTint: 0xfff6ee,
      fog: { color: 0x8f8794, density: 0.006, falloff: 0.12, sun: 0.7 }, floor: 'marble', wall: 'marble', metal: 'panel', prop: 'plaster', extra: ['whitetiles', 'plaster'], damp: 0.55, puddles: 0.55,
      rules: [{ name: /Wolkenhuegel/, none: true }], sat: 0.3, exposure: 0.95, bloom: 0.42, emissive: 2.6, glow: 1.7, shafts: 1.2, grade: { shadow: 0xdcdcff, high: 0xffeadc, sat: 1.1, con: 0.3, vig: 0.45 }, dress: { city: true, floating: true, seed: 8, neon: [0xb06bff, 0x4de1ff, 0xff8ad0], cloudsea: 0xb79acb }
    },
    pulsader: {
      sky: 'kloppenheim_02_puresky', skyGain: 0.35, skyTint: 0xa8bcd8, stars: 1.0, aurora: 0.9, sun: 2.6, sunColor: 0xcddcff, sunEl: 34, sunAz: 60, ambient: 0.5, ground: 0x182030,
      fog: { color: 0x10283a, density: 0.009, falloff: 0.08, sun: 0.1 }, damp: 0.7, puddles: 0.7, floor: 'slabs', wall: 'panel', metal: 'panel', prop: 'darktiles', extra: ['rock', 'darktiles', 'tread'],
      rules: [{ name: /Fernkamm/, top: 'rock', big: true }, { name: /Schiefergrund/, top: 'darktiles', big: true, rough: 0.5 }], sat: 0.8, exposure: 2.1, bloom: 0.5, emissive: 3, glow: 2.6, shafts: 0.4, grade: NIGHT,
      dress: { city: true, far: true, seed: 11, neon: [0xc8ff3a, 0x2affc8, 0x3a9dff] }
    },
    faltbuch: {
      sky: 'industrial_sunset_puresky', skyGain: 0.8, sun: 5, sunColor: 0xffb070, minEl: 15, ambient: 0.32, ground: 0x6a5648,
      fog: { color: 0x7a5c56, density: 0.006, falloff: 0.06, sun: 1 }, floor: 'slabs', wall: 'plaster', metal: 'panel', prop: 'planks', extra: ['tiles', 'greyplanks'], damp: 0.45, puddles: 0.5,
      rules: [{ name: /Tisch$/, top: 'asphalt', big: true, tint: 0x5a5450 }], sat: 0.65, grime: 0.8, exposure: 0.95, bloom: 0.4, emissive: 2.4, glow: 1.6, shafts: 1.6, grade: { shadow: 0xb8c8ff, high: 0xffe6c8, sat: 1.08, con: 0.32, vig: 0.5 }, dress: { city: true, seed: 14, neon: [0xffa53a, 0x36d6ff, 0xff4f6d] }
    },
    tiefbecken: {
      sky: 'qwantani_dusk_2_puresky', skyGain: 0.6, skyTint: 0x9fd0ff, yaw: 120, sun: 2.2, sunColor: 0xffb8b0, minEl: 18, ambient: 0.38, ground: 0x3a5a66,
      fog: { color: 0x2f5f78, density: 0.008, falloff: 0.09, sun: 0.4 }, floor: 'checker', wall: 'whitetiles', metal: 'panel', prop: 'paint', extra: ['whitetiles', 'tiles', 'concfloor'], damp: 0.8, puddles: 0.9,
      rules: [{ name: /Sockel/, top: 'concfloor', big: true, tint: 0x4a5a62 }, { color: 0xffffff, minArea: 3000, top: 'marble', side: 'whitetiles', big: true, rough: 0.4 }], sat: 0.75, exposure: 1.2, bloom: 0.45, emissive: 2.6, glow: 2.2, shafts: 0.9, grade: { shadow: 0x9fd8ff, high: 0xfff0ea, sat: 1.12, con: 0.32, vig: 0.5 }, dress: { city: true, seed: 17, neon: [0x2ae8ff, 0xff4fb8, 0x7dffb0] }
    },
    lichtspiel: {
      sky: 'citrus_orchard_road_puresky', env: 'shanghai_bund', skyGain: 0.16, skyTint: 0xff9a78, yaw: 200, sun: 2.6, sunColor: 0xffc8a0, sunEl: 36, sunAz: 120, ambient: 0.5, ground: 0x2a1c18,
      fog: { color: 0x3a1f1c, density: 0.008, falloff: 0.07, sun: 0.2 }, damp: 0.75, puddles: 0.75, floor: 'concfloor', wall: 'greyplanks', metal: 'panel', prop: 'planks', extra: ['asphalt', 'carpet'],
      rules: [{ name: /Sockel/, top: 'asphalt', big: true }, { color: 0xffffff, minArea: 2500, top: 'concfloor', big: true }], sat: 0.8, exposure: 2.1, bloom: 0.55, emissive: 2.8, glow: 2.4, shafts: 0.8, grade: { shadow: 0xa8c0ff, high: 0xffe8d0, sat: 1.1, con: 0.35, vig: 0.55 }, dress: { city: true, seed: 21, neon: [0xff5a2a, 0xffd23a, 0x2ab8ff], beams: true }
    },
    scherbenhof: {
      sky: 'citrus_orchard_road_puresky', skyGain: 0.85, sun: 5.2, sunColor: 0xffd0a4, sunEl: 26, ambient: 0.5, ground: 0x7a6a54,
      fog: { color: 0x9a9088, density: 0.0065, falloff: 0.05, sun: 0.7 }, floor: 'cobble', wall: 'blocks', metal: 'rustplate', prop: 'tiles', extra: ['tiles', 'plaster', 'gravel'],
      rules: [{ name: /Sockel/, top: 'gravel', big: true, real: 0.4 }, { color: 0xeee6d6, top: 'plaster', side: 'plaster', grime: 1 }], sat: 0.7, grime: 0.95, exposure: 0.88, bloom: 0.25, emissive: 1.6, glow: 0.6, shafts: 1.2, damp: 0.25, puddles: 0.45, grade: { shadow: 0xc8d4ff, high: 0xfff0dc, sat: 1.0, con: 0.35, vig: 0.5 }, dress: { ruins: true, smoke: 0x1d1a18, fire: true, flashes: true, dust: 0.5, embers: 0.4 }
    },
    klanggarten: {
      sky: 'belfast_sunset_puresky', skyGain: 0.75, sun: 3.6, sunColor: 0xffa988, minEl: 15, ambient: 0.28, ground: 0x5a4a58, nature: true,
      fog: { color: 0x7a5a80, density: 0.007, falloff: 0.08, sun: 0.9 }, floor: 'slabs', wall: 'concwall', metal: 'panel', prop: 'greyplanks', extra: ['cobble', 'grass'], damp: 0.6, puddles: 0.7,
      rules: [{ name: /Sockel/, top: 'cobble', big: true, tint: 0x6a6468 }], sat: 0.6, exposure: 1.0, bloom: 0.45, emissive: 2.6, glow: 1.8, shafts: 1.4, grade: { shadow: 0xb0b4ff, high: 0xffe6d6, sat: 1.12, con: 0.32, vig: 0.5 }, dress: { city: true, seed: 26, neon: [0xff3fa4, 0x56e0ff, 0xc77dff] }
    },
    schneekehre: {
      sky: 'kloofendal_overcast_puresky', skyGain: 0.75, skyTint: 0xdce8ff, sun: 2.6, sunColor: 0xffe2c4, minEl: 22, ambient: 0.62, indoor: 0.75, ground: 0x9fb0c4,
      fog: { color: 0x9fb0c2, density: 0.0095, falloff: 0.03, sun: 0.4 }, floor: 'snow', wall: 'planks', metal: 'rustplate', prop: 'planks', extra: ['blocks', 'plaster', 'roof', 'rock'],
      rules: [{ name: /Sockel/, top: 'snow', big: true, real: 0.3 }, { color: [0xb1bec8, 0xe6eef4], minArea: 2000, top: 'snow', big: true, real: 0.35 }, { color: 0xffffff, minArea: 2000, top: 'snow', side: 'snow', big: true, real: 0.2 }, { name: /roof/, top: 'snow', side: 'roof' }],
      sat: 0.65, snow: 0.55, exposure: 0.95, bloom: 0.3, emissive: 2, glow: 0.8, shafts: 0.4, grade: { shadow: 0xcfe0ff, high: 0xfff6ea, sat: 0.95, con: 0.32, vig: 0.5 }, dress: { mountains: true, snowfall: 1, smoke: 0x24262a, fire: true, flashes: true }
    },
    siegelbank: {
      sky: 'kloofendal_overcast_puresky', env: 'shanghai_bund', skyGain: 0.18, skyTint: 0xc8b8a8, yaw: 90, sun: 2.6, sunColor: 0xb8c8ff, sunEl: 40, sunAz: 300, ambient: 0.32, ground: 0x30281e,
      fog: { color: 0x3a3028, density: 0.007, falloff: 0.07, sun: 0.1 }, damp: 0.6, puddles: 0.55, floor: 'marble', wall: 'blocks', metal: 'panel', prop: 'planks', extra: ['tiles', 'marble', 'asphalt'],
      rules: [{ name: /Sockel/, top: 'asphalt', big: true, tint: 0x3a3a3c }, { color: 0x4b4640, top: 'darktiles', side: 'blocks', big: true, rough: 0.35 }, { color: 0xc3b8a5, top: 'marble', side: 'marble', big: true, rough: 0.35 }], sat: 0.75, exposure: 1.55, bloom: 0.45, emissive: 2.6, glow: 2.2, shafts: 0.5, grade: { shadow: 0xa8c0ff, high: 0xffecd0, sat: 1.08, con: 0.35, vig: 0.55 }, dress: { city: true, seed: 31, neon: [0xffc23a, 0x2ad8ff, 0xff3a5e] }
    },
    meridian: {
      sky: 'kloofendal_overcast_puresky', yaw: 70, skyGain: 0.8, sun: 3.6, sunColor: 0xffdfba, minEl: 24, ambient: 0.55, indoor: 0.75, ground: 0x6a6a5c,
      fog: { color: 0x98a0a6, density: 0.006, falloff: 0.04, sun: 0.6 }, floor: 'gravel', wall: 'concwall', metal: 'rustplate', prop: 'corr', extra: ['forest', 'concold', 'rock', 'tread'],
      rules: [{ name: /Sockel/, top: 'forest', big: true, real: 0.6 }, { color: 0x706b60, top: 'gravel', side: 'rock', big: true, real: 0.35 }, { color: 0x928c79, top: 'forest', side: 'rock', big: true, real: 0.4 }, { color: 0x9d9c94, top: 'concold' }],
      sat: 0.7, grime: 0.95, damp: 0.4, puddles: 0.55, exposure: 1.0, bloom: 0.25, emissive: 1.6, glow: 0.6, shafts: 0.9, grade: { shadow: 0xc8d8ff, high: 0xfff2e0, sat: 0.98, con: 0.36, vig: 0.5 }, dress: { mountains: true, green: true, smoke: 0x1b1b1c, fire: true, flashes: true, dust: 0.4 }
    },
    freifahrt: {
      sky: 'belfast_sunset_puresky', skyTint: 0xe8c4d0, skyGain: 0.45, yaw: 150, sun: 2.4, sunColor: 0xff9a80, minEl: 14, ambient: 0.46, ground: 0x3a2c3c,
      fog: { color: 0x4a2a55, density: 0.0065, falloff: 0.07, sun: 0.8 }, floor: 'asphalt', wall: 'planks', metal: 'panel', prop: 'planks', extra: ['gravel', 'shutter', 'corr'], damp: 0.8, puddles: 0.85, rain: 0.0,
      rules: [{ name: /Sockel/, top: 'asphalt', big: true, tint: 0x4a464c }, { color: [0x6e6456, 0xffffff], minArea: 5000, top: 'asphalt', big: true }], sat: 0.8, exposure: 1.35, bloom: 0.5, emissive: 3, glow: 2.4, shafts: 1.2, grade: { shadow: 0xc0ccff, high: 0xffe4d0, sat: 1.15, con: 0.35, vig: 0.5 }, dress: { city: true, seed: 37, neon: [0xff2f7a, 0xffc83a, 0x3ad8ff], fireworks: true }
    },
    ruecklauf: {
      sky: 'kloofendal_overcast_puresky', skyGain: 0.18, skyTint: 0x88a8d8, env: 'empty_warehouse_01', keepGround: true, sun: 1.8, sunColor: 0xa8c8ff, sunEl: 55, sunAz: 70, ambient: 0.6, ground: 0x50585c, indoor: 1.7,
      fog: { color: 0x2c3a44, density: 0.008, falloff: 0.04, sun: 0.1 }, floor: 'concfloor', wall: 'corr', metal: 'panel', prop: 'paint', extra: ['darktiles', 'concwall', 'tread', 'shutter'], damp: 0.35, puddles: 0.35,
      rules: [{ name: /Foerderband_(Gurt|Koffer|Leuchte)/, none: true }, { name: /Foerderband_/, top: 'panel', side: 'panel' }, { name: /Lauffläche/, top: 'darktiles', big: true, rough: 0.32 }, { name: /Wandpaneele/, top: 'shutter' }, { name: /Dachfelder/, top: 'corr', big: true }, { name: /Fundament/, top: 'concfloor', big: true }], sat: 0.7, exposure: 1.3, bloom: 0.42, emissive: 2.4, glow: 1.8, shafts: 1.0, dimGlow: false, grade: { shadow: 0xa0ccff, high: 0xfff2e2, sat: 1.05, con: 0.33, vig: 0.5 }, dress: { city: true, seed: 41, neon: [0x2ac8ff, 0xff8a2a, 0xff3a6e], inside: true }
    },
    pegelwerk: {
      sky: 'kloppenheim_02_puresky', skyGain: 0.3, skyTint: 0x8fc0d0, sun: 2.4, sunColor: 0xb0d8ff, sunEl: 46, sunAz: 30, ambient: 0.45, ground: 0x34444a, indoor: 1.9,
      fog: { color: 0x17323c, density: 0.011, falloff: 0.08, sun: 0.2 }, damp: 0.85, puddles: 0.85, rain: 0.9, floor: 'concfloor', wall: 'concold', metal: 'rustplate', prop: 'paint', extra: ['tread', 'corr', 'panel'],
      rules: [{ name: /Sockel/, top: 'asphalt', big: true }], sat: 0.75, grime: 0.9, exposure: 1.5, bloom: 0.5, emissive: 2.8, glow: 2.2, shafts: 1.2, grade: { shadow: 0x9fd0ff, high: 0xfff0e0, sat: 1.08, con: 0.35, vig: 0.55 }, dress: { city: true, seed: 47, neon: [0x2affd0, 0xff7a2a, 0x3a8dff] }
    }
  };
})();
