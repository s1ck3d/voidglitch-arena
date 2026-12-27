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

const RINGS = [
  ['north', 'NORD'],
  ['center', 'MITTE'],
  ['south', 'SÜD'],
];

const TEAMS = {
  west: { color: '#55d4c6', labelKey: 'models.partiturtafel.team.west', de: 'WEST' },
  east: { color: '#f689c5', labelKey: 'models.partiturtafel.team.east', de: 'OST' },
};

function teamLabel(team) {
  return i18nT(TEAMS[team].labelKey, null, TEAMS[team].de);
}

const WIDTH = 1024;
const HEIGHT = 320;
const ECHO_SECONDS = 4;
const FULL_CIRCLE = Math.PI * 2;

function teamOf(value) {
  return value === 'west' || value === 'east' ? value : null;
}

function clampNumber(value, max) {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
}

function scoreOf(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function readRing(state) {
  const echoTeam = teamOf(state?.echo?.team);
  const seconds = clampNumber(state?.echo?.remainingSeconds, ECHO_SECONDS);
  const activationTeam = teamOf(state?.activation?.team);

  return {
    echo: echoTeam && seconds > 0 ? { team: echoTeam, seconds } : null,
    activation: activationTeam
      ? { team: activationTeam, progress: clampNumber(state.activation.progress, 1) }
      : null,
    contested: state?.contested === true,
  };
}

function text(ctx, value, x, y, options = {}) {
  const {
    size = 18,
    color = '#ece9e3',
    align = 'left',
    mono = false,
    maxWidth = WIDTH,
  } = options;

  ctx.font = `700 ${size}px ${mono ? 'monospace' : 'system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, maxWidth);
}

function teamMark(ctx, team, x, y, size) {
  ctx.strokeStyle = TEAMS[team].color;
  ctx.fillStyle = TEAMS[team].color;

  if (team === 'west') {
    const width = size * 0.19;
    ctx.fillRect(x - size * 0.29, y - size * 0.45, width, size * 0.9);
    ctx.fillRect(x + size * 0.10, y - size * 0.45, width, size * 0.9);
    return;
  }

  const h = size * 0.44;
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + h, y);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x - h, y);
  ctx.closePath();
  ctx.stroke();
}

function drawScore(ctx, team, x, score) {
  ctx.fillStyle = '#24212c';
  ctx.fillRect(x, 16, 300, 86);
  ctx.fillStyle = TEAMS[team].color;
  ctx.fillRect(x, 16, 300, 3);

  teamMark(ctx, team, x + 34, 59, 32);
  text(ctx, teamLabel(team), x + 65, 60, { size: 24 });
  text(ctx, String(score), x + 278, 60, {
    size: 48,
    align: 'right',
    mono: true,
    maxWidth: 152,
  });
}

function drawRingDial(ctx, x, y, team, fraction) {
  const start = -Math.PI / 2;

  if (team) {
    ctx.fillStyle = '#383441';
    ctx.beginPath();
    ctx.arc(x, y, 31, 0, FULL_CIRCLE);
    ctx.fill();

    if (fraction > 0) {
      ctx.fillStyle = TEAMS[team].color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, 31, start, start + FULL_CIRCLE * fraction);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#24212c';
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, FULL_CIRCLE);
    ctx.fill();
    teamMark(ctx, team, x, y, 19);
  }

  ctx.strokeStyle = team ? '#a8a2b0' : '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 32, 0, FULL_CIRCLE);
  ctx.stroke();
}

function drawRing(ctx, ringKey, ringDe, x, state) {
  const { echo, activation, contested } = state;
  const team = echo?.team ?? activation?.team;
  const fraction = echo ? echo.seconds / ECHO_SECONDS : (activation?.progress ?? 0);
  const label = i18nT(`models.partiturtafel.ring.${ringKey}`, null, ringDe);

  ctx.fillStyle = '#24212c';
  ctx.fillRect(x, 118, 320, 182);
  ctx.fillStyle = '#4c4558';
  ctx.fillRect(x + 16, 163, 288, 1);

  text(ctx, label, x + 16, 143, { size: 20 });
  if (contested) {
    text(ctx, i18nT('models.partiturtafel.contested', null, 'UMKÄMPFT'), x + 304, 143, {
      size: 14,
      color: '#f1cc91',
      align: 'right',
    });
  }

  drawRingDial(ctx, x + 53, 212, team, fraction);
  text(ctx, echo
    ? i18nT('models.partiturtafel.echo', null, 'NACHHALL')
    : activation
      ? i18nT('models.partiturtafel.activation', null, 'AKTIVIERUNG')
      : i18nT('models.partiturtafel.neutral', null, 'NEUTRAL'),
    x + 104, 193, { size: 15, color: '#c6bfce' });

  if (echo) {
    const seconds = Math.ceil(echo.seconds * 10) / 10;
    text(ctx, `${seconds.toFixed(1).replace('.', ',')} s`, x + 104, 224, {
      size: 31,
      mono: true,
    });
  } else {
    text(ctx, activation ? teamLabel(activation.team) : '—', x + 104, 224, {
      size: 27,
    });
  }

  // Bei einer Überschreibung bleiben laufender Nachhall und neuer Fortschritt sichtbar.
  if (activation) {
    const color = TEAMS[activation.team].color;
    const percent = Math.floor(activation.progress * 100);
    teamMark(ctx, activation.team, x + 24, 273, 15);

    ctx.fillStyle = '#484252';
    ctx.fillRect(x + 43, 270, 205, 6);
    ctx.fillStyle = color;
    ctx.fillRect(x + 43, 270, 205 * activation.progress, 6);
    text(ctx, `${percent} %`, x + 304, 273, {
      size: 15,
      align: 'right',
      mono: true,
    });
  }
}

/**
 * Partiturtafel, 3,40 × 1,20 × 0,20 m. Ursprung mittig an der Unterkante,
 * Rückseite bei z = −0,10 m, Anzeige nach +Z. A: hell, B: dunkel.
 *
 * group.userData.setState({ score, rings }) übernimmt einen vollständigen
 * Anzeigestand. score = { west, east }; rings = { north, center, south }.
 * Pro Ring sind echo = { team, remainingSeconds },
 * activation = { team, progress } und contested (boolean) optional.
 * team ist 'west' oder 'east', progress liegt zwischen 0 und 1.
 * Fehlende Einträge werden neutral bzw. als 0 angezeigt. Die Moduslogik
 * liefert Restzeit und Fortschritt; das Modul führt keine eigene Uhr.
 *
 * group.userData.dispose() gibt die Ressourcen der Tafel frei.
 */
export function createKlanggartenScoreboard(variant = 'a') {
  const group = new THREE.Group();
  group.name = 'Klanggarten – Partiturtafel';

  const dark = variant === 'b' || variant === 'B';
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: dark ? 0x4c4654 : 0xd0bb98,
    roughness: 0.79,
  });
  const caseMaterial = new THREE.MeshStandardMaterial({
    color: dark ? 0x34303a : 0x9f8e75,
    roughness: 0.88,
  });

  const geometries = [];
  function addBox(name, width, height, depth, x, y, z, material) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  addBox('Gehäuse', 3.40, 1.20, 0.19, 0, 0.60, -0.005, caseMaterial);
  addBox('Rahmen oben', 3.40, 0.10, 0.02, 0, 1.15, 0.09, frameMaterial);
  addBox('Rahmen unten', 3.40, 0.10, 0.02, 0, 0.05, 0.09, frameMaterial);
  addBox('Rahmen links', 0.10, 1.00, 0.02, -1.65, 0.60, 0.09, frameMaterial);
  addBox('Rahmen rechts', 0.10, 1.00, 0.02, 1.65, 0.60, 0.09, frameMaterial);

  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(WIDTH, HEIGHT);
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Partiturtafel: Canvas-2D-Kontext nicht verfügbar.');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const displayMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });
  const displayGeometry = new THREE.PlaneGeometry(3.20, 1.00);
  geometries.push(displayGeometry);

  const display = new THREE.Mesh(displayGeometry, displayMaterial);
  display.name = 'Punktestand und Ringzustände';
  display.position.set(0, 0.60, 0.097);
  group.add(display);

  let disposed = false;
  let lastFrame = '';
  let lastSnapshot = {};

  function setState({ score, rings } = {}) {
    if (disposed) return;
    lastSnapshot = { score, rings };

    const west = scoreOf(score?.west);
    const east = scoreOf(score?.east);
    const ringStates = RINGS.map(([key]) => readRing(rings?.[key]));
    const frame = JSON.stringify([i18nLang(), west, east, ringStates]);
    if (frame === lastFrame) return;

    ctx.fillStyle = '#17151e';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawScore(ctx, 'west', 20, west);
    drawScore(ctx, 'east', 704, east);

    text(ctx, i18nT('models.partiturtafel.title', null, 'PARTITUR'), 512, 47, { size: 28, align: 'center' });
    text(ctx, i18nT('models.partiturtafel.subtitle', null, 'KLANGGARTEN'), 512, 78, {
      size: 14,
      color: '#c6bfce',
      align: 'center',
    });

    RINGS.forEach(([key, de], index) => {
      drawRing(ctx, key, de, 20 + index * 332, ringStates[index]);
    });

    texture.needsUpdate = true;
    lastFrame = frame;
  }

  group.userData.setState = setState;
  group.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    if (I18N && I18N.offChange) I18N.offChange(onLangChange);
    for (const geometry of geometries) geometry.dispose();
    frameMaterial.dispose();
    caseMaterial.dispose();
    displayMaterial.dispose();
    texture.dispose();
  };

  // Sprachwechsel: Tafel neu zeichnen (Texte werden erst maleseits nachgeschlagen).
  const I18N = (typeof window !== 'undefined') ? window.I18N : null;
  const onLangChange = function () {
    lastFrame = '';
    setState(lastSnapshot);
  };
  if (I18N && I18N.onChange) I18N.onChange(onLangChange);

  setState();
  return group;
}
