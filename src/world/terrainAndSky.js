import * as THREE from 'three';
import { BIOMES } from '../data/catalog.js';
import {
  createSkyDomeMaterial,
  createWaterMaterial,
  createRainbowArchMaterial,
} from './shaders.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const BIOME_CLEARINGS = [
  { id: 'sanctuary', x: 0, z: 0, targetH: 1.15, innerR: 9.8, outerR: 17.5 },
  { id: 'meadow', x: -26, z: 12, targetH: 1.45, innerR: 8.6, outerR: 15.5 },
  { id: 'woods', x: 28, z: 10, targetH: 1.6, innerR: 8.6, outerR: 15.5 },
  { id: 'glacier', x: -22, z: -28, targetH: 2.2, innerR: 8.6, outerR: 15.8 },
  { id: 'summit', x: 24, z: -30, targetH: 3.1, innerR: 8.6, outerR: 16.0 },
];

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
 * Deterministic terrain height function for Unicorn Island 3D.
 * Island radius ~56, smoothly dipping into ocean inlet past r=52.
 * Flat cozy clearings at all 5 biome coordinates from BIOMES.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);

  // Gentle rolling snow hills across the island
  const hill1 = Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.075 - 0.3) * 1.1;
  const hill2 = Math.sin((x + z) * 0.13) * 0.42;
  const hill3 = Math.cos((x - z) * 0.11 + 1.2) * 0.32;
  // Slightly elevate northern half toward Glacier & Summit peaks
  const northLift = smoothstep(8, -36, z) * 1.25;

  let h = 1.4 + hill1 + hill2 + hill3 + northLift;

  // Gentle outer ridge accent near r = 42..50 on northern coast
  const backRidge = smoothstep(32, 46, r) * smoothstep(10, -28, z) * 1.55;
  h += backRidge;

  // Smoothly carve radiating trails from Sanctuary to each biome
  for (let i = 1; i < BIOME_CLEARINGS.length; i++) {
    const b = BIOME_CLEARINGS[i];
    const seg = distToSegment(x, z, 0, 0, b.x, b.z);
    if (seg.dist < 5.2) {
      const pathH = BIOME_CLEARINGS[0].targetH + (b.targetH - BIOME_CLEARINGS[0].targetH) * seg.t;
      const blend = 1 - smoothstep(1.8, 5.2, seg.dist);
      h = h * (1 - blend * 0.85) + pathH * (blend * 0.85);
    }
  }

  // Flat cozy clearings at all 5 biome landmarks
  for (let i = 0; i < BIOME_CLEARINGS.length; i++) {
    const c = BIOME_CLEARINGS[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.outerR) {
      const blend = 1 - smoothstep(c.innerR, c.outerR, d);
      h = h * (1 - blend) + c.targetH * blend;
    }
  }

  // Smooth coastal falloff into ocean inlet past r=48..57
  if (r > 47.0) {
    const edge = smoothstep(47.0, 57.5, r);
    const seaFloor = -3.8 - smoothstep(57.5, 72.0, r) * 1.5;
    h = h * (1 - edge) + seaFloor * edge;
  }

  return h;
}

/**
 * Procedural Canvas PBR snow textures (map, roughnessMap, bumpMap).
 */
