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

const WIDTH = 2.4;
const DEPTH = 0.25;
const HEIGHT = 1.2;
const PHASE_COUNT = 12;
const PHASE_SECONDS = 30;
const WARNING_SECONDS = 3;

const PAIRS = [
  { labelKey: 'models.paaranzeige.pair.weost', de: 'WEST / OST', arrows: [Math.PI, 0] },
  { labelKey: 'models.paaranzeige.pair.nosued', de: 'NORD / SÜD', arrows: [-Math.PI / 2, Math.PI / 2] },
];

const TEAMS = [
  { labelKey: 'models.paaranzeige.team.pflaume', de: 'PFLAUME', color: '#713EC4', symbol: 'diamond' },
  { labelKey: 'models.paaranzeige.team.aprikose', de: 'APRIKOSE', color: '#FFB34D', symbol: 'circle' },
];

function teamLabel(team) {
  return i18nT(team.labelKey, null, team.de);
}

function createCanvas() {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    return canvas;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(1024, 512);
  }
  throw new Error('Die Paaranzeige benötigt einen 2D-Canvas.');
}

function drawText(ctx, value, x, y, size, {
  color = '#F5F8F7',
  align = 'center',
  weight = 700,
  font = 'system-ui, sans-serif',
} = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawArrow(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(19, 0);
  ctx.moveTo(6, -13);
  ctx.lineTo(19, 0);
  ctx.lineTo(6, 13);
  ctx.strokeStyle = '#F5F8F7';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawScore(ctx, x, team, score) {
  const y = 320;
  const width = 458;
  const height = 116;
  const symbolX = x + 42;
  const symbolY = y + height / 2;

  ctx.fillStyle = '#182631';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = team.color;
  ctx.fillRect(x, y, 6, height);

  ctx.beginPath();
  if (team.symbol === 'diamond') {
    ctx.moveTo(symbolX, symbolY - 20);
    ctx.lineTo(symbolX + 20, symbolY);
    ctx.lineTo(symbolX, symbolY + 20);
    ctx.lineTo(symbolX - 20, symbolY);
    ctx.closePath();
  } else {
    ctx.arc(symbolX, symbolY, 18, 0, Math.PI * 2);
  }
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.strokeStyle = '#F5F8F7';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, teamLabel(team), x + 78, symbolY, 30, { align: 'left' });
  drawText(ctx, String(score), x + width - 24, symbolY, 60, {
    align: 'right',
    font: 'monospace',
  });
}

function drawDisplay(ctx, state, secondsToShow, warning, trim) {
  const { phaseIndex, pflaume, aprikose } = state;
  const finished = phaseIndex === PHASE_COUNT;
  const activePair = finished ? null : PAIRS[phaseIndex % PAIRS.length];
  const nextPair = warning ? PAIRS[(phaseIndex + 1) % PAIRS.length] : null;

  ctx.fillStyle = '#0A1016';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 6;
  ctx.strokeRect(13, 13, 998, 486);

  ctx.fillStyle = '#182631';
  ctx.fillRect(42, 42, 630, 182);
  ctx.fillRect(692, 42, 290, 182);

  const muted = '#C5D2DA';
  drawText(ctx, finished ? i18nT('models.paaranzeige.result', null, 'ERGEBNIS') : i18nT('models.paaranzeige.activePair', null, 'AKTIVES PAAR'), 357, 78, 24, {
    color: muted,
  });

  if (activePair) {
    drawArrow(ctx, 111, 151, activePair.arrows[0]);
    drawText(ctx, i18nT(activePair.labelKey, null, activePair.de), 357, 151, 56);
    drawArrow(ctx, 603, 151, activePair.arrows[1]);
  } else {
    drawText(ctx, i18nT('models.paaranzeige.gameOver', null, 'SPIELENDE'), 357, 151, 56);
  }

  drawText(ctx, i18nT('models.paaranzeige.phaseTime', null, 'PHASENZEIT'), 837, 78, 24, { color: muted });
  drawText(ctx, `00:${String(secondsToShow).padStart(2, '0')}`, 837, 151, 68, {
    font: 'monospace',
  });

  let status = i18nT('models.paaranzeige.stampPair', null, 'STEMPELPAAR');
  if (finished) {
    status = pflaume === aprikose
      ? i18nT('models.paaranzeige.draw', null, 'UNENTSCHIEDEN')
      : i18nT('models.paaranzeige.wins', { team: pflaume > aprikose ? teamLabel(TEAMS[0]) : teamLabel(TEAMS[1]) }, '{team} GEWINNT');
  } else if (nextPair) {
    status = i18nT('models.paaranzeige.switchIn', { seconds: secondsToShow, pair: i18nT(nextPair.labelKey, null, nextPair.de) }, 'WECHSEL IN {seconds} s: {pair}');
  }

  ctx.fillStyle = warning ? '#F7D489' : '#111B24';
  ctx.fillRect(42, 242, 940, 60);
  drawText(ctx, status, 512, 272, 26, {
    color: warning ? '#151109' : muted,
  });

  drawScore(ctx, 42, TEAMS[0], pflaume);
  drawScore(ctx, 524, TEAMS[1], aprikose);

  drawText(
    ctx,
    finished
      ? i18nT('models.paaranzeige.phasesPlayed', { count: PHASE_COUNT }, '{count} PHASEN GESPIELT')
      : i18nT('models.paaranzeige.phaseOf', { phase: phaseIndex + 1, count: PHASE_COUNT }, 'PHASE {phase} / {count}'),
    512,
    468,
    22,
    { color: muted },
  );
}

function validateScore(score, team) {
  if (!Number.isInteger(score) || score < 0 || score > PHASE_COUNT) {
    throw new RangeError(`Der Punktestand für ${team} muss ganzzahlig zwischen 0 und 12 liegen.`);
  }
}

/**
 * Erstellt eine Paaranzeige mit 2,4 × 0,25 × 1,2 m (X × Z × Y).
 * Der Ursprung liegt mittig an der Unterkante; die Leseseite zeigt nach +Z.
 * Pro Pavillon eine Instanz über dem Ausgang platzieren und zum Laufweg drehen.
 * Variante „b“ ändert nur das Gehäuse; die Anzeige bleibt in beiden Varianten teamneutral.
 *
 * Die Spielsteuerung speist beide Instanzen mit demselben Zustand:
 * group.setState({ phaseIndex: 0, remainingSeconds: 30, scores: { pflaume: 0, aprikose: 0 } })
 * Phasen 0–11 sind Spielphasen, Index 12 bedeutet Spielende. Teilupdates sind möglich.
 * Das aktive Paar wechselt nur mit phaseIndex, nicht mit der Timeranzeige.
 * group.dispose() gibt die Ressourcen dieser Instanz frei.
 */
export function createPaaranzeige(variant = 'a') {
  const alternate = variant === 'b';
  const trim = alternate ? '#796857' : '#546A76';
  const canvas = createCanvas();
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Für die Paaranzeige konnte kein 2D-Kontext erstellt werden.');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const housing = new THREE.MeshStandardMaterial({
    color: alternate ? '#43382F' : '#27343E',
    metalness: 0.2,
    roughness: 0.65,
  });
  const face = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });
  const geometry = new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH);
  // BoxGeometry ordnet die Seite +Z dem Materialindex 4 zu.
  const caseMesh = new THREE.Mesh(geometry, [housing, housing, housing, housing, face, housing]);
  caseMesh.name = 'Paaranzeige-Gehäuse';
  caseMesh.position.y = HEIGHT / 2;

  const group = new THREE.Group();
  group.name = `Paaranzeige-${alternate ? 'b' : 'a'}`;
  group.add(caseMesh);

  let state = { phaseIndex: 0, remainingSeconds: PHASE_SECONDS, pflaume: 0, aprikose: 0 };
  let displayKey = null;
  let disposed = false;

  function refresh() {
    const { phaseIndex, remainingSeconds, pflaume, aprikose } = state;
    const finished = phaseIndex === PHASE_COUNT;
    const secondsToShow = finished ? 0 : Math.ceil(remainingSeconds);
    const warning = phaseIndex < PHASE_COUNT - 1
      && remainingSeconds > 0
      && remainingSeconds <= WARNING_SECONDS;
    const key = `${i18nLang()}:${phaseIndex}:${secondsToShow}:${Number(warning)}:${pflaume}:${aprikose}`;

    if (key !== displayKey) {
      drawDisplay(ctx, state, secondsToShow, warning, trim);
      texture.needsUpdate = true;
      displayKey = key;
    }
  }

  group.setState = function setState({
    phaseIndex = state.phaseIndex,
    remainingSeconds = phaseIndex === state.phaseIndex ? state.remainingSeconds : PHASE_SECONDS,
    scores: { pflaume = state.pflaume, aprikose = state.aprikose } = {},
  } = {}) {
    if (disposed) {
      throw new Error('Die Paaranzeige wurde bereits freigegeben.');
    }
    if (!Number.isInteger(phaseIndex) || phaseIndex < 0 || phaseIndex > PHASE_COUNT) {
      throw new RangeError('Der Phasenindex muss ganzzahlig zwischen 0 und 12 liegen.');
    }
    if (!Number.isFinite(remainingSeconds)) {
      throw new TypeError('Die verbleibende Phasenzeit muss eine endliche Zahl sein.');
    }
    validateScore(pflaume, TEAMS[0].de);
    validateScore(aprikose, TEAMS[1].de);

    state = {
      phaseIndex,
      remainingSeconds: phaseIndex === PHASE_COUNT
        ? 0
        : THREE.MathUtils.clamp(remainingSeconds, 0, PHASE_SECONDS),
      pflaume,
      aprikose,
    };
    refresh();
    return group;
  };

  group.dispose = function dispose() {
    if (disposed) return;
    disposed = true;
    if (I18N && I18N.offChange) I18N.offChange(onLangChange);
    group.remove(caseMesh);
    geometry.dispose();
    housing.dispose();
    face.dispose();
    texture.dispose();
  };

  // Sprachwechsel: Anzeige neu zeichnen (Texte werden erst maleseits nachgeschlagen).
  const I18N = (typeof window !== 'undefined') ? window.I18N : null;
  const onLangChange = function () {
    displayKey = null;
    refresh();
  };
  if (I18N && I18N.onChange) I18N.onChange(onLangChange);

  refresh();
  return group;
}
