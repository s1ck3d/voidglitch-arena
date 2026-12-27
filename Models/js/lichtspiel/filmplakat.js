// lichtspiel-filmplakat.js
// Set-Dressing: handgemaltes Stummfilm-Plakat auf einer Holzstaffelei
// (ca. 1,0 × 0,65 m, 1,95 m hoch, Schauseite +Z). Die Plakate werden
// prozedural auf ein Canvas gemalt (keine Bilddateien):
//   Variante a: „DIE REGENSTADT“ – Giebelzeile im Regen, Laterne, Sepia/Weinrot.
//   Variante b: „SALON DER NACHT“ – Art-déco-Fächer in Creme und Gold auf Weinrot.
import * as THREE from 'three';

/* i18n: t() über window.I18N (js/i18n.js). Fehlt es (z. B. standalone Viewer),
   gilt der bisherige deutsche Text als Fallback. */
function i18nT(key, vars, fallback) {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.t === 'function') ? I.t(key, vars, fallback) : fallback;
}

const CACHE = {};
const POSTERS = {};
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

function speckle(ctx, w, h, seed, count, alpha) {
  let s = seed;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count; i++) {
    const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 16;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(30,20,16,' + (alpha * rnd()).toFixed(3) + ')' : 'rgba(255,240,210,' + (alpha * 0.6 * rnd()).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function paintAll(kind, c) {
  const W = 384, H = 576;
  if (kind === 'a') {
    // --- DIE REGENSTADT: Sepia-Papier, weinroter Rahmen ----------------------
    c.fillStyle = '#d6c096'; c.fillRect(0, 0, W, H);
    speckle(c, W, H, 0x51a7, 70, 0.1);
    c.strokeStyle = '#68202f'; c.lineWidth = 16; c.strokeRect(10, 10, W - 20, H - 20);
    c.strokeStyle = '#b4894c'; c.lineWidth = 3; c.strokeRect(28, 28, W - 56, H - 56);
    c.fillStyle = '#241d1e'; c.textAlign = 'center';
    c.font = 'bold 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.header', null, 'LICHTSPIEL-THEATER  ·  PREMIERE'), W / 2, 62);
    c.font = 'bold 46px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.title1', null, 'DIE'), W / 2, 112);
    c.font = 'bold 43px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.title2', null, 'REGENSTADT'), W / 2, 160);
    c.fillStyle = '#68202f'; c.font = 'italic 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.tagline', null, 'Ein Stummfilm in vier Akten'), W / 2, 188);
    // Nachthimmel im Bildfeld
    const sky = c.createLinearGradient(0, 204, 0, 462);
    sky.addColorStop(0, '#2a2430'); sky.addColorStop(0.6, '#4c3a3c'); sky.addColorStop(1, '#7a5a48');
    c.fillStyle = sky; c.fillRect(34, 204, W - 68, 258);
    // Mond
    c.fillStyle = '#ecd9ae'; c.beginPath(); c.arc(300, 246, 20, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3a3038'; c.beginPath(); c.arc(292, 242, 17, 0, Math.PI * 2); c.fill();
    // Giebelzeile
    const houses = [
      { x: 40, w: 86, eave: 386, peak: 318, c: '#3a2e2b' },
      { x: 122, w: 78, eave: 372, peak: 296, c: '#463734' },
      { x: 196, w: 94, eave: 392, peak: 326, c: '#342a28' },
      { x: 286, w: 64, eave: 398, peak: 344, c: '#3f322f' },
    ];
    for (const h of houses) {
      c.fillStyle = h.c;
      c.beginPath();
      c.moveTo(h.x, 462); c.lineTo(h.x, h.eave); c.lineTo(h.x + h.w / 2, h.peak);
      c.lineTo(h.x + h.w, h.eave); c.lineTo(h.x + h.w, 462); c.closePath(); c.fill();
      // Schornstein
      c.fillRect(h.x + h.w * 0.68, h.peak + 16, 9, 22);
      // erleuchtete Fenster
      for (const wx of [0.26, 0.68]) {
        for (const wy of [0.42, 0.66]) {
          const lit = ((h.x + wx * 100 + wy * 50) | 0) % 3 !== 0;
          c.fillStyle = lit ? '#f0b45e' : '#221a19';
          c.fillRect(h.x + h.w * wx - 6, h.eave + 12 + (h.wy || 0) + (462 - h.eave) * wy * 0.5, 12, 17);
        }
      }
    }
    // Straßenlaterne
    c.strokeStyle = '#1d1717'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(250, 462); c.lineTo(250, 404); c.stroke();
    const glow = c.createRadialGradient(250, 400, 2, 250, 400, 46);
    glow.addColorStop(0, 'rgba(255,205,120,0.95)'); glow.addColorStop(0.35, 'rgba(255,180,90,0.45)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(250, 400, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe6b4'; c.beginPath(); c.arc(250, 400, 7, 0, Math.PI * 2); c.fill();
    // Regen
    c.strokeStyle = 'rgba(240,228,205,0.55)'; c.lineWidth = 1.2;
    let seed = 0x8ea1;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 120; i++) {
      const x = 36 + rnd() * (W - 72), y = 206 + rnd() * 250, l = 10 + rnd() * 20;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.32, y + l); c.stroke();
    }
    // Pfützen
    c.fillStyle = 'rgba(240,205,140,0.35)';
    c.beginPath(); c.ellipse(150, 450, 34, 5, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(300, 446, 22, 4, 0, 0, Math.PI * 2); c.fill();
    // Fußleiste
    c.fillStyle = '#68202f'; c.fillRect(34, 474, W - 68, 44);
    c.fillStyle = '#ead7b0'; c.font = 'bold 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.director', null, 'REGIE: MARA LICHTER'), W / 2, 494);
    c.font = '15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.showtime', null, 'J E D E N   A B E N D   ·   2 0   U H R'), W / 2, 512);
    c.fillStyle = '#241d1e'; c.font = 'bold 15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.a.tickets', null, 'KARTEN AN DER ABENDKASSE'), W / 2, 540);
  } else {
    // --- SALON DER NACHT: Weinrot, Art-déco-Fächer in Creme und Gold ----------
    c.fillStyle = '#5c1c2c'; c.fillRect(0, 0, W, H);
    speckle(c, W, H, 0x5a10, 60, 0.12);
    c.strokeStyle = '#d9b374'; c.lineWidth = 4; c.strokeRect(16, 16, W - 32, H - 32);
    c.strokeStyle = '#d9b374'; c.lineWidth = 1.5; c.strokeRect(26, 26, W - 52, H - 52);
    c.textAlign = 'center';
    c.fillStyle = '#f0dfbc'; c.font = 'bold 50px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.title1', null, 'SALON'), W / 2, 98);
    c.fillStyle = '#d9b374'; c.font = 'bold 38px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.title2', null, 'DER NACHT'), W / 2, 144);
    c.fillStyle = '#f0dfbc'; c.font = 'italic 15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.tagline', null, 'Ein Farbenrausch in drei Bildern'), W / 2, 174);
    // Fächer
    const px = W / 2, py = 408, R = 212, slats = 15, half = 1.32;
    for (let i = 0; i < slats; i++) {
      const a0 = -Math.PI / 2 - half + (2 * half * i) / slats;
      const a1 = -Math.PI / 2 - half + (2 * half * (i + 1)) / slats;
      c.fillStyle = i % 2 === 0 ? '#ecdab4' : '#c79a55';
      c.beginPath(); c.moveTo(px, py);
      c.arc(px, py, R, a0, a1); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(60,20,28,0.55)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(px, py);
      c.lineTo(px + Math.cos(a0) * R, py + Math.sin(a0) * R); c.stroke();
    }
    // Innenbogen + Schattenbogen
    c.strokeStyle = '#8e2c3f'; c.lineWidth = 16; c.beginPath(); c.arc(px, py, R * 0.42, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#d9b374'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, R * 0.42 + 11, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#d9b374'; c.beginPath(); c.arc(px, py, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5c1c2c'; c.beginPath(); c.arc(px, py, 16, 0, Math.PI * 2); c.fill();
    // Art-déco-Strahlen und Sterne
    c.fillStyle = '#f0dfbc';
    for (const [sx, sy, sr] of [[74, 226, 9], [312, 218, 8], [96, 300, 6], [296, 296, 7], [52, 372, 5], [334, 360, 6]]) {
      c.beginPath(); c.moveTo(sx, sy - sr); c.lineTo(sx + sr * 0.35, sy - sr * 0.35); c.lineTo(sx + sr, sy);
      c.lineTo(sx + sr * 0.35, sy + sr * 0.35); c.lineTo(sx, sy + sr); c.lineTo(sx - sr * 0.35, sy + sr * 0.35);
      c.lineTo(sx - sr, sy); c.lineTo(sx - sr * 0.35, sy - sr * 0.35); c.closePath(); c.fill();
    }
    c.fillStyle = '#d9b374'; c.fillRect(58, 436, W - 116, 3);
    c.fillStyle = '#f0dfbc'; c.font = 'bold 17px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.footer', null, 'LICHTSPIEL  ·  SALONBÜHNE'), W / 2, 468);
    c.fillStyle = '#d9b374'; c.font = 'italic 16px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.limited', null, 'Nur drei Tage – mit Klavier und Kerzenschein'), W / 2, 494);
    c.fillStyle = '#f0dfbc'; c.font = 'bold 15px Georgia, serif';
    c.fillText(i18nT('models.filmplakat.b.start', null, 'B E G I N N   2 1   U H R'), W / 2, 534);
  }
}

