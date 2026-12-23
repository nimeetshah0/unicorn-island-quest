import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { BIOMES } from '../data/catalog.js';
import {
  createSkyDomeMaterial,
  createWaterNormalMap,
  createShoreFoamMaterial,
  createRainbowArchMaterial,
  createFastAlpineWaterMaterial,
} from './shaders.js';
import { getDeviceProfile, drawRoundedRect } from '../utils/device.js';

export const SUN_DIR = new THREE.Vector3(44, 28, 42).normalize();

export const SANCTUARY_POND = {
  x: -4.6,
  z: 4.5,
  rx: 3.1,
  rz: 1.95,
  rot: 0,
  waterY: 0.96,
};

// Shared water normal map & reflection recursion guard
let _sharedWaterNormals = null;
export function getSharedWaterNormals() {
  if (!_sharedWaterNormals) {
    _sharedWaterNormals = createWaterNormalMap();
  }
  return _sharedWaterNormals;
}

const _registeredWaters = [];
let _isRenderingReflection = false;

/**
 * Wraps a THREE.Water mesh's onBeforeRender to prevent nested reflection
 * recursion, hide sibling Water meshes during a reflection pass, and skip
 * off-range passes for smooth performance.
 */
export function guardWaterReflection(waterMesh, maxDist = Infinity) {
  if (!waterMesh || typeof waterMesh.onBeforeRender !== 'function') return waterMesh;
  _registeredWaters.push(waterMesh);
  const orig = waterMesh.onBeforeRender.bind(waterMesh);
  waterMesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (_isRenderingReflection) return;
    if (maxDist < Infinity && camera?.position) {
      const dist = camera.position.distanceTo(waterMesh.position);
      if (dist > maxDist) return;
    }
    _isRenderingReflection = true;
    const prevVis = _registeredWaters.map((w) => w.visible);
    for (let i = 0; i < _registeredWaters.length; i++) {
      if (_registeredWaters[i] !== waterMesh) {
        _registeredWaters[i].visible = false;
      }
    }
    try {
      orig(renderer, scene, camera, geometry, material, group);
    } finally {
      for (let i = 0; i < _registeredWaters.length; i++) {
        _registeredWaters[i].visible = prevVis[i];
      }
      _isRenderingReflection = false;
    }
  };
  return waterMesh;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Organic multi-harmonic BC fjord/peninsula coastline radius (NOT a circle!).
 */
export function getCoastRadius(angle) {
  return (
    102
    + Math.sin(angle * 2 + 0.5) * 12
    + Math.cos(angle * 3 - 0.8) * 9
    + Math.sin(angle * 5 + 1.1) * 5
  );
}

const BIOME_CLEARINGS = [
  { id: 'sanctuary', x: 0, z: 0, targetH: 1.2, innerR: 17.5, outerR: 25.0 },
  { id: 'meadow', x: -54, z: 34, targetH: 2.3, innerR: 11.0, outerR: 20.5 },
  { id: 'woods', x: 56, z: 28, targetH: 3.1, innerR: 10.5, outerR: 19.5 },
  { id: 'tinker', x: -68, z: -14, targetH: 4.6, innerR: 10.0, outerR: 18.5 },
  { id: 'glade', x: 68, z: -16, targetH: 5.0, innerR: 10.0, outerR: 18.5 },
  { id: 'glacier', x: -44, z: -62, targetH: 6.8, innerR: 10.5, outerR: 20.0 },
  { id: 'summit', x: 44, z: -64, targetH: 9.8, innerR: 10.5, outerR: 20.5 },
  { id: 'mg_race', x: 0, z: 44, targetH: 1.8, innerR: 16.5, outerR: 26.5 },
  { id: 'mg_hoops', x: -54, z: 34, targetH: 2.3, innerR: 16.0, outerR: 25.0 },
  { id: 'mg_stars', x: 0, z: -38, targetH: 4.0, innerR: 10.5, outerR: 18.5 },
  { id: 'mg_melody', x: 22, z: -3, targetH: 1.9, innerR: 6.2, outerR: 11.5 },
  { id: 'mg_flowers', x: 18, z: 19, targetH: 1.9, innerR: 10.0, outerR: 16.5 },
];

export const INTERIOR_MOUNTAINS = [
  { id: 'west_sentinel', x: -30, z: 4, rx: 17, rz: 14, h: 14.5, seed: 1.1 },
  { id: 'east_cedar', x: 32, z: 8, rx: 16, rz: 13, h: 13.5, seed: 2.3 },
  { id: 'nw_glacier_ridge', x: -26, z: -34, rx: 19, rz: 15, h: 17.5, seed: 3.7 },
  { id: 'ne_aurora_massif', x: 28, z: -36, rx: 20, rz: 15, h: 18.5, seed: 4.9 },
  { id: 'central_crown', x: 0, z: -68, rx: 22, rz: 16, h: 21.0, seed: 6.1 },
  { id: 'sw_bluff', x: -34, z: 62, rx: 18, rz: 14, h: 12.0, seed: 7.4 },
  { id: 'se_spruce_ridge', x: 36, z: 56, rx: 18, rz: 14, h: 12.5, seed: 8.6 },
  { id: 'far_west_crag', x: -76, z: 14, rx: 14, rz: 13, h: 13.0, seed: 9.8 },
  { id: 'far_east_crag', x: 78, z: 8, rx: 14, rz: 13, h: 13.5, seed: 11.0 },
];

