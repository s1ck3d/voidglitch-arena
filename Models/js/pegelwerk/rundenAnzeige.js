import * as THREE from 'three';

/* i18n: t() über window.I18N (js/i18n.js). Fehlt es (z. B. standalone Viewer),
   gilt der bisherige deutsche Text als Fallback. */
function i18nT(key, vars, fallback) {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.t === 'function') ? I.t(key, vars, fallback) : fallback;
}
function i18nLang() {
  const I = (typeof window !== 'undefined') ? window.I18N : null;
  return (I && typeof I.getLanguage === 'function') ? I.getLanguage() : 'de';
}

const WIDTH = 4.2;
const DEPTH = 0.25;
const HEIGHT = 1.4;
const SCREEN_WIDTH = 4;
const SCREEN_HEIGHT = 1.2;
const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 360;

const PETROL = '#007F86';
const KORALLE = '#FF795E';
const WHITE = '#F2F7FA';
const MUTED = '#B6C8D1';
const ACCENT = '#FFD36D';

const CHAMBERS = [
  ['welle', 'WELLE'],
  ['ring', 'RING'],
  ['zahn', 'ZAHN'],
];

function integer(value, min, max, fallback) {
  return Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.floor(value)))
    : fallback;
}

function marker(ctx, team, x, y, size) {
  const half = size / 2;
  ctx.fillStyle = team === 'petrol' ? PETROL : KORALLE;
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (team === 'petrol') {
    ctx.moveTo(x, y - half);
    ctx.lineTo(x + half, y + half);
    ctx.lineTo(x - half, y + half);
    ctx.closePath();
  } else {
    ctx.rect(x - half, y - half, size, size);
  }
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size, {
  align = 'center',
  color = WHITE,
  weight = 700,
} = {}) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function panel(ctx, x, y, width, height, fill, border) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

function teamLabel(team) {
  return team === 'petrol'
    ? i18nT('models.rundenanzeige.team.petrol', null, 'PETROL')
    : i18nT('models.rundenanzeige.team.koralle', null, 'KORALLE');
}

function drawScore(ctx, x, team, score) {
  const isPetrol = team === 'petrol';
  panel(ctx, x, 120, 568, 84, '#172630', isPetrol ? PETROL : KORALLE);
  marker(ctx, team, x + 38, 162, 30);
  label(ctx, teamLabel(team), x + 70, 162, 32, {
    align: 'left',
  });
  label(ctx, String(score), x + 538, 162, 56, { align: 'right' });
}

function drawResult(ctx, index, key, de, bid) {
  const x = 24 + index * 388;
  const center = x + 188;
  const petrol = bid?.[0];
  const koralle = bid?.[1];
  const known = petrol !== undefined && koralle !== undefined;
  const winner = !known || petrol === koralle
    ? null
    : petrol > koralle ? 'petrol' : 'koralle';
  const border = winner === 'petrol' ? PETROL : winner === 'koralle' ? KORALLE : '#405661';

  panel(ctx, x, 220, 376, 116, '#172630', border);
  label(ctx, i18nT(`models.rundenanzeige.chamber.${key}`, null, de), center, 242, 22, { color: MUTED });

  if (!known) {
    label(ctx, i18nT('models.rundenanzeige.pending', null, 'Ergebnis ausstehend'), center, 286, 24, { color: MUTED });
    return;
  }

  marker(ctx, 'petrol', center - 84, 278, 18);
  label(ctx, String(petrol), center - 54, 278, 30);
  label(ctx, ':', center, 278, 28, { color: MUTED });
  label(ctx, String(koralle), center + 54, 278, 30);
  marker(ctx, 'koralle', center + 84, 278, 18);
  label(
    ctx,
    winner === 'petrol' ? i18nT('models.rundenanzeige.petrolWins', null, 'PETROL GEWINNT')
      : winner === 'koralle' ? i18nT('models.rundenanzeige.koralleWins', null, 'KORALLE GEWINNT')
        : i18nT('models.rundenanzeige.tie', null, '= GLEICHSTAND'),
    center, 313, 21,
  );
}

/**
 * Variante a: Westvorplatz. Variante b: Ostvorplatz.
 * Die Gruppe wird am Montageort platziert; ihr lokaler Ursprung liegt an
 * der Unterkante in der Mitte. Beide Seiten sind lesbar. Die Breite von
 * 4,2 m gilt entlang der lokalen X-Achse vor der Ausrichtung.
 *
 * group.userData.setState(snapshot) ersetzt den sichtbaren Zustand:
 * {
 *   phase: 'play' | 'evaluation',
 *   round: 1,                  // 1 bis 8
 *   secondsLeft: 30,           // Restzeit der aktuellen Phase
 *   scores: { petrol: 0, koralle: 0 },
 *   bids: {                    // optional; nur in der Auswertung anzeigen
 *     welle: { petrol: 4, koralle: 1 },
 *     ring:  { petrol: 0, koralle: 3 },
 *     zahn:  { petrol: 2, koralle: 2 },
 *   },
 * }
 *
 * Die Spielsteuerung liefert Zeit und Punktestand. An Clients während der
 * Spielzeit keine gegnerischen Gebote senden; die Anzeige filtert nur visuell.
 * group.userData.dispose() gibt die Grafikressourcen der Instanz frei.
 */
