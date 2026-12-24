/* =====================================================================
   Unicorn Island 3D — Player, Mount, Camera & Interaction Controller
   Exports: createWorldController(opts)
   ===================================================================== */

import * as THREE from 'three';
import { BIOMES } from '../data/catalog.js';
import { getCoastRadius, getTrailRoute } from '../world/terrainAndSky.js';
import { playSound } from '../audio/sound.js';

const GRAVITY = 19.5;
const RIDE_SEAT_OFFSET_Y = 0.56;
const RIDE_SEAT_OFFSET_Z = 0.02;
const STUDIO_PLAYER_YAW = 0.22;
const DEFAULT_CAM_YAW = 0.0;
const DEFAULT_CAM_PITCH = 0.28;
const DEFAULT_CAM_DIST = 7.4;

function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function lerpAngle(a, b, t) {
  return a + angleDiff(a, b) * Math.min(1, t);
}

function getBiomeGateInfo(biomeId) {
  return BIOMES.find((b) => b.id === biomeId) || null;
}

/**
 * Smooth sliding 2D collision resolution against circle, oriented-box, and arcWall colliders.
 * Runs 4 quick relaxation passes so players & pets slide cleanly along walls/fountain/trees.
 */
export function resolveCollisions(x, z, actorRadius, colliders, prevX = x, prevZ = z) {
  if (!Array.isArray(colliders) || colliders.length === 0) return { x, z };
  let rx = x;
  let rz = z;
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.type === 'circle') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const minDist = c.r + actorRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist < 0.0001) {
            rx = c.x + minDist;
          } else {
            const push = (minDist - dist) / dist;
            rx += dx * push;
            rz += dz * push;
          }
        }
      } else if (c.type === 'box') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const cos = Math.cos(c.rotY || 0);
        const sin = Math.sin(c.rotY || 0);
        // Three.js Y-rotation inverse (world -> local):
        // forward: wx = cx + lx*cos + lz*sin, wz = cz - lx*sin + lz*cos
        let lx = dx * cos - dz * sin;
        let lz = dx * sin + dz * cos;
        const cx = Math.max(-c.hx, Math.min(c.hx, lx));
        const cz = Math.max(-c.hz, Math.min(c.hz, lz));

        if (lx === cx && lz === cz) {
          // Inside box: push out along nearest face
          const penX = c.hx - Math.abs(lx) + actorRadius;
          const penZ = c.hz - Math.abs(lz) + actorRadius;
          if (penX < penZ) {
            lx += lx >= 0 ? penX : -penX;
          } else {
            lz += lz >= 0 ? penZ : -penZ;
          }
          rx = c.x + lx * cos + lz * sin;
          rz = c.z - lx * sin + lz * cos;
        } else {
          const odx = lx - cx;
          const odz = lz - cz;
          const distSq = odx * odx + odz * odz;
          if (distSq < actorRadius * actorRadius) {
            const dist = Math.sqrt(distSq) || 0.0001;
            const push = (actorRadius - dist) / dist;
            lx += odx * push;
            lz += odz * push;
            rx = c.x + lx * cos + lz * sin;
            rz = c.z - lx * sin + lz * cos;
          }
        }
      } else if (c.type === 'arcWall') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const dist = Math.hypot(dx, dz);
        const halfT = (c.thickness || 0.28) * 0.5;
        const innerR = c.radius - halfT - actorRadius;
        const outerR = c.radius + halfT + actorRadius;
        if (dist > 0.0001 && dist > innerR && dist < outerR) {
          const cos = Math.cos(c.rotY || 0);
          const sin = Math.sin(c.rotY || 0);
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;
          const localAngle = Math.atan2(lx, lz);
          if (Math.abs(localAngle) >= (c.doorHalfAngle || 0)) {
            const prevDist = Math.hypot(prevX - c.x, prevZ - c.z);
            const targetR = prevDist < c.radius ? innerR : outerR;
            rx = c.x + (dx / dist) * targetR;
            rz = c.z + (dz / dist) * targetR;
          }
        }
      }
    }
  }
  return { x: rx, z: rz };
}

