/* =====================================================================
   Unicorn Island 3D — Lifelike Pixar-Style Young Rider Avatar Rig
   Exports: createKidAvatar(initialAppearance)
   ===================================================================== */

import * as THREE from 'three';
import {
  SKIN_TONES,
  HAIR_COLORS,
  OUTFITS,
  findCatalogItem,
} from '../data/catalog.js';
import { getDeviceProfile, createSafePBRMaterial } from '../utils/device.js';
import { loadGLB, createBoundPart, stripBlenderSuffix } from '../assets/modelLoader.js';

const RAINBOW_HEXES = [0xec4899, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7];

function heightToNormalTex(heights, size, strength = 2.4, rx = 1, ry = 1) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.hypot(dx, dy, 1.0);
      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(((-dx / len) * 0.5 + 0.5) * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(((-dy / len) * 0.5 + 0.5) * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(((1.0 / len) * 0.5 + 0.5) * 255)));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (getDeviceProfile().useDataTextureMipmaps) {
    tex.generateMipmaps = true;
  } else {
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

function createHairStrandTexture() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const s =
        Math.sin(nx * 26 + Math.sin(ny * 2) * 0.7) * 0.42
        + Math.cos(nx * 54 - ny * 1.2) * 0.24;
      const h = Math.max(0, Math.min(1, 0.5 + s * 0.48));
      heights[y * size + x] = h;
      const v = Math.round(192 + (h - 0.5) * 60);
      const idx = (y * size + x) * 4;
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  const normalMap = heightToNormalTex(heights, size, 2.8, 3, 2);
  return { map, normalMap };
}

function createFabricWeaveTexture() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);
  const rd = rImg.data;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const weave = Math.sin(nx * 36) * Math.sin(ny * 36) * 0.14;
      // Subtle horizontal quilted parka baffle stitch lines
      const quilt = Math.abs(Math.sin(ny * 4)) * 0.72;
      const h = Math.max(0, Math.min(1, 0.18 + quilt * 0.68 + weave));
      heights[y * size + x] = h;
      const rv = Math.max(110, Math.min(220, Math.round(168 - quilt * 28 + weave * 40)));
      const idx = (y * size + x) * 4;
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  rCtx.putImageData(rImg, 0, 0);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  const normalMap = heightToNormalTex(heights, size, 3.0, 2, 2);
  return { roughnessMap, normalMap };
}

function createLeatherNormalTexture() {
  const size = 128;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n =
        Math.sin(x * 0.9 + Math.cos(y * 0.8) * 1.4) * 0.35
        + Math.cos(y * 1.1 - Math.sin(x * 0.7) * 1.2) * 0.35;
      heights[y * size + x] = Math.max(0, Math.min(1, 0.5 + n * 0.45));
    }
  }
  return heightToNormalTex(heights, size, 2.2, 3, 3);
}

function getHex(id, list, fallback) {
  const found = findCatalogItem(id) || list?.find((item) => item.id === id);
  return found?.hex ?? fallback;
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.02,
    ...opts,
  });
}

function disposeGroup(root) {
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.sharedAsset) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => {
          if (m && !m.userData?.sharedMaterial) m.dispose();
        });
      } else if (!obj.material.userData?.sharedMaterial) {
        obj.material.dispose();
      }
    }
  });
}

