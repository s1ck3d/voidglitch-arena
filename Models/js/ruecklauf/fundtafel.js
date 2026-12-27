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

const WIDTH = 1536;
const HEIGHT = 448;
const CARD_WIDTH = 484;

const TEAMS = {
  west: {
    nameKey: 'models.fundtafel.team.west.name', deName: 'SAPHIR',
    sideKey: 'models.fundtafel.team.west.side', deSide: 'WEST',
    color: '#3562FF', symbol: 'diamond',
  },
  east: {
    nameKey: 'models.fundtafel.team.east.name', deName: 'SAFRAN',
    sideKey: 'models.fundtafel.team.east.side', deSide: 'OST',
    color: '#FFBD38', symbol: 'triangle',
  },
};

function teamName(team) {
  return i18nT(team.nameKey, null, team.deName);
}
function teamSide(team) {
  return i18nT(team.sideKey, null, team.deSide);
}

const SWITCH_STATES = {
  neutral: { labelKey: 'models.fundtafel.state.neutral', de: 'NEUTRAL', color: '#A4AFBD', symbol: 'circle' },
  open: { labelKey: 'models.fundtafel.state.open', de: 'OFFEN', color: '#A4AFBD', symbol: 'ring' },
  contested: { labelKey: 'models.fundtafel.state.contested', de: 'UMKÄMPFT', color: '#F1F5F9', symbol: 'cross' },
  west: { ...TEAMS.west, labelKey: 'models.fundtafel.state.west', de: 'SAPHIR · VERRIEGELT' },
  east: { ...TEAMS.east, labelKey: 'models.fundtafel.state.east', de: 'SAFRAN · VERRIEGELT' },
};

const STATIONS = [
  { key: 'north', de: 'NORD', icon: 'compass' },
  { key: 'middle', de: 'MITTE', icon: 'clock' },
  { key: 'south', de: 'SÜD', icon: 'tag' },
];

function makeDisplayCanvas() {
  const canvas = typeof document !== 'undefined'
    ? document.createElement('canvas')
    : typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(WIDTH, HEIGHT)
      : null;

  if (!canvas) {
    throw new Error('Die Fundtafel benötigt Canvas-2D-Unterstützung.');
  }

  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Der 2D-Kontext für die Fundtafel konnte nicht erstellt werden.');
  }

  return { canvas, context };
}

function fillRect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function text(ctx, value, x, y, size, {
  color = '#F1F5F9',
  align = 'left',
  weight = 700,
  family = 'system-ui, sans-serif',
  maxWidth = WIDTH,
} = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(String(value), x, y, maxWidth);
}