export function createRundenAnzeige(variant = 'a') {
  const east = variant === 'b';
  const group = new THREE.Group();
  group.name = east ? 'Rundenanzeige Ost' : 'Rundenanzeige West';
  group.rotation.y = east ? Math.PI / 2 : -Math.PI / 2;

  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Die Rundenanzeige benötigt einen 2D-Canvas-Kontext.');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const caseGeometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH - 0.004);
  const caseMaterial = new THREE.MeshStandardMaterial({
    color: '#283940',
    metalness: 0.35,
    roughness: 0.65,
  });
  const housing = new THREE.Mesh(caseGeometry, caseMaterial);
  housing.name = 'Gehäuse';
  housing.position.y = HEIGHT / 2;
  group.add(housing);

  const screenGeometry = new THREE.PlaneGeometry(SCREEN_WIDTH, SCREEN_HEIGHT);
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });

  for (const side of [1, -1]) {
    const screen = new THREE.Mesh(screenGeometry, screenMaterial);
    screen.name = side === 1 ? 'Anzeige vorn' : 'Anzeige hinten';
    screen.position.set(0, HEIGHT / 2, side * DEPTH / 2);
    screen.rotation.y = side === 1 ? 0 : Math.PI;
    group.add(screen);
  }

  let lastFrame = '';
  let lastSnapshot = {};
  let disposed = false;

  group.userData.setState = function setState(snapshot = {}) {
    if (disposed) return;
    lastSnapshot = snapshot;

    const evaluating = snapshot.phase === 'evaluation';
    const round = integer(snapshot.round, 1, 8, 1);
    const duration = evaluating ? 5 : 30;
    const seconds = integer(Math.ceil(snapshot.secondsLeft), 0, duration, duration);
    const petrolScore = integer(snapshot.scores?.petrol, 0, 24, 0);
    const koralleScore = integer(snapshot.scores?.koralle, 0, 24, 0);
    const results = evaluating
      ? CHAMBERS.map(([key]) => {
          const bid = snapshot.bids?.[key];
          if (!Number.isInteger(bid?.petrol) || bid.petrol < 0 || bid.petrol > 4 ||
              !Number.isInteger(bid?.koralle) || bid.koralle < 0 || bid.koralle > 4) {
            return null;
          }
          return [bid.petrol, bid.koralle];
        })
      : [];

    const frame = JSON.stringify([
      i18nLang(), evaluating, round, seconds, petrolScore, koralleScore, results,
    ]);
    if (frame === lastFrame) return;
    lastFrame = frame;

    ctx.fillStyle = '#0B151C';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = evaluating ? ACCENT : '#75919F';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 6);

    label(
      ctx,
      i18nT('models.rundenanzeige.round', { round }, `RUNDE ${round} / 8`),
      24, 65, 34, { align: 'left' },
    );
    label(ctx, evaluating
      ? i18nT('models.rundenanzeige.evaluation', null, 'AUSWERTUNG')
      : i18nT('models.rundenanzeige.playTime', null, 'SPIELZEIT'),
    600, 38, 22, {
      color: evaluating ? ACCENT : MUTED,
    });
    label(ctx, `0:${String(seconds).padStart(2, '0')}`, 600, 80, 56, {
      color: evaluating ? ACCENT : WHITE,
    });
    label(ctx, i18nT('models.rundenanzeige.title', null, 'PEGELWERK'), 1176, 65, 26, { align: 'right', color: MUTED });

    drawScore(ctx, 24, 'petrol', petrolScore);
    drawScore(ctx, 608, 'koralle', koralleScore);

    if (evaluating) {
      CHAMBERS.forEach(([key, de], index) => drawResult(ctx, index, key, de, results[index]));
    } else {
      label(ctx, i18nT('models.rundenanzeige.chamberResults', null, 'KAMMERERGEBNISSE NACH RUNDENENDE'), 600, 272, 25, { color: MUTED });
    }

    texture.needsUpdate = true;
  };

  // Sprachwechsel: zuletzt gezeigten Stand mit neuer Sprache neu zeichnen.
  const onLangChange = () => {
    if (disposed) return;
    lastFrame = '';
    group.userData.setState(lastSnapshot);
  };
  if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
    window.I18N.onChange(onLangChange);
  }

  group.userData.dispose = function dispose() {
    if (disposed) return;
    disposed = true;
    if (typeof window !== 'undefined' && window.I18N && window.I18N.offChange) {
      window.I18N.offChange(onLangChange);
    }
    texture.dispose();
    screenMaterial.dispose();
    screenGeometry.dispose();
    caseMaterial.dispose();
    caseGeometry.dispose();
  };

  group.userData.setState();
  return group;
}
