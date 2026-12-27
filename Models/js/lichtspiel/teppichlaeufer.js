// lichtspiel-teppichlaeufer.js
// Set-Dressing: Bodenbeläge, flach und kollisionsfrei (Ursprung mittig auf
// dem Boden, y = 0). Die Muster entstehen prozedural auf Canvas.
// Variante a: weinroter Läufer 3,2 × 10 m mit Messingborte, Rautenmuster,
// Laufspuren und Fransen an den Schmalseiten.
// Variante b: ovaler Salon-Teppich 6,4 × 4,2 m mit Sternmedaillon.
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

const TEX = {};
function paintRunner() {
  if (TEX.runner) return TEX.runner;
  const cv = document.createElement('canvas');
  cv.width = 384;
  cv.height = 1024;
  const c = cv.getContext('2d');
  if (!c) return null;
  // Grundfeld
  c.fillStyle = '#571d2c';
  c.fillRect(0, 0, 384, 1024);
  // Laufspuren (Abrieb in der Mitte)
  const wear = c.createLinearGradient(0, 0, 384, 0);
  wear.addColorStop(0, 'rgba(120,96,78,0)');
  wear.addColorStop(0.5, 'rgba(120,96,78,0.22)');
  wear.addColorStop(1, 'rgba(120,96,78,0)');
  c.fillStyle = wear;
  c.fillRect(120, 0, 150, 1024);
  // Rautenmuster
  for (let row = 0; row < 11; row++) {
    const cy = 64 + row * 90;
    const cx = 192 + (row % 2 ? 48 : -48) * 0;
    for (const dx of [-72, 0, 72]) {
      c.save();
      c.translate(cx + dx, cy);
      c.rotate(Math.PI / 4);
      c.fillStyle = row % 2 ? '#6f2737' : '#7c2d3f';
      c.fillRect(-22, -22, 44, 44);
      c.strokeStyle = 'rgba(214,190,146,0.55)';
      c.lineWidth = 3;
      c.strokeRect(-22, -22, 44, 44);
      c.fillStyle = 'rgba(214,190,146,0.4)';
      c.fillRect(-6, -6, 12, 12);
      c.restore();
    }
  }
  // Schmutz-/Feuchtränder
  const edge = c.createLinearGradient(0, 0, 0, 1024);
  edge.addColorStop(0, 'rgba(36,29,28,0.5)');
  edge.addColorStop(0.08, 'rgba(36,29,28,0)');
  edge.addColorStop(0.92, 'rgba(36,29,28,0)');
  edge.addColorStop(1, 'rgba(36,29,28,0.5)');
  c.fillStyle = edge;
  c.fillRect(0, 0, 384, 1024);
  // Borte
  c.strokeStyle = '#a98554';
  c.lineWidth = 20;
  c.strokeRect(16, 16, 352, 992);
  c.strokeStyle = '#d9c49b';
  c.lineWidth = 5;
  c.strokeRect(38, 38, 308, 948);
  c.strokeStyle = '#2b1a1c';
  c.lineWidth = 3;
  c.strokeRect(50, 50, 284, 924);
  const tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  TEX.runner = tex;
  return tex;
}

function paintOval() {
  if (TEX.oval) return TEX.oval;
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const c = cv.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#3b2127';
  c.fillRect(0, 0, 512, 512);
  // Konzentrische Borten
  const rings = [[246, '#a98554', 18], [226, '#d9c49b', 5], [214, '#571d2c', 26], [186, '#7a2b3d', 10], [176, '#d9c49b', 3]];
  for (const r of rings) {
    c.beginPath();
    c.arc(256, 256, r[0], 0, Math.PI * 2);
    c.strokeStyle = r[1];
    c.lineWidth = r[2];
    c.stroke();
  }
  // Zickzack im Feld
  c.strokeStyle = 'rgba(214,190,146,0.28)';
  c.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const a2 = a + Math.PI / 24;
    c.beginPath();
    c.moveTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120);
    c.lineTo(256 + Math.cos(a2) * 164, 256 + Math.sin(a2) * 164);
    c.stroke();
  }
  // Sternmedaillon
  c.fillStyle = '#7c2d3f';
  c.beginPath();
  c.arc(256, 256, 112, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#d9c49b';
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = '#c9a86f';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 44 : 98;
    c.beginPath();
    c.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
    c.lineTo(256 + Math.cos(a + 0.2) * 16, 256 + Math.sin(a + 0.2) * 16);
    c.lineTo(256 + Math.cos(a - 0.2) * 16, 256 + Math.sin(a - 0.2) * 16);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#3b2127';
  c.beginPath();
  c.arc(256, 256, 22, 0, Math.PI * 2);
  c.fill();
  // Abrieb
  const wear = c.createRadialGradient(256, 256, 40, 256, 256, 240);
  wear.addColorStop(0, 'rgba(130,104,84,0.16)');
  wear.addColorStop(0.6, 'rgba(130,104,84,0.05)');
  wear.addColorStop(1, 'rgba(36,29,28,0.35)');
  c.fillStyle = wear;
  c.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  TEX.oval = tex;
  return tex;
}

export function createLichtspielCarpet(variant = 'a') {
  const kind = variant === 'b' ? 'b' : 'a';
  const g = new THREE.Group();
  g.name = `Lichtspiel_Teppichlaeufer_${kind}`;
  g.userData.collidable = false;

  if (kind === 'a') {
    const map = paintRunner();
    const m = new THREE.MeshStandardMaterial({ map: map, color: 0xffffff, roughness: 0.96, metalness: 0 });
    m.name = 'Teppichlaeufer_Laeufer';
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.018, 10), m);
    top.name = 'Laeuferflaeche';
    top.position.set(0, 0.009, 0);
    top.castShadow = false;
    top.receiveShadow = true;
    g.add(top);
    // Fransen an beiden Schmalseiten
    const fringe = mat('Teppichlaeufer_Fransen', 0xc8b48c, 0.95, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const x = -1.5 + i * 0.2;
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.13), fringe);
        f.name = `Fransen_${s}_${i}`;
        f.position.set(x, 0.007, s * 5.05);
        f.rotation.y = (i % 3 - 1) * 0.08;
        f.castShadow = false;
        f.receiveShadow = true;
        g.add(f);
      }
    }
  } else {
    const map = paintOval();
    const m = new THREE.MeshStandardMaterial({ map: map, color: 0xffffff, roughness: 0.97, metalness: 0 });
    m.name = 'Teppichlaeufer_Oval';
    const top = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m);
    top.name = 'Teppichflaeche';
    top.rotation.x = -Math.PI / 2;
    top.scale.set(3.2, 2.1, 1);
    top.position.set(0, 0.012, 0);
    top.castShadow = false;
    top.receiveShadow = true;
    g.add(top);
  }

  return g;
}