export const WORLD_TRAILS = [
  {
    id: 'sunbeam_trail',
    from: 'sanctuary',
    to: 'meadow',
    points: [
      { x: 0, z: 0, h: 1.2 },
      { x: -10, z: 12, h: 1.4 },
      { x: -22, z: 24, h: 1.8 },
      { x: -38, z: 30, h: 2.1 },
      { x: -54, z: 34, h: 2.3 },
    ],
  },
  {
    id: 'woods_trail',
    from: 'sanctuary',
    to: 'woods',
    points: [
      { x: 0, z: 0, h: 1.2 },
      { x: 14, z: 10, h: 1.6 },
      { x: 28, z: 22, h: 2.2 },
      { x: 44, z: 26, h: 2.8 },
      { x: 56, z: 28, h: 3.1 },
    ],
  },
  {
    id: 'melody_glade_trail',
    from: 'sanctuary',
    to: 'glade',
    points: [
      { x: 0, z: 0, h: 1.2 },
      { x: 22, z: -3, h: 1.9 },
      { x: 38, z: -10, h: 2.9 },
      { x: 54, z: -14, h: 4.1 },
      { x: 68, z: -16, h: 5.0 },
    ],
  },
  {
    id: 'timber_pass_trail',
    from: 'sanctuary',
    to: 'tinker',
    points: [
      { x: 0, z: 0, h: 1.2 },
      { x: -16, z: -8, h: 1.8 },
      { x: -34, z: -14, h: 2.9 },
      { x: -52, z: -16, h: 3.9 },
      { x: -68, z: -14, h: 4.6 },
    ],
  },
  {
    id: 'starfall_canyon_trail',
    from: 'sanctuary',
    to: 'starfall',
    points: [
      { x: 0, z: 0, h: 1.2 },
      { x: 0, z: -14, h: 2.0 },
      { x: -2, z: -26, h: 3.1 },
      { x: 0, z: -38, h: 4.0 },
    ],
  },
  {
    id: 'glacier_gorge_trail',
    from: 'starfall',
    to: 'glacier',
    points: [
      { x: 0, z: -38, h: 4.0 },
      { x: -16, z: -48, h: 5.1 },
      { x: -32, z: -55, h: 6.0 },
      { x: -44, z: -62, h: 6.8 },
    ],
  },
  {
    id: 'aurora_switchback_trail',
    from: 'starfall',
    to: 'summit',
    points: [
      { x: 0, z: -38, h: 4.0 },
      { x: 16, z: -48, h: 5.6 },
      { x: 30, z: -54, h: 7.4 },
      { x: 38, z: -60, h: 8.8 },
      { x: 44, z: -64, h: 9.8 },
    ],
  },
  {
    id: 'west_valley_link',
    from: 'meadow',
    to: 'tinker',
    points: [
      { x: -54, z: 34, h: 2.3 },
      { x: -62, z: 18, h: 3.0 },
      { x: -64, z: 2, h: 3.8 },
      { x: -68, z: -14, h: 4.6 },
    ],
  },
  {
    id: 'east_valley_link',
    from: 'woods',
    to: 'glade',
    points: [
      { x: 56, z: 28, h: 3.1 },
      { x: 64, z: 14, h: 3.8 },
      { x: 65, z: -2, h: 4.5 },
      { x: 68, z: -16, h: 5.0 },
    ],
  },
  {
    id: 'nw_mountain_link',
    from: 'tinker',
    to: 'glacier',
    points: [
      { x: -68, z: -14, h: 4.6 },
      { x: -64, z: -34, h: 5.4 },
      { x: -56, z: -50, h: 6.2 },
      { x: -44, z: -62, h: 6.8 },
    ],
  },
  {
    id: 'ne_mountain_link',
    from: 'glade',
    to: 'summit',
    points: [
      { x: 68, z: -16, h: 5.0 },
      { x: 64, z: -36, h: 6.6 },
      { x: 56, z: -52, h: 8.4 },
      { x: 44, z: -64, h: 9.8 },
    ],
  },
  {
    id: 'south_race_trail',
    from: 'sanctuary',
    to: 'race',
    points: [
      { x: 0, z: 0, h: 1.2 },
      { x: 0, z: 16, h: 1.4 },
      { x: 0, z: 30, h: 1.8 },
    ],
  },
];

const TRAIL_HUBS = {
  sanctuary: { x: 0, z: 0 },
  meadow: { x: -54, z: 34 },
  woods: { x: 56, z: 28 },
  tinker: { x: -68, z: -14 },
  glade: { x: 68, z: -16 },
  glacier: { x: -44, z: -62 },
  summit: { x: 44, z: -64 },
  starfall: { x: 0, z: -38 },
  race: { x: 0, z: 30 },
};

// Distance from point (px, pz) to line segment AB
function distToSegment(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq)) : 0;
  const cx = ax + t * abx;
  const cz = az + t * abz;
  return { dist: Math.hypot(px - cx, pz - cz), t };
}

/**
 * Closest point on the carved mountain/valley trail network.
 */
export function getTrailInfo(x, z) {
  let minDist = Infinity;
  let targetH = 1.2;
  let trailId = null;

  for (let i = 0; i < WORLD_TRAILS.length; i++) {
    const tr = WORLD_TRAILS[i];
    const pts = tr.points;
    for (let j = 0; j < pts.length - 1; j++) {
      const a = pts[j];
      const b = pts[j + 1];
      const seg = distToSegment(x, z, a.x, a.z, b.x, b.z);
      if (seg.dist < minDist) {
        minDist = seg.dist;
        targetH = a.h + (b.h - a.h) * seg.t;
        trailId = tr.id;
      }
    }
  }

  return { dist: minDist, targetH, trailId };
}

/**
 * Compute a smooth polyline route along WORLD_TRAILS between two world points
 * using Dijkstra across the ~9 valley/mountain hubs so Pip leads players
 * through forest & mountain passes instead of straight through cliffs.
 */