/* Soft radial contact ambient-occlusion shadow disc under boots */
function createContactShadowTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(30, 41, 59, 0.36)');
  grad.addColorStop(0.55, 'rgba(30, 41, 59, 0.14)');
  grad.addColorStop(1, 'rgba(30, 41, 59, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/* Rich warm iris texture for lifelike Pixar eyes */
function createWarmIrisTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
  grad.addColorStop(0, '#a16207');
  grad.addColorStop(0.45, '#5b341b');
  grad.addColorStop(0.86, '#2e180c');
  grad.addColorStop(1, '#140b06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255, 224, 178, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
    ctx.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* Tapered smooth TubeGeometry helper for flowing sculpted hair locks & woven braids */
function createTaperedTubeGeometry(curve, tubularSegments, radialSegments, radiusFn) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const rVal = radiusFn(t);
    const rx = typeof rVal === 'number' ? Math.max(0.002, rVal) : Math.max(0.002, rVal.x);
    const ry = typeof rVal === 'number' ? Math.max(0.002, rVal) : Math.max(0.002, rVal.y);
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      positions.push(
        p.x + rx * cos * n.x + ry * sin * b.x,
        p.y + rx * cos * n.y + ry * sin * b.y,
        p.z + rx * cos * n.z + ry * sin * b.z
      );
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const bIdx = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, bIdx, d);
      indices.push(bIdx, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function createKidAvatar(initialAppearance = {}) {
  const group = new THREE.Group();
  group.name = 'KidAvatar';

  // Soft radial contact shadow disc under boots
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: shadowTex || undefined,
      color: shadowTex ? 0xffffff : 0x1e293b,
      transparent: true,
      opacity: shadowTex ? 0.92 : 0.22,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.014;
  group.add(contactShadow);

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Shared dynamic PBR materials with natural sheen, quilting & silky hair highlights
  const skinMat = createSafePBRMaterial(THREE, {
    color: 0xdba174,
    roughness: 0.56,
    metalness: 0.01,
    sheen: 0.34,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffd7c4),
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xe8798e,
    roughness: 0.92,
    transparent: true,
    opacity: 0.24,
  });
  const eyeWhiteMat = makeMat(0xfefefe, { roughness: 0.14 });
  const irisTex = createWarmIrisTexture();
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    map: irisTex || undefined,
    color: irisTex ? 0xffffff : 0x4b2c1a,
    roughness: 0.14,
    metalness: 0.04,
  });
  const eyePupilMat = makeMat(0x09070f, { roughness: 0.08, metalness: 0.1 });
  const eyeCorneaMat = createSafePBRMaterial(THREE, {
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = makeMat(0x1f1926, { roughness: 0.5 });
  const lipMat = createSafePBRMaterial(THREE, {
    color: 0xb9586e,
    roughness: 0.42,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38,
  });
  const fabricTex = createFabricWeaveTexture();
  const hairTex = createHairStrandTexture();
  const leatherNorm = createLeatherNormalTexture();
  const coatMat = createSafePBRMaterial(THREE, {
    color: 0x0d9488,
    normalMap: fabricTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: fabricTex.roughnessMap,
    roughness: 0.62,
    metalness: 0.02,
    sheen: 0.42,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xffffff),
  });
  const coatAccentMat = createSafePBRMaterial(THREE, {
    color: 0x14b8a6,
    roughnessMap: fabricTex.roughnessMap,
    roughness: 0.56,
    metalness: 0.03,
    sheen: 0.38,
    sheenRoughness: 0.6,
  });
  const furMat = createSafePBRMaterial(THREE, {
    color: 0xf8fafc,
    roughness: 0.92,
    sheen: 0.9,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffffff),
  });
  const brassMat = makeMat(0xf4c95d, { roughness: 0.22, metalness: 0.86 });
  const pantsMat = makeMat(0x1e293b, { roughness: 0.84 });
  const bootMat = createSafePBRMaterial(THREE, {
    color: 0x5c3622,
    normalMap: leatherNorm,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.38,
    metalness: 0.08,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
  });
  const bootSoleMat = makeMat(0x1f1c24, { roughness: 0.92 });
  const laceMat = makeMat(0xe7d8c1, { roughness: 0.82 });
  const hairBaseMat = createSafePBRMaterial(THREE, {
    color: 0x221f26,
    map: hairTex.map,
    normalMap: hairTex.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.34,
    metalness: 0.07,
    sheen: 0.65,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color(0xffffff),
    clearcoat: 0.24,
    clearcoatRoughness: 0.32,
  });
  const eyebrowMat = makeMat(0x221f26, { roughness: 0.58 });

  // Summer cotton, shorts, trim & sporty sneaker materials
  const summerFabricMat = createSafePBRMaterial(THREE, {
    color: 0xf59e0b,
    normalMap: fabricTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.72,
    metalness: 0.01,
    sheen: 0.28,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffffff),
  });
  const summerShortsMat = makeMat(0x2563eb, { roughness: 0.82 });
  const summerTrimMat = makeMat(0xfef08a, { roughness: 0.48 });
  const sneakerMat = makeMat(0xf8fafc, { roughness: 0.42 });
  const sneakerTrimMat = makeMat(0xf59e0b, { roughness: 0.45 });
  const sockMat = makeMat(0xffffff, { roughness: 0.86 });

  const sharedMaterials = {
    Skin: skinMat,
    Lips: lipMat,
    Blush: blushMat,
    Eyebrow: eyebrowMat,
    Coat: coatMat,
    CoatAccent: coatAccentMat,
    Fur: furMat,
    Brass: brassMat,
    Pants: pantsMat,
    Boot: bootMat,
    BootSole: bootSoleMat,
    Lace: laceMat,
    SummerFabric: summerFabricMat,
    SummerTrim: summerTrimMat,
    SummerShorts: summerShortsMat,
    Sock: sockMat,
    Sneaker: sneakerMat,
    SneakerTrim: sneakerTrimMat,
  };
  Object.values(sharedMaterials).forEach((m) => {
    m.userData.sharedMaterial = true;
  });
  hairBaseMat.userData.sharedMaterial = true;

  function resolveAvatarMaterial(matName, fallbackMat) {
    const clean = stripBlenderSuffix(matName || '');
    if (sharedMaterials[clean]) return sharedMaterials[clean];
    if (fallbackMat && fallbackMat.isMaterial) {
      fallbackMat.userData.sharedMaterial = true;
    }
    return fallbackMat;
  }

  // -------------------------------------------------------------------
  // 2-Joint Articulated Legs: Winter Boots OR Summer Shorts + Sneakers (y = 0)
  // -------------------------------------------------------------------
  function buildLeg(side) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.102, 0.56, 0);
    const winterParts = [];
    const summerParts = [];

    // ── Winter leg parts ──
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.26, 16), pantsMat);
    thigh.position.y = -0.13;
    thigh.castShadow = true;
    hipPivot.add(thigh);
    winterParts.push(thigh);

    // ── Summer thigh: denim/cotton shorts cuff + bare lower thigh ──
    const shortsLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.14, 16), summerShortsMat);
    shortsLeg.position.y = -0.07;
    shortsLeg.castShadow = true;
    shortsLeg.visible = false;
    hipPivot.add(shortsLeg);
    summerParts.push(shortsLeg);

    const bareThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.054, 0.13, 14), skinMat);
    bareThigh.position.y = -0.20;
    bareThigh.castShadow = true;
    bareThigh.visible = false;
    hipPivot.add(bareThigh);
    summerParts.push(bareThigh);

    // Articulated knee pivot
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.26, 0);
    hipPivot.add(kneePivot);

    // ── Winter knee & boot ──
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), pantsMat);
    kneePivot.add(kneeCap);
    winterParts.push(kneeCap);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.10, 14), pantsMat);
    calf.position.y = -0.05;
    calf.castShadow = true;
    kneePivot.add(calf);
    winterParts.push(calf);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.022, 10, 18), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.085;
    cuff.castShadow = true;
    kneePivot.add(cuff);
    winterParts.push(cuff);

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.066, 0.175, 16), bootMat);
    bootShaft.position.y = -0.175;
    bootShaft.castShadow = true;
    kneePivot.add(bootShaft);
    winterParts.push(bootShaft);

    for (let i = 0; i < 3; i++) {
      const ly = -0.135 - i * 0.036;
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.010, 0.016), laceMat);
      lace.position.set(0, ly, 0.060);
      lace.rotation.z = i % 2 === 0 ? 0.18 : -0.18;
      kneePivot.add(lace);
      winterParts.push(lace);
    }

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.095, 8, 14), bootMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.0, 1.0, 0.72);
    foot.position.set(0, -0.245, 0.042);
    foot.castShadow = true;
    kneePivot.add(foot);
    winterParts.push(foot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.030, 0.215), bootSoleMat);
    sole.position.set(0, -0.285, 0.038);
    kneePivot.add(sole);
    winterParts.push(sole);

    // ── Summer bare knee/calf, ankle sock & sporty low-top sneaker (bottom y = -0.300) ──
    const bareKnee = new THREE.Mesh(new THREE.SphereGeometry(0.053, 12, 10), skinMat);
    bareKnee.visible = false;
    kneePivot.add(bareKnee);
    summerParts.push(bareKnee);

    const bareCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.047, 0.17, 14), skinMat);
    bareCalf.position.y = -0.085;
    bareCalf.castShadow = true;
    bareCalf.visible = false;
    kneePivot.add(bareCalf);
    summerParts.push(bareCalf);

    const ankleSock = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.052, 0.06, 14), sockMat);
    ankleSock.position.y = -0.195;
    ankleSock.visible = false;
    kneePivot.add(ankleSock);
    summerParts.push(ankleSock);

    const sneakerBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.095, 8, 14), sneakerMat);
    sneakerBody.rotation.x = Math.PI / 2;
    sneakerBody.scale.set(1.0, 1.0, 0.72);
    sneakerBody.position.set(0, -0.245, 0.042);
    sneakerBody.castShadow = true;
    sneakerBody.visible = false;
    kneePivot.add(sneakerBody);
    summerParts.push(sneakerBody);

    const sneakerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.022, 0.085), sneakerTrimMat);
    sneakerStripe.position.set(0, -0.242, 0.036);
    sneakerStripe.visible = false;
    kneePivot.add(sneakerStripe);
    summerParts.push(sneakerStripe);

    const sneakerSole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.028, 0.215), sockMat);
    sneakerSole.position.set(0, -0.286, 0.038);
    sneakerSole.visible = false;
    kneePivot.add(sneakerSole);
    summerParts.push(sneakerSole);

    return { hip: hipPivot, knee: kneePivot, winterParts, summerParts };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  bodyRoot.add(legL.hip, legR.hip);

  // -------------------------------------------------------------------
  // Torso Silhouettes: Winter Parka / Summer Tee / Twirly Sundress
  // -------------------------------------------------------------------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.78, 0);
  bodyRoot.add(torsoGroup);

  const winterTorsoGroup = new THREE.Group();
  torsoGroup.add(winterTorsoGroup);

  // Single smooth contoured quilted parka silhouette
  const parkaProfile = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const y = -0.26 + t * 0.49;
    let r = 0.224 - t * 0.088 + Math.sin(t * Math.PI * 1.1) * 0.016;
    if (t > 0.35 && t < 0.65) {
      r -= Math.sin((t - 0.35) * Math.PI / 0.30) * 0.014;
    }
    r += Math.abs(Math.sin(t * Math.PI * 5)) * 0.014;
    if (i === 0) r = 0.01;
    if (i === 20) r = 0.085;
    parkaProfile.push(new THREE.Vector2(r, y));
  }
  const coatBody = new THREE.Mesh(new THREE.LatheGeometry(parkaProfile, 28), coatMat);
  coatBody.scale.set(1.0, 1.0, 0.84);
  coatBody.castShadow = true;
  coatBody.receiveShadow = true;
  winterTorsoGroup.add(coatBody);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.174, 20, 14), coatMat);
  shoulderCap.scale.set(1.10, 0.52, 0.80);
  shoulderCap.position.y = 0.205;
  shoulderCap.castShadow = true;
  winterTorsoGroup.add(shoulderCap);

  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.025, 10, 28), furMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.scale.set(1.0, 0.84, 1.0);
  hemTrim.position.y = -0.252;
  hemTrim.castShadow = true;
  winterTorsoGroup.add(hemTrim);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.042, 12, 26), furMat);
  collar.rotation.x = Math.PI / 2 - 0.1;
  collar.position.set(0, 0.232, -0.01);
  collar.castShadow = true;
  winterTorsoGroup.add(collar);

  const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.150, 16, 12), coatMat);
  hoodBack.position.set(0, 0.18, -0.125);
  hoodBack.scale.set(1.04, 0.70, 0.62);
  hoodBack.castShadow = true;
  winterTorsoGroup.add(hoodBack);

  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.44, 0.022), coatAccentMat);
  placket.position.set(0, -0.02, 0.168);
  placket.rotation.x = -0.10;
  winterTorsoGroup.add(placket);

  const zipperTrack = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.44, 0.026), brassMat);
  zipperTrack.position.set(0, -0.02, 0.172);
  zipperTrack.rotation.x = -0.10;
  winterTorsoGroup.add(zipperTrack);

  const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.030, 0.012), brassMat);
  zipPull.position.set(0, 0.16, 0.162);
  winterTorsoGroup.add(zipPull);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.018, 8, 28), coatAccentMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.0, 0.84, 1.0);
  belt.position.y = -0.06;
  winterTorsoGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.040, 0.018), brassMat);
  buckle.position.set(0, -0.06, 0.172);
  winterTorsoGroup.add(buckle);

  [-0.105, 0.105].forEach((px) => {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.016), coatAccentMat);
    pocket.position.set(px, -0.135, 0.158);
    pocket.rotation.z = px < 0 ? 0.22 : -0.22;
    pocket.rotation.y = px < 0 ? -0.35 : 0.35;
    winterTorsoGroup.add(pocket);
  });

  // ── Summer Crew-Neck Tee + Shorts Waistband ──
  const summerTeeGroup = new THREE.Group();
  summerTeeGroup.visible = false;
  const teeProfile = [
    new THREE.Vector2(0.01, -0.17),
    new THREE.Vector2(0.172, -0.17),
    new THREE.Vector2(0.156, -0.06),
    new THREE.Vector2(0.152, 0.05),
    new THREE.Vector2(0.168, 0.16),
    new THREE.Vector2(0.132, 0.215),
    new THREE.Vector2(0.075, 0.22),
  ];
  const teeBody = new THREE.Mesh(new THREE.LatheGeometry(teeProfile, 26), summerFabricMat);
  teeBody.scale.set(1.0, 1.0, 0.84);
  teeBody.castShadow = true;
  teeBody.receiveShadow = true;
  summerTeeGroup.add(teeBody);

  const teeShoulders = new THREE.Mesh(new THREE.SphereGeometry(0.168, 18, 12), summerFabricMat);
  teeShoulders.scale.set(1.10, 0.44, 0.80);
  teeShoulders.position.y = 0.20;
  teeShoulders.castShadow = true;
  summerTeeGroup.add(teeShoulders);

  const teeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 22), summerTrimMat);
  teeCollar.rotation.x = Math.PI / 2 - 0.1;
  teeCollar.position.set(0, 0.22, -0.005);
  summerTeeGroup.add(teeCollar);

  const teeEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.048, 12), summerTrimMat);
  teeEmblem.position.set(0, 0.06, 0.138);
  teeEmblem.rotation.x = -0.08;
  summerTeeGroup.add(teeEmblem);

  const shortsWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.188, 0.12, 22), summerShortsMat);
  shortsWaist.scale.set(1.0, 1.0, 0.84);
  shortsWaist.position.y = -0.21;
  shortsWaist.castShadow = true;
  summerTeeGroup.add(shortsWaist);
  torsoGroup.add(summerTeeGroup);

  // ── Summer Twirly Sundress + Ribbon Sash & Bow ──
  const summerDressGroup = new THREE.Group();
  summerDressGroup.visible = false;
  const dressProfile = [
    new THREE.Vector2(0.01, -0.32),
    new THREE.Vector2(0.265, -0.32),
    new THREE.Vector2(0.228, -0.21),
    new THREE.Vector2(0.184, -0.11),
    new THREE.Vector2(0.155, -0.04),
    new THREE.Vector2(0.160, 0.07),
    new THREE.Vector2(0.164, 0.17),
    new THREE.Vector2(0.125, 0.215),
    new THREE.Vector2(0.075, 0.22),
  ];
  const dressGeo = new THREE.LatheGeometry(dressProfile, 30);
  const dPos = dressGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const dy = dPos.getY(i);
    if (dy < -0.10) {
      const dx = dPos.getX(i);
      const dz = dPos.getZ(i);
      const ang = Math.atan2(dz, dx);
      const t = Math.min(1, (-0.10 - dy) / 0.22);
      const ripple = 1 + Math.sin(ang * 8) * 0.055 * t;
      dPos.setX(i, dx * ripple);
      dPos.setZ(i, dz * ripple);
      dPos.setY(i, dy + Math.cos(ang * 8) * 0.012 * t);
    }
  }
  dressGeo.computeVertexNormals();
  const dressBody = new THREE.Mesh(dressGeo, summerFabricMat);
  dressBody.scale.set(1.0, 1.0, 0.86);
  dressBody.castShadow = true;
  dressBody.receiveShadow = true;
  summerDressGroup.add(dressBody);

  const dressShoulders = new THREE.Mesh(new THREE.SphereGeometry(0.164, 18, 12), summerFabricMat);
  dressShoulders.scale.set(1.08, 0.42, 0.80);
  dressShoulders.position.y = 0.20;
  dressShoulders.castShadow = true;
  summerDressGroup.add(dressShoulders);

  const dressSash = new THREE.Mesh(new THREE.TorusGeometry(0.160, 0.020, 8, 28), summerTrimMat);
  dressSash.rotation.x = Math.PI / 2;
  dressSash.scale.set(1.0, 0.86, 1.0);
  dressSash.position.y = -0.04;
  summerDressGroup.add(dressSash);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(0.05, -0.04, 0.148);
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), summerTrimMat);
  const bowLoopL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), summerTrimMat);
  bowLoopL.scale.set(1.25, 0.72, 0.5);
  bowLoopL.position.set(-0.032, 0.008, 0);
  bowLoopL.rotation.z = 0.35;
  const bowLoopR = bowLoopL.clone();
  bowLoopR.position.x = 0.032;
  bowLoopR.rotation.z = -0.35;
  bowGroup.add(bowKnot, bowLoopL, bowLoopR);
  summerDressGroup.add(bowGroup);

  const dressCollar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 8, 22), summerTrimMat);
  dressCollar.rotation.x = Math.PI / 2 - 0.1;
  dressCollar.position.set(0, 0.215, -0.005);
  summerDressGroup.add(dressCollar);
  torsoGroup.add(summerDressGroup);

  // -------------------------------------------------------------------
  // 2-Joint Articulated Arms: Winter Gloves OR Summer Short-Sleeve + Bare Arms
  // -------------------------------------------------------------------
  function buildArm(side) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.188, 0.188, 0);
    const winterParts = [];
    const summerParts = [];

    // ── Winter upper sleeve ──
    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.050, 0.125, 8, 14), coatMat);
    upperSleeve.position.set(side * 0.018, -0.088, 0);
    upperSleeve.rotation.z = side * 0.14;
    upperSleeve.castShadow = true;
    shoulderPivot.add(upperSleeve);
    winterParts.push(upperSleeve);

    // ── Summer short-sleeve cap + bare upper arm ──
    const shortSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.055, 8, 14), summerFabricMat);
    shortSleeve.position.set(side * 0.012, -0.052, 0);
    shortSleeve.rotation.z = side * 0.14;
    shortSleeve.castShadow = true;
    shortSleeve.visible = false;
    shoulderPivot.add(shortSleeve);
    summerParts.push(shortSleeve);

    const bareUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.08, 8, 12), skinMat);
    bareUpperArm.position.set(side * 0.024, -0.125, 0);
    bareUpperArm.rotation.z = side * 0.14;
    bareUpperArm.castShadow = true;
    bareUpperArm.visible = false;
    shoulderPivot.add(bareUpperArm);
    summerParts.push(bareUpperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(side * 0.036, -0.175, 0.008);
    shoulderPivot.add(elbowPivot);

    // ── Winter forearm & glove ──
    const lowerSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.11, 8, 14), coatMat);
    lowerSleeve.position.set(side * 0.014, -0.072, 0.012);
    lowerSleeve.rotation.z = side * 0.08;
    lowerSleeve.rotation.x = -0.12;
    lowerSleeve.castShadow = true;
    elbowPivot.add(lowerSleeve);
    winterParts.push(lowerSleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.017, 8, 16), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.020, -0.135, 0.024);
    elbowPivot.add(cuff);
    winterParts.push(cuff);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), coatAccentMat);
    palm.position.set(side * 0.022, -0.175, 0.032);
    palm.scale.set(0.76, 1.05, 0.90);
    palm.castShadow = true;
    elbowPivot.add(palm);
    winterParts.push(palm);

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.032, 6, 10), coatAccentMat);
    fingers.position.set(side * 0.022, -0.205, 0.042);
    fingers.rotation.x = -0.28;
    elbowPivot.add(fingers);
    winterParts.push(fingers);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.024, 6, 8), coatAccentMat);
    thumb.position.set(side * 0.002, -0.172, 0.058);
    thumb.rotation.x = -0.45;
    thumb.rotation.z = -side * 0.35;
    elbowPivot.add(thumb);
    winterParts.push(thumb);

    // ── Summer bare forearm & hand ──
    const bareForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.115, 8, 12), skinMat);
    bareForearm.position.set(side * 0.014, -0.072, 0.012);
    bareForearm.rotation.z = side * 0.08;
    bareForearm.rotation.x = -0.12;
    bareForearm.castShadow = true;
    bareForearm.visible = false;
    elbowPivot.add(bareForearm);
    summerParts.push(bareForearm);

    const barePalm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    barePalm.position.set(side * 0.022, -0.175, 0.032);
    barePalm.scale.set(0.76, 1.05, 0.90);
    barePalm.castShadow = true;
    barePalm.visible = false;
    elbowPivot.add(barePalm);
    summerParts.push(barePalm);

    const bareFingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.030, 6, 10), skinMat);
    bareFingers.position.set(side * 0.022, -0.205, 0.042);
    bareFingers.rotation.x = -0.28;
    bareFingers.visible = false;
    elbowPivot.add(bareFingers);
    summerParts.push(bareFingers);

    const bareThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.022, 6, 8), skinMat);
    bareThumb.position.set(side * 0.002, -0.172, 0.058);
    bareThumb.rotation.x = -0.45;
    bareThumb.rotation.z = -side * 0.35;
    bareThumb.visible = false;
    elbowPivot.add(bareThumb);
    summerParts.push(bareThumb);

    return { shoulder: shoulderPivot, elbow: elbowPivot, winterParts, summerParts };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);
  torsoGroup.add(armL.shoulder, armR.shoulder);

  // -------------------------------------------------------------------
  // Lifelike Pixar Head Pivot (~1.48 units tall total)
  // -------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.27, 0);
  torsoGroup.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.11, 14), skinMat);
  neck.position.y = -0.015;
  headPivot.add(neck);

  // Continuous sculpted anatomically proportioned head (refined oval, jawline, chin & integrated nose!)
  const headGeo = new THREE.SphereGeometry(0.206, 32, 24);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    const yn = y / 0.206;
    const zn = z / 0.206;
    const xn = x / 0.206;
    // Gentle jaw taper below cheeks toward soft chin
    if (yn < -0.1) {
      const jawT = Math.min(1, (-0.1 - yn) / 0.9);
      x *= 1.0 - jawT * 0.22;
      if (zn > 0.1) z += jawT * 0.014;
    }
    // Slight cranial fullness at back & soft cheekbones
    if (yn > -0.35 && yn < 0.05 && zn > 0.45) {
      x *= 1.03;
    }
    // Subtle integrated nose bridge & soft tip
    const noseMask = Math.exp(-Math.pow(xn / 0.17, 2) - Math.pow((yn + 0.14) / 0.22, 2));
    if (zn > 0.55) {
      z += noseMask * 0.026 * (yn < -0.1 ? 1.15 : 0.72);
    }
    hPos.setXYZ(i, x, y * 1.04, z * 0.97);
  }
  headGeo.computeVertexNormals();
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.21;
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Delicate sculpted ears with shaded inner curve
  function buildEar(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.202, 0.195, -0.012);
    g.rotation.y = side * 0.18;
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
    outer.scale.set(0.54, 1.04, 0.72);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), blushMat);
    inner.scale.set(0.45, 0.72, 0.45);
    inner.position.set(side * 0.010, 0, 0.012);
    g.add(outer, inner);
    return g;
  }
  const earL = buildEar(-1);
  const earR = buildEar(1);
  headPivot.add(earL, earR);

  // Sculpted natural lips (upper Cupid's-bow + soft cushioned lower lip)
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.040, 0.128, 0.188),
    new THREE.Vector3(-0.016, 0.126, 0.202),
    new THREE.Vector3(0.0, 0.123, 0.204),
    new THREE.Vector3(0.016, 0.126, 0.202),
    new THREE.Vector3(0.040, 0.128, 0.188),
  ]);
  const upperLip = new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 14, 0.0046, 7, false), lipMat);
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.032, 0.124, 0.190),
    new THREE.Vector3(0.0, 0.112, 0.204),
    new THREE.Vector3(0.032, 0.124, 0.190),
  ]);
  const lowerLip = new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 12, 0.0056, 7, false), lipMat);
  headPivot.add(upperLip, lowerLip);

  // Glossy Clearcoat Multi-Layer Eyes (sclera + iris + pupil + cornea + catchlights + lashes)
  function buildEye(side) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.078, 0.215, 0.188);
    eyeGroup.rotation.y = side * 0.25;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 14), eyeWhiteMat);
    sclera.scale.set(1.02, 1.06, 0.50);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.029, 16, 14), eyeIrisMat);
    iris.scale.set(0.96, 1.06, 0.48);
    iris.position.z = 0.011;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), eyePupilMat);
    pupil.scale.set(0.94, 1.04, 0.48);
    pupil.position.z = 0.020;
    eyeGroup.add(pupil);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), eyeCorneaMat);
    cornea.scale.set(1.0, 1.04, 0.58);
    cornea.position.z = 0.012;
    eyeGroup.add(cornea);

    const specBig = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 8), catchlightMat);
    specBig.position.set(0.010, 0.012, 0.030);
    eyeGroup.add(specBig);

    const specSmall = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), catchlightMat);
    specSmall.position.set(-0.009, -0.009, 0.029);
    eyeGroup.add(specSmall);

    // Curved delicate upper eyelash line
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.034, 0.018, 0.014),
      new THREE.Vector3(0, 0.038, 0.024),
      new THREE.Vector3(0.034, 0.018, 0.014),
    ]);
    const lash = new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 12, 0.0045, 6, false), lashMat);
    eyeGroup.add(lash);

    return eyeGroup;
  }

  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);
  headPivot.add(eyeL, eyeR);

  // Expressive softly arched eyebrows
  const proceduralBrows = [];
  [-1, 1].forEach((side) => {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.042, 0.278, 0.195),
      new THREE.Vector3(side * 0.082, 0.292, 0.188),
      new THREE.Vector3(side * 0.118, 0.276, 0.168),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, 0.0065, 6, false), eyebrowMat);
    headPivot.add(brow);
    proceduralBrows.push(brow);
  });

  // Soft warm rosy cheeks (blended softly beneath eyes)
  const blushGeo = new THREE.SphereGeometry(0.036, 12, 10);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(-0.118, 0.150, 0.166);
  blushL.scale.set(1.15, 0.56, 0.22);
  blushL.rotation.y = -0.5;
  const blushR = blushL.clone();
  blushR.position.x = 0.118;
  blushR.rotation.y = 0.5;
  headPivot.add(blushL, blushR);

  // -------------------------------------------------------------------
  // Dynamic Containers for Hair & Accessories
  // -------------------------------------------------------------------
  const hairContainer = new THREE.Group();
  headPivot.add(hairContainer);

  const headAccContainer = new THREE.Group();
  headPivot.add(headAccContainer);

  const backAccContainer = new THREE.Group();
  torsoGroup.add(backAccContainer);

  let fairyWingL = null;
  let fairyWingR = null;
  let capeMesh = null;
  let currentHairGroups = [];
  let avatarGLB = null;
  let disposed = false;
  let currentAppearance = {
    skinTone: 'skinHoney',
    hairStyle: 'braids',
    hairColor: 'midnight',
    outfit: 'cozyTeal',
    accessory: 'knitBeanie',
    ...initialAppearance,
  };
  let animState = 'idle';
  let gaitPhase = 0;
  let blinkTimer = 2.4;
  let isBlinking = false;

  function clearContainer(c) {
    while (c.children.length) {
      const child = c.children[0];
      disposeGroup(child);
      c.remove(child);
    }
  }

  function makeTipMaterial(isRainbow, tipIndex, baseHex) {
    const hex = isRainbow ? RAINBOW_HEXES[tipIndex % RAINBOW_HEXES.length] : baseHex;
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.36,
      metalness: isRainbow ? 0.14 : 0.06,
      emissive: isRainbow ? hex : 0x000000,
      emissiveIntensity: isRainbow ? 0.18 : 0,
    });
  }

  function buildHair(styleId, colorId) {
    clearContainer(hairContainer);
    currentHairGroups = [];

    const baseHex = getHex(colorId, HAIR_COLORS, 0x221f26);
    const isRainbow = colorId === 'rainbowTips';
    const rootHex = isRainbow ? 0x3b2a4a : baseHex;
    hairBaseMat.color.setHex(rootHex);
    hairBaseMat.needsUpdate = true;
    eyebrowMat.color.setHex(rootHex);
    eyebrowMat.needsUpdate = true;

    const baseMat = hairBaseMat.clone();
    baseMat.userData.sharedMaterial = false;

    if (avatarGLB) {
      const tipMats = [0, 1, 2].map((idx) => (isRainbow ? makeTipMaterial(true, idx, baseHex) : baseMat));
      const hairResolver = (matName, fallbackMat) => {
        const clean = stripBlenderSuffix(matName || '');
        if (clean === 'HairRoot') return baseMat;
        if (clean === 'HairTip_0') return tipMats[0];
        if (clean === 'HairTip_1') return tipMats[1];
        if (clean === 'HairTip_2') return tipMats[2];
        if (fallbackMat && fallbackMat.isMaterial) fallbackMat.userData.sharedMaterial = true;
        return fallbackMat;
      };

      const scalp = createBoundPart(avatarGLB, 'Avatar_Hair_Scalp', hairResolver, { castShadow: true, receiveShadow: true });
      if (scalp) {
        hairContainer.add(scalp);
        if (styleId === 'braids') {
          [['Avatar_Hair_Braids_L', -0.192, 0.18, -0.025, 0], ['Avatar_Hair_Braids_R', 0.192, 0.18, -0.025, 1.4]].forEach(([partName, px, py, pz, phase]) => {
            const part = createBoundPart(avatarGLB, partName, hairResolver, { castShadow: true, receiveShadow: true });
            if (part) {
              const pivot = new THREE.Group();
              pivot.position.set(px, py, pz);
              part.position.set(-px, -py, -pz);
              pivot.add(part);
              hairContainer.add(pivot);
              currentHairGroups.push({ pivot, phase });
            }
          });
        } else if (styleId === 'pigtails') {
          [['Avatar_Hair_Pigtails_L', -0.214, 0.29, -0.025, 0], ['Avatar_Hair_Pigtails_R', 0.214, 0.29, -0.025, 2.0]].forEach(([partName, px, py, pz, phase]) => {
            const part = createBoundPart(avatarGLB, partName, hairResolver, { castShadow: true, receiveShadow: true });
            if (part) {
              const pivot = new THREE.Group();
              pivot.position.set(px, py, pz);
              part.position.set(-px, -py, -pz);
              pivot.add(part);
              hairContainer.add(pivot);
              currentHairGroups.push({ pivot, phase });
            }
          });
        } else if (styleId === 'long') {
          const part = createBoundPart(avatarGLB, 'Avatar_Hair_Long', hairResolver, { castShadow: true, receiveShadow: true });
          if (part) {
            const pivot = new THREE.Group();
            pivot.position.set(0, 0.24, -0.10);
            part.position.set(0, -0.24, 0.10);
            pivot.add(part);
            hairContainer.add(pivot);
            currentHairGroups.push({ pivot, phase: 0 });
          }
        } else if (styleId === 'curly') {
          const part = createBoundPart(avatarGLB, 'Avatar_Hair_Curly', hairResolver, { castShadow: true, receiveShadow: true });
          if (part) hairContainer.add(part);
        } else if (styleId === 'bob') {
          const part = createBoundPart(avatarGLB, 'Avatar_Hair_Bob', hairResolver, { castShadow: true, receiveShadow: true });
          if (part) hairContainer.add(part);
        }
        return;
      }
    }

    // High-hairline crown cap sitting cleanly above forehead & eyebrows
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.224, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
      baseMat
    );
    cap.position.set(0, 0.226, -0.018);
    cap.rotation.x = -0.35;
    cap.castShadow = true;
    hairContainer.add(cap);

    // Separate back nape shell (strictly behind ears so it can never cross the eyes)
    const backCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.223, 20, 14, Math.PI * 0.96, Math.PI * 1.08, Math.PI * 0.24, Math.PI * 0.56),
      baseMat
    );
    backCap.position.set(0, 0.212, -0.008);
    backCap.castShadow = true;
    hairContainer.add(backCap);

    // High side-swept temple bangs parting above the forehead (never over brows or eyes)
    const bangDefs = [
      { side: -1, x0: -0.015, x1: -0.095, x2: -0.155, y0: 0.405, y1: 0.365, y2: 0.312, z0: 0.10, z1: 0.168, z2: 0.138 },
      { side: -1, x0: -0.035, x1: -0.115, x2: -0.172, y0: 0.398, y1: 0.352, y2: 0.300, z0: 0.085, z1: 0.152, z2: 0.118 },
      { side: 1, x0: 0.015, x1: 0.088, x2: 0.150, y0: 0.408, y1: 0.368, y2: 0.316, z0: 0.105, z1: 0.172, z2: 0.145 },
      { side: 1, x0: 0.032, x1: 0.108, x2: 0.168, y0: 0.402, y1: 0.358, y2: 0.304, z0: 0.09, z1: 0.158, z2: 0.126 },
      { side: 1, x0: 0.005, x1: 0.058, x2: 0.118, y0: 0.415, y1: 0.382, y2: 0.338, z0: 0.115, z1: 0.180, z2: 0.162 },
    ];
    bangDefs.forEach((b) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(b.x0, b.y0, b.z0),
        new THREE.Vector3(b.x1, b.y1, b.z1),
        new THREE.Vector3(b.x2, b.y2, b.z2),
      ]);
      const geo = createTaperedTubeGeometry(curve, 12, 8, (u) => 0.025 * (1 - u * 0.58) + Math.sin(u * Math.PI) * 0.010);
      const bang = new THREE.Mesh(geo, baseMat);
      bang.castShadow = true;
      hairContainer.add(bang);
    });

    if (styleId === 'braids') {
      [-1, 1].forEach((side, sIdx) => {
        const braidPivot = new THREE.Group();
        braidPivot.position.set(side * 0.19, 0.18, -0.02);

        // Two intertwined helical strands creating a genuine woven braid look!
        for (let s = 0; s < 3; s++) {
          const phase = (s / 3) * Math.PI * 2;
          const pts = [];
          for (let k = 0; k <= 12; k++) {
            const t = k / 12;
            const twist = t * Math.PI * 5 + phase;
            pts.push(new THREE.Vector3(
              side * t * 0.055 + Math.cos(twist) * 0.022 * (1 - t * 0.28),
              -t * 0.44,
              t * 0.035 + Math.sin(twist) * 0.022 * (1 - t * 0.28)
            ));
          }
          const curve = new THREE.CatmullRomCurve3(pts);
          const geo = createTaperedTubeGeometry(curve, 26, 8, (u) => 0.024 * (1 - u * 0.36));
          const m = s === 2 && isRainbow ? makeTipMaterial(true, sIdx * 2 + 1, baseHex) : baseMat;
          const strand = new THREE.Mesh(geo, m);
          strand.castShadow = true;
          braidPivot.add(strand);
        }

        // Hair tie scrunchie
        const tie = new THREE.Mesh(
          new THREE.TorusGeometry(0.032, 0.012, 8, 16),
          makeMat(0xf472b6, { roughness: 0.45 })
        );
        tie.rotation.x = Math.PI / 2;
        tie.position.set(side * 0.048, -0.37, 0.03);
        braidPivot.add(tie);

        // Soft tapered tassel tip
        for (let tIdx = -1; tIdx <= 1; tIdx++) {
          const tCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.048, -0.37, 0.03),
            new THREE.Vector3(side * 0.054 + tIdx * 0.018, -0.44, 0.042),
            new THREE.Vector3(side * 0.056 + tIdx * 0.024, -0.50, 0.052),
          ]);
          const tGeo = createTaperedTubeGeometry(tCurve, 8, 7, (u) => 0.022 * (1 - u * 0.78));
          const tMat = isRainbow ? makeTipMaterial(true, tIdx + 2 + sIdx * 2, baseHex) : baseMat;
          braidPivot.add(new THREE.Mesh(tGeo, tMat));
        }

        hairContainer.add(braidPivot);
        currentHairGroups.push({ pivot: braidPivot, phase: sIdx * 1.4 });
      });
    } else if (styleId === 'pigtails') {
      [-1, 1].forEach((side, sIdx) => {
        const pigPivot = new THREE.Group();
        pigPivot.position.set(side * 0.215, 0.29, -0.025);

        const scrunchie = new THREE.Mesh(
          new THREE.TorusGeometry(0.044, 0.018, 10, 16),
          makeMat(sIdx === 0 ? 0xf472b6 : 0x38bdf8, { roughness: 0.45 })
        );
        scrunchie.rotation.y = Math.PI / 2;
        pigPivot.add(scrunchie);

        for (let i = 0; i < 4; i++) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * (0.09 + i * 0.018), 0.04 - i * 0.022, (i - 1.5) * 0.028),
            new THREE.Vector3(side * (0.15 + i * 0.02), -0.08 - i * 0.032, (i - 1.5) * 0.042),
            new THREE.Vector3(side * (0.13 + i * 0.015), -0.22 - i * 0.024, (i - 1.5) * 0.036),
          ]);
          const geo = createTaperedTubeGeometry(curve, 16, 9, (u) => 0.036 * (1 - u * 0.72));
          const m = i >= 1 ? makeTipMaterial(isRainbow, i + sIdx * 2, baseHex) : baseMat;
          const lock = new THREE.Mesh(geo, m);
          lock.castShadow = true;
          pigPivot.add(lock);
        }

        hairContainer.add(pigPivot);
        currentHairGroups.push({ pivot: pigPivot, phase: sIdx * 2.0 });
      });
    } else if (styleId === 'long') {
      const backLocks = new THREE.Group();
      backLocks.position.set(0, 0.22, -0.10);
      const count = 11;
      for (let i = 0; i < count; i++) {
        const frac = (i / (count - 1)) - 0.5;
        const x = frac * 0.34;
        const z = -Math.cos(frac * Math.PI) * 0.09;
        const len = 0.48 + (1 - Math.abs(frac)) * 0.14;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 0.85, 0.08, z + 0.02),
          new THREE.Vector3(x * 1.05, -len * 0.32, z - 0.035),
          new THREE.Vector3(x * 1.15 + Math.sin(i) * 0.025, -len * 0.68, z - 0.015),
          new THREE.Vector3(x * 1.08, -len, z - 0.045),
        ]);
        const geo = createTaperedTubeGeometry(curve, 18, 9, (u) => 0.036 * (1 - u * 0.74) + Math.sin(u * Math.PI) * 0.01);
        const m = isRainbow ? makeTipMaterial(true, i, baseHex) : baseMat;
        const lock = new THREE.Mesh(geo, m);
        lock.castShadow = true;
        backLocks.add(lock);
      }
      hairContainer.add(backLocks);
      currentHairGroups.push({ pivot: backLocks, phase: 0 });
    } else if (styleId === 'curly') {
      const curlGroup = new THREE.Group();
      const count = 14;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        if (Math.sin(a) > 0.30) continue; // Keep face & temples completely clear
        const r = 0.215;
        const pts = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const spir = t * Math.PI * 3.5;
          pts.push(new THREE.Vector3(
            Math.cos(a) * r + Math.cos(spir) * 0.028,
            0.29 - t * 0.28,
            Math.sin(a) * r * 0.9 - 0.04 + Math.sin(spir) * 0.028
          ));
        }
        const geo = createTaperedTubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 8, (u) => 0.032 * (1 - u * 0.58));
        const m = isRainbow ? makeTipMaterial(true, i, baseHex) : baseMat;
        const curl = new THREE.Mesh(geo, m);
        curl.castShadow = true;
        curlGroup.add(curl);
      }
      hairContainer.add(curlGroup);
    } else if (styleId === 'bob') {
      const bobGroup = new THREE.Group();
      for (let i = -5; i <= 5; i++) {
        const angle = (i / 5) * Math.PI * 0.66;
        const x = Math.sin(angle) * 0.218;
        const z = -Math.cos(angle) * 0.205 - 0.01;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x * 0.92, 0.30, z * 0.9),
          new THREE.Vector3(x * 1.08, 0.18, z * 1.04),
          new THREE.Vector3(x * 0.96, 0.06, z * 0.95),
        ]);
        const geo = createTaperedTubeGeometry(curve, 14, 9, (u) => 0.038 * (1 - u * 0.52));
        const m = isRainbow ? makeTipMaterial(true, i + 5, baseHex) : baseMat;
        const lock = new THREE.Mesh(geo, m);
        lock.castShadow = true;
        bobGroup.add(lock);
      }
      hairContainer.add(bobGroup);
    }
  }

  function buildAccessories(accId) {
    clearContainer(headAccContainer);
    clearContainer(backAccContainer);
    fairyWingL = null;
    fairyWingR = null;
    capeMesh = null;

    if (avatarGLB) {
      const accResolver = (matName, fallbackMat) => {
        const clean = stripBlenderSuffix(matName || '');
        if (sharedMaterials[clean]) return sharedMaterials[clean];
        if (fallbackMat && fallbackMat.isMaterial) fallbackMat.userData.sharedMaterial = true;
        return fallbackMat;
      };

      const headAccMap = {
        knitBeanie: 'Avatar_Acc_Beanie',
        starlightCrown: 'Avatar_Acc_Crown',
        flowerGarland: 'Avatar_Acc_Garland',
        strawSunHat: 'Avatar_Acc_StrawHat',
        coolSunglasses: 'Avatar_Acc_Sunglasses',
        rainbowVisor: 'Avatar_Acc_Visor',
      };
      if (headAccMap[accId]) {
        const part = createBoundPart(avatarGLB, headAccMap[accId], accResolver, { castShadow: true, receiveShadow: true });
        if (part) {
          headAccContainer.add(part);
          return;
        }
      } else if (accId === 'crystalCape') {
        const part = createBoundPart(avatarGLB, 'Avatar_Acc_Cape', accResolver, { castShadow: false, receiveShadow: false });
        if (part) {
          part.traverse((child) => {
            if (child.isMesh && child.material) {
              child.material.side = THREE.DoubleSide;
              child.material.transparent = true;
              child.material.opacity = 0.82;
            }
          });
          capeMesh = part;
          backAccContainer.add(part);
          return;
        }
      } else if (accId === 'fairyWings') {
        const wL = createBoundPart(avatarGLB, 'Avatar_Acc_Wing_L', accResolver, { castShadow: false, receiveShadow: false });
        const wR = createBoundPart(avatarGLB, 'Avatar_Acc_Wing_R', accResolver, { castShadow: false, receiveShadow: false });
        if (wL && wR) {
          [wL, wR].forEach((w) => {
            w.traverse((child) => {
              if (child.isMesh && child.material) {
                child.material.side = THREE.DoubleSide;
                child.material.transparent = true;
                child.material.opacity = 0.78;
              }
            });
          });
          fairyWingL = new THREE.Group();
          fairyWingL.position.set(-0.06, 0.14, -0.17);
          fairyWingL.add(wL);
          fairyWingR = new THREE.Group();
          fairyWingR.position.set(0.06, 0.14, -0.17);
          fairyWingR.add(wR);
          backAccContainer.add(fairyWingL, fairyWingR);
          return;
        }
      } else if (accId === 'none') {
        return;
      }
    }

    if (accId === 'knitBeanie') {
      const beanieMat = createSafePBRMaterial(THREE, {
        color: 0xe11d48,
        normalMap: fabricTex.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.88,
        sheen: 0.65,
        sheenRoughness: 0.72,
      });
      const brimMat = furMat;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.242, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        beanieMat
      );
      dome.position.set(0, 0.29, -0.028);
      dome.rotation.x = -0.22;
      dome.castShadow = true;
      headAccContainer.add(dome);

      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.042, 12, 26), brimMat);
      brim.rotation.x = Math.PI / 2 - 0.2;
      brim.position.set(0, 0.312, -0.014);
      brim.castShadow = true;
      headAccContainer.add(brim);

      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), brimMat);
      pom.position.set(0, 0.53, -0.09);
      pom.castShadow = true;
      headAccContainer.add(pom);
    } else if (accId === 'starlightCrown') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.86,
        roughness: 0.18,
        emissive: 0x92400e,
        emissiveIntensity: 0.18,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 10, 26), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.425, 0.01);
      headAccContainer.add(band);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.028, i % 2 === 0 ? 0.11 : 0.07, 6), goldMat);
        spire.position.set(Math.cos(a) * 0.16, 0.47 + (i % 2 === 0 ? 0.015 : 0), Math.sin(a) * 0.16 + 0.01);
        headAccContainer.add(spire);
        if (i % 2 === 0) {
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.020, 0),
            createSafePBRMaterial(THREE, {
              color: i === 0 ? 0xf472b6 : 0x38bdf8,
              emissive: i === 0 ? 0xec4899 : 0x0ea5e9,
              emissiveIntensity: 0.45,
              roughness: 0.08,
              clearcoat: 1,
            })
          );
          gem.position.set(Math.cos(a) * 0.16, 0.535, Math.sin(a) * 0.16 + 0.01);
          headAccContainer.add(gem);
        }
      }
    } else if (accId === 'flowerGarland') {
      const vine = new THREE.Mesh(
        new THREE.TorusGeometry(0.215, 0.018, 8, 24),
        makeMat(0x16a34a, { roughness: 0.72 })
      );
      vine.rotation.x = Math.PI / 2 - 0.12;
      vine.position.set(0, 0.385, 0);
      headAccContainer.add(vine);

      const flowerColors = [0xfb7185, 0xfde047, 0xf472b6, 0xfff7ed, 0xa78bfa];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const f = new THREE.Group();
        f.position.set(Math.cos(a) * 0.225, 0.398 + Math.sin(a) * 0.01, Math.sin(a) * 0.205);
        f.lookAt(f.position.x * 2, f.position.y + 0.05, f.position.z * 2);
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.032, 8, 8),
          makeMat(flowerColors[i % flowerColors.length], { roughness: 0.5 })
        );
        petal.scale.set(1, 1, 0.5);
        const center = new THREE.Mesh(
          new THREE.SphereGeometry(0.014, 8, 8),
          makeMat(0xfacc15, { roughness: 0.4 })
        );
        center.position.z = 0.016;
        f.add(petal, center);
        headAccContainer.add(f);
      }
    } else if (accId === 'crystalCape') {
      const capeGeo = new THREE.CylinderGeometry(0.145, 0.32, 0.56, 18, 1, true, Math.PI * 0.65, Math.PI * 0.7);
      const capeMat = createSafePBRMaterial(THREE, {
        color: 0x67e8f9,
        emissive: 0x0891b2,
        emissiveIntensity: 0.18,
        roughness: 0.16,
        metalness: 0.12,
        transparent: true,
        opacity: 0.82,
        clearcoat: 0.8,
        side: THREE.DoubleSide,
      });
      capeMesh = new THREE.Mesh(capeGeo, capeMat);
      capeMesh.position.set(0, -0.02, -0.04);
      capeMesh.rotation.x = 0.18;
      backAccContainer.add(capeMesh);
    } else if (accId === 'fairyWings') {
      const wingMat = createSafePBRMaterial(THREE, {
        color: 0xf0abfc,
        emissive: 0xd946ef,
        emissiveIntensity: 0.22,
        roughness: 0.12,
        metalness: 0.1,
        iridescence: 0.8,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      });
      function buildWing(side) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.06, 0.14, -0.17);
        const upper = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), wingMat);
        upper.scale.set(1.15, 0.72, 0.08);
        upper.position.set(side * 0.20, 0.10, -0.03);
        upper.rotation.z = side * 0.45;
        const lower = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), wingMat);
        lower.scale.set(1.0, 0.62, 0.08);
        lower.position.set(side * 0.15, -0.08, -0.02);
        lower.rotation.z = -side * 0.35;
        pivot.add(upper, lower);
        return pivot;
      }
      fairyWingL = buildWing(-1);
      fairyWingR = buildWing(1);
      backAccContainer.add(fairyWingL, fairyWingR);
    } else if (accId === 'strawSunHat') {
      const strawMat = makeMat(0xf4cf6b, { roughness: 0.82 });
      const ribbonMat = makeMat(0xf43f5e, { roughness: 0.52 });
      const brimGeo = new THREE.RingGeometry(0.18, 0.38, 32, 2);
      const bPos = brimGeo.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        const bx = bPos.getX(i);
        const by = bPos.getY(i);
        const r = Math.hypot(bx, by);
        const ang = Math.atan2(by, bx);
        const wave = Math.sin(ang * 5) * 0.014 * ((r - 0.18) / 0.20);
        bPos.setZ(i, wave - (r - 0.18) * 0.08);
      }
      brimGeo.computeVertexNormals();
      const brim = new THREE.Mesh(brimGeo, strawMat);
      brim.rotation.x = -Math.PI / 2 - 0.16;
      brim.position.set(0, 0.34, -0.02);
      brim.material.side = THREE.DoubleSide;
      brim.castShadow = true;
      headAccContainer.add(brim);

      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.215, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        strawMat
      );
      crown.position.set(0, 0.335, -0.02);
      crown.rotation.x = -0.16;
      crown.scale.set(1.0, 0.78, 1.0);
      crown.castShadow = true;
      headAccContainer.add(crown);

      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.022, 10, 26), ribbonMat);
      ribbon.rotation.x = Math.PI / 2 - 0.16;
      ribbon.position.set(0, 0.355, -0.018);
      headAccContainer.add(ribbon);

      const bow = new THREE.Group();
      bow.position.set(0.19, 0.36, 0.07);
      bow.rotation.y = 0.75;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), ribbonMat);
      const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), ribbonMat);
      l1.scale.set(1.3, 0.7, 0.5);
      l1.position.set(-0.038, 0.01, 0);
      l1.rotation.z = 0.35;
      const l2 = l1.clone();
      l2.position.x = 0.038;
      l2.rotation.z = -0.35;
      bow.add(knot, l1, l2);
      headAccContainer.add(bow);
    } else if (accId === 'coolSunglasses') {
      const frameMat = makeMat(0x0f172a, { roughness: 0.25, metalness: 0.25 });
      const lensMat = createSafePBRMaterial(THREE, {
        color: 0x0284c7,
        roughness: 0.06,
        metalness: 0.35,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      });
      [-1, 1].forEach((side) => {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.009, 8, 20), frameMat);
        frame.position.set(side * 0.072, 0.214, 0.212);
        frame.scale.set(1.06, 0.84, 1.0);
        headAccContainer.add(frame);

        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.054, 18), lensMat);
        lens.position.set(side * 0.072, 0.214, 0.215);
        lens.scale.set(1.04, 0.82, 1.0);
        headAccContainer.add(lens);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.012, 0.20), frameMat);
        arm.position.set(side * 0.132, 0.220, 0.118);
        arm.rotation.y = side * -0.18;
        headAccContainer.add(arm);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.010, 0.012), frameMat);
      bridge.position.set(0, 0.220, 0.216);
      headAccContainer.add(bridge);
    } else if (accId === 'rainbowVisor') {
      const capMat = makeMat(0xec4899, { roughness: 0.56 });
      const brimMat = makeMat(0xfbbf24, { roughness: 0.48 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.228, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        capMat
      );
      dome.position.set(0, 0.30, -0.02);
      dome.rotation.x = -0.18;
      dome.castShadow = true;
      headAccContainer.add(dome);

      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.215, 0.018, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
        brimMat
      );
      visor.position.set(0, 0.325, 0.095);
      visor.rotation.x = 0.22;
      visor.castShadow = true;
      headAccContainer.add(visor);

      const starBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), brassMat);
      starBadge.position.set(0, 0.40, 0.175);
      starBadge.scale.set(1.0, 1.0, 0.45);
      headAccContainer.add(starBadge);
    }
  }

  function applyAppearance(avatarConfig = {}) {
    currentAppearance = { ...currentAppearance, ...avatarConfig };
    const { skinTone, hairStyle, hairColor, outfit, accessory } = currentAppearance;

    skinMat.color.setHex(getHex(skinTone, SKIN_TONES, 0xdba174));

    const outfitItem = findCatalogItem(outfit);
    const outfitHex = getHex(outfit, OUTFITS, 0x0d9488);
    const outfitStyle = outfitItem?.style || 'winter';
    const isWinter = outfitStyle === 'winter';

    coatMat.color.setHex(outfitHex);
    const accent = new THREE.Color(outfitHex).offsetHSL(0.03, 0.05, 0.12);
    coatAccentMat.color.copy(accent);

    if (outfit === 'academyStarlight' || outfit === 'crystalRoyal' || outfit === 'auroraCloak') {
      coatMat.emissive.setHex(outfitHex);
      coatMat.emissiveIntensity = 0.12;
      coatMat.roughness = 0.42;
    } else {
      coatMat.emissive.setHex(0x000000);
      coatMat.emissiveIntensity = 0;
      coatMat.roughness = 0.62;
    }

    // Update summer outfit materials & shimmer
    summerFabricMat.color.setHex(outfitHex);
    if (outfit === 'rainbowSundress') {
      summerFabricMat.emissive.setHex(outfitHex);
      summerFabricMat.emissiveIntensity = 0.14;
    } else {
      summerFabricMat.emissive.setHex(0x000000);
      summerFabricMat.emissiveIntensity = 0;
    }
    summerShortsMat.color.setHex(outfitItem?.shortsHex ?? 0x2563eb);
    summerTrimMat.color.setHex(outfitItem?.trimHex ?? 0xfef08a);
    sneakerMat.color.setHex(outfitItem?.sneakerHex ?? 0xf8fafc);
    sneakerTrimMat.color.setHex(outfitHex);

    // Toggle winter vs summer torso, leg & arm geometry cleanly
    winterTorsoGroup.visible = isWinter;
    summerTeeGroup.visible = outfitStyle === 'summerTee';
    summerDressGroup.visible = outfitStyle === 'summerDress';

    const limbs = [legL, legR, armL, armR];
    for (let i = 0; i < limbs.length; i++) {
      for (const m of limbs[i].winterParts) m.visible = isWinter;
      for (const m of limbs[i].summerParts) m.visible = !isWinter;
    }

    buildHair(hairStyle || 'braids', hairColor || 'midnight');
    buildAccessories(accessory || 'none');
  }

  function setAnimationState(name) {
    if (name && name !== animState) animState = name;
  }

  function createKidZzzTexture() {
    if (typeof document === 'undefined') return null;
    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, size, size);
    ctx.font = '900 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeText('💤', size / 2, size / 2 + 2);
    ctx.fillStyle = '#a855f7';
    ctx.fillText('💤', size / 2, size / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const zzzTex = createKidZzzTexture();
  const zzzSprites = [];
  for (let i = 0; i < 2; i++) {
    const zMat = new THREE.SpriteMaterial({
      map: zzzTex || undefined,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const zSp = new THREE.Sprite(zMat);
    zSp.visible = false;
    zSp.scale.set(0.32, 0.32, 1);
    group.add(zSp);
    zzzSprites.push(zSp);
  }

  function update(dt, elapsed, motion = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const {
      speedRatio = 0,
      turnBank = 0,
      isGrounded = true,
      velocityY = 0,
      landingDip = 0,
      isRiding = false,
    } = motion;
    const sRatio = Math.max(0, Math.min(1.35, speedRatio));

    // Periodic cute blinking
    blinkTimer -= safeDt;
    if (blinkTimer <= 0) {
      isBlinking = !isBlinking;
      blinkTimer = isBlinking ? 0.13 : 2.3 + Math.random() * 2.2;
    }
    const targetEyeY = animState === 'sleep' ? 0.10 : (isBlinking ? 0.12 : 1.0);
    eyeL.scale.y += (targetEyeY - eyeL.scale.y) * Math.min(1, safeDt * 22);
    eyeR.scale.y += (targetEyeY - eyeR.scale.y) * Math.min(1, safeDt * 22);

    // Floating Zzz sprites while sleeping at the campsite
    if (animState === 'sleep') {
      for (let i = 0; i < zzzSprites.length; i++) {
        const zSp = zzzSprites[i];
        const ph = (elapsed * 0.45 + i * 0.5) % 1;
        zSp.visible = true;
        zSp.position.set(
          0.18 + Math.sin(elapsed * 1.8 + i * 2.2) * 0.12,
          0.55 + ph * 0.72,
          -0.25 + i * 0.08
        );
        zSp.scale.setScalar(0.24 + ph * 0.18);
        zSp.material.opacity = Math.sin(ph * Math.PI) * 0.95;
      }
    } else {
      for (const zSp of zzzSprites) zSp.visible = false;
    }

    // Fairy wing flutter
    if (fairyWingL && fairyWingR) {
      const flapRate = 6.5 + sRatio * 9.5 + (isRiding ? 2.5 : 0);
      const flap = Math.sin(elapsed * flapRate) * (0.28 + Math.min(0.18, sRatio * 0.14));
      fairyWingL.rotation.y = 0.28 + flap;
      fairyWingR.rotation.y = -0.28 - flap;
    }
    if (capeMesh) {
      const billow = 0.14 + Math.min(0.55, sRatio * 0.42) + (isRiding ? 0.14 : 0);
      capeMesh.rotation.x = billow + Math.sin(elapsed * (3.8 + sRatio * 4.0)) * 0.06;
    }

    // Subtle speed-reactive hair sway & turn lean
    for (const h of currentHairGroups) {
      const amp = 0.032 + Math.min(0.10, sRatio * 0.085);
      const lag = 0.03 + Math.min(0.28, sRatio * 0.22);
      h.pivot.rotation.x = lag + Math.sin(elapsed * (3.4 + sRatio * 3.8) + h.phase) * amp;
      h.pivot.rotation.z = -turnBank * 0.45;
    }

    // Pose blending based on continuous speedRatio (zero hard walk/run phase jump!)
    let bodyY = 0;
    let bodyTiltX = 0;
    let bodyTwistY = 0;
    let bodyTiltZ = 0;
    let legLX = 0;
    let legRX = 0;
    let legLZ = 0;
    let legRZ = 0;
    let kneeLX = 0;
    let kneeRX = 0;
    let armLX = 0;
    let armRX = 0;
    let armLZ = -0.1;
    let armRZ = 0.1;
    let elbowLX = -0.12;
    let elbowRX = -0.12;
    let headY = 0.27;
    let headX = 0;
    let headZ = 0;

    if (animState === 'sleep') {
      bodyY = -0.34 + Math.sin(elapsed * 2.0) * 0.015;
      bodyTiltX = -1.32;
      legLX = 0.28;
      legRX = 0.20;
      kneeLX = 0.58;
      kneeRX = 0.48;
      armLX = -1.05;
      armRX = -0.92;
      elbowLX = -0.82;
      elbowRX = -0.92;
      headZ = 0.18;
    } else if (animState === 'celebrate') {
      const t = elapsed * 10;
      bodyY = Math.abs(Math.sin(t * 0.7)) * 0.22;
      armLX = -2.35 + Math.sin(t) * 0.25;
      armRX = -2.35 - Math.sin(t) * 0.25;
      armLZ = -0.35;
      armRZ = 0.35;
      elbowLX = -0.18;
      elbowRX = -0.18;
      legLX = Math.sin(t * 0.7) * 0.20;
      legRX = -Math.sin(t * 0.7) * 0.20;
      kneeLX = Math.max(0, Math.sin(t * 0.7)) * 0.28;
      kneeRX = Math.max(0, -Math.sin(t * 0.7)) * 0.28;
      headZ = Math.sin(t * 0.5) * 0.09;
    } else if (animState === 'ride' || isRiding) {
      gaitPhase += safeDt * (2.6 + sRatio * 8.6);
      bodyY = Math.sin(gaitPhase * 2) * (0.015 + Math.min(0.032, sRatio * 0.025)) + landingDip * 0.4;
      bodyTiltX = 0.06 + Math.min(0.18, sRatio * 0.13);
      bodyTiltZ = turnBank * 0.55;
      bodyTwistY = Math.sin(gaitPhase) * 0.04 * Math.min(1, sRatio);
      legLX = -0.45;
      legRX = -0.45;
      legLZ = -0.56;
      legRZ = 0.56;
      kneeLX = 0.62;
      kneeRX = 0.62;
      armLX = -0.52 - Math.min(0.14, sRatio * 0.10);
      armRX = -0.52 - Math.min(0.14, sRatio * 0.10);
      armLZ = -0.20;
      armRZ = 0.20;
      elbowLX = -0.42;
      elbowRX = -0.42;
      headX = -0.05 * Math.min(1, sRatio);
    } else if (animState === 'pet') {
      bodyY = Math.sin(elapsed * 3.5) * 0.015;
      bodyTiltX = 0.10;
      armRX = -1.02 + Math.sin(elapsed * 9) * 0.18;
      armRZ = 0.22 + Math.cos(elapsed * 9) * 0.12;
      elbowRX = -0.35 + Math.sin(elapsed * 9) * 0.14;
      armLX = -0.15;
      headX = 0.10;
      headZ = -0.10;
    } else if (!isGrounded) {
      // Graceful mid-air jump arc pose
      const rising = velocityY > 0;
      bodyY = landingDip * 0.5;
      bodyTiltX = THREE.MathUtils.clamp(-velocityY * 0.022, -0.12, 0.18);
      bodyTiltZ = turnBank * 0.7;
      legLX = rising ? -0.42 : 0.22;
      legRX = rising ? 0.28 : -0.26;
      kneeLX = rising ? 0.65 : 0.32;
      kneeRX = rising ? 0.28 : 0.45;
      armLX = rising ? -0.85 : -0.55;
      armRX = rising ? -0.65 : -0.75;
      armLZ = -0.34;
      armRZ = 0.34;
      elbowLX = -0.38;
      elbowRX = -0.38;
    } else if (animState === 'walk' || animState === 'run' || sRatio > 0.04) {
      // Continuous speed-driven walk -> jog -> sprint cycle
      const tNorm = Math.min(1, sRatio);
      gaitPhase += safeDt * (4.8 + sRatio * 8.4);
      const stride = 0.22 + tNorm * 0.52;
      const bounce = 0.022 + tNorm * 0.072;
      bodyY = Math.abs(Math.sin(gaitPhase)) * bounce + landingDip;
      bodyTiltX = 0.03 + sRatio * 0.13;
      bodyTiltZ = turnBank;
      bodyTwistY = Math.sin(gaitPhase) * (0.04 + tNorm * 0.07);
      legLX = Math.sin(gaitPhase) * stride;
      legRX = -Math.sin(gaitPhase) * stride;
      kneeLX = Math.max(0, -Math.cos(gaitPhase)) * (0.35 + tNorm * 0.52);
      kneeRX = Math.max(0, Math.cos(gaitPhase)) * (0.35 + tNorm * 0.52);
      armLX = -Math.sin(gaitPhase) * (0.20 + tNorm * 0.42);
      armRX = Math.sin(gaitPhase) * (0.20 + tNorm * 0.42);
      elbowLX = -0.18 - tNorm * 0.46 - Math.max(0, -Math.sin(gaitPhase)) * 0.16;
      elbowRX = -0.18 - tNorm * 0.46 - Math.max(0, Math.sin(gaitPhase)) * 0.16;
      headX = -0.05 * tNorm;
    } else {
      bodyY = Math.sin(elapsed * 2.4) * 0.010 + landingDip;
      armLZ = -0.12 - Math.sin(elapsed * 2.4) * 0.025;
      armRZ = 0.12 + Math.sin(elapsed * 2.4) * 0.025;
      headZ = Math.sin(elapsed * 1.1) * 0.035;
    }

    const lerp = 1 - Math.exp(-13 * safeDt);
    bodyRoot.position.y += (bodyY - bodyRoot.position.y) * lerp;
    torsoGroup.rotation.x += (bodyTiltX - torsoGroup.rotation.x) * lerp;
    torsoGroup.rotation.y += (bodyTwistY - torsoGroup.rotation.y) * lerp;
    torsoGroup.rotation.z += (bodyTiltZ - torsoGroup.rotation.z) * lerp;
    legL.hip.rotation.x += (legLX - legL.hip.rotation.x) * lerp;
    legR.hip.rotation.x += (legRX - legR.hip.rotation.x) * lerp;
    legL.hip.rotation.z += (legLZ - legL.hip.rotation.z) * lerp;
    legR.hip.rotation.z += (legRZ - legR.hip.rotation.z) * lerp;
    legL.knee.rotation.x += (kneeLX - legL.knee.rotation.x) * lerp;
    legR.knee.rotation.x += (kneeRX - legR.knee.rotation.x) * lerp;
    armL.shoulder.rotation.x += (armLX - armL.shoulder.rotation.x) * lerp;
    armR.shoulder.rotation.x += (armRX - armR.shoulder.rotation.x) * lerp;
    armL.shoulder.rotation.z += (armLZ - armL.shoulder.rotation.z) * lerp;
    armR.shoulder.rotation.z += (armRZ - armR.shoulder.rotation.z) * lerp;
    armL.elbow.rotation.x += (elbowLX - armL.elbow.rotation.x) * lerp;
    armR.elbow.rotation.x += (elbowRX - armR.elbow.rotation.x) * lerp;
    headPivot.position.y += (headY - headPivot.position.y) * lerp;
    headPivot.rotation.x += (headX - headPivot.rotation.x) * lerp;
    headPivot.rotation.z += (headZ - headPivot.rotation.z) * lerp;
  }

  function removeAndDisposeNode(node) {
    if (!node) return;
    if (node.parent) node.parent.remove(node);
    disposeGroup(node);
  }

  function hydrateFromGLB(gltf) {
    if (disposed || !gltf) return;
    avatarGLB = gltf;

    // 1. Head
    const glbHead = createBoundPart(gltf, 'Avatar_Head', resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
    if (glbHead) {
      [neck, head, earL, earR, upperLip, lowerLip, blushL, blushR, ...proceduralBrows].forEach(removeAndDisposeNode);
      headPivot.add(glbHead);
      // Ensure procedural eyes sit cleanly inside sculpted Blender sockets
      eyeL.position.set(-0.078, 0.215, 0.186);
      eyeR.position.set(0.078, 0.215, 0.186);
    }

    // 2. Torsos
    const torsoSwap = [
      [winterTorsoGroup, 'Avatar_Torso_Winter'],
      [summerTeeGroup, 'Avatar_Torso_SummerTee'],
      [summerDressGroup, 'Avatar_Torso_SummerDress'],
    ];
    for (const [targetGroup, partName] of torsoSwap) {
      const part = createBoundPart(gltf, partName, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      if (part) {
        clearContainer(targetGroup);
        targetGroup.add(part);
      }
    }

    // 3. Legs (preserve hip & knee pivots!)
    const legConfigs = [
      [legL, 'L'],
      [legR, 'R'],
    ];
    for (const [leg, sideLabel] of legConfigs) {
      const upW = createBoundPart(gltf, `Avatar_Leg${sideLabel}_Upper_Winter`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      const loW = createBoundPart(gltf, `Avatar_Leg${sideLabel}_Lower_Winter`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      const upS = createBoundPart(gltf, `Avatar_Leg${sideLabel}_Upper_Summer`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      const loS = createBoundPart(gltf, `Avatar_Leg${sideLabel}_Lower_Summer`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      if (upW && loW && upS && loS) {
        leg.winterParts.forEach(removeAndDisposeNode);
        leg.summerParts.forEach(removeAndDisposeNode);
        leg.hip.add(upW, upS);
        leg.knee.add(loW, loS);
        leg.winterParts = [upW, loW];
        leg.summerParts = [upS, loS];
      }
    }

    // 4. Arms (preserve shoulder & elbow pivots!)
    const armConfigs = [
      [armL, 'L'],
      [armR, 'R'],
    ];
    for (const [arm, sideLabel] of armConfigs) {
      const upW = createBoundPart(gltf, `Avatar_Arm${sideLabel}_Upper_Winter`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      const loW = createBoundPart(gltf, `Avatar_Arm${sideLabel}_Lower_Winter`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      const upS = createBoundPart(gltf, `Avatar_Arm${sideLabel}_Upper_Summer`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      const loS = createBoundPart(gltf, `Avatar_Arm${sideLabel}_Lower_Summer`, resolveAvatarMaterial, { castShadow: true, receiveShadow: true });
      if (upW && loW && upS && loS) {
        arm.winterParts.forEach(removeAndDisposeNode);
        arm.summerParts.forEach(removeAndDisposeNode);
        arm.shoulder.add(upW, upS);
        arm.elbow.add(loW, loS);
        arm.winterParts = [upW, loW];
        arm.summerParts = [upS, loS];
      }
    }

    // Re-apply active appearance so outfits, hair & accessories render with Blender assets
    applyAppearance(currentAppearance);
  }

  function dispose() {
    disposed = true;
    if (zzzTex) zzzTex.dispose();
    for (const zSp of zzzSprites) zSp.material.dispose();
    disposeGroup(group);
    Object.values(sharedMaterials).forEach((m) => m.dispose());
    hairBaseMat.dispose();
  }

  applyAppearance(currentAppearance);

  loadGLB('./models/rider_avatar.glb').then((gltf) => {
    if (disposed || !gltf) return;
    hydrateFromGLB(gltf);
  });

  return {
    group,
    applyAppearance,
    setAnimationState,
    update,
    dispose,
  };
}
