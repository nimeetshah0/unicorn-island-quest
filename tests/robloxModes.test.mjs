import './helpers/localStorageStub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { THEME_DEFS, scoreOutfitForTheme } from '../src/data/coopPresets.js';
import { getAllCatalogItems } from '../src/data/catalog.js';
import { createDoorRunObby, DOOR_BRIDGE_Y, DOOR_START_POS } from '../src/world/doorRunObby.js';
import { createTowerObby, TOWER_CENTER, TOWER_START_POS } from '../src/world/towerObby.js';
import { createRunwayShow, RUNWAY_CENTER, RUNWAY_ENTRANCE } from '../src/world/runwayShow.js';
import { getState, recordMiniGameResult, resetAll } from '../src/state/gameState.js';

// Minimal 2D canvas stub for headless Three.js world module tests
const fakeCtx = new Proxy(
  {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: (txt) => ({ width: String(txt || '').length * 10 }),
  },
  { get: (t, p) => (p in t ? t[p] : () => {}) }
);
globalThis.document = {
  createElement: (tag) => (tag === 'canvas' ? { width: 512, height: 160, getContext: () => fakeCtx } : {}),
};

test('all THEME_DEFS matchingItems exist in catalog.js and scoreOutfitForTheme scales 3.0 -> 5.0', () => {
  const catalogIds = new Set(getAllCatalogItems().map((it) => it.id));
  for (const theme of THEME_DEFS) {
    assert.ok(theme.tip && theme.tip.length > 10, `${theme.id} missing styling tip`);
    assert.ok(Array.isArray(theme.matchingItems) && theme.matchingItems.length >= 6, `${theme.id} needs matching items`);
    for (const id of theme.matchingItems) {
      assert.ok(catalogIds.has(id), `Theme ${theme.id} references unknown catalog ID: ${id}`);
    }
  }

  const zero = scoreOutfitForTheme('sunny_blossom', {
    avatar: { outfit: 'cozyTeal', accessory: 'none', hairColor: 'midnight' },
    unicorn: { coat: 'starlightGalaxy', mane: 'crystalSilver', horn: 'crystalSpiral', accessory: 'none', tattoo: 'none' },
  });
  assert.equal(zero.matchCount, 0);
  assert.equal(zero.stars, 3.0);

  const perfect = scoreOutfitForTheme('sunny_blossom', {
    avatar: { outfit: 'meadowSundress', accessory: 'strawSunHat', hairColor: 'pastelPink' },
    unicorn: { coat: 'softBlush', mane: 'rosePink', horn: 'classicGold', accessory: 'flowerCrown', tattoo: 'rainbowHeart' },
  });
  assert.ok(perfect.matchCount >= 4);
  assert.equal(perfect.stars, 5.0);
  assert.equal(perfect.bonusGems, 28);
});

test('runwayShow raised stage getPlatformAt covers ramp and catwalk deck', () => {
  const scene = new THREE.Scene();
  const rw = createRunwayShow(scene, { getTerrainHeight: () => 1.8 });
  assert.equal(RUNWAY_CENTER.x, -5);
  assert.equal(RUNWAY_CENTER.z, 44);
  assert.equal(rw.isNearEntrance(RUNWAY_ENTRANCE, 3.2), true);
  const deckHit = rw.getPlatformAt(-5, 44, 2.2);
  assert.ok(deckHit && Math.abs(deckHit.topY - 2.15) < 0.01);
  const rampHit = rw.getPlatformAt(-5, 37.3, 1.9);
  assert.ok(rampHit && rampHit.topY >= 1.8 && rampHit.topY <= 2.16);
  assert.equal(rw.getPlatformAt(20, 44, 2.0), null);
  rw.dispose();
});