export function createWorldController(opts = {}) {
  const {
    camera,
    domElement,
    avatar,
    unicorn,
    world,
    stateApi,
    callbacks = {},
  } = opts;

  const getTerrainHeight = (x, z) => {
    if (world && typeof world.getTerrainHeight === 'function') {
      return world.getTerrainHeight(x, z);
    }
    return 0;
  };

  const getBondLevelNum = () => {
    if (stateApi && typeof stateApi.getBondLevel === 'function') {
      return stateApi.getBondLevel().level ?? 1;
    }
    return 1;
  };

  const isBiomeOpen = (biomeId) => {
    if (stateApi && typeof stateApi.isBiomeUnlocked === 'function') {
      return stateApi.isBiomeUnlocked(biomeId);
    }
    return biomeId === 'sanctuary' || biomeId === 'meadow';
  };

  const platformProviders = [];
  const extraColliderProviders = [];
  let activePlatformDx = 0;
  let activePlatformDz = 0;
  let activeOnPlatform = false;

  function sampleSupport(x, z, feetY) {
    let best = { topY: getTerrainHeight(x, z), dx: 0, dz: 0, onPlatform: false };
    for (let i = 0; i < platformProviders.length; i++) {
      const fn = platformProviders[i];
      if (typeof fn !== 'function') continue;
      const hit = fn(x, z, feetY);
      if (hit && Number.isFinite(hit.topY) && hit.topY <= feetY + 0.72 && hit.topY > best.topY) {
        best = {
          topY: hit.topY,
          dx: Number.isFinite(hit.dx) ? hit.dx : 0,
          dz: Number.isFinite(hit.dz) ? hit.dz : 0,
          onPlatform: true,
        };
      }
    }
    return best;
  }

  function getAllColliders() {
    if (extraColliderProviders.length === 0) return world?.biomes?.colliders || [];
    let merged = null;
    for (let i = 0; i < extraColliderProviders.length; i++) {
      const fn = extraColliderProviders[i];
      if (typeof fn !== 'function') continue;
      const list = fn();
      if (Array.isArray(list) && list.length > 0) {
        if (!merged) merged = [...(world?.biomes?.colliders || [])];
        for (let j = 0; j < list.length; j++) merged.push(list[j]);
      }
    }
    return merged || world?.biomes?.colliders || [];
  }

  function addPlatformProvider(fn) {
    if (typeof fn === 'function' && !platformProviders.includes(fn)) {
      platformProviders.push(fn);
    }
    return () => {
      const idx = platformProviders.indexOf(fn);
      if (idx !== -1) platformProviders.splice(idx, 1);
    };
  }

  function addExtraColliderProvider(fn) {
    if (typeof fn === 'function' && !extraColliderProviders.includes(fn)) {
      extraColliderProviders.push(fn);
    }
    return () => {
      const idx = extraColliderProviders.indexOf(fn);
      if (idx !== -1) extraColliderProviders.splice(idx, 1);
    };
  }

  // Player position & kinematics
  const playerPos = new THREE.Vector3(0, getTerrainHeight(0, 6.5), 6.5);
  let playerYaw = Math.PI; // Facing -Z away from 3rd-person camera toward cabin & island
  let velocityY = 0;
  let isGrounded = true;
  let isGliding = false;
  let isRiding = false;
  let mountState = 'none'; // 'none' | 'approaching' | 'hopping'
  let mountApproachTime = 0;
  let mountBestDist = Infinity;
  let mountStallTime = 0;
  let mountHopTime = 0;
  const MOUNT_HOP_DURATION = 0.36;
  const mountHopStartPos = new THREE.Vector3();
  const mountHopTargetPos = new THREE.Vector3();
  let mountHopStartYaw = 0;
  let mountCallbacks = null;
  let studioMode = false;
  let studioFocus = 'default';
  let studioYawOffset = 0;
  let cutsceneCamPos = null;
  let cutsceneLookAt = null;
  let cutsceneSnap = false;
  let inputEnabled = true;
  let movementLocked = false;
  let sleepingAtCamp = false;

  // Analog virtual thumbstick vector (x = right/left, y = forward/back in [-1, 1])
  let stickX = 0;
  let stickY = 0;
  let guideTarget = null; // { x, z, label }
  let guideActiveTimer = 0;
  let guidePersistent = false;
  let wasGuideShown = false;
  let cachedRoute = [];
  let routeRecomputeTimer = 0;
  let lastRouteKey = '';
  let lastNearby = null;

  // ── Magical Animated 3D Guide Fairy + Sparkle-Dust Trail ─────────────
  function createFairyGlowTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255, 255, 240, 0.96)');
    g.addColorStop(0.28, 'rgba(236, 72, 153, 0.78)');
    g.addColorStop(0.62, 'rgba(109, 40, 217, 0.36)');
    g.addColorStop(1.0, 'rgba(76, 29, 149, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSparkleStarTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    function traceStar(outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    traceStar(26, 8);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#6d28d9';
    ctx.stroke();

    traceStar(23, 7);
    ctx.fillStyle = '#fde047';
    ctx.fill();

    traceStar(13, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const guideFairyGroup = new THREE.Group();
  const fairyScaleWrap = new THREE.Group();
  fairyScaleWrap.scale.setScalar(1.58);
  guideFairyGroup.add(fairyScaleWrap);

  const fairyGlowTex = createFairyGlowTexture();
  const fairyGlowMat = new THREE.SpriteMaterial({
    map: fairyGlowTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const fairyGlowSprite = new THREE.Sprite(fairyGlowMat);
  fairyGlowSprite.scale.set(1.55, 1.55, 1);
  fairyGlowSprite.position.y = 0.08;
  fairyScaleWrap.add(fairyGlowSprite);

  const fairyDressGeo = new THREE.ConeGeometry(0.14, 0.34, 10);
  const fairyDressMat = new THREE.MeshStandardMaterial({
    color: 0xdb2777,
    emissive: 0xbe185d,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.12,
  });
  const fairyDress = new THREE.Mesh(fairyDressGeo, fairyDressMat);
  fairyDress.position.y = -0.04;
  fairyScaleWrap.add(fairyDress);

  const fairySashGeo = new THREE.TorusGeometry(0.085, 0.022, 6, 14);
  const fairyGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.72,
  });
  const fairySash = new THREE.Mesh(fairySashGeo, fairyGoldMat);
  fairySash.rotation.x = Math.PI / 2;
  fairySash.position.y = 0.05;
  fairyScaleWrap.add(fairySash);

  const fairyHeadGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const fairySkinMat = new THREE.MeshStandardMaterial({
    color: 0xfde6c8,
    roughness: 0.5,
  });
  const fairyHead = new THREE.Mesh(fairyHeadGeo, fairySkinMat);
  fairyHead.position.y = 0.21;
  fairyScaleWrap.add(fairyHead);

  const fairyHairGeo = new THREE.SphereGeometry(0.082, 10, 8);
  const fairyHairMat = new THREE.MeshStandardMaterial({
    color: 0x4c1d95,
    roughness: 0.42,
    metalness: 0.1,
  });
  const fairyBun = new THREE.Mesh(fairyHairGeo, fairyHairMat);
  fairyBun.position.set(0, 0.27, -0.06);
  fairyScaleWrap.add(fairyBun);

  const fairyStarGeo = new THREE.OctahedronGeometry(0.055, 0);
  const fairyHeadStar = new THREE.Mesh(fairyStarGeo, fairyGoldMat);
  fairyHeadStar.position.set(0, 0.30, 0.07);
  fairyHeadStar.scale.setScalar(0.65);
  fairyScaleWrap.add(fairyHeadStar);

  // Tiny star wand held out in front
  const wandShaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6);
  const wandShaft = new THREE.Mesh(wandShaftGeo, fairyGoldMat);
  wandShaft.rotation.x = Math.PI / 2 - 0.35;
  wandShaft.position.set(0.11, 0.08, 0.18);
  const wandStar = new THREE.Mesh(fairyStarGeo, fairyGoldMat);
  wandStar.position.set(0.11, 0.13, 0.31);
  fairyScaleWrap.add(wandShaft, wandStar);

  // 4 Fluttering translucent butterfly wings with dark-indigo rim outline
  const wingGeo = new THREE.SphereGeometry(0.19, 10, 8);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0xc084fc,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const wingOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x312e81,
    side: THREE.BackSide,
  });

  function makeFairyWing(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.04, 0.09, -0.08);
    const upper = new THREE.Mesh(wingGeo, wingMat);
    upper.scale.set(1.25, 0.72, 0.08);
    upper.position.set(side * 0.19, 0.10, -0.02);
    upper.rotation.z = side * 0.48;
    const upperRim = new THREE.Mesh(wingGeo, wingOutlineMat);
    upperRim.scale.set(1.36, 0.84, 0.12);
    upperRim.position.copy(upper.position);
    upperRim.rotation.copy(upper.rotation);

    const lower = new THREE.Mesh(wingGeo, wingMat);
    lower.scale.set(0.92, 0.56, 0.08);
    lower.position.set(side * 0.14, -0.09, -0.02);
    lower.rotation.z = -side * 0.38;
    const lowerRim = new THREE.Mesh(wingGeo, wingOutlineMat);
    lowerRim.scale.set(1.02, 0.66, 0.12);
    lowerRim.position.copy(lower.position);
    lowerRim.rotation.copy(lower.rotation);

    pivot.add(upper, upperRim, lower, lowerRim);
    return pivot;
  }

  const fairyWingL = makeFairyWing(-1);
  const fairyWingR = makeFairyWing(1);
  fairyScaleWrap.add(fairyWingL, fairyWingR);

  guideFairyGroup.visible = false;
  world?.scene?.add(guideFairyGroup);

  // Floating frosted-pill label sprite right above Pip the Guide Fairy
  function createFairyLabel() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.position.set(0, 0.90, 0);
    sprite.scale.set(2.55, 0.56, 1);

    let lastText = '';
    function setText(text) {
      if (!text || text === lastText) return;
      lastText = text;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const padX = 12;
      const padY = 12;
      const w = canvas.width - padX * 2;
      const h = canvas.height - padY * 2;
      const r = h / 2;

      // Deep violet -> berry magenta pill for high contrast over snow
      const grad = ctx.createLinearGradient(padX, padY, padX + w, padY + h);
      grad.addColorStop(0, 'rgba(76, 29, 149, 0.94)');
      grad.addColorStop(1, 'rgba(157, 23, 77, 0.94)');

      ctx.beginPath();
      ctx.moveTo(padX + r, padY);
      ctx.lineTo(padX + w - r, padY);
      ctx.arc(padX + w - r, padY + r, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(padX + r, padY + h);
      ctx.arc(padX + r, padY + r, r, Math.PI / 2, -Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fde047';
      ctx.stroke();

      ctx.font = 'bold 26px "Nunito", "Quicksand", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(15, 23, 42, 0.65)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#ffffff';

      let drawText = text;
      if (ctx.measureText(drawText).width > w - 34) {
        while (drawText.length > 8 && ctx.measureText(`${drawText}…`).width > w - 34) {
          drawText = drawText.slice(0, -1);
        }
        drawText = `${drawText.trim()}…`;
      }
      ctx.fillText(drawText, canvas.width / 2, canvas.height / 2 + 1);
      ctx.shadowColor = 'transparent';
      tex.needsUpdate = true;
    }

    return { sprite, tex, mat, setText };
  }

  const fairyLabel = createFairyLabel();
  guideFairyGroup.add(fairyLabel.sprite);

  // Continuous terrain-conforming glowing fairy-dust path ribbon with animated chevrons
  const RIBBON_SEGMENTS = 24;
  const RIBBON_VERTS = (RIBBON_SEGMENTS + 1) * 2;
  const ribbonPositions = new Float32Array(RIBBON_VERTS * 3);
  const ribbonUvs = new Float32Array(RIBBON_VERTS * 2);
  const ribbonIndices = [];
  for (let i = 0; i < RIBBON_SEGMENTS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    ribbonIndices.push(a, b, c, b, d, c);
  }
  const guideRibbonGeo = new THREE.BufferGeometry();
  guideRibbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
  guideRibbonGeo.setAttribute('uv', new THREE.BufferAttribute(ribbonUvs, 2));
  guideRibbonGeo.setIndex(ribbonIndices);

  const guideRibbonMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRibbonLen: { value: 10 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRibbonLen;
      varying vec2 vUv;
      void main() {
        float centerDist = abs(vUv.x - 0.5) * 2.0;
        float edgeMask = 1.0 - smoothstep(0.55, 1.0, centerDist);

        // Forward-pointing flowing chevrons (~1.5m spacing)
        float chevronCoord = fract((vUv.y + centerDist * 0.85) * 0.65 - uTime * 1.35);
        float chevron = smoothstep(0.0, 0.14, chevronCoord) * (1.0 - smoothstep(0.18, 0.42, chevronCoord));

        // Subtle fairy-dust sparkle glints
        float sparkA = sin(vUv.y * 5.0 - uTime * 6.0 + vUv.x * 11.0);
        float sparkB = sin(vUv.y * 9.0 - uTime * 4.2 - vUv.x * 15.0);
        float sparkle = smoothstep(0.84, 0.99, sparkA * sparkB);

        vec3 baseViolet = vec3(0.30, 0.10, 0.62);
        vec3 innerMagenta = vec3(0.95, 0.28, 0.65);
        vec3 goldChevron = vec3(1.0, 0.93, 0.52);

        vec3 col = mix(baseViolet, innerMagenta, (1.0 - centerDist) * 0.85);
        col = mix(col, goldChevron, chevron * 0.92 + sparkle * 0.75);

        float vNorm = clamp(vUv.y / max(uRibbonLen, 0.5), 0.0, 1.0);
        float endFade = smoothstep(0.0, 0.08, vNorm) * smoothstep(1.0, 0.88, vNorm);
        float alpha = edgeMask * endFade * (0.46 + chevron * 0.48 + sparkle * 0.28);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const guideRibbonMesh = new THREE.Mesh(guideRibbonGeo, guideRibbonMat);
  guideRibbonMesh.frustumCulled = false;
  guideRibbonMesh.renderOrder = 5;
  guideRibbonMesh.visible = false;
  world?.scene?.add(guideRibbonMesh);

  // Pulsing ground destination halo ring under the active BC target
  const guideBeaconGroup = new THREE.Group();
  const beaconOuterGeo = new THREE.RingGeometry(1.25, 1.75, 32);
  const beaconOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf472b6,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beaconOuterRing = new THREE.Mesh(beaconOuterGeo, beaconOuterMat);
  beaconOuterRing.rotation.x = -Math.PI / 2;
  beaconOuterRing.renderOrder = 5;

  const beaconInnerGeo = new THREE.RingGeometry(0.92, 1.12, 32);
  const beaconInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beaconInnerRing = new THREE.Mesh(beaconInnerGeo, beaconInnerMat);
  beaconInnerRing.rotation.x = -Math.PI / 2;
  beaconInnerRing.position.y = 0.02;
  beaconInnerRing.renderOrder = 5;

  guideBeaconGroup.add(beaconOuterRing, beaconInnerRing);
  guideBeaconGroup.renderOrder = 5;
  guideBeaconGroup.visible = false;
  world?.scene?.add(guideBeaconGroup);

  const fairyProjVec = new THREE.Vector3();
  const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  // 6 Shimmering fairy-dust sparkle stars rippling toward the BC objective
  const sparkleTex = createSparkleStarTexture();
  const fairyTrail = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.SpriteMaterial({
      map: sparkleTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 6;
    sprite.visible = false;
    world?.scene?.add(sprite);
    fairyTrail.push({ sprite, mat, dist: 1.6 + i * 1.4 });
  }

  avatar?.group.position.copy(playerPos);
  if (avatar?.group) avatar.group.rotation.y = playerYaw;

  let blockedCooldown = 0;

  // True Roblox 3rd-person over-the-back camera orbit parameters
  let camYaw = DEFAULT_CAM_YAW;
  let camPitch = DEFAULT_CAM_PITCH;
  let camDist = DEFAULT_CAM_DIST;
  let autoCamYaw = null;
  const camTarget = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();

  // Keyboard & multi-touch pointer input state
  const keys = new Set();
  const activePointers = new Map(); // pointerId -> { x, y, startX, startY, button, moved }
  let pinchStartDist = 0;
  let pinchStartCamDist = DEFAULT_CAM_DIST;
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let collectCheckCooldown = 0;
  let celebrationTimer = 0;
  let powerWaveQueue = [];
  let speedBoostMult = 1;
  let speedBoostTimer = 0;

  // Fluid inertia, banking, terrain pitch, coyote-time, jump buffer & smooth camera state
  let velX = 0;
  let velZ = 0;
  let recoilTimer = 0;
  let recoilVx = 0;
  let recoilVz = 0;
  let turnBank = 0;
  let slopePitch = 0;
  let landingDip = 0;
  let coyoteTimer = 0;
  let jumpBufferTimer = 0;
  let manualOrbitCooldown = 0;
  let visualY = null;

  function setPointerNDC(clientX, clientY) {
    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function findHitMetadata(hitObj) {
    let curr = hitObj;
    while (curr) {
      const ud = curr.userData || {};
      if (ud.entity === 'unicorn') return { kind: 'unicorn' };
      if (ud.type === 'shrine' || ud.kind === 'shrine') {
        return { kind: 'shrine', biomeId: ud.biomeId, subject: ud.subject };
      }
      if (ud.type === 'minigame' || ud.kind === 'minigame') {
        return { kind: 'minigame', gameId: ud.gameId };
      }
      if (ud.type === 'bondMission' || ud.kind === 'bondMission') {
        return { kind: 'bondMission', biomeId: ud.biomeId };
      }
      if (ud.type === 'gate' || ud.kind === 'gate') {
        return { kind: 'gate', biomeId: ud.biomeId };
      }
      if (ud.type === 'stableRest' || ud.kind === 'stableRest') {
        return { kind: 'stableRest', biomeId: ud.biomeId };
      }
      if (ud.type === 'campsiteRest' || ud.kind === 'campsiteRest') {
        return { kind: 'campsiteRest', biomeId: ud.biomeId };
      }
      if (ud.type === 'stableFeed' || ud.kind === 'stableFeed') {
        return { kind: 'stableFeed', biomeId: ud.biomeId };
      }
      if (ud.type === 'stableBrush' || ud.kind === 'stableBrush') {
        return { kind: 'stableBrush', biomeId: ud.biomeId };
      }
      if (ud.type === 'customizer' || ud.kind === 'customizer' || ud.type === 'cabin' || ud.kind === 'cabin' || ud.type === 'stable' || ud.kind === 'stable') {
        return { kind: 'customizer' };
      }
      if (ud.type === 'collectable' || ud.kind === 'collectable' || ud.type === 'crystal' || ud.kind === 'crystal') {
        return { kind: 'collectable', item: ud.item || ud };
      }
      curr = curr.parent;
    }
    return null;
  }

  function handleTapOrClick(clientX, clientY) {
    if (!inputEnabled || studioMode || !camera || !domElement) return;
    setPointerNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // 1. Check unicorn pet first
    if (unicorn?.group) {
      const uHits = raycaster.intersectObject(unicorn.group, true);
      if (uHits.length > 0) {
        callbacks.onPetUnicorn?.();
        return;
      }
    }

    // 2. Check world interactables (shrines, gates, cabin/stable, collectibles)
    const rawInteractables = world?.biomes?.interactableMeshes || world?.biomes?.interactables || [];
    const interactables = rawInteractables.filter((o) => o && o.isObject3D);
    if (interactables.length > 0) {
      const iHits = raycaster.intersectObjects(interactables, true);
      for (const hit of iHits) {
        const meta = findHitMetadata(hit.object);
        if (!meta) continue;
        if (meta.kind === 'shrine') {
          callbacks.onOpenShrine?.(meta.biomeId, meta.subject);
          return;
        }
        if (meta.kind === 'minigame') {
          callbacks.onStartMiniGame?.(meta.gameId);
          return;
        }
        if (meta.kind === 'bondMission') {
          callbacks.onStartBondMission?.();
          return;
        }
        if (meta.kind === 'gate') {
          if (meta.biomeId && !isBiomeOpen(meta.biomeId)) {
            callbacks.onBlockedGate?.(meta.biomeId);
            return;
          }
        }
        if (meta.kind === 'stableRest') {
          callbacks.onStableRest?.();
          return;
        }
        if (meta.kind === 'campsiteRest') {
          callbacks.onCampsiteRest?.();
          return;
        }
        if (meta.kind === 'stableFeed') {
          callbacks.onStableFeed?.();
          return;
        }
        if (meta.kind === 'stableBrush') {
          callbacks.onStableBrush?.();
          return;
        }
        if (meta.kind === 'customizer') {
          callbacks.onOpenCustomizer?.();
          return;
        }
        if (meta.kind === 'collectable') {
          callbacks.onCollectCrystal?.(meta.item);
          return;
        }
      }
    }
    // No click-to-move: tapping empty terrain intentionally does nothing (Roblox-style controls).
  }

  function clampToIsland(x, z) {
    const ang = Math.atan2(z, x);
    const maxR = getCoastRadius(ang) - 6.5;
    const dist = Math.hypot(x, z);
    if (dist <= maxR) return { x, z };
    const s = maxR / (dist || 1);
    return { x: x * s, z: z * s };
  }

  function deflectFromLockedGates(nextX, nextZ) {
    for (const biome of BIOMES) {
      if (biome.alwaysOpen || isBiomeOpen(biome.id)) continue;
      const dist = Math.hypot(nextX - biome.x, nextZ - biome.z);
      const gateRadius = 11.5;
      if (dist < gateRadius) {
        const nx = (nextX - biome.x) / (dist || 1);
        const nz = (nextZ - biome.z) / (dist || 1);
        const pushedX = biome.x + nx * gateRadius;
        const pushedZ = biome.z + nz * gateRadius;
        if (blockedCooldown <= 0) {
          callbacks.onBlockedGate?.(biome.id);
          blockedCooldown = 1.6;
        }
        return { x: pushedX, z: pushedZ, blocked: true };
      }
    }
    return { x: nextX, z: nextZ, blocked: false };
  }

  function checkAutoCollectCrystals() {
    const list = world?.biomes?.collectables || [];
    for (const item of list) {
      if (!item || item.collected || item.mesh?.visible === false) continue;
      const pos = item.position || item.mesh?.position;
      if (!pos) continue;
      const d = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      if (d < 1.85) {
        callbacks.onCollectCrystal?.(item);
      }
    }
  }

  // Event listeners
  function onKeyDown(e) {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    keys.add(e.code);
    if (!inputEnabled || studioMode) return;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerJump();
    } else if ((e.code === 'KeyR' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      callbacks.onToggleRideShortcut?.();
    } else if (e.code === 'KeyF' && !e.repeat && lastNearby) {
      e.preventDefault();
      callbacks.onActivateNearby?.(lastNearby);
    } else if (e.code === 'KeyG' && !e.repeat) {
      e.preventDefault();
      if (isGuideVisible()) {
        hideGuide();
      } else {
        summonGuide(10, { face: true });
      }
      callbacks.onGuideVisibilityChange?.(isGuideVisible());
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function getTwoPointerDist() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  function onPointerDown(e) {
    if (!inputEnabled) return;
    if (e.target?.closest?.('#touch-controls-root')) return;
    activePointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      button: e.button,
      moved: 0,
    });
    if (activePointers.size === 2) {
      pinchStartDist = getTwoPointerDist();
      pinchStartCamDist = camDist;
    }
  }

  function onPointerMove(e) {
    const entry = activePointers.get(e.pointerId);
    if (!entry) return;
    const dx = e.clientX - entry.x;
    const dy = e.clientY - entry.y;
    entry.x = e.clientX;
    entry.y = e.clientY;
    entry.moved += Math.hypot(dx, dy);

    if (!inputEnabled || studioMode) return;

    if (activePointers.size === 2) {
      const currDist = getTwoPointerDist();
      if (pinchStartDist > 12 && currDist > 12) {
        camDist = THREE.MathUtils.clamp(pinchStartCamDist * (pinchStartDist / currDist), 4.2, 15.5);
      }
      return;
    }

    // Single-finger drag anywhere on the canvas orbits the 3rd-person camera (Roblox-style)
    if (entry.button === 2 || entry.button === 1 || entry.moved > 4) {
      autoCamYaw = null;
      manualOrbitCooldown = 2.0;
      camYaw -= dx * 0.0072;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0052, 0.08, 1.05);
    }
  }

  function onPointerUp(e) {
    const entry = activePointers.get(e.pointerId);
    if (!entry) return;
    const wasSingle = activePointers.size === 1;
    const dist = Math.hypot(e.clientX - entry.startX, e.clientY - entry.startY);
    const wasPrimary = entry.button === 0 || entry.button === undefined;
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchStartDist = 0;

    if (e.type === 'pointerup' && wasSingle && wasPrimary && dist < 8) {
      handleTapOrClick(e.clientX, e.clientY);
    }
  }

  function onWheel(e) {
    if (!inputEnabled || studioMode) return;
    camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.006, 4.2, 15.5);
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  if (domElement) {
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: true });
    domElement.addEventListener('contextmenu', onContextMenu);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function startCampsiteSleep(spot) {
    if (!spot) return;
    const gy = getTerrainHeight(spot.x, spot.z);
    playerPos.set(spot.x, gy, spot.z);
    visualY = gy;
    playerYaw = spot.yaw ?? 0;
    velX = 0;
    velZ = 0;
    turnBank = 0;
    slopePitch = 0;
    velocityY = 0;
    isGrounded = true;
    sleepingAtCamp = true;
    avatar?.group.position.copy(playerPos);
    avatar?.group.rotation.set(0, playerYaw, 0);
    avatar?.setAnimationState('sleep');
  }

  function wakeFromCampsite(silent = false) {
    if (!sleepingAtCamp) return false;
    sleepingAtCamp = false;
    avatar?.setAnimationState('idle');
    if (!silent) callbacks.onWakeFromCampsite?.();
    return true;
  }

  function triggerJump() {
    if (!inputEnabled || studioMode || movementLocked) return;
    if (sleepingAtCamp) wakeFromCampsite(false);
    if (!isGrounded && coyoteTimer <= 0) {
      // At Bond Lv 3+, riding triggers graceful Wing Glide Jump!
      if (isRiding && getBondLevelNum() >= 3 && !isGliding) {
        isGliding = true;
        velocityY = Math.max(velocityY, 3.2);
        unicorn?.setState('celebrate');
        world?.spawnBurst?.(
          new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z),
          0xbae6fd,
          14
        );
      } else {
        // Buffer jump slightly so tapping just before touchdown feels snappy
        jumpBufferTimer = 0.12;
      }
      return;
    }
    isGrounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    isGliding = false;
    velocityY = isRiding ? 9.2 : 7.8;
    if (isRiding && getBondLevelNum() >= 3) {
      isGliding = true;
      world?.spawnBurst?.(
        new THREE.Vector3(playerPos.x, playerPos.y + 0.6, playerPos.z),
        0xfde047,
        10
      );
    }
  }

  function triggerMagicBurst() {
    celebrationTimer = 1.9;
    avatar?.setAnimationState('celebrate');
    unicorn?.setState('celebrate');
    const center = new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z);
    if (world?.spawnBurst) {
      world.spawnBurst(center, 0xf472b6, 18);
      world.spawnBurst(center, 0xfde047, 18);
      world.spawnBurst(center, 0x38bdf8, 16);
      if (unicorn?.getHornWorldPos) {
        const hp = unicorn.getHornWorldPos();
        world.spawnBurst(hp, 0xfde047, 12);
        world.spawnBurst(hp, 0xf472b6, 10);
      }
    }
  }

  function triggerPowerUpCelebration() {
    celebrationTimer = 3.0;
    avatar?.setAnimationState('celebrate');
    playSound('powerup');
    if (unicorn?.triggerPowerBurst) {
      unicorn.triggerPowerBurst({
        duration: 3.0,
        onBurstPeak() {
          const bPos = unicorn.getBodyWorldPos?.() || new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z);
          const hPos = unicorn.getHornWorldPos?.() || new THREE.Vector3(playerPos.x, playerPos.y + 2.0, playerPos.z);
          world?.spawnMagicPowerWave?.(bPos, hPos);
          powerWaveQueue.push({ delay: 0.38, color: 0xf472b6 }, { delay: 0.78, color: 0x38bdf8 });
        },
      });
    } else {
      triggerMagicBurst();
    }
  }

  function setGuideTarget(pos) {
    if (!pos || typeof pos.x !== 'number' || typeof pos.z !== 'number') {
      guideTarget = null;
      return;
    }
    guideTarget = { x: pos.x, z: pos.z, label: pos.label || 'BC Quest' };
  }

  function summonGuide(durationSec = 9.0, { face = false } = {}) {
    if (!guideTarget) return false;
    guideActiveTimer = Math.max(guideActiveTimer, Number(durationSec) || 9.0);
    world?.spawnBurst?.(new THREE.Vector3(playerPos.x, playerPos.y + 1.8, playerPos.z), 0xf472b6, 8);
    if (face) faceGuideTarget();
    return true;
  }

  function hideGuide() {
    if (guideFairyGroup.visible) {
      world?.spawnBurst?.(guideFairyGroup.position.clone(), 0xc084fc, 8);
    }
    guideActiveTimer = 0;
    guidePersistent = false;
  }

  function setGuidePersistent(flag) {
    guidePersistent = Boolean(flag);
  }

  function isGuideVisible() {
    return Boolean(guideTarget && (guidePersistent || guideActiveTimer > 0));
  }

  function faceGuideTarget() {
    if (!guideTarget) return false;
    const gx = guideTarget.x - playerPos.x;
    const gz = guideTarget.z - playerPos.z;
    const gd = Math.hypot(gx, gz);
    if (gd < 0.1) return false;
    autoCamYaw = Math.atan2(-gx / gd, -gz / gd);
    return true;
  }

  function facePoint(x, z, instant = false) {
    const gx = x - playerPos.x;
    const gz = z - playerPos.z;
    const gd = Math.hypot(gx, gz);
    if (gd < 0.05) return false;
    const targetPlayerYaw = Math.atan2(gx, gz);
    const targetCamYaw = Math.atan2(-gx / gd, -gz / gd);
    playerYaw = targetPlayerYaw;
    if (avatar?.group) avatar.group.rotation.y = targetPlayerYaw;
    if (isRiding && unicorn?.group) unicorn.group.rotation.y = targetPlayerYaw;
    if (instant) {
      camYaw = targetCamYaw;
      autoCamYaw = null;
    } else {
      autoCamYaw = targetCamYaw;
    }
    return true;
  }

  function setSpeedBoost(mult = 1.45, durationSec = 2.2) {
    speedBoostMult = Math.max(speedBoostMult, Number(mult) || 1.45);
    speedBoostTimer = Math.max(speedBoostTimer, Number(durationSec) || 2.2);
    const center = new THREE.Vector3(playerPos.x, playerPos.y + 0.9, playerPos.z);
    if (world?.spawnBurst) {
      world.spawnBurst(center, 0xfde047, 10);
      world.spawnBurst(center, 0x38bdf8, 10);
    }
  }

  function applyImpulse(vx, vz) {
    if (movementLocked || studioMode || sleepingAtCamp) return false;
    const rawX = Number(vx);
    const rawZ = Number(vz);
    if (!Number.isFinite(rawX) || !Number.isFinite(rawZ)) return false;
    const mag = Math.hypot(rawX, rawZ);
    if (mag < 0.01) return false;
    const maxMag = 6.0;
    const scale = mag > maxMag ? maxMag / mag : 1;
    recoilVx = rawX * scale;
    recoilVz = rawZ * scale;
    recoilTimer = 0.28;
    velX = recoilVx;
    velZ = recoilVz;
    return true;
  }

  function triggerSuperJump(velY = 12.2) {
    isGrounded = false;
    velocityY = Math.max(velocityY, Number(velY) || 12.2);
    isGliding = getBondLevelNum() >= 3;
    const center = new THREE.Vector3(playerPos.x, playerPos.y + 0.6, playerPos.z);
    if (world?.spawnBurst) {
      world.spawnBurst(center, 0xf472b6, 12);
      world.spawnBurst(center, 0xfde047, 10);
    }
  }

  function findNearbyInteractable() {
    const list = world?.biomes?.interactables || [];
    const stC = world?.biomes?.stableInfo?.center;
    const stR = world?.biomes?.stableInfo?.radius || 5.2;
    const playerInsideStable = Boolean(
      stC && Math.hypot(playerPos.x - stC.x, playerPos.z - stC.z) < stR + 0.15
    );
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it?.position) continue;
      if ((it.kind === 'stableFeed' || it.kind === 'stableBrush') && !playerInsideStable) continue;
      const d = Math.hypot(playerPos.x - it.position.x, playerPos.z - it.position.z);
      const reach = it.radius ? it.radius + 1.3 : 4.6;
      if (d <= reach && d < bestDist) {
        best = it;
        bestDist = d;
      }
    }
    return best;
  }

  function setStickVector(x, y) {
    const mag = Math.hypot(x, y);
    if (mag < 0.08) {
      stickX = 0;
      stickY = 0;
      return;
    }
    const clamped = Math.min(1, mag);
    stickX = (x / mag) * clamped;
    stickY = (y / mag) * clamped;
  }

  function setStudioFocus(focusKey = 'default') {
    studioFocus = focusKey || 'default';
    studioYawOffset = 0;
  }

  function rotateStudioSubject(deltaRad = Math.PI / 2) {
    studioYawOffset += deltaRad;
  }

  function setCutsceneCamera(posVec, lookVec, snap = false) {
    if (!posVec || !lookVec) return;
    if (!cutsceneCamPos) cutsceneCamPos = new THREE.Vector3();
    if (!cutsceneLookAt) cutsceneLookAt = new THREE.Vector3();
    cutsceneCamPos.set(posVec.x, posVec.y, posVec.z);
    cutsceneLookAt.set(lookVec.x, lookVec.y, lookVec.z);
    cutsceneSnap = Boolean(snap);
    autoCamYaw = null;
    stickX = 0;
    stickY = 0;
    velX = 0;
    velZ = 0;
    turnBank = 0;
    slopePitch = 0;
    landingDip = 0;
    keys.clear();
  }

  function clearCutsceneCamera() {
    cutsceneCamPos = null;
    cutsceneLookAt = null;
    cutsceneSnap = false;
  }

  function setStudioCamera(enabled) {
    const wasStudio = studioMode;
    studioMode = Boolean(enabled);
    if (studioMode) {
      autoCamYaw = null;
      stickX = 0;
      stickY = 0;
      velX = 0;
      velZ = 0;
      turnBank = 0;
      slopePitch = 0;
      landingDip = 0;
      // Face the player warmly toward the +Z portrait camera immediately on entering studio mode
      studioYawOffset = 0;
      playerYaw = STUDIO_PLAYER_YAW;
      if (avatar?.group) avatar.group.rotation.y = playerYaw;
    } else if (wasStudio) {
      studioFocus = 'default';
      studioYawOffset = 0;
      // Snap cleanly into classic Roblox 3rd-person over-the-back view facing the cabin & island
      playerYaw = Math.PI;
      camYaw = DEFAULT_CAM_YAW;
      camPitch = DEFAULT_CAM_PITCH;
      camDist = DEFAULT_CAM_DIST;
      if (avatar?.group && !isRiding) avatar.group.rotation.y = playerYaw;
    }
  }

  function startMountHop() {
    mountState = 'hopping';
    mountHopTime = 0;
    mountHopStartPos.copy(avatar?.group ? avatar.group.position : playerPos);
    mountHopStartYaw = playerYaw;
    velX = 0;
    velZ = 0;
    turnBank = 0;
    unicorn?.setState?.('mountWait');
    mountCallbacks?.onHopStart?.();
  }

  function cancelMount(reason = 'cancelled') {
    if (mountState === 'none') return false;
    mountState = 'none';
    mountApproachTime = 0;
    mountStallTime = 0;
    mountBestDist = Infinity;
    if (!isRiding && !unicorn?.isParkedInStall?.()) {
      unicorn?.setState?.('follow');
    }
    const cb = mountCallbacks;
    mountCallbacks = null;
    cb?.onCancel?.(reason);
    return true;
  }

  function requestMount(cbs = {}) {
    if (isRiding) return 'already_riding';
    if (mountState !== 'none') {
      cancelMount('user_cancel');
      return 'cancelled';
    }
    if (!unicorn?.group) {
      setRiding(true);
      cbs?.onComplete?.();
      return 'mounted';
    }
    mountCallbacks = cbs;
    const dist = Math.hypot(
      unicorn.group.position.x - playerPos.x,
      unicorn.group.position.z - playerPos.z
    );
    if (dist > 1.45) {
      mountState = 'approaching';
      mountApproachTime = 0;
      mountBestDist = dist;
      mountStallTime = 0;
      unicorn.setState('approachMount');
      return 'approaching';
    }
    startMountHop();
    return 'hopping';
  }

  function setRiding(flag) {
    if (mountState !== 'none') {
      cancelMount('dismount');
    }
    isRiding = Boolean(flag);
    if (!isRiding) {
      isGliding = false;
      // Keep unicorn right where she stopped (no teleport!), step rider cleanly beside her
      const ux = unicorn?.group ? unicorn.group.position.x : playerPos.x;
      const uz = unicorn?.group ? unicorn.group.position.z : playerPos.z;
      const sideX = ux - Math.cos(playerYaw) * 1.25;
      const sideZ = uz + Math.sin(playerYaw) * 1.25;
      const safeP = resolveCollisions(sideX, sideZ, 0.45, world?.biomes?.colliders, ux, uz);
      const groundY = getTerrainHeight(safeP.x, safeP.z);
      playerPos.set(safeP.x, groundY, safeP.z);
      visualY = groundY;
      velocityY = 0;
      isGrounded = true;
      avatar?.group.position.copy(playerPos);
      unicorn?.setState('follow');
    } else {
      if (unicorn?.group) {
        unicorn.group.position.copy(playerPos);
        unicorn.group.rotation.y = playerYaw;
      }
      avatar?.setAnimationState('ride');
      world?.spawnBurst?.(new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z), 0xf472b6, 12);
    }
  }

  function teleportTo(x, z, yOverride = null) {
    const clamped = clampToIsland(x, z);
    const safe = resolveCollisions(clamped.x, clamped.z, isRiding ? 0.68 : 0.45, world?.biomes?.colliders);
    const hasYOverride = typeof yOverride === 'number' && Number.isFinite(yOverride);
    const groundY = hasYOverride ? yOverride : getTerrainHeight(safe.x, safe.z);
    playerPos.set(safe.x, groundY, safe.z);
    visualY = groundY;
    activePlatformDx = 0;
    activePlatformDz = 0;
    activeOnPlatform = hasYOverride;
    velX = 0;
    velZ = 0;
    turnBank = 0;
    slopePitch = 0;
    landingDip = 0;
    velocityY = 0;
    isGrounded = true;
    isGliding = false;
    avatar?.group.position.copy(playerPos);
    if (unicorn?.group && !unicorn.isParkedInStall?.()) {
      const safeU = resolveCollisions(safe.x + 1.55, safe.z - 0.5, 0.58, world?.biomes?.colliders, safe.x, safe.z);
      const uY = hasYOverride ? yOverride : getTerrainHeight(safeU.x, safeU.z);
      unicorn.group.position.set(safeU.x, uY, safeU.z);
    }
    world?.spawnBurst?.(new THREE.Vector3(safe.x, groundY + 1.0, safe.z), 0xa855f7, 18);
  }

  function getPlayerPos() {
    return playerPos.clone();
  }

  function setInputEnabled(enabled) {
    inputEnabled = Boolean(enabled);
    if (!inputEnabled) {
      keys.clear();
      stickX = 0;
      stickY = 0;
      velX = 0;
      velZ = 0;
      turnBank = 0;
      activePointers.clear();
    }
  }

  function setMovementLocked(locked) {
    movementLocked = Boolean(locked);
    if (movementLocked) {
      velX = 0;
      velZ = 0;
      turnBank = 0;
      jumpBufferTimer = 0;
    }
  }

  function update(dt, elapsed) {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    if (blockedCooldown > 0) blockedCooldown -= clampedDt;
    if (celebrationTimer > 0) celebrationTimer -= clampedDt;
    for (let i = powerWaveQueue.length - 1; i >= 0; i--) {
      powerWaveQueue[i].delay -= clampedDt;
      if (powerWaveQueue[i].delay <= 0) {
        const wave = powerWaveQueue[i];
        powerWaveQueue.splice(i, 1);
        const hPos = unicorn?.getHornWorldPos?.() || new THREE.Vector3(playerPos.x, playerPos.y + 2.0, playerPos.z);
        const bPos = unicorn?.getBodyWorldPos?.() || new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z);
        world?.spawnBurst?.(hPos, wave.color, 16);
        world?.spawnBurst?.(bPos, 0xfde047, 12);
      }
    }
    if (speedBoostTimer > 0) {
      speedBoostTimer -= clampedDt;
      if (speedBoostTimer <= 0) {
        speedBoostTimer = 0;
        speedBoostMult = 1;
      }
    }

    let moveX = 0;
    let moveZ = 0;
    let isMoving = false;
    let moveMag = 0;

    if (inputEnabled && !studioMode && !movementLocked) {
      // Combine Roblox analog thumbstick & WASD/Arrow keys relative to camera yaw
      const forwardX = -Math.sin(camYaw);
      const forwardZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);

      let inputF = stickY;
      let inputR = stickX;
      if (keys.has('KeyW') || keys.has('ArrowUp')) inputF += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputF -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputR += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputR -= 1;

      const rawMag = Math.hypot(inputR, inputF);
      if (rawMag > 0.08) {
        if (sleepingAtCamp) wakeFromCampsite(false);
        moveMag = Math.min(1, rawMag);
        inputF /= rawMag;
        inputR /= rawMag;
        moveX = forwardX * inputF + rightX * inputR;
        moveZ = forwardZ * inputF + rightZ * inputR;
        isMoving = true;
      }
    }

    const baseSpeed = isRiding ? (getBondLevelNum() >= 2 ? 12.8 : 10.8) : 6.0;
    const isRunning = isMoving && (isRiding || keys.has('ShiftLeft') || keys.has('ShiftRight') || moveMag >= 0.65);
    const energy = stateApi?.getState?.()?.care?.energy ?? 100;
    const tiredMult = isRiding && energy < 20 ? 0.78 : 1.0;
    const speed = (isRunning && !isRiding ? 7.6 : baseSpeed) * speedBoostMult * tiredMult;

    if (manualOrbitCooldown > 0) manualOrbitCooldown = Math.max(0, manualOrbitCooldown - clampedDt);
    if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - clampedDt);

    // Fluid momentum / inertia velocity blending
    const targetVelX = isMoving ? moveX * speed * moveMag : 0;
    const targetVelZ = isMoving ? moveZ * speed * moveMag : 0;
    const curSpdBefore = Math.hypot(velX, velZ);
    const dotHeading = curSpdBefore > 0.2 && isMoving
      ? (velX * moveX + velZ * moveZ) / curSpdBefore
      : 1;
    let velRate;
    if (!isGrounded) {
      velRate = isRiding ? 3.2 : 4.8;
    } else if (!isMoving) {
      velRate = isRiding ? 6.2 : 12.0;
    } else if (dotHeading < -0.15) {
      velRate = isRiding ? 8.8 : 15.0; // crisp pivot when reversing direction
    } else {
      velRate = isRiding ? 7.0 : 11.5;
    }
    const velAlpha = 1 - Math.exp(-velRate * clampedDt);
    velX += (targetVelX - velX) * velAlpha;
    velZ += (targetVelZ - velZ) * velAlpha;
    if (recoilTimer > 0) {
      recoilTimer = Math.max(0, recoilTimer - clampedDt);
      const decay = Math.exp(-3.4 * clampedDt);
      recoilVx *= decay;
      recoilVz *= decay;
      velX = recoilVx;
      velZ = recoilVz;
    } else if (!isMoving && Math.hypot(velX, velZ) < 0.035) {
      velX = 0;
      velZ = 0;
    }

    if (sleepingAtCamp) {
      avatar?.setAnimationState('sleep');
    }
    if (movementLocked || sleepingAtCamp || mountState === 'hopping') {
      velX = 0;
      velZ = 0;
      turnBank = 0;
    }
    if (mountState !== 'none' && (studioMode || Boolean(cutsceneCamPos) || sleepingAtCamp)) {
      cancelMount('interrupted');
    }
    if (mountState === 'approaching' && unicorn?.group) {
      const mDist = Math.hypot(
        unicorn.group.position.x - playerPos.x,
        unicorn.group.position.z - playerPos.z
      );
      if (mDist <= 1.45) {
        startMountHop();
      } else {
        if (mDist < mountBestDist - 0.12) {
          mountBestDist = mDist;
          mountStallTime = 0;
        } else {
          mountStallTime += clampedDt;
        }
        mountApproachTime += clampedDt;
        if (mountStallTime > 2.4 || mountApproachTime > 6.5) {
          cancelMount('blocked');
        }
      }
    }
    const prevX = playerPos.x;
    const prevZ = playerPos.z;
    const prevY = getTerrainHeight(prevX, prevZ);
    const prevYaw = playerYaw;
    const stepSpeed = Math.hypot(velX, velZ);

    if (stepSpeed > 0.035) {
      const actorR = isRiding ? 0.68 : 0.45;
      const totalDx = velX * clampedDt;
      const totalDz = velZ * clampedDt;
      const totalStep = Math.hypot(totalDx, totalDz);
      const maxStep = 0.22;
      const subSteps = Math.max(1, Math.min(8, Math.ceil(totalStep / maxStep)));
      const activeColliders = getAllColliders();
      const subDx = totalDx / subSteps;
      const subDz = totalDz / subSteps;
      let curX = prevX;
      let curZ = prevZ;
      if (isGrounded && activeOnPlatform && (activePlatformDx || activePlatformDz)) {
        curX += activePlatformDx;
        curZ += activePlatformDz;
      }
      for (let s = 0; s < subSteps; s++) {
        const stepPrevX = curX;
        const stepPrevZ = curZ;
        const clamped = clampToIsland(stepPrevX + subDx, stepPrevZ + subDz);
        const checked = deflectFromLockedGates(clamped.x, clamped.z);
        const resolved = resolveCollisions(
          checked.x,
          checked.z,
          actorR,
          activeColliders,
          stepPrevX,
          stepPrevZ
        );
        curX = resolved.x;
        curZ = resolved.z;
      }

      // Gentle slope/cliff & coastline water-edge deflection so players follow carved trails & passes
      // (skip terrain steep/wet check when supported by an elevated sky-bridge, tower, or stage!)
      const isSteepOrWet = (cx, cz) => {
        if (activeOnPlatform) return false;
        const cy = getTerrainHeight(cx, cz);
        if (cy < 0.25) return true;
        const stepDist = Math.hypot(cx - prevX, cz - prevZ);
        if (stepDist > 0.02 && cy > prevY + 0.16 && (cy - prevY) / stepDist > 0.78) {
          return true;
        }
        return false;
      };

      if (!isSteepOrWet(curX, curZ)) {
        playerPos.x = curX;
        playerPos.z = curZ;
      } else if (!isSteepOrWet(curX, prevZ)) {
        const slideX = resolveCollisions(curX, prevZ, actorR, activeColliders, prevX, prevZ);
        playerPos.x = slideX.x;
        playerPos.z = slideX.z;
        velZ *= 0.25;
      } else if (!isSteepOrWet(prevX, curZ)) {
        const slideZ = resolveCollisions(prevX, curZ, actorR, activeColliders, prevX, prevZ);
        playerPos.x = slideZ.x;
        playerPos.z = slideZ.z;
        velX *= 0.25;
      } else {
        velX *= 0.25;
        velZ *= 0.25;
      }
    }

    const currentSpeed = Math.hypot(velX, velZ);
    const speedRatio = Math.min(1.35, currentSpeed / Math.max(0.1, baseSpeed));

    if (isMoving || currentSpeed > 0.22) {
      const steerX = isMoving ? moveX : velX;
      const steerZ = isMoving ? moveZ : velZ;
      const targetYaw = Math.atan2(steerX, steerZ);
      const yawRate = isRiding ? (6.2 + 3.2 * (1 - Math.min(1, speedRatio))) : 12.5;
      playerYaw = lerpAngle(playerYaw, targetYaw, 1 - Math.exp(-yawRate * clampedDt));
    } else if (studioMode && studioFocus === 'default') {
      // Rotate playerYaw directly toward +Z 3/4 portrait (plus any manual Turn offset)
      playerYaw = lerpAngle(playerYaw, STUDIO_PLAYER_YAW + studioYawOffset, 1 - Math.exp(-8 * clampedDt));
    }

    // Subtle organic banking / lean into turns & terrain slope pitch
    const inCutsceneEarly = Boolean(cutsceneCamPos && cutsceneLookAt);
    if (studioMode || inCutsceneEarly) {
      turnBank *= Math.exp(-10 * clampedDt);
      slopePitch *= Math.exp(-10 * clampedDt);
    } else {
      const yawVel = angleDiff(prevYaw, playerYaw) / clampedDt;
      const targetBank = THREE.MathUtils.clamp(
        -yawVel * (isRiding ? 0.055 : 0.025) * Math.min(1, speedRatio * 1.4),
        isRiding ? -0.22 : -0.11,
        isRiding ? 0.22 : 0.11
      );
      turnBank += (targetBank - turnBank) * (1 - Math.exp(-10 * clampedDt));

      const fX = Math.sin(playerYaw) * 0.75;
      const fZ = Math.cos(playerYaw) * 0.75;
      const hFront = getTerrainHeight(playerPos.x + fX, playerPos.z + fZ);
      const hBack = getTerrainHeight(playerPos.x - fX, playerPos.z - fZ);
      const targetSlopePitch = isGrounded
        ? THREE.MathUtils.clamp(Math.atan2(hBack - hFront, 1.5), -0.32, 0.32)
        : THREE.MathUtils.clamp(-velocityY * 0.03, -0.26, 0.22);
      slopePitch += (targetSlopePitch - slopePitch) * (1 - Math.exp(-8.5 * clampedDt));
    }

    const movedDelta = Math.hypot(playerPos.x - prevX, playerPos.z - prevZ);
    const effectiveMoving = currentSpeed > 0.12;

    // Vertical physics + elevated platform support + coyote time + jump buffer + landing cushion + Bond Lv 3+ Wing Glide
    const support = sampleSupport(playerPos.x, playerPos.z, playerPos.y);
    const groundY = support.topY;
    activePlatformDx = support.onPlatform ? support.dx : 0;
    activePlatformDz = support.onPlatform ? support.dz : 0;
    activeOnPlatform = support.onPlatform;
    if (isGrounded && playerPos.y > groundY + 0.45) {
      isGrounded = false;
      coyoteTimer = 0.14;
    }
    const wasGrounded = isGrounded;
    if (!isGrounded) {
      if (coyoteTimer > 0) coyoteTimer = Math.max(0, coyoteTimer - clampedDt);
      const grav = isGliding && velocityY < 0 ? GRAVITY * 0.28 : GRAVITY;
      velocityY -= grav * clampedDt;
      playerPos.y += velocityY * clampedDt;
      if (playerPos.y <= groundY) {
        const impactVelY = velocityY;
        playerPos.y = groundY;
        velocityY = 0;
        isGrounded = true;
        isGliding = false;
        landingDip = -THREE.MathUtils.clamp(Math.abs(impactVelY) * 0.016, 0.06, 0.20);
        if (jumpBufferTimer > 0) {
          jumpBufferTimer = 0;
          triggerJump();
        }
      }
      visualY = playerPos.y;
    } else {
      coyoteTimer = 0.11;
      playerPos.y = groundY;
      if (visualY === null || !wasGrounded) visualY = groundY;
      else visualY += (groundY - visualY) * (1 - Math.exp(-22 * clampedDt));
    }
    landingDip *= Math.exp(-14 * clampedDt);
    if (Math.abs(landingDip) < 0.002) landingDip = 0;

    // Sync avatar & unicorn positions
    const renderY = visualY !== null ? visualY : playerPos.y;
    if (mountState === 'hopping' && unicorn?.group) {
      mountHopTime += clampedDt;
      const t = Math.min(1, mountHopTime / MOUNT_HOP_DURATION);
      const smooth = t * t * (3 - 2 * t);
      if (unicorn.getSaddleWorldPos) {
        unicorn.getSaddleWorldPos(mountHopTargetPos);
      } else {
        mountHopTargetPos.set(
          unicorn.group.position.x,
          unicorn.group.position.y + RIDE_SEAT_OFFSET_Y,
          unicorn.group.position.z
        );
      }
      const ax = mountHopStartPos.x + (mountHopTargetPos.x - mountHopStartPos.x) * smooth;
      const az = mountHopStartPos.z + (mountHopTargetPos.z - mountHopStartPos.z) * smooth;
      const ay = mountHopStartPos.y + (mountHopTargetPos.y - mountHopStartPos.y) * smooth + Math.sin(t * Math.PI) * 0.62;
      if (avatar?.group) {
        avatar.group.position.set(ax, ay, az);
        avatar.group.rotation.y = lerpAngle(mountHopStartYaw, unicorn.group.rotation.y, smooth);
        avatar.group.rotation.x = 0;
        avatar.group.rotation.z = 0;
      }
      if (t >= 1) {
        const ux = unicorn.group.position.x;
        const uz = unicorn.group.position.z;
        const gy = getTerrainHeight(ux, uz);
        playerPos.set(ux, gy, uz);
        visualY = gy;
        playerYaw = unicorn.group.rotation.y;
        mountState = 'none';
        isRiding = true;
        isGrounded = true;
        velocityY = 0;
        avatar?.setAnimationState('ride');
        unicorn.setState('follow');
        world?.spawnBurst?.(new THREE.Vector3(ux, gy + 1.0, uz), 0xf472b6, 12);
        const cb = mountCallbacks;
        mountCallbacks = null;
        cb?.onComplete?.();
      }
    } else if (isRiding && unicorn?.group) {
      unicorn.group.position.set(playerPos.x, renderY, playerPos.z);
      unicorn.group.rotation.y = playerYaw;

      if (avatar?.group) {
        const seatOffsetX = Math.sin(playerYaw) * RIDE_SEAT_OFFSET_Z;
        const seatOffsetZ = Math.cos(playerYaw) * RIDE_SEAT_OFFSET_Z;
        const gallopBounce = effectiveMoving ? Math.abs(Math.sin(elapsed * 11.5)) * 0.04 * Math.min(1, speedRatio) : 0;
        avatar.group.position.set(
          playerPos.x + seatOffsetX,
          renderY + RIDE_SEAT_OFFSET_Y + gallopBounce,
          playerPos.z + seatOffsetZ
        );
        avatar.group.rotation.y = playerYaw;
      }
    } else {
      if (avatar?.group) {
        avatar.group.position.set(playerPos.x, renderY, playerPos.z);
        avatar.group.rotation.y = playerYaw;
        avatar.group.rotation.x = 0;
        avatar.group.rotation.z = 0;
      }
    }

    // Animation state updates (driven continuously by speedRatio)
    if (avatar) {
      if (celebrationTimer > 0) avatar.setAnimationState('celebrate');
      else if (mountState === 'hopping') avatar.setAnimationState(mountHopTime / MOUNT_HOP_DURATION < 0.62 ? 'jump' : 'ride');
      else if (isRiding) avatar.setAnimationState('ride');
      else if (effectiveMoving) avatar.setAnimationState(speedRatio >= 0.72 || isRunning ? 'run' : 'walk');
      else avatar.setAnimationState('idle');
      avatar.update(clampedDt, elapsed, {
        speedRatio,
        turnBank,
        isGrounded,
        velocityY,
        landingDip,
        isRiding,
      });
    }

    // Collect nearby stardust crystals automatically
    collectCheckCooldown -= clampedDt;
    if (collectCheckCooldown <= 0) {
      collectCheckCooldown = 0.15;
      checkAutoCollectCrystals();
    }

    // Camera framing
    const inCutscene = Boolean(cutsceneCamPos && cutsceneLookAt);
    if (camera) {
      if (inCutscene) {
        if (cutsceneSnap) {
          camera.position.copy(cutsceneCamPos);
          camTarget.copy(cutsceneLookAt);
          cutsceneSnap = false;
        } else {
          const csSmooth = Math.min(1, clampedDt * 3.8);
          camera.position.lerp(cutsceneCamPos, csSmooth);
          camTarget.lerp(cutsceneLookAt, csSmooth);
        }
        camera.lookAt(camTarget);
      } else if (studioMode) {
        const aspect = camera.aspect || 1.6;
        const isNarrow = aspect < 1.2;
        const rightShiftFactor = aspect < 0.85 ? 0.0 : (isNarrow ? 0.25 : 0.23);

        const STUDIO_PRESETS = {
          avatar_overview: { who: 'avatar', dist: 3.05, targetY: 0.78, camLift: 0.22, avatarYaw: 0.24 },
          avatar_face: { who: 'avatar', dist: 1.90, targetY: 1.19, camLift: 0.08, avatarYaw: 0.18 },
          avatar_head: { who: 'avatar', dist: 1.90, targetY: 1.19, camLift: 0.08, avatarYaw: 0.18 },
          avatar_hair: { who: 'avatar', dist: 2.02, targetY: 1.15, camLift: 0.16, avatarYaw: Math.PI - 0.52 },
          avatar_headwear: { who: 'avatar', dist: 2.00, targetY: 1.28, camLift: 0.16, avatarYaw: 0.30 },
          avatar_outfit: { who: 'avatar', dist: 2.95, targetY: 0.74, camLift: 0.18, avatarYaw: 0.28 },
          avatar_back: { who: 'avatar', dist: 2.40, targetY: 0.88, camLift: 0.20, avatarYaw: Math.PI - 0.45 },
          unicorn_overview: { who: 'unicorn', dist: 3.05, targetY: 0.90, camLift: 0.24, starYaw: -0.95 },
          unicorn_mane: { who: 'unicorn', dist: 2.50, targetY: 1.06, camLift: 0.20, starYaw: -1.32 },
          unicorn_horn: { who: 'unicorn', dist: 1.95, targetY: 1.44, camLift: 0.16, starYaw: 0.58, fwd: 0.46 },
          unicorn_neck: { who: 'unicorn', dist: 2.15, targetY: 1.12, camLift: 0.14, starYaw: 0.46, fwd: 0.28 },
          unicorn_wings: { who: 'unicorn', dist: 2.65, targetY: 1.08, camLift: 0.44, starYaw: Math.PI - 0.88, fwd: -0.04 },
          unicorn_saddle: { who: 'unicorn', dist: 2.40, targetY: 0.98, camLift: 0.48, starYaw: -1.30, fwd: 0.0 },
          unicorn_tattoo: { who: 'unicorn', dist: 2.45, targetY: 0.90, camLift: 0.12, starYaw: 1.54, fwd: 0.0 },
          unicorn_hooves: { who: 'unicorn', dist: 2.15, targetY: 0.36, camLift: 0.12, starYaw: 1.22 },
        };
        const preset = STUDIO_PRESETS[studioFocus];

        // Keep Starlight parked gracefully beside the rider when not riding (and not stabled)
        if (unicorn?.group && !isRiding && !unicorn.isParkedInStall?.()) {
          const sx = isNarrow ? playerPos.x + 1.22 : playerPos.x + 1.34;
          const sz = isNarrow ? playerPos.z - 0.12 : playerPos.z + 0.08;
          unicorn.group.position.x += (sx - unicorn.group.position.x) * Math.min(1, clampedDt * 6);
          unicorn.group.position.z += (sz - unicorn.group.position.z) * Math.min(1, clampedDt * 6);
          unicorn.group.position.y = getTerrainHeight(unicorn.group.position.x, unicorn.group.position.z);
        }

        if (preset) {
          const isUnicornFocus = preset.who === 'unicorn' && unicorn?.group;
          const basePos = isUnicornFocus ? unicorn.group.position : playerPos;
          if (isUnicornFocus) {
            const targetStarYaw = (preset.starYaw ?? -0.95) + studioYawOffset;
            if (isRiding) {
              playerYaw = lerpAngle(playerYaw, targetStarYaw, clampedDt * 7.5);
              unicorn.group.rotation.y = playerYaw;
            } else {
              unicorn.group.rotation.y = lerpAngle(unicorn.group.rotation.y, targetStarYaw, clampedDt * 7.5);
            }
          } else {
            const targetAvYaw = (preset.avatarYaw ?? STUDIO_PLAYER_YAW) + studioYawOffset;
            playerYaw = lerpAngle(playerYaw, targetAvYaw, clampedDt * 7.5);
            if (avatar?.group) avatar.group.rotation.y = playerYaw;
            if (unicorn?.group && !isRiding) {
              unicorn.group.rotation.y = lerpAngle(unicorn.group.rotation.y, -0.45, clampedDt * 5);
            }
          }

          const yawForOffset = isUnicornFocus ? unicorn.group.rotation.y : 0;
          const fwdOff = preset.fwd || 0;
          const anchorX = basePos.x + Math.sin(yawForOffset) * fwdOff;
          const anchorZ = basePos.z + Math.cos(yawForOffset) * fwdOff;
          const anchorY = basePos.y + preset.targetY;
          const shiftX = preset.dist * rightShiftFactor;

          desiredLookAt.set(anchorX + shiftX, anchorY, anchorZ);
          desiredCamPos.set(anchorX + shiftX, anchorY + preset.camLift, anchorZ + preset.dist);
        } else {
          // Default dual-portrait framing for Onboarding Studio
          const midX = isNarrow ? playerPos.x + 1.95 : playerPos.x + 1.42;
          const midZ = isNarrow ? playerPos.z - 0.12 : playerPos.z - 0.1;
          const midY = isNarrow ? playerPos.y + 0.92 : playerPos.y + 0.88;
          const studioDist = isNarrow ? 6.0 : 4.85;
          desiredLookAt.set(midX, midY, midZ);
          desiredCamPos.set(midX - 0.12, midY + (isNarrow ? 0.50 : 0.44), midZ + studioDist);
          if (unicorn?.group && !isRiding) {
            const targetStarYaw = isNarrow ? -0.42 : -0.48;
            unicorn.group.rotation.y = lerpAngle(unicorn.group.rotation.y, targetStarYaw, clampedDt * 6);
          }
        }
      } else {
        if (autoCamYaw !== null) {
          const diff = angleDiff(camYaw, autoCamYaw);
          if (Math.abs(diff) < 0.025) {
            camYaw = autoCamYaw;
            autoCamYaw = null;
          } else {
            camYaw += diff * (1 - Math.exp(-8.0 * clampedDt));
          }
        } else if (manualOrbitCooldown <= 0 && speedRatio > 0.22) {
          // Gentle auto-follow camera alignment behind travel direction (yields to manual orbit)
          const behindYaw = playerYaw + Math.PI;
          const diff = angleDiff(camYaw, behindYaw);
          if (Math.abs(diff) < Math.PI * 0.72 && Math.abs(diff) > 0.05) {
            camYaw += diff * (1 - Math.exp(-1.15 * Math.min(1, speedRatio) * clampedDt));
          }
        }

        const stableC = world?.biomes?.stableInfo?.center;
        const stableR = world?.biomes?.stableInfo?.radius || 5.2;
        const insideStable = Boolean(
          stableC && Math.hypot(playerPos.x - stableC.x, playerPos.z - stableC.z) < stableR + 0.25
        );
        const gallopFactor = isRiding ? THREE.MathUtils.clamp((speedRatio - 0.35) / 0.75, 0, 1) : 0;
        const activeDist = insideStable
          ? Math.min(camDist, 5.6)
          : (isRiding ? Math.max(camDist, 8.2) : camDist) + gallopFactor * 0.55;
        const activePitch = insideStable ? Math.max(camPitch, 0.48) : camPitch;
        const horizDist = Math.cos(activePitch) * activeDist;
        const vertDist = Math.sin(activePitch) * activeDist + (isRiding ? 1.15 : 0.75);
        const cx = playerPos.x + Math.sin(camYaw) * horizDist;
        const cz = playerPos.z + Math.cos(camYaw) * horizDist;
        const midTerrainY = getTerrainHeight((playerPos.x + cx) * 0.5, (playerPos.z + cz) * 0.5) + 0.75;
        const minCamY = Math.max(getTerrainHeight(cx, cz) + 0.95, midTerrainY);
        desiredCamPos.set(cx, Math.max(minCamY, renderY + vertDist), cz);
        desiredLookAt.set(
          playerPos.x + velX * 0.08,
          renderY + (isRiding ? 1.75 : 1.32),
          playerPos.z + velZ * 0.08
        );
      }

      if (!inCutscene) {
        const camPosAlpha = 1 - Math.exp(-(studioMode ? 6.5 : 8.5) * clampedDt);
        const camLookAlpha = 1 - Math.exp(-(studioMode ? 6.5 : 11.5) * clampedDt);
        camera.position.lerp(desiredCamPos, camPosAlpha);
        camTarget.lerp(desiredLookAt, camLookAlpha);
        camera.lookAt(camTarget);

        // Subtle dynamic gallop FOV breathing (respects prefers-reduced-motion)
        const targetFov =
          studioMode || reducedMotionQuery?.matches
            ? 54
            : 54 + (isRiding ? THREE.MathUtils.clamp((speedRatio - 0.35) / 0.75, 0, 1) * 4.5 : 0);
        if (Math.abs(camera.fov - targetFov) > 0.02) {
          camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-5.0 * clampedDt));
          camera.updateProjectionMatrix();
        }
      }
    }

    // Decay timed on-demand guide fairy visibility
    if (guideActiveTimer > 0 && !inCutscene && !studioMode) {
      guideActiveTimer = Math.max(0, guideActiveTimer - clampedDt);
    }

    // Update magical animated 3D Guide Fairy, flowing snow ribbon, beacon ring & screen hint
    let fairyScreenHint = null;
    const showGuide = !inCutscene && !studioMode && Boolean(guideTarget) && (guidePersistent || guideActiveTimer > 0);
    if (showGuide) {
      const fadeScale = !guidePersistent && guideActiveTimer < 1.2
        ? Math.max(0.1, guideActiveTimer / 1.2)
        : 1.0;
      guideFairyGroup.scale.setScalar(fadeScale);
      const gx = guideTarget.x - playerPos.x;
      const gz = guideTarget.z - playerPos.z;
      const gd = Math.hypot(gx, gz);
      const reducedMotion = Boolean(reducedMotionQuery?.matches);
      const wingFlap = reducedMotion ? 0.15 : Math.sin(elapsed * 26.0) * 0.65;
      fairyWingL.rotation.y = 0.28 + wingFlap;
      fairyWingR.rotation.y = -0.28 - wingFlap;
      guideFairyGroup.visible = true;

      // Recompute winding trail route around mountains & through forest passes
      routeRecomputeTimer -= clampedDt;
      const routeKey = `${guideTarget.x.toFixed(0)},${guideTarget.z.toFixed(0)}`;
      if (routeRecomputeTimer <= 0 || routeKey !== lastRouteKey) {
        routeRecomputeTimer = 0.45;
        lastRouteKey = routeKey;
        cachedRoute = gd > 16 ? getTrailRoute(playerPos.x, playerPos.z, guideTarget.x, guideTarget.z) : [{ x: guideTarget.x, z: guideTarget.z }];
      }
      const steerPt = cachedRoute.length > 0 ? cachedRoute[0] : guideTarget;
      const sx = steerPt.x - playerPos.x;
      const sz = steerPt.z - playerPos.z;
      const sd = Math.hypot(sx, sz);

      // Pulsing destination halo ring under the active BC objective
      guideBeaconGroup.visible = true;
      guideBeaconGroup.position.set(
        guideTarget.x,
        getTerrainHeight(guideTarget.x, guideTarget.z) + 0.22,
        guideTarget.z
      );
      const beaconPulse = reducedMotion ? 1.0 : 1.0 + Math.sin(elapsed * 4.2) * 0.1;
      guideBeaconGroup.scale.set(beaconPulse, 1, beaconPulse);

      const dirX = sd > 0.001 ? sx / sd : (gd > 0.001 ? gx / gd : 0);
      const dirZ = sd > 0.001 ? sz / sd : (gd > 0.001 ? gz / gd : -1);
      const perpX = -dirZ;
      const perpZ = dirX;
      const yawToTarget = Math.atan2(dirX, dirZ);

      if (gd > 3.4) {
        // Update continuous terrain-conforming glowing fairy-dust path ribbon
        const startDist = 1.25;
        const endDist = Math.min(gd - 0.85, 28);
        const ribbonLen = Math.max(0.5, endDist - startDist);
        const halfW = 0.475;
        const posAttr = guideRibbonGeo.getAttribute('position');
        const uvAttr = guideRibbonGeo.getAttribute('uv');
        for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
          const t = i / RIBBON_SEGMENTS;
          const distAlong = startDist + t * ribbonLen;
          const curve = Math.sin(t * Math.PI) * 0.12;
          const cx = playerPos.x + dirX * distAlong + perpX * curve;
          const cz = playerPos.z + dirZ * distAlong + perpZ * curve;
          const lx = cx - perpX * halfW;
          const lz = cz - perpZ * halfW;
          const rx = cx + perpX * halfW;
          const rz = cz + perpZ * halfW;
          const ly = getTerrainHeight(lx, lz) + 0.24;
          const ry = getTerrainHeight(rx, rz) + 0.24;
          const vi = i * 2;
          posAttr.setXYZ(vi, lx, ly, lz);
          posAttr.setXYZ(vi + 1, rx, ry, rz);
          uvAttr.setXY(vi, 0, distAlong - startDist);
          uvAttr.setXY(vi + 1, 1, distAlong - startDist);
        }
        posAttr.needsUpdate = true;
        uvAttr.needsUpdate = true;
        guideRibbonMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
        guideRibbonMat.uniforms.uRibbonLen.value = ribbonLen;
        guideRibbonMesh.visible = true;

        // "Lead-and-beckon" fairy flight along the glowing path
        const minLead = Math.min(2.2, gd * 0.35);
        const maxLead = Math.min(6.4, gd - 0.95);
        let leadDist = Math.min(3.4, gd * 0.5);
        let fairyYaw = yawToTarget;
        let bobBonus = 0;
        if (!reducedMotion) {
          const cycle = (elapsed * 0.45) % 1.0;
          if (cycle < 0.55) {
            const p = cycle / 0.55;
            const eased = p * p * (3 - 2 * p);
            leadDist = minLead + (maxLead - minLead) * eased;
            fairyYaw = yawToTarget;
          } else if (cycle < 0.85) {
            leadDist = maxLead;
            fairyYaw = yawToTarget + Math.PI; // Turn back to beckon the player
            bobBonus = Math.abs(Math.sin(elapsed * 9.0)) * 0.22;
          } else {
            const p = (cycle - 0.85) / 0.15;
            const eased = p * p * (3 - 2 * p);
            leadDist = maxLead + (minLead - maxLead) * eased;
            fairyYaw = yawToTarget;
          }
        }

        const weave = reducedMotion ? 0 : Math.cos(elapsed * 2.4) * 0.28;
        const fx = playerPos.x + dirX * leadDist + perpX * weave;
        const fz = playerPos.z + dirZ * leadDist + perpZ * weave;
        const fy =
          getTerrainHeight(fx, fz) +
          (isRiding ? 2.25 : 1.78) +
          (reducedMotion ? 0 : Math.sin(elapsed * 4.2) * 0.2) +
          bobBonus;

        guideFairyGroup.position.set(fx, fy, fz);
        guideFairyGroup.rotation.set(0.16, fairyYaw, reducedMotion ? 0 : Math.sin(elapsed * 2.4) * 0.12);

        const glowPulse = 1.48 + (reducedMotion ? 0 : Math.sin(elapsed * 6.0) * 0.18);
        fairyGlowSprite.scale.set(glowPulse, glowPulse, 1);

        fairyLabel.setText(`🧚 Follow me → ${guideTarget.label} (${Math.round(gd)}m)`);

        const span = Math.min(endDist - startDist, 20);
        for (let i = 0; i < fairyTrail.length; i++) {
          const mote = fairyTrail[i];
          const moteDist = startDist + ((i + 0.5) / fairyTrail.length) * span;
          if (span > 1.2 && moteDist < gd - 0.8) {
            const sway = reducedMotion ? 0 : Math.sin(elapsed * 3.0 + i * 1.1) * 0.28;
            const mx = playerPos.x + dirX * moteDist + perpX * sway;
            const mz = playerPos.z + dirZ * moteDist + perpZ * sway;
            const my =
              getTerrainHeight(mx, mz) +
              0.68 +
              (i % 3) * 0.18 +
              (reducedMotion ? 0 : Math.sin(elapsed * 4.5 + i) * 0.16);
            const wave = reducedMotion ? 0.8 : 0.5 + 0.5 * Math.sin(elapsed * 5.2 - i * 0.9);
            mote.sprite.visible = true;
            mote.sprite.position.set(mx, my, mz);
            const s = 0.42 + wave * 0.34;
            mote.sprite.scale.set(s, s, 1);
            mote.mat.opacity = 0.42 + wave * 0.58;
          } else {
            mote.sprite.visible = false;
          }
        }
      } else {
        // Arrived! Hide path ribbon and orbit joyfully around the target BC objective
        guideRibbonMesh.visible = false;
        const orbitAng = reducedMotion ? 0 : elapsed * 2.4;
        const ox = guideTarget.x + Math.cos(orbitAng) * 1.15;
        const oz = guideTarget.z + Math.sin(orbitAng) * 1.15;
        const oy =
          getTerrainHeight(guideTarget.x, guideTarget.z) +
          2.1 +
          (reducedMotion ? 0 : Math.sin(elapsed * 4.5) * 0.2);
        guideFairyGroup.position.set(ox, oy, oz);
        guideFairyGroup.rotation.set(0.1, -orbitAng, 0.12);
        fairyLabel.setText(`🧚 Right here! Tap ${guideTarget.label}`);
        fairyTrail.forEach((m) => { m.sprite.visible = false; });
      }

      // Project Pip into screen space for clickable off-screen edge hint
      if (camera) {
        fairyProjVec.set(
          guideFairyGroup.position.x,
          guideFairyGroup.position.y + 0.3,
          guideFairyGroup.position.z
        );
        fairyProjVec.project(camera);
        const fwdX = -Math.sin(camYaw);
        const fwdZ = -Math.cos(camYaw);
        const rightX = Math.cos(camYaw);
        const rightZ = -Math.sin(camYaw);
        const dotFwd = dirX * fwdX + dirZ * fwdZ;
        const dotRight = dirX * rightX + dirZ * rightZ;
        const inFront = fairyProjVec.z >= -1 && fairyProjVec.z <= 1;
        const onScreen = inFront && Math.abs(fairyProjVec.x) <= 0.78 && Math.abs(fairyProjVec.y) <= 0.78;
        const offscreen = !onScreen || (gd > 4.2 && dotFwd < 0.32);
        fairyScreenHint = {
          offscreen,
          side: dotRight < 0 ? 'left' : 'right',
          behind: dotFwd < -0.5,
          label: guideTarget.label,
          dist: Math.round(gd),
        };
      }
    } else {
      if (wasGuideShown && !inCutscene && !studioMode) {
        world?.spawnBurst?.(guideFairyGroup.position.clone(), 0xc084fc, 8);
      }
      guideFairyGroup.visible = false;
      guideFairyGroup.scale.setScalar(1);
      guideRibbonMesh.visible = false;
      guideBeaconGroup.visible = false;
      fairyTrail.forEach((m) => { m.sprite.visible = false; });
    }
    wasGuideShown = showGuide;

    lastNearby = !inCutscene && !studioMode && inputEnabled ? findNearbyInteractable() : null;

    return {
      playerPos,
      playerYaw,
      isMoving: effectiveMoving,
      currentSpeed,
      speedRatio,
      turnBank,
      slopePitch,
      isGrounded,
      velocityY,
      landingDip,
      isRiding,
      studioMode,
      nearbyInteractable: lastNearby,
      movedDelta,
      fairyScreenHint,
      guideVisible: showGuide,
    };
  }

  function dispose() {
    if (domElement) {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      domElement.removeEventListener('contextmenu', onContextMenu);
    }
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    if (guideFairyGroup.parent) guideFairyGroup.parent.remove(guideFairyGroup);
    if (guideRibbonMesh.parent) guideRibbonMesh.parent.remove(guideRibbonMesh);
    if (guideBeaconGroup.parent) guideBeaconGroup.parent.remove(guideBeaconGroup);
    guideRibbonGeo.dispose();
    guideRibbonMat.dispose();
    beaconOuterGeo.dispose();
    beaconOuterMat.dispose();
    beaconInnerGeo.dispose();
    beaconInnerMat.dispose();
    fairyLabel.mat.dispose();
    fairyLabel.tex.dispose();
    fairyDressGeo.dispose();
    fairyDressMat.dispose();
    fairySashGeo.dispose();
    fairyGoldMat.dispose();
    fairyHeadGeo.dispose();
    fairySkinMat.dispose();
    fairyHairGeo.dispose();
    fairyHairMat.dispose();
    fairyStarGeo.dispose();
    wandShaftGeo.dispose();
    wingGeo.dispose();
    wingMat.dispose();
    wingOutlineMat.dispose();
    fairyGlowMat.dispose();
    fairyGlowTex.dispose();
    fairyTrail.forEach((m) => {
      if (m.sprite.parent) m.sprite.parent.remove(m.sprite);
      m.mat.dispose();
    });
    sparkleTex.dispose();
  }

  // Expose biome helper safely
  void getBiomeGateInfo;

  return {
    update,
    setStudioCamera,
    setStudioFocus,
    rotateStudioSubject,
    setCutsceneCamera,
    clearCutsceneCamera,
    setRiding,
    requestMount,
    cancelMount,
    isMounting: () => mountState !== 'none',
    setStickVector,
    setGuideTarget,
    summonGuide,
    hideGuide,
    setGuidePersistent,
    isGuideVisible,
    faceGuideTarget,
    facePoint,
    setSpeedBoost,
    applyImpulse,
    triggerSuperJump,
    addPlatformProvider,
    addExtraColliderProvider,
    getSupportHeight: (x, z, feetY = 0) => sampleSupport(x, z, feetY).topY,
    resolveCollisions,
    teleportTo,
    triggerJump,
    triggerMagicBurst,
    triggerPowerUpCelebration,
    getPlayerPos,
    setInputEnabled,
    setMovementLocked,
    startCampsiteSleep,
    wakeFromCampsite,
    isSleeping: () => sleepingAtCamp,
    dispose,
  };
}