function symbol(ctx, kind, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.14;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();

  switch (kind) {
    case 'diamond':
      ctx.moveTo(0, -1);
      ctx.lineTo(0.86, 0);
      ctx.lineTo(0, 1);
      ctx.lineTo(-0.86, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case 'triangle':
      ctx.moveTo(0, -1);
      ctx.lineTo(0.94, 0.78);
      ctx.lineTo(-0.94, 0.78);
      ctx.closePath();
      ctx.fill();
      break;
    case 'circle':
      ctx.arc(0, 0, 0.78, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ring':
      ctx.arc(0, 0, 0.76, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'cross':
      ctx.moveTo(-0.60, -0.60);
      ctx.lineTo(0.60, 0.60);
      ctx.moveTo(0.60, -0.60);
      ctx.lineTo(-0.60, 0.60);
      ctx.stroke();
      break;
    case 'compass':
      ctx.arc(0, 0, 0.79, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = -Math.PI / 2 + i * Math.PI / 4;
        const length = i % 2 === 0 ? 1 : 0.27;
        const px = Math.cos(angle) * length;
        const py = Math.sin(angle) * length;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'clock':
      ctx.arc(0, 0, 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -0.52);
      ctx.lineTo(0, 0);
      ctx.lineTo(0.39, 0.19);
      ctx.stroke();
      break;
    case 'tag':
      ctx.moveTo(-0.87, -0.37);
      ctx.lineTo(-0.50, -0.73);
      ctx.lineTo(0.84, -0.73);
      ctx.lineTo(0.84, 0.73);
      ctx.lineTo(-0.50, 0.73);
      ctx.lineTo(-0.87, 0.37);
      ctx.closePath();
      ctx.moveTo(-0.31, 0);
      ctx.arc(-0.46, 0, 0.15, 0, Math.PI * 2);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function drawScore(ctx, x, team, score) {
  fillRect(ctx, x, 78, CARD_WIDTH, 124, '#142033');
  fillRect(ctx, x, 78, CARD_WIDTH, 5, team.color);
  symbol(ctx, team.symbol, x + 57, 142, 27, team.color);
  text(ctx, teamSide(team), x + 105, 115, 20, { color: '#A4AFBD' });
  text(ctx, teamName(team), x + 105, 155, 35, { maxWidth: 155 });
  text(ctx, score, x + CARD_WIDTH - 24, 145, 64, {
    align: 'right',
    family: 'monospace',
    maxWidth: 176,
  });
}

function formatCountdown(seconds) {
  if (seconds === null) return '–:––';
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function drawDisplay(ctx, state) {
  fillRect(ctx, 0, 0, WIDTH, HEIGHT, '#0A101A');
  text(ctx, i18nT('models.fundtafel.title', null, 'FUNDTAFEL'), 24, 37, 38);
  text(ctx, i18nT('models.fundtafel.subtitle', null, 'RÜCKLAUF  /  GEPÄCKHALLE'), WIDTH - 24, 38, 22, {
    color: '#A4AFBD',
    align: 'right',
  });

  drawScore(ctx, 24, TEAMS.west, state.westScore);
  drawScore(ctx, 1028, TEAMS.east, state.eastScore);

  const centerX = WIDTH / 2;
  fillRect(ctx, 526, 78, CARD_WIDTH, 124, '#1B293B');
  text(ctx, i18nT('models.fundtafel.nextTick', null, 'NÄCHSTER TAKT IN'), centerX, 109, 23, {
    color: '#CED8E5',
    align: 'center',
  });
  text(ctx, formatCountdown(state.secondsToTick), centerX, 161, 61, {
    align: 'center',
    family: 'monospace',
    maxWidth: CARD_WIDTH - 48,
  });

  text(ctx, i18nT('models.fundtafel.switchStatus', null, 'WEICHENSTATUS'), 24, 229, 21, { color: '#A4AFBD' });

  STATIONS.forEach(({ key, de, icon }, index) => {
    const x = 24 + index * 502;
    const status = SWITCH_STATES[state[key]];

    fillRect(ctx, x, 251, CARD_WIDTH, 173, '#142033');
    fillRect(ctx, x + 18, 265, 60, 60, '#0A101A');
    symbol(ctx, icon, x + 48, 295, 22, '#E2E8F0');
    text(ctx, i18nT(`models.fundtafel.station.${key}`, null, de), x + 96, 295, 35);
    fillRect(ctx, x + 18, 339, CARD_WIDTH - 36, 2, '#344256');

    symbol(ctx, status.symbol, x + 48, 381, 19, status.color);
    text(ctx, i18nT(status.labelKey, null, status.de), x + 96, 381, 27, {
      maxWidth: CARD_WIDTH - 120,
    });
    fillRect(ctx, x, 419, CARD_WIDTH, 5, status.color);
  });
}

function validateScore(score) {
  if (!Number.isSafeInteger(score) || score < 0) {
    throw new RangeError('Punktestände müssen nichtnegative sichere Ganzzahlen sein.');
  }
}

function validateSwitch(value) {
  if (typeof value !== 'string'
    || !Object.prototype.hasOwnProperty.call(SWITCH_STATES, value)) {
    throw new RangeError('Weichenzustand: neutral, open, contested, west oder east.');
  }
}

/**
 * Doppelseitige Fundtafel (8 × 2,5 × 0,5 m).
 * Der Gruppenursprung liegt in der Gehäusemitte. Standardposition: (0, 8, 0)
 * über Station Mitte, mit lesbaren Anzeigen nach Norden und Süden.
 *
 * group.userData.setDisplay({ secondsToTick, scores, switches }) übernimmt
 * Werte aus der Spielsteuerung. Ausgelassene Felder bleiben unverändert.
 * secondsToTick: Restsekunden oder null; Anzeige rundet auf volle Sekunden auf.
 * scores: { west, east }
 * switches: { north, middle, south }, jeweils neutral/open/contested/west/east.
 *
 * group.userData.dispose() gibt die eigenen GPU-Ressourcen frei.
 */
export function createRuecklaufFundtafel(variant = 'a') {
  const { canvas, context } = makeDisplayCanvas();
  const state = {
    secondsToTick: null,
    westScore: 0,
    eastScore: 0,
    north: 'neutral',
    middle: 'neutral',
    south: 'neutral',
  };

  drawDisplay(context, state);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  const group = new THREE.Group();
  group.name = `RuecklaufFundtafel_${variant}`;
  group.position.set(0, 8, 0);

  const caseGeometry = new THREE.BoxGeometry(8, 2.5, 0.46);
  const caseMaterial = new THREE.MeshStandardMaterial({
    color: '#293343',
    roughness: 0.66,
    metalness: 0.32,
  });
  const enclosure = new THREE.Mesh(caseGeometry, caseMaterial);
  enclosure.name = 'Fundtafel_Gehäuse';
  group.add(enclosure);

  const backingGeometry = new THREE.BoxGeometry(7.86, 2.38, 0.024);
  const backingMaterial = new THREE.MeshStandardMaterial({
    color: '#141B25',
    roughness: 0.72,
    metalness: 0.18,
  });
  const screenGeometry = new THREE.PlaneGeometry(7.68, 2.24);
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
  });

  for (const side of [-1, 1]) {
    const direction = side < 0 ? 'Nord' : 'Süd';
    const backing = new THREE.Mesh(backingGeometry, backingMaterial);
    backing.name = `Fundtafel_Rahmen_${direction}`;
    backing.position.z = side * 0.236;
    group.add(backing);

    const screen = new THREE.Mesh(screenGeometry, screenMaterial);
    screen.name = `Fundtafel_Anzeige_${direction}`;
    screen.position.z = side * 0.25;
    screen.rotation.y = side < 0 ? Math.PI : 0;
    group.add(screen);
  }

  let disposed = false;
  let lastLang = i18nLang();

  group.userData.setDisplay = ({
    secondsToTick = state.secondsToTick,
    scores: { west = state.westScore, east = state.eastScore } = {},
    switches: {
      north = state.north,
      middle = state.middle,
      south = state.south,
    } = {},
  } = {}) => {
    if (disposed) throw new Error('Die Fundtafel wurde bereits freigegeben.');

    if (secondsToTick !== null
      && (!Number.isFinite(secondsToTick) || secondsToTick < 0)) {
      throw new RangeError('Die Restzeit muss nichtnegativ und endlich oder null sein.');
    }
    validateScore(west);
    validateScore(east);
    validateSwitch(north);
    validateSwitch(middle);
    validateSwitch(south);

    const next = {
      secondsToTick: secondsToTick === null ? null : Math.ceil(secondsToTick),
      westScore: west,
      eastScore: east,
      north,
      middle,
      south,
    };

    const lang = i18nLang();
    const unchanged = Object.keys(next).every((key) => next[key] === state[key]);
    if (unchanged && lang === lastLang) return;
    lastLang = lang;

    Object.assign(state, next);
    drawDisplay(context, state);
    texture.needsUpdate = true;
  };

  // Sprachwechsel: aktuellen Stand mit neuer Sprache neu zeichnen.
  const onLangChange = () => {
    if (disposed) return;
    drawDisplay(context, state);
    texture.needsUpdate = true;
  };
  if (typeof window !== 'undefined' && window.I18N && window.I18N.onChange) {
    window.I18N.onChange(onLangChange);
  }

  group.userData.dispose = () => {
    if (disposed) return;
    disposed = true;
    if (typeof window !== 'undefined' && window.I18N && window.I18N.offChange) {
      window.I18N.offChange(onLangChange);
    }
    texture.dispose();
    screenMaterial.dispose();
    screenGeometry.dispose();
    backingMaterial.dispose();
    backingGeometry.dispose();
    caseMaterial.dispose();
    caseGeometry.dispose();
  };

  return group;
}