export function getTrailRoute(fromX, fromZ, toX, toZ) {
  const totalDist = Math.hypot(toX - fromX, toZ - fromZ);
  if (totalDist < 22) {
    return [{ x: toX, z: toZ }];
  }

  // Build lightweight adjacency graph from WORLD_TRAILS
  const adj = {};
  for (const k of Object.keys(TRAIL_HUBS)) adj[k] = [];
  for (const tr of WORLD_TRAILS) {
    let len = 0;
    for (let i = 0; i < tr.points.length - 1; i++) {
      len += Math.hypot(tr.points[i + 1].x - tr.points[i].x, tr.points[i + 1].z - tr.points[i].z);
    }
    adj[tr.from].push({ to: tr.to, len, pts: tr.points });
    adj[tr.to].push({ to: tr.from, len, pts: [...tr.points].reverse() });
  }

  const nearestHub = (x, z) => {
    let best = 'sanctuary';
    let bestD = Infinity;
    for (const [id, p] of Object.entries(TRAIL_HUBS)) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  };

  const startHub = nearestHub(fromX, fromZ);
  const endHub = nearestHub(toX, toZ);
  if (startHub === endHub) {
    return [{ x: toX, z: toZ }];
  }

  // Dijkstra
  const dist = {};
  const prev = {};
  const unvisited = new Set(Object.keys(TRAIL_HUBS));
  for (const id of unvisited) dist[id] = Infinity;
  dist[startHub] = 0;

  while (unvisited.size > 0) {
    let curr = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        curr = id;
      }
    }
    if (!curr || curr === endHub || best === Infinity) break;
    unvisited.delete(curr);
    for (const edge of adj[curr]) {
      const alt = dist[curr] + edge.len;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = { node: curr, pts: edge.pts };
      }
    }
  }

  const pathSegs = [];
  let cursor = endHub;
  while (cursor !== startHub && prev[cursor]) {
    pathSegs.unshift(prev[cursor].pts);
    cursor = prev[cursor].node;
  }

  const route = [];
  for (const pts of pathSegs) {
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      if (route.length === 0 || Math.hypot(pt.x - route[route.length - 1].x, pt.z - route[route.length - 1].z) > 1.5) {
        route.push({ x: pt.x, z: pt.z });
      }
    }
  }
  route.push({ x: toX, z: toZ });

  // Trim points already behind or right on top of the player
  while (route.length > 1 && Math.hypot(route[0].x - fromX, route[0].z - fromZ) < 6.5) {
    route.shift();
  }
  return route;
}

/**
 * Deterministic terrain height function for Unicorn Island 3D.
 * Organic ~204m BC fjord landmass with ridged interior alpine peaks,
 * carved mountain passes & valleys, and recessed Sanctuary pond.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(z, x);

  // Rolling alpine valley undulations
  const hill1 = Math.sin(x * 0.048 + 0.4) * Math.cos(z * 0.044 - 0.3) * 1.65;
  const hill2 = Math.sin((x + z) * 0.085) * 0.58;
  const hill3 = Math.cos((x - z) * 0.072 + 1.2) * 0.46;
  const northLift = smoothstep(20, -82, z) * 4.5;

  let h = 1.65 + hill1 + hill2 + hill3 + northLift;

  // Ridged interior alpine mountain crags separating the valleys
  for (let i = 0; i < INTERIOR_MOUNTAINS.length; i++) {
    const m = INTERIOR_MOUNTAINS[i];
    const dx = (x - m.x) / m.rx;
    const dz = (z - m.z) / m.rz;
    const d = Math.hypot(dx, dz);
    if (d < 1.38) {
      const mAng = Math.atan2(dz, dx);
      const ridge =
        1.0
        + Math.sin(mAng * 3.0 + m.seed) * 0.20
        + Math.cos(mAng * 5.0 - m.seed * 1.3) * 0.11;
      const effD = d / ridge;
      if (effD < 1.0) {
        const cone = Math.pow(1.0 - effD, 1.35);
        const crag = (1.0 - Math.abs(Math.sin(mAng * 4.0 + effD * 5.0 + m.seed))) * 0.22 * cone;
        h += m.h * (cone + crag);
      }
    }
  }

  // Smoothly carve drivable valley corridors & mountain passes along WORLD_TRAILS
  const trail = getTrailInfo(x, z);
  if (trail.dist < 11.5) {
    const blend = 1 - smoothstep(3.2, 11.5, trail.dist);
    h = h * (1 - blend * 0.94) + trail.targetH * (blend * 0.94);
  }

  // Flat cozy clearings at all biome valleys & mini-game arenas
  for (let i = 0; i < BIOME_CLEARINGS.length; i++) {
    const c = BIOME_CLEARINGS[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.outerR) {
      const blend = 1 - smoothstep(c.innerR, c.outerR, d);
      h = h * (1 - blend) + c.targetH * blend;
    }
  }

  // Carve recessed organic glacial pond basin in Sanctuary clearing
  {
    const dx = x - SANCTUARY_POND.x;
    const dz = z - SANCTUARY_POND.z;
    const cosR = Math.cos(-SANCTUARY_POND.rot);
    const sinR = Math.sin(-SANCTUARY_POND.rot);
    const lx = (dx * cosR - dz * sinR) / SANCTUARY_POND.rx;
    const lz = (dx * sinR + dz * cosR) / SANCTUARY_POND.rz;
    const pondDist = Math.hypot(lx, lz);
    const bankWave = Math.sin(Math.atan2(lz, lx) * 3.0 + 0.7) * 0.08
      + Math.cos(Math.atan2(lz, lx) * 5.0 - 0.4) * 0.04;
    const edgeD = pondDist - bankWave;
    if (edgeD < 1.38) {
      const bowl = 1 - smoothstep(0.28, 1.08, edgeD);
      const bankRim = smoothstep(0.92, 1.12, edgeD) * (1 - smoothstep(1.12, 1.38, edgeD)) * 0.05;
      h = h - bowl * 0.62 + bankRim;
    }
  }

  // Organic scalloped coastal falloff into ocean inlet
  const coastR = getCoastRadius(ang);
  if (r > coastR - 8.0) {
    const edge = smoothstep(coastR - 8.0, coastR + 10.0, r);
    const seaFloor = -4.5 - smoothstep(coastR + 10.0, coastR + 28.0, r) * 1.5;
    h = h * (1 - edge) + seaFloor * edge;
  }

  return h;
}

/**
 * Procedural Canvas PBR snow textures (512x512 map, roughnessMap, bumpMap)
 * with wind-sculpted sastrugi snow ripples and glittering diamond-dust flecks.
 */
