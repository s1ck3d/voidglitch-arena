import * as THREE from 'three';

// siegbank-siegelstation.js
// Varianten: a = West, b = Mitte, c = Ost. Ursprung: Bodenmitte.
// Norden liegt auf −z, Süden auf +z. Die Spielwelt platziert die Stationen.

const STATIONS = {
  a: { id: 'W', name: 'Stempelhalle', symbol: 'circle', segments: 64, angle: 0 },
  b: { id: 'M', name: 'Messingschalter', symbol: 'diamond', segments: 4, angle: 0 },
  c: { id: 'O', name: 'Zahlengalerie', symbol: 'hexagon', segments: 6, angle: Math.PI / 6 },
};

const TEAMS = ['north', 'south'];
const SEQUENCES = ['WMO', 'WOM', 'OWM', 'OMW', 'MOW', 'MWO'];
const CONFIRM_SECONDS = 1.25;
const MATCH_SECONDS = 8 * 60;
const WIN_SCORE = 5;
const EPSILON = 1e-9;

function boxFromCenter(width, height, depth, x, y, z) {
  return new THREE.Box3(
    new THREE.Vector3(x - width / 2, y - height / 2, z - depth / 2),
    new THREE.Vector3(x + width / 2, y + height / 2, z + depth / 2),
  );
}

/**
 * Ein Controller pro Partie:
 *   const match = west.userData.siegelstation.createSequenceController([west, mitte, ost]);
 *
 * step(dt, players) einmal pro Simulationsschritt für alle drei Stationen aufrufen,
 * nachdem Bewegung und Schaden aufgelöst wurden. dt ist in Sekunden.
 * Spielereingabe: { id, team, feet, interacting, damaged, alive }.
 * id ist eine stabile, eindeutige Zeichenkette, team ist 'north' oder 'south',
 * feet ist die Fußposition in Weltkoordinaten und interacting die gehaltene
 * Interaktionstaste. damaged gilt nur für den aktuellen Schritt. Abwesende
 * Spieler und Spieler mit alive === false können nicht bestätigen.
 *
 * step liefert { state, events }; getState() liefert denselben HUD-Zustand
 * ohne Fortschreibung. Die Spielwelt verwaltet Schaden, Bewegung und Respawns.
 */
function createSequenceController(stationGroups) {
  const stations = new Map();
  for (const group of stationGroups) {
    const station = group?.userData?.siegelstation;
    if (
      !station ||
      !['W', 'M', 'O'].includes(station.id) ||
      typeof station.getSide !== 'function' ||
      stations.has(station.id)
    ) {
      throw new TypeError('Erwartet wird genau eine Siegelstation für W, M und O.');
    }
    stations.set(station.id, station);
  }
  if (stations.size !== 3) {
    throw new TypeError('Erwartet wird genau eine Siegelstation für W, M und O.');
  }

  const teams = {
    north: { score: 0, confirmed: 0, attempt: null },
    south: { score: 0, confirmed: 0, attempt: null },
  };

  let sequenceIndex = 0;
  let timeRemaining = MATCH_SECONDS;
  let overtime = false;
  let winner = null;

  function getState() {
    const sequence = [...SEQUENCES[sequenceIndex]];
    return {
      sequenceIndex,
      sequence,
      timeRemaining,
      overtime,
      winner,
      teams: Object.fromEntries(TEAMS.map((team) => {
        const { score, confirmed, attempt } = teams[team];
        return [team, {
          score,
          confirmed,
          confirmedStations: sequence.slice(0, confirmed),
          nextStation: winner ? null : sequence[confirmed] ?? null,
          attempt: attempt ? {
            ...attempt,
            progress: Math.min(1, attempt.elapsed / CONFIRM_SECONDS),
          } : null,
        }];
      })),
    };
  }

  function step(dt, players = []) {
    if (!Number.isFinite(dt) || dt < 0) {
      throw new RangeError('dt muss eine endliche, nichtnegative Sekundenangabe sein.');
    }

    const events = [];
    if (winner || dt === 0) return { state: getState(), events };

    const sequence = SEQUENCES[sequenceIndex];
    const finishers = [];

    for (const team of TEAMS) {
      const current = teams[team];
      const stationId = sequence[current.confirmed];
      const station = stations.get(stationId);
      const previous = current.attempt;
      let candidate = null;

      for (const player of players) {
        if (
          player.team !== team ||
          typeof player.id !== 'string' ||
          player.alive === false ||
          player.damaged ||
          !player.interacting ||
          !player.feet
        ) continue;

        const side = station.getSide(player.feet);
        if (side === null) continue;

        // Eine gültige laufende Bestätigung hat Vorrang. Andernfalls
        // entscheidet die stabile Spieler-ID, nicht die Eingabereihenfolge.
        if (previous?.playerId === player.id && previous.side === side) {
          candidate = { playerId: player.id, side, elapsed: previous.elapsed };
          break;
        }
        if (!candidate || player.id < candidate.playerId) {
          candidate = { playerId: player.id, side, elapsed: 0 };
        }
      }

      current.attempt = candidate ? { ...candidate, stationId } : null;
      if (!current.attempt) continue;

      current.attempt.elapsed += dt;
      if (current.attempt.elapsed + EPSILON < CONFIRM_SECONDS) continue;

      current.confirmed += 1;
      current.attempt = null;
      events.push({
        type: 'confirmed',
        team,
        stationId,
        side: candidate.side,
        playerId: candidate.playerId,
        confirmed: current.confirmed,
      });
      if (current.confirmed === sequence.length) finishers.push(team);
    }

    function win(team) {
      winner = team;
      for (const id of TEAMS) teams[id].attempt = null;
      events.push({ type: 'win', team });
    }

    // Beide Ergebnisse liegen vor, bevor ein Punkt vergeben oder rotiert wird.
    if (finishers.length > 0) {
      const scoringTeam = finishers.length === 1 ? finishers[0] : null;
      if (scoringTeam) {
        teams[scoringTeam].score += 1;
        events.push({ type: 'point', team: scoringTeam, score: teams[scoringTeam].score });
      } else {
        events.push({ type: 'simultaneousFinish' });
      }

      sequenceIndex = (sequenceIndex + 1) % SEQUENCES.length;
      for (const team of TEAMS) {
        teams[team].confirmed = 0;
        teams[team].attempt = null;
      }
      events.push({ type: 'sequenceChanged', sequence: [...SEQUENCES[sequenceIndex]] });

      if (scoringTeam && (overtime || teams[scoringTeam].score >= WIN_SCORE)) {
        win(scoringTeam);
      }
    }

    // Am Ende des Schritts zählt der bereits aufgelöste Punktestand.
    timeRemaining = Math.max(0, timeRemaining - dt);
    if (timeRemaining <= EPSILON) timeRemaining = 0;
    if (!winner && !overtime && timeRemaining === 0) {
      const difference = teams.north.score - teams.south.score;
      if (difference === 0) {
        overtime = true;
        events.push({ type: 'overtime' });
      } else {
        win(difference > 0 ? 'north' : 'south');
      }
    }

    return { state: getState(), events };
  }

  return { getState, step };
}