export function createSnowTextures() {
  const size = 256;

  // Albedo map: soft crisp white-blue winter snow with delicate crystalline shimmer
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  ctx.fillStyle = '#f2f7fc';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 950; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = 1 + Math.random() * 5.5;
    const cool = 232 + Math.floor(Math.random() * 23);
    ctx.fillStyle = `rgba(${cool - 6}, ${cool}, 255, ${0.14 + Math.random() * 0.22})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny sunlit sparkle flecks
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 1.5, 1.5);
  }

  // Roughness & bump canvas
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1200; i++) {
    const v = 165 + Math.floor(Math.random() * 75);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.beginPath();
    rCtx.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 3.5, 0, Math.PI * 2);
    rCtx.fill();
  }
  // Sparkling low-roughness ice flecks
  for (let i = 0; i < 180; i++) {
    rCtx.fillStyle = '#282828';
    rCtx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 14);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(14, 14);

  const bumpMap = new THREE.CanvasTexture(roughCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(14, 14);

  return { map, roughnessMap, bumpMap };
}

/**
 * Procedural warm BC cedar wood texture.
 */
export function createWoodTexture() {
  const size = 256;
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
  const size = 256;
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
      ctx.roundRect(c * cw + offsetX + 2, r * rh + 2, cw - 4, rh - 4, 6);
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
 * Build dramatic distant BC Coast Mountain ridge backdrop encircling the inlet.
 */
function buildCoastMountains() {
  const group = new THREE.Group();
  group.name = 'CoastMountains';

  const peakCount = 26;
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xeef5fc,
    roughness: 0.78,
    metalness: 0.04,
    flatShading: true,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c6d85,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });

  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2 + (Math.sin(i * 3.1) * 0.06);
    const radius = 104 + Math.sin(i * 2.3) * 16 + Math.cos(i * 4.7) * 8;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    // Taller dramatic peaks behind the northern shore (z < 0)
    const northBias = smoothstep(45, -90, z);
    const height = 22 + northBias * 30 + (Math.abs(Math.sin(i * 1.9)) * 18);
    const baseR = 16 + (Math.abs(Math.cos(i * 2.7)) * 10);

    const coneGeo = new THREE.ConeGeometry(baseR, height, 6);
    const peak = new THREE.Mesh(coneGeo, rockMat);
    peak.position.set(x, height * 0.42 - 3.0, z);
    peak.rotation.y = angle + i * 0.7;
    peak.scale.set(1.15, 1.0, 0.82);
    group.add(peak);

    // Snow cap
    const capH = height * 0.42;
    const capR = baseR * 0.44;
    const capGeo = new THREE.ConeGeometry(capR, capH, 6);
    const cap = new THREE.Mesh(capGeo, snowMat);
    cap.position.set(x, height * 0.42 - 3.0 + height * 0.30, z);
    cap.rotation.y = angle + i * 0.7;
    cap.scale.set(1.16, 1.0, 0.83);
    group.add(cap);
  }

  return group;
}

/**
 * Create terrain, ocean inlet water, atmospheric sky dome, and rainbow arch.
 */
export function createTerrainAndSky(scene) {
  // 1. Sky Dome
  const skyGeo = new THREE.SphereGeometry(260, 48, 32);
  const skyMat = createSkyDomeMaterial('day');
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'SkyDome';
  scene.add(skyDome);

  // 2. Sculpted Island Terrain with PBR Snow + Vertex Colors
  const size = 132;
  const segs = 132;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cSnow = new THREE.Color(0xd5e3f2);
  const cGlacier = new THREE.Color(0xb0d7f5);
  const cMeadow = new THREE.Color(0xefe6cc);
  const cWoods = new THREE.Color(0xbfe2d2);
  const cSummit = new THREE.Color(0xe6d0f2);
  const cPath = new THREE.Color(0xb7c6d9);
  const cShore = new THREE.Color(0xc4b39c);
  const cTemp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    cTemp.copy(cSnow);

    // Subtle biome tinting on each clearing
    for (let b = 0; b < BIOMES.length; b++) {
      const biome = BIOMES[b];
      const d = Math.hypot(x - biome.x, z - biome.z);
      if (d < 15) {
        const w = (1 - smoothstep(4, 15, d)) * 0.55;
        if (biome.id === 'meadow') cTemp.lerp(cMeadow, w);
        else if (biome.id === 'woods') cTemp.lerp(cWoods, w);
        else if (biome.id === 'glacier') cTemp.lerp(cGlacier, w * 1.15);
        else if (biome.id === 'summit') cTemp.lerp(cSummit, w);
      }
    }

    // Soft cobblestone-lavender trail tint along paths
    for (let b = 1; b < BIOMES.length; b++) {
      const biome = BIOMES[b];
      const seg = distToSegment(x, z, 0, 0, biome.x, biome.z);
      if (seg.dist < 3.4) {
        const w = (1 - smoothstep(1.2, 3.4, seg.dist)) * 0.58;
        cTemp.lerp(cPath, w);
      }
    }

    // Sandy pebble coastline near water level
    if (y < 0.45) {
      const w = smoothstep(0.45, -1.1, y);
      cTemp.lerp(cShore, w * 0.9);
    }

    colors[i * 3] = cTemp.r;
    colors[i * 3 + 1] = cTemp.g;
    colors[i * 3 + 2] = cTemp.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const snowTex = createSnowTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    roughnessMap: snowTex.roughnessMap,
    bumpMap: snowTex.bumpMap,
    bumpScale: 0.08,
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.02,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.name = 'IslandTerrain';
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 3. Coastal Inlet Water
  const waterGeo = new THREE.PlaneGeometry(420, 420, 96, 96);
  const waterMat = createWaterMaterial();
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.name = 'CoastalWater';
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.35;
  scene.add(waterMesh);

  // 4. Distant BC Coast Mountain Ridge Backdrop
  const mountains = buildCoastMountains();
  scene.add(mountains);

  // 5. Luminous Rainbow Arch spanning the island sky
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-48, -2, -26),
    new THREE.Vector3(-28, 25, -34),
    new THREE.Vector3(0, 36, -38),
    new THREE.Vector3(28, 25, -34),
    new THREE.Vector3(48, -2, -26),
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

  function update(elapsed, skyFactor = 0) {
    skyMat.uniforms.uTime.value = elapsed;
    skyMat.uniforms.uSkyFactor.value = skyFactor;

    waterMat.uniforms.uTime.value = elapsed;
    waterMat.uniforms.uSkyFactor.value = skyFactor;

    rainbowMat.uniforms.uTime.value = elapsed;
    rainbowMat.uniforms.uSkyFactor.value = skyFactor;
    rainbowMat.uniforms.uOpacity.value = 0.34 + 0.08 * Math.sin(elapsed * 0.4);
  }

  return { terrainMesh, waterMesh, skyDome, rainbowMesh, update };
}