export function createSnowTextures() {
  const size = 256;

  // Albedo map: crisp sunlit alpine snow with soft cool-blue wind-ripple troughs
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  ctx.fillStyle = '#f2f7fc';
  ctx.fillRect(0, 0, size, size);

  // Separate bump canvas for deep wind-sculpted snow ripples
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Separate roughness canvas for matte drifts + sparkling diamond-dust flecks
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  // Seamless periodic wind-sculpted snow ripples (sastrugi)
  const rippleImg = bCtx.getImageData(0, 0, size, size);
  const colorImg = ctx.getImageData(0, 0, size, size);
  const roughImg = rCtx.getImageData(0, 0, size, size);
  const bd = rippleImg.data;
  const cd = colorImg.data;
  const rd = roughImg.data;

  const twoPi = Math.PI * 2;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const ny = (y / size) * twoPi;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * twoPi;
      const w1 = Math.sin(nx * 2 + ny * 3 + Math.sin(nx * 1 - ny * 2) * 0.9);
      const w2 = Math.sin(nx * 5 - ny * 2 + Math.cos(ny * 4) * 0.6) * 0.45;
      const w3 = Math.cos(nx * 9 + ny * 7) * 0.2;
      const hVal = 0.5 + (w1 + w2 + w3) * 0.24;
      heights[y * size + x] = hVal;
      const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const g = (grain < 0 ? grain + 1 : grain) - 0.5;

      const idx = (y * size + x) * 4;
      // Bump height
      const bv = Math.max(0, Math.min(255, Math.floor((hVal + g * 0.08) * 255)));
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;

      // Crisp sunlit alpine snow albedo with cool-blue wind-sculpted troughs
      const shade = (hVal - 0.5) * 32 + g * 8;
      cd[idx] = Math.max(206, Math.min(255, Math.floor(242 + shade)));
      cd[idx + 1] = Math.max(216, Math.min(255, Math.floor(247 + shade * 0.78)));
      cd[idx + 2] = Math.max(228, Math.min(255, Math.floor(253 + shade * 0.40)));
      cd[idx + 3] = 255;

      // Roughness variation: wind-packed crests smoother, troughs powdery
      const rv = Math.max(84, Math.min(235, Math.floor(172 - (hVal - 0.5) * 64 + g * 28)));
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  bCtx.putImageData(rippleImg, 0, 0);
  ctx.putImageData(colorImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  // Tangent-space normalMap derived from periodic heightfield for crisp sunlit snow drifts
  const normData = new Uint8Array(size * size * 4);
  const nStrength = 4.2;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = (heights[y * size + xp] - heights[y * size + xm]) * nStrength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * nStrength;
      const len = Math.hypot(dX, dY, 1.0);
      const idx = (y * size + x) * 4;
      normData[idx] = Math.max(0, Math.min(255, Math.round(((-dX / len) * 0.5 + 0.5) * 255)));
      normData[idx + 1] = Math.max(0, Math.min(255, Math.round(((-dY / len) * 0.5 + 0.5) * 255)));
      normData[idx + 2] = Math.max(0, Math.min(255, Math.round(((1.0 / len) * 0.5 + 0.5) * 255)));
      normData[idx + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(18, 18);
  if (getDeviceProfile().useDataTextureMipmaps) {
    normalMap.generateMipmaps = true;
  } else {
    normalMap.generateMipmaps = false;
    normalMap.minFilter = THREE.LinearFilter;
  }
  normalMap.needsUpdate = true;

  // Soft powder drift mottling
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 4 + Math.random() * 14;
    const ry = 2 + Math.random() * 5;
    const bright = Math.random() > 0.45;
    ctx.fillStyle = bright ? 'rgba(255, 255, 255, 0.16)' : 'rgba(196, 218, 240, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glittering diamond-dust crystalline flecks (low roughness + bright albedo pinpoints)
  for (let i = 0; i < 450; i++) {
    const sx = Math.random() * size;
    const sy = Math.random() * size;
    const sz = Math.random() > 0.85 ? 2.0 : 1.3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(sx, sy, sz, sz);
    rCtx.fillStyle = '#181818';
    rCtx.fillRect(sx, sy, sz + 0.4, sz + 0.4);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(18, 18);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(18, 18);

  return { map, roughnessMap, bumpMap, normalMap };
}

export function createMeadowTextures() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  ctx.fillStyle = '#dce8d0';
  ctx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#dadada';
  rCtx.fillRect(0, 0, size, size);

  // Sun-dappled clover & grass mottling (neutral tint multiplied by vertexColors)
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 3 + Math.random() * 10;
    const ry = 2 + Math.random() * 6;
    const bright = Math.random() > 0.45;
    ctx.fillStyle = bright ? 'rgba(242, 250, 224, 0.24)' : 'rgba(148, 184, 128, 0.20)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 1.6;
    const h = 4 + Math.random() * 6;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(232, 248, 198, 0.28)' : 'rgba(116, 158, 96, 0.25)';
    ctx.fillRect(x, y, w, h);
    const rv = 195 + Math.floor(Math.random() * 48);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, w + 1, h);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(34, 34);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(34, 34);

  return { map, roughnessMap };
}

/**
 * Procedural warm BC cedar wood texture.
 */
export function createWoodTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b5734';
  ctx.fillRect(0, 0, size, size);

  // Horizontal cedar plank lines & subtle wood grain
  const planks = 8;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const toneShift = (Math.sin(p * 2.1) * 14) | 0;
    ctx.fillStyle = `rgb(${136 + toneShift}, ${85 + Math.floor(toneShift * 0.65)}, ${50 + Math.floor(toneShift * 0.4)})`;
    ctx.fillRect(0, y0, size, plankH - 2);

    ctx.strokeStyle = 'rgba(58, 32, 16, 0.25)';
    for (let g = 0; g < 6; g++) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gy = y0 + 3 + (g / 6) * (plankH - 6);
      ctx.moveTo(0, gy);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.04 + p + g) * 2.1);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#4a2915';
    ctx.fillRect(0, y0 + plankH - 2, size, 2);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, y0 + plankH - 2, size, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Procedural alpine granite cobblestone texture.
 */
