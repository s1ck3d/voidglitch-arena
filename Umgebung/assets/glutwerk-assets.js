// Bindet die 14 ES-Module aus Models/js/industrie an die Seite.
// Die Module importieren 'three'; der Shim re-exportiert window.THREE.
import { createFloorTile } from '../../Models/js/industrie/floor-tile.js';
import { createWallPanel } from '../../Models/js/industrie/wall-panel.js';
import { createCoverBlock } from '../../Models/js/industrie/cover-block.js';
import { createCatwalk } from '../../Models/js/industrie/catwalk.js';
import { createJumpPad } from '../../Models/js/industrie/jump-pad.js';
import { createGlowTrench } from '../../Models/js/industrie/glow-trench.js';
import { createPipeRun } from '../../Models/js/industrie/pipe-run.js';
import { createFloorMarker } from '../../Models/js/industrie/floor-marker.js';
import { createRadarConsole } from '../../Models/js/industrie/radar-console.js';
import { createLaserEmitter } from '../../Models/js/industrie/laser-emitter.js';
import { createContainer } from '../../Models/js/industrie/container.js';
import { createTank } from '../../Models/js/industrie/tank.js';
import { createSmokestack } from '../../Models/js/industrie/smokestack.js';
import { createGantryCrane } from '../../Models/js/industrie/gantry-crane.js';

window.GLUTWERK_ASSETS = {
  floorTile: createFloorTile,
  wallPanel: createWallPanel,
  coverBlock: createCoverBlock,
  catwalk: createCatwalk,
  jumpPad: createJumpPad,
  glowTrench: createGlowTrench,
  pipeRun: createPipeRun,
  floorMarker: createFloorMarker,
  radarConsole: createRadarConsole,
  laserEmitter: createLaserEmitter,
  container: createContainer,
  tank: createTank,
  smokestack: createSmokestack,
  gantryCrane: createGantryCrane,
};