test('doorRunObby blocks walls until right door solved, handles wrong door bounce, and completes at trophy', () => {
  const scene = new THREE.Scene();
  const stages = [];
  let wrongs = 0;
  let impulse = null;
  let done = false;
  const obby = createDoorRunObby(scene, {
    onStageSolved: (_q, idx, _tot, _nq) => stages.push(idx),
    onWrongDoor: () => { wrongs += 1; },
    onRunComplete: () => { done = true; },
  });

  const quests = [
    { prompt: '2+2?', displayOptions: ['3', '4', '5'], answer: '4', hint: 'Count up!' },
    { prompt: '5+5?', displayOptions: ['9', '10', '11'], answer: '10', hint: 'Ten!' },
    { prompt: '3+3?', displayOptions: ['6', '7', '8'], answer: '6', hint: 'Six!' },
  ];
  obby.startRun({ subject: 'math', quests, meta: { subject: 'math' } });

  // Bridge platform support
  const p = obby.getPlatformAt(DOOR_START_POS.x, DOOR_START_POS.z, DOOR_BRIDGE_Y);
  assert.ok(p && p.topY === DOOR_BRIDGE_Y);

  // Initially 3 closed door walls + 3 bridge boundary rails = 6 colliders
  assert.equal(obby.getColliders().length, 6);

  // Wrong door (A='3' at z=68.7) on wall 0 (x=-7)
  obby.update(0.016, { x: -8.6, y: DOOR_BRIDGE_Y, z: 72 - 3.3 }, false, (vx, vz) => { impulse = [vx, vz]; });
  assert.equal(wrongs, 1);
  assert.ok(impulse && impulse[0] < 0);
  assert.equal(obby.getColliders().length, 6);

  // Advance past wrong cooldown (update clamps dt <= 0.1s) and hit right door (B='4' at z=72)
  for (let f = 0; f < 12; f++) {
    obby.update(0.09, { x: -12, y: DOOR_BRIDGE_Y, z: 72 }, false, () => {});
  }
  obby.update(0.016, { x: -8.6, y: DOOR_BRIDGE_Y, z: 72 }, false, () => {});
  assert.deepEqual(stages, [0]);
  assert.equal(obby.getColliders().length, 5); // Wall 0 collider removed!

  // Wall 1 (x=2, B='10' at z=72)
  obby.update(0.016, { x: 0.4, y: DOOR_BRIDGE_Y, z: 72 }, false, () => {});
  assert.deepEqual(stages, [0, 1]);
  assert.equal(obby.getColliders().length, 4);

  // Wall 2 (x=11, A='6' at z=68.7)
  obby.update(0.016, { x: 9.4, y: DOOR_BRIDGE_Y, z: 72 - 3.3 }, false, () => {});
  assert.deepEqual(stages, [0, 1, 2]);
  assert.equal(obby.getColliders().length, 3); // Only guardrails left!

  // Walk onto Golden Crown Trophy Pad (16.4, 72)
  obby.update(0.016, { x: 16.4, y: DOOR_BRIDGE_Y, z: 72 }, false, () => {});
  assert.equal(done, true);
  assert.equal(obby.isActive(), false);
  obby.dispose();
});

test('towerObby provides elevated spiral support, moving cloud carry dx/dz, checkpoint rescue & summit', () => {
  const scene = new THREE.Scene();
  let cpReached = -1;
  let rescued = -1;
  let summitInfo = null;
  let quizOpened = false;
  const teleportCalls = [];
  const mockController = {
    triggerSuperJump() {},
    teleportTo(x, z, y) { teleportCalls.push({ x, z, y }); },
  };

  const tower = createTowerObby(scene, {
    getTerrainHeight: () => 1.8,
    onCheckpoint: (idx) => { cpReached = idx; },
    onQuizGateOpen: () => { quizOpened = true; },
    onFallRescue: (idx) => { rescued = idx; },
    onSummitComplete: (info) => { summitInfo = info; },
  });

  tower.startClimb();
  const baseHit = tower.getPlatformAt(TOWER_START_POS.x, TOWER_START_POS.z + 0.5, 2.0);
  assert.ok(baseHit && baseHit.topY > 1.8);

  // Update moving platforms over time
  tower.update(0.016, 0.5, { x: TOWER_START_POS.x, y: 1.8, z: TOWER_START_POS.z }, mockController);
  tower.update(0.016, 1.0, { x: TOWER_START_POS.x, y: 1.8, z: TOWER_START_POS.z }, mockController);

  // Reach Checkpoint 1
  const cps = tower.getCheckpoints();
  tower.update(0.016, 2.0, { x: cps[1].x, y: cps[1].y, z: cps[1].z }, mockController);
  assert.equal(cpReached, 1);

  // Fall rescue below CP 1
  tower.update(0.016, 2.5, { x: cps[1].x, y: cps[1].y - 5.2, z: cps[1].z }, mockController);
  assert.equal(rescued, 1);
  assert.equal(teleportCalls.length, 1);

  // Reach Checkpoint 2 -> opens Sky Quiz Barrier
  tower.update(0.016, 3.0, { x: cps[2].x, y: cps[2].y, z: cps[2].z }, mockController);
  assert.equal(cpReached, 2);
  assert.equal(quizOpened, true);
  tower.unlockSkyGate();
  assert.equal(tower.getHudSnapshot().quizGateLocked, false);

  // Reach Summit Trophy
  tower.update(0.016, 4.0, { x: TOWER_CENTER.x, y: tower.getSummitY(), z: TOWER_CENTER.z }, mockController);
  assert.ok(summitInfo && summitInfo.gems === 30);
  assert.equal(tower.isActive(), false);
  tower.dispose();
});

test('gameState records towerBestSec and towerWins cleanly', () => {
  resetAll();
  const r1 = recordMiniGameResult('tower', { won: true, timeSec: 42.6, gems: 30 });
  assert.equal(r1.isNewBest, true);
  assert.equal(getState().miniGames.towerWins, 1);
  assert.equal(getState().miniGames.towerBestSec, 42.6);

  const r2 = recordMiniGameResult('tower', { won: true, timeSec: 38.2, gems: 30 });
  assert.equal(r2.isNewBest, true);
  assert.equal(getState().miniGames.towerWins, 2);
  assert.equal(getState().miniGames.towerBestSec, 38.2);
});