export function createStoneTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c6675';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 112 + Math.floor(Math.random() * 44);
      const blue = shade + 10;
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${Math.min(255, blue)})`;
      ctx.beginPath();
      drawRoundedRect(ctx, c * cw + offsetX + 2, r * rh + 2, cw - 4, rh - 4, 6);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Build snow-dusted stone flagstone stepping paths + warm wooden lantern posts
 * following every winding mountain & valley trail in WORLD_TRAILS.
 */
function buildSteppingStonePaths() {
  const pathGroup = new THREE.Group();
  pathGroup.name = 'TrailNetwork';

  const stoneTex = createStoneTexture();
  const stoneData = [];
  const lanternPosts = [];

  for (let tIdx = 0; tIdx < WORLD_TRAILS.length; tIdx++) {
    const tr = WORLD_TRAILS[tIdx];
    const pts = tr.points;
    let distSinceLantern = 6.0;

    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s];
      const b = pts[s + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const dirX = (b.x - a.x) / (segLen || 1);
      const dirZ = (b.z - a.z) / (segLen || 1);
      const perpX = -dirZ;
      const perpZ = dirX;
      const spacing = 2.6;
      const steps = Math.max(1, Math.floor(segLen / spacing));

      for (let k = 0; k < steps; k++) {
        const frac = (k + 0.3) / steps;
        const baseX = a.x + (b.x - a.x) * frac;
        const baseZ = a.z + (b.z - a.z) * frac;
        const sway = Math.sin((s * 5 + k) * 0.9 + tIdx * 1.7) * 0.55;
        const x = baseX + perpX * sway;
        const z = baseZ + perpZ * sway;
        const y = getTerrainHeight(x, z);
        const scaleX = 0.72 + Math.abs(Math.sin(k * 2.3 + tIdx)) * 0.4;
        const scaleZ = 0.56 + Math.abs(Math.cos(k * 1.7 + tIdx * 2)) * 0.34;
        const rotY = Math.atan2(dirX, dirZ) + Math.sin(k * 3.1 + tIdx) * 0.45;
        const tone = 0.86 + Math.abs(Math.sin(k * 4.2 + tIdx)) * 0.22;
        stoneData.push({ x, y, z, scaleX, scaleZ, rotY, tone });

        if (k % 2 === 1) {
          const side = Math.sin(k * 1.3 + tIdx) >= 0 ? 1 : -1;
          const px = x + perpX * side * 0.95;
          const pz = z + perpZ * side * 0.95;
          stoneData.push({
            x: px,
            y: getTerrainHeight(px, pz),
            z: pz,
            scaleX: 0.44,
            scaleZ: 0.36,
            rotY: rotY + side * 0.4,
            tone: 0.84,
          });
        }

        distSinceLantern += spacing;
        if (distSinceLantern >= 18.0 && Math.hypot(baseX, baseZ) > 12.0) {
          distSinceLantern = 0;
          const side = lanternPosts.length % 2 === 0 ? 1 : -1;
          const lx = baseX + perpX * side * 3.45;
          const lz = baseZ + perpZ * side * 3.45;
          const ly = getTerrainHeight(lx, lz);
          if (ly > 0.35) {
            lanternPosts.push({ x: lx, y: ly, z: lz });
          }
        }
      }
    }
  }

  const geo = new THREE.CylinderGeometry(0.68, 0.76, 0.14, 7);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.04,
  });

  const inst = new THREE.InstancedMesh(geo, mat, stoneData.length);
  inst.name = 'FlagstonePaths';
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  stoneData.forEach((st, i) => {
    const hAhead = getTerrainHeight(st.x + 0.35, st.z);
    const hRight = getTerrainHeight(st.x, st.z + 0.35);
    const pitch = Math.atan2(st.y - hRight, 0.35) * 0.55;
    const roll = Math.atan2(st.y - hAhead, 0.35) * 0.55;

    dummy.position.set(st.x, st.y + 0.025, st.z);
    dummy.rotation.set(pitch, st.rotY, roll);
    dummy.scale.set(st.scaleX, 1.0, st.scaleZ);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    c.setRGB(0.68 * st.tone, 0.70 * st.tone, 0.74 * st.tone);
    inst.setColorAt(i, c);
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  pathGroup.add(inst);

  // Warm wooden trail lantern posts along the mountain passes
  if (lanternPosts.length > 0) {
    const postGeo = new THREE.CylinderGeometry(0.08, 0.11, 2.25, 6);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const postInst = new THREE.InstancedMesh(postGeo, postMat, lanternPosts.length);
    postInst.name = 'TrailLanternPosts';
    postInst.castShadow = true;

    const bulbGeo = new THREE.OctahedronGeometry(0.24, 0);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.25,
    });
    const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lanternPosts.length);
    bulbInst.name = 'TrailLanternBulbs';

    lanternPosts.forEach((lp, i) => {
      dummy.position.set(lp.x, lp.y + 1.12, lp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lp.x, lp.y + 2.38, lp.z);
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    pathGroup.add(postInst, bulbInst);
  }

  return pathGroup;
}

/**
 * Procedural stratified alpine granite rock texture for Coast Mountain massifs.
 */
function createAlpineRockTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c8ced6';
  ctx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    const strata = Math.sin(y * 0.11) * 18 + Math.cos(y * 0.27) * 10;
    const v = Math.max(130, Math.min(235, Math.floor(196 + strata)));
    ctx.fillStyle = `rgba(${v - 4}, ${v}, ${v + 8}, 0.55)`;
    ctx.fillRect(0, y, size, 3);
    const bv = Math.max(50, Math.min(210, Math.floor(128 + strata * 2.1)));
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 3);
  }

  for (let i = 0; i < 320; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 3 + Math.random() * 14;
    const h = 2 + Math.random() * 6;
    const shade = 140 + Math.floor(Math.random() * 85);
    ctx.fillStyle = `rgba(${shade - 6}, ${shade}, ${shade + 10}, 0.35)`;
    ctx.fillRect(x, y, w, h);
    bCtx.fillStyle = `rgba(${shade},${shade},${shade},0.4)`;
    bCtx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  return { map, bumpMap };
}

/**
 * Build photorealistic jagged BC Coast Mountain massifs with ridged-multifractal
 * sculpting, subsidiary shoulder buttresses, smooth normals, stratified granite
 * bump mapping, and slope/altitude snowpack shading.
 */
function buildCoastMountains() {
  const group = new THREE.Group();
  group.name = 'CoastMountains';

  const rockTex = createAlpineRockTexture();
  const mountainMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 1.35,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03,
    flatShading: false,
  });

  const cRockDark = new THREE.Color(0x2b3544);
  const cRockLight = new THREE.Color(0x4f5f73);
  const cSnow = new THREE.Color(0xeef5fc);
  const cSnowShade = new THREE.Color(0x9ebbd8);
  const cHaze = new THREE.Color(0xaecbe4);
  const cTmp = new THREE.Color();
  const cSnowTmp = new THREE.Color();
  const vNorm = new THREE.Vector3();

  function sculptPeak(baseR, height, seed, radialSegs, heightSegs) {
    const geo = new THREE.ConeGeometry(baseR, height, radialSegs, heightSegs);
    const pos = geo.attributes.position;

    for (let v = 0; v < pos.count; v++) {
      let vx = pos.getX(v);
      let vy = pos.getY(v);
      let vz = pos.getZ(v);
      const t = (vy + height * 0.5) / height; // 0 base -> 1 summit
      const ang = Math.atan2(vz, vx);
      const rLen = Math.hypot(vx, vz);

      if (rLen > 0.05) {
        // Ridged multifractal arêtes + rocky couloirs
        const r1 = (1.0 - Math.abs(Math.sin(ang * 2.5 + seed))) * 0.34;
        const r2 = (1.0 - Math.abs(Math.sin(ang * 5.0 - t * 2.6 + seed * 1.4))) * 0.19;
        const r3 = Math.cos(ang * 9.0 + t * 5.2 - seed * 0.8) * 0.09;
        const crag = Math.sin(vx * 0.16 + vz * 0.14 + t * 4.5 + seed) * 0.11;
        // Slightly concave glacial valley profile near base
        const flare = Math.pow(1.0 - t, 1.35) * 0.28;
        const disp = 0.88 + flare + (r1 + r2 + r3 + crag) * (1.0 - t * 0.28);

        const leanX = Math.sin(seed * 1.3) * t * baseR * 0.18;
        const leanZ = Math.cos(seed * 1.1) * t * baseR * 0.14;
        vx = vx * disp + leanX;
        vz = vz * disp + leanZ;
        // Serrated ridge height modulation
        vy += (r2 * 4.2 + Math.sin(ang * 4.0 + seed) * Math.cos(t * 5.5) * 2.2) * (1.0 - t * 0.45);
      } else {
        vx += Math.sin(seed * 1.3) * baseR * 0.18;
        vz += Math.cos(seed * 1.1) * baseR * 0.14;
        vy += Math.abs(Math.sin(seed)) * 1.4;
      }

      pos.setXYZ(v, vx, vy, vz);
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);

    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v);
      const vy = pos.getY(v);
      const vz = pos.getZ(v);
      const t = (vy + height * 0.5) / height;
      vNorm.set(norm.getX(v), norm.getY(v), norm.getZ(v));
      const slope = Math.max(0, vNorm.y);

      // Dark weathered slate/granite cliffs
      const rockMix = 0.5 + 0.5 * Math.sin(vx * 0.22 + vz * 0.22 + t * 6.0 + seed);
      cTmp.copy(cRockDark).lerp(cRockLight, rockMix * 0.65);

      // Realistic snow accumulation clinging to flatter ridges, cirques & gullies
      const gully = Math.max(0, Math.sin(Math.atan2(vz, vx) * 5.0 - t * 2.4 + seed * 1.4)) * 0.16;
      const snowBySlope = smoothstep(0.42, 0.72, slope + t * 0.22 + gully);
      const snowByAlt = smoothstep(0.46, 0.82, t + gully * 0.5);
      const snowMask = Math.max(snowByAlt * 0.88, snowBySlope * smoothstep(0.18, 0.36, t));

      cSnowTmp.copy(cSnowShade).lerp(cSnow, smoothstep(0.42, 0.92, slope + t * 0.22));
      cTmp.lerp(cSnowTmp, snowMask);

      // Subtle aerial perspective blue haze near distant mountain bases
      const baseHaze = (1.0 - smoothstep(0.0, 0.36, t)) * 0.32;
      cTmp.lerp(cHaze, baseHaze);

      colors[v * 3] = cTmp.r;
      colors[v * 3 + 1] = cTmp.g;
      colors[v * 3 + 2] = cTmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  const peakCount = 26;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2 + Math.sin(i * 3.1) * 0.06;
    const radius = 188 + Math.sin(i * 2.3) * 26 + Math.cos(i * 4.7) * 14;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const northBias = smoothstep(85, -170, z);
    const height = 44 + northBias * 44 + Math.abs(Math.sin(i * 1.9)) * 22;
    const baseR = 36 + Math.abs(Math.cos(i * 2.7)) * 18;
    const seed = i * 3.71;

    const peak = new THREE.Mesh(sculptPeak(baseR, height, seed, 28, 14), mountainMat);
    peak.position.set(x, height * 0.40 - 4.2, z);
    peak.rotation.y = angle + i * 0.7;
    peak.scale.set(1.24, 1.0, 0.88);
    group.add(peak);

    // Subsidiary shoulder buttress for layered massif depth
    if (i % 2 === 0) {
      const shH = height * 0.62;
      const shR = baseR * 0.78;
      const sh = new THREE.Mesh(sculptPeak(shR, shH, seed + 5.2, 20, 10), mountainMat);
      const sideAng = angle + (i % 4 === 0 ? 0.14 : -0.14);
      sh.position.set(Math.cos(sideAng) * (radius - 14), shH * 0.36 - 4.2, Math.sin(sideAng) * (radius - 14));
      sh.rotation.y = sideAng + 1.1;
      group.add(sh);
    }
  }

  return group;
}

/**
 * Create terrain, ocean inlet water, atmospheric sky dome, and rainbow arch.
 */
export function createTerrainAndSky(scene) {
  // 1. Sky Dome
  const skyGeo = new THREE.SphereGeometry(520, 32, 20);
  const skyMat = createSkyDomeMaterial('day');
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'SkyDome';
  scene.add(skyDome);

  // 2. Sculpted Valley & Mountain Terrain with PBR Snow + Slope Rock + Trail Colours
  const size = 270;
  const segs = getDeviceProfile().terrainSegs;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const normAttr = terrainGeo.attributes.normal;

  const colors = new Float32Array(posAttr.count * 3);
  const sunnyColors = new Float32Array(posAttr.count * 3);
  const cSnow = new THREE.Color(0xdbe8f5);
  const cRockDark = new THREE.Color(0x435061);
  const cRockLight = new THREE.Color(0x5e6e82);
  const cGlacier = new THREE.Color(0xb0d7f5);
  const cMeadow = new THREE.Color(0xefe6cc);
  const cWoods = new THREE.Color(0xbfe2d2);
  const cSummit = new THREE.Color(0xe6d0f2);
  const cTinker = new THREE.Color(0xeddcc8);
  const cGlade = new THREE.Color(0xccebe4);
  const cPath = new THREE.Color(0xb8a389);
  const cPathEdge = new THREE.Color(0xc8bfb2);
  const cShore = new THREE.Color(0xc4b39c);
  const cTemp = new THREE.Color();
  const cRockTmp = new THREE.Color();

  // Sunny summer BC meadow palette
  const sGrassBase = new THREE.Color(0x66b84c);
  const sGrassClover = new THREE.Color(0x7ec959);
  const sMeadow = new THREE.Color(0xb8d955);
  const sWoods = new THREE.Color(0x469648);
  const sGlacier = new THREE.Color(0x8ec8e8);
  const sSummit = new THREE.Color(0x89b86c);
  const sTinker = new THREE.Color(0xa9c462);
  const sGlade = new THREE.Color(0x5cc474);
  const sRockDark = new THREE.Color(0x535e6b);
  const sRockLight = new THREE.Color(0x707d8c);
  const sPath = new THREE.Color(0xd2b484);
  const sPathEdge = new THREE.Color(0xc6a97a);
  const sShore = new THREE.Color(0xe6d2a4);
  const sTemp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const slopeY = Math.max(0, normAttr.getY(i));

    cTemp.copy(cSnow);
    const grassMix = 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.07);
    sTemp.copy(sGrassBase).lerp(sGrassClover, grassMix * 0.65);

    // Subtle biome tinting on each valley clearing
    for (let b = 0; b < BIOMES.length; b++) {
      const biome = BIOMES[b];
      const d = Math.hypot(x - biome.x, z - biome.z);
      if (d < 20) {
        const w = (1 - smoothstep(6, 20, d)) * 0.56;
        if (biome.id === 'meadow') { cTemp.lerp(cMeadow, w); sTemp.lerp(sMeadow, w * 0.85); }
        else if (biome.id === 'woods') { cTemp.lerp(cWoods, w); sTemp.lerp(sWoods, w * 0.9); }
        else if (biome.id === 'glacier') { cTemp.lerp(cGlacier, w * 1.15); sTemp.lerp(sGlacier, w * 0.72); }
        else if (biome.id === 'summit') { cTemp.lerp(cSummit, w); sTemp.lerp(sSummit, w * 0.8); }
        else if (biome.id === 'tinker') { cTemp.lerp(cTinker, w); sTemp.lerp(sTinker, w * 0.78); }
        else if (biome.id === 'glade') { cTemp.lerp(cGlade, w); sTemp.lerp(sGlade, w * 0.85); }
      }
    }

    // Steep interior mountain cliffs expose weathered BC granite rock
    if (slopeY < 0.86) {
      const rockMask = smoothstep(0.86, 0.58, slopeY);
      const rockNoise = 0.5 + 0.5 * Math.sin(x * 0.19 + z * 0.17 + y * 0.35);
      cRockTmp.copy(cRockDark).lerp(cRockLight, rockNoise);
      cTemp.lerp(cRockTmp, rockMask * 0.92);
      cRockTmp.copy(sRockDark).lerp(sRockLight, rockNoise);
      sTemp.lerp(cRockTmp, rockMask * 0.9);
    }

    // High-altitude snowpack clings back onto gentler summit ridges
    if (y > 10.5 && slopeY > 0.72) {
      const cap = smoothstep(10.5, 16.5, y) * smoothstep(0.72, 0.88, slopeY);
      cTemp.lerp(cSnow, cap * 0.82);
    }
    if (y > 14.5 && slopeY > 0.74) {
      const cap = smoothstep(14.5, 19.5, y) * smoothstep(0.74, 0.9, slopeY);
      sTemp.lerp(cSnow, cap * 0.78);
    }

    // Warm packed-earth & snow-dusted gravel along carved mountain/valley trails
    const trail = getTrailInfo(x, z);
    if (trail.dist < 4.6) {
      const edgeW = (1 - smoothstep(2.2, 4.6, trail.dist)) * 0.55;
      const coreW = (1 - smoothstep(1.2, 2.8, trail.dist)) * 0.68;
      cTemp.lerp(cPathEdge, edgeW);
      cTemp.lerp(cPath, coreW);
      sTemp.lerp(sPathEdge, edgeW * 0.85);
      sTemp.lerp(sPath, coreW * 0.88);
    }

    // Sandy pebble coastline near water level
    if (y < 0.55) {
      const w = smoothstep(0.55, -1.2, y);
      cTemp.lerp(cShore, w * 0.92);
    }
    if (y < 0.65) {
      const w = smoothstep(0.65, -1.0, y);
      sTemp.lerp(sShore, w * 0.92);
    }

    colors[i * 3] = cTemp.r;
    colors[i * 3 + 1] = cTemp.g;
    colors[i * 3 + 2] = cTemp.b;
    sunnyColors[i * 3] = sTemp.r;
    sunnyColors[i * 3 + 1] = sTemp.g;
    sunnyColors[i * 3 + 2] = sTemp.b;
  }

  const winterColorAttr = new THREE.BufferAttribute(colors, 3);
  const sunnyColorAttr = new THREE.BufferAttribute(sunnyColors, 3);
  terrainGeo.setAttribute('color', winterColorAttr);

  const snowTex = createSnowTextures();
  snowTex.map.repeat.set(34, 34);
  snowTex.roughnessMap.repeat.set(34, 34);
  snowTex.bumpMap.repeat.set(34, 34);
  snowTex.normalMap.repeat.set(34, 34);
  const meadowTex = createMeadowTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    roughnessMap: snowTex.roughnessMap,
    normalMap: snowTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.03,
  });

  function setSeason(season) {
    const isSunny = season === 'sunny';
    terrainGeo.setAttribute('color', isSunny ? sunnyColorAttr : winterColorAttr);
    terrainMat.map = isSunny ? meadowTex.map : snowTex.map;
    terrainMat.roughnessMap = isSunny ? meadowTex.roughnessMap : snowTex.roughnessMap;
    terrainMat.roughness = isSunny ? 0.86 : 0.58;
    terrainMat.normalScale.setScalar(isSunny ? 0.32 : 0.75);
    terrainMat.needsUpdate = true;
  }

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.name = 'IslandTerrain';
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Winding flagstone paths & trailhead lanterns along WORLD_TRAILS
  const flagstonePaths = buildSteppingStonePaths();
  scene.add(flagstonePaths);

  // 3. Coastal Inlet Water — Real-Time Planar Reflection THREE.Water on desktop,
  // fast single-pass animated alpine water shader on iOS / iPadOS Safari.
  const waterGeo = new THREE.PlaneGeometry(900, 900);
  let waterMesh;
  if (getDeviceProfile().usePlanarWater) {
    waterMesh = new Water(waterGeo, {
      textureWidth: 384,
      textureHeight: 384,
      waterNormals: getSharedWaterNormals(),
      sunDirection: SUN_DIR,
      sunColor: 0xfff0cc,
      waterColor: 0x073850,
      distortionScale: 3.0,
      alpha: 0.94,
      fog: true,
    });
    waterMesh.material.uniforms.size.value = 3.4;
    guardWaterReflection(waterMesh);
  } else {
    const fastOceanMat = createFastAlpineWaterMaterial({
      waterNormals: getSharedWaterNormals(),
      sunDirection: SUN_DIR,
      waterColor: 0x073850,
      sunColor: 0xfff0cc,
      alpha: 0.94,
      rippleScale: 0.045,
      sunSpec: 1.35,
    });
    waterMesh = new THREE.Mesh(waterGeo, fastOceanMat);
  }
  waterMesh.name = 'CoastalWater';
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.35;
  scene.add(waterMesh);

  const shoreFoamGeo = new THREE.RingGeometry(96, 112, 128, 3);
  const sfPos = shoreFoamGeo.attributes.position;
  for (let i = 0; i < sfPos.count; i++) {
    const vx = sfPos.getX(i);
    const vy = sfPos.getY(i);
    const ang = Math.atan2(-vy, vx);
    const rOrig = Math.hypot(vx, vy);
    const frac = (rOrig - 96) / 16; // 0 inner -> 1 outer
    const cr = getCoastRadius(ang);
    const rNew = cr - 4.0 + frac * 12.0;
    sfPos.setXY(i, Math.cos(ang) * rNew, -Math.sin(ang) * rNew);
  }
  shoreFoamGeo.computeVertexNormals();
  const shoreFoamMat = createShoreFoamMaterial();
  const shoreFoamMesh = new THREE.Mesh(shoreFoamGeo, shoreFoamMat);
  shoreFoamMesh.name = 'CoastalShoreFoam';
  shoreFoamMesh.rotation.x = -Math.PI / 2;
  shoreFoamMesh.position.y = -0.31;
  scene.add(shoreFoamMesh);

  const waterDayCol = new THREE.Color(0x073850);
  const waterSunnyCol = new THREE.Color(0x0c7ea3);
  const waterTwCol = new THREE.Color(0x071a34);
  const sunDayCol = new THREE.Color(0xfff0cc);
  const sunSunnyCol = new THREE.Color(0xfff6d4);
  const sunTwCol = new THREE.Color(0xa6cbff);
  const tmpWaterDay = new THREE.Color();
  const tmpSunDay = new THREE.Color();

  // 4. Distant BC Coast Mountain Ridge Backdrop
  const mountains = buildCoastMountains();
  scene.add(mountains);

  // 5. Luminous Rainbow Arch spanning the island sky
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-95, -4, -48),
    new THREE.Vector3(-54, 42, -64),
    new THREE.Vector3(0, 62, -72),
    new THREE.Vector3(54, 42, -64),
    new THREE.Vector3(95, -4, -48),
  ]);
  const archSegs = 64;
  const ribbonWidth = 5.2;
  const archPositions = [];
  const archUvs = [];
  const archIndices = [];

  for (let i = 0; i <= archSegs; i++) {
    const t = i / archSegs;
    const pt = archCurve.getPoint(t);
    const radial = new THREE.Vector3(pt.x, pt.y + 4, 0).normalize();
    const inner = pt.clone().addScaledVector(radial, -ribbonWidth * 0.5);
    const outer = pt.clone().addScaledVector(radial, ribbonWidth * 0.5);

    archPositions.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z);
    archUvs.push(t, 0, t, 1);

    if (i < archSegs) {
      const a = i * 2;
      archIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const rainbowGeo = new THREE.BufferGeometry();
  rainbowGeo.setAttribute('position', new THREE.Float32BufferAttribute(archPositions, 3));
  rainbowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(archUvs, 2));
  rainbowGeo.setIndex(archIndices);
  const rainbowMat = createRainbowArchMaterial();
  const rainbowMesh = new THREE.Mesh(rainbowGeo, rainbowMat);
  rainbowMesh.name = 'SkyRainbowArch';
  scene.add(rainbowMesh);

  function update(elapsed, skyFactor = 0, sunnyFactor = 0) {
    skyMat.uniforms.uTime.value = elapsed;
    skyMat.uniforms.uSkyFactor.value = skyFactor;
    if (skyMat.uniforms.uSunnyFactor) {
      skyMat.uniforms.uSunnyFactor.value = sunnyFactor;
    }

    tmpWaterDay.lerpColors(waterDayCol, waterSunnyCol, sunnyFactor);
    tmpSunDay.lerpColors(sunDayCol, sunSunnyCol, sunnyFactor);
    waterMesh.material.uniforms.time.value = elapsed * 0.45;
    waterMesh.material.uniforms.waterColor.value.lerpColors(tmpWaterDay, waterTwCol, skyFactor);
    waterMesh.material.uniforms.sunColor.value.lerpColors(tmpSunDay, sunTwCol, skyFactor);
    if (waterMesh.material.uniforms.uSkyFactor) {
      waterMesh.material.uniforms.uSkyFactor.value = skyFactor;
    }

    shoreFoamMat.uniforms.uTime.value = elapsed;
    shoreFoamMat.uniforms.uSkyFactor.value = skyFactor;

    rainbowMat.uniforms.uTime.value = elapsed;
    rainbowMat.uniforms.uSkyFactor.value = skyFactor;
    rainbowMat.uniforms.uOpacity.value = 0.28 + 0.06 * Math.sin(elapsed * 0.4);
  }

  return { terrainMesh, waterMesh, skyDome, rainbowMesh, setSeason, update };
}