export function createSiegbankSiegelstation(variant = 'a') {
  if (!Object.prototype.hasOwnProperty.call(STATIONS, variant)) {
    throw new RangeError('Unbekannte Siegelstationsvariante; erwartet a, b oder c.');
  }
  const station = STATIONS[variant];
  const group = new THREE.Group();
  group.name = `Siegelstation ${station.id} – ${station.name}`;

  const stone = new THREE.MeshStandardMaterial({ color: 0x242327, roughness: 0.82 });
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    roughness: 0.36,
    metalness: 0.2,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb8924c,
    metalness: 0.72,
    roughness: 0.32,
  });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf5e6bf, roughness: 0.52 });
  const colliders = [];

  function addBox(name, width, height, depth, x, y, z, material, solid = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (solid) colliders.push(boxFromCenter(width, height, depth, x, y, z));
    return mesh;
  }

  // Außenmaße: 3 × 2 × 2,4 m (Breite × Tiefe × Höhe).
  addBox('Steinsockel', 3, 0.16, 2, 0, 0.08, 0, stone, true);
  addBox('Sockelstufe', 2.8, 0.13, 1.82, 0, 0.225, 0, stone, true);
  addBox('Schalterkörper', 2.62, 1.02, 1.64, 0, 0.80, 0, enamel, true);
  addBox('Tresenkante', 2.88, 0.14, 1.94, 0, 1.38, 0, brass, true);
  addBox('Zeichenträger', 1.12, 0.82, 1.02, 0, 1.86, 0, enamel, true);
  addBox('Messingkrone', 1.24, 0.13, 1.12, 0, 2.335, 0, brass, true);

  const symbolBorder = new THREE.CircleGeometry(0.33, station.segments, station.angle);
  const symbolFace = new THREE.CircleGeometry(0.255, station.segments, station.angle);

  for (const [side, direction] of [['north', -1], ['south', 1]]) {
    for (const x of [-1.06, -0.88, 0.88, 1.06]) {
      addBox('Art-déco-Lisene', 0.065, 0.78, 0.025, x, 0.80, direction * 0.825, brass);
    }

    addBox(`Bedienfläche ${side}`, 0.84, 0.045, 0.34, 0, 1.4725, direction * 0.74, enamel);
    addBox(`Siegeltaste ${side}`, 0.29, 0.055, 0.18, 0, 1.5225, direction * 0.77, ivory);
    for (const x of [-0.25, 0.25]) {
      addBox('Einlage', 0.065, 0.012, 0.14, x, 1.501, direction * 0.77, brass);
    }

    for (const [geometry, material, offset] of [
      [symbolBorder, brass, 0.516],
      [symbolFace, ivory, 0.519],
    ]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `Stationszeichen ${station.id} ${side}`;
      mesh.position.set(0, 1.86, direction * offset);
      if (direction < 0) mesh.rotation.y = Math.PI;
      group.add(mesh);
    }
  }

  // Unsichtbare Bedienbereiche in Stationskoordinaten, ohne Kollision.
  // Die Höhenbegrenzung prüft die Fußposition und schließt die Galerie aus.
  const interactionZones = {
    north: new THREE.Box3(
      new THREE.Vector3(-0.85, -0.10, -2.30),
      new THREE.Vector3(0.85, 0.45, -1.02),
    ),
    south: new THREE.Box3(
      new THREE.Vector3(-0.85, -0.10, 1.02),
      new THREE.Vector3(0.85, 0.45, 2.30),
    ),
  };
  const localFeet = new THREE.Vector3();

  group.userData.siegelstation = {
    id: station.id,
    symbol: station.symbol,
    confirmationSeconds: CONFIRM_SECONDS,
    colliders,
    interactionZones,
    getSide(worldFeet) {
      group.worldToLocal(localFeet.copy(worldFeet));
      if (interactionZones.north.containsPoint(localFeet)) return 'north';
      if (interactionZones.south.containsPoint(localFeet)) return 'south';
      return null;
    },
    createSequenceController,
  };

  return group;
}