function paintPoster(kind) {
  if (POSTERS[kind]) return POSTERS[kind].tex;
  const cv = document.createElement('canvas');
  cv.width = 384; cv.height = 576;
  paintAll(kind, cv.getContext('2d'));
  const tex = new THREE.CanvasTexture(cv);
  tex.name = 'Filmplakat_Malerei_' + kind;
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  POSTERS[kind] = { tex, cv };
  return tex;
}

// Sprachwechsel: bereits gemalte Plakate neu zeichnen (Texturen bleiben dieselben).
function repaintPosters() {
  for (const kind of Object.keys(POSTERS)) {
    const entry = POSTERS[kind];
    paintAll(kind, entry.cv.getContext('2d'));
    entry.tex.needsUpdate = true;
  }
}
if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
  window.I18N.onChange(repaintPosters);
}

export function createLichtspielFilmPoster(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Filmplakat_${kind}`;
  g.userData.collidable = false;

  const wood = mat('Filmplakat_Holz', 0x5c4334, 0.76, 0.04);
  const woodDark = mat('Filmplakat_Holz_tief', 0x3a2a22, 0.8, 0.04);
  const paperKey = 'Filmplakat_Papier_' + kind;
  let paper = CACHE[paperKey];
  if (!paper) {
    paper = new THREE.MeshStandardMaterial({ map: paintPoster(kind), roughness: 0.88, metalness: 0 });
    paper.name = paperKey;
    CACHE[paperKey] = paper;
  }

  // --- Staffelei -------------------------------------------------------------
  for (const s of [-1, 1]) {
    const leg = add(g, 'Staffeleibein_' + s, new THREE.BoxGeometry(0.055, 1.95, 0.055), wood, s * 0.43, 0.965, 0.02);
    leg.rotation.z = s * 0.055;
  }
  const backLeg = add(g, 'Staffeleihinterbein', new THREE.BoxGeometry(0.05, 1.5, 0.05), woodDark, 0, 0.75, -0.22);
  backLeg.rotation.x = 0.28;
  add(g, 'Staffeleiquerholz', new THREE.BoxGeometry(0.84, 0.045, 0.045), woodDark, 0, 0.32, -0.1);
  add(g, 'Staffeleiauflage', new THREE.BoxGeometry(0.98, 0.045, 0.12), wood, 0, 0.46, 0.085);
  add(g, 'Staffeleiklemme', new THREE.BoxGeometry(0.24, 0.12, 0.075), woodDark, 0, 1.86, 0.01);

  // --- Plakattafel (leicht nach hinten geneigt) ------------------------------
  const board = new THREE.Group();
  board.name = 'Plakattafel';
  board.position.set(0, 1.19, 0.06);
  board.rotation.x = -0.07;
  g.add(board);
  add(board, 'Tafelrueckwand', new THREE.BoxGeometry(0.92, 1.38, 0.035), woodDark, 0, 0, -0.005);
  add(board, 'Plakat', new THREE.BoxGeometry(0.86, 1.3, 0.012), paper, 0, 0, 0.022);
  for (const s of [-1, 1]) {
    add(board, 'Tafelrahmen_seit_' + s, new THREE.BoxGeometry(0.035, 1.44, 0.045), wood, s * 0.465, 0, 0.012);
  }
  add(board, 'Tafelrahmen_oben', new THREE.BoxGeometry(0.97, 0.04, 0.045), wood, 0, 0.7, 0.012);
  add(board, 'Tafelrahmen_unten', new THREE.BoxGeometry(0.97, 0.04, 0.045), wood, 0, -0.7, 0.012);
  add(board, 'Plakatnagel_a', new THREE.SphereGeometry(0.016, 8, 6), woodDark, -0.38, 0.66, 0.034);
  add(board, 'Plakatnagel_b', new THREE.SphereGeometry(0.016, 8, 6), woodDark, 0.38, 0.66, 0.034);

  return g;
}
