import * as THREE from 'three';
import { createTerrainAndSky, getTerrainHeight } from './terrainAndSky.js';
import { createBiomes } from './biomes.js';
import { getDeviceProfile } from '../utils/device.js';

const SUN_POSITION = new THREE.Vector3(44, 28, 42);
const SUN_DIR = SUN_POSITION.clone().normalize();

/**
 * Procedural equirectangular Alpine Sky HDR environment texture.
 * Deep azure zenith, crisp alpine mid-sky, warm sunlit horizon hotspot,
 * and cool snow-covered mountain bounce below the equator.
 */
function createAlpineEnvironmentTexture(renderer, device) {
  const width = 128;
  const height = 64;
  const supportsFloat =
    Boolean(device?.useFloatEnv) &&
    renderer.capabilities.isWebGL2 &&
    renderer.extensions.has('OES_texture_float_linear');

  const zenith = new THREE.Color(0x1c579e);
  const midSky = new THREE.Color(0x68b2e8);
  const horizon = new THREE.Color(0xffebd0);
  const snowBounce = new THREE.Color(0x8cb4db);
  const groundDeep = new THREE.Color(0x4c6b8f);
  const sunTint = new THREE.Color(0xfff1d6);
  const tmp = new THREE.Color();
  const dir = new THREE.Vector3();

  if (supportsFloat) {
    const data = new Float32Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      // Three.js equirectangular v=0 is bottom (-Y), v=1 is top (+Y)
      const v = (y + 0.5) / height;
      const theta = (1 - v) * Math.PI; // 0 at zenith, PI at nadir
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      for (let x = 0; x < width; x++) {
        const u = (x + 0.5) / width;
        const phi = (u - 0.5) * Math.PI * 2;
        dir.set(sinT * Math.cos(phi), cosT, sinT * Math.sin(phi)).normalize();

        if (dir.y >= 0) {
          const tMid = Math.min(1, Math.max(0, dir.y / 0.48));
          const tZen = Math.min(1, Math.max(0, (dir.y - 0.25) / 0.75));
          tmp.copy(horizon).lerp(midSky, Math.pow(tMid, 0.75)).lerp(zenith, Math.pow(tZen, 1.1));
          // Subtle mountain silhouette tint right on the horizon
          const mWave = 0.04 + 0.05 * (0.5 + 0.5 * Math.sin(phi * 7.0 + Math.cos(phi * 13.0) * 0.6));
          if (dir.y < mWave) {
            const mt = 1 - dir.y / mWave;
            tmp.lerp(snowBounce, mt * 0.35);
          }
        } else {
          const tb = Math.min(1, Math.max(0, -dir.y / 0.6));
          tmp.copy(snowBounce).lerp(groundDeep, Math.pow(tb, 0.85));
        }

        // Warm bright sun hotspot (true HDR energy > 1.0)
        const sunDot = Math.max(0, dir.dot(SUN_DIR));
        const halo = Math.pow(sunDot, 10) * 0.48 + Math.pow(sunDot, 80) * 1.6;
        const core = Math.pow(sunDot, 420) * 6.5;

        const idx = (y * width + x) * 4;
        data[idx] = tmp.r + sunTint.r * (halo + core);
        data[idx + 1] = tmp.g + sunTint.g * (halo + core);
        data[idx + 2] = tmp.b + sunTint.b * (halo + core);
        data[idx + 3] = 1.0;
      }
    }

    const rawTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
    rawTex.mapping = THREE.EquirectangularReflectionMapping;
    rawTex.colorSpace = THREE.LinearSRGBColorSpace;
    rawTex.magFilter = THREE.LinearFilter;
    rawTex.minFilter = THREE.LinearFilter;
    rawTex.needsUpdate = true;
    return rawTex;
  }

  // Fallback CanvasTexture for environments without OES_texture_float_linear
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0.0, '#1c579e');
  grad.addColorStop(0.32, '#68b2e8');
  grad.addColorStop(0.49, '#ffebd0');
  grad.addColorStop(0.55, '#9ec0e0');
  grad.addColorStop(1.0, '#4c6b8f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const sunU = (Math.atan2(SUN_DIR.z, SUN_DIR.x) / (Math.PI * 2) + 0.5) * width;
  const sunV = (Math.acos(SUN_DIR.y) / Math.PI) * height;
  const sunGrad = ctx.createRadialGradient(sunU, sunV, 2, sunU, sunV, 36);
  sunGrad.addColorStop(0, 'rgba(255, 248, 224, 1)');
  sunGrad.addColorStop(0.35, 'rgba(255, 232, 196, 0.72)');
  sunGrad.addColorStop(1, 'rgba(255, 232, 196, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  const rawTex = new THREE.CanvasTexture(canvas);
  rawTex.mapping = THREE.EquirectangularReflectionMapping;
  rawTex.colorSpace = THREE.SRGBColorSpace;
  rawTex.needsUpdate = true;
  return rawTex;
}

function createSoftParticleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Create the WebGL2 PBR scene manager for Unicorn Island 3D.
 */
export function createSceneManager(hostEl, { onContextLost: onCtxLostCb, onContextRestored: onCtxRestoredCb } = {}) {
  const device = getDeviceProfile();
  const width = hostEl?.clientWidth || window.innerWidth;
  const height = hostEl?.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: device.antialias,
    powerPreference: device.useIOSSafeGraphics ? 'default' : 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, device.maxPixelRatio));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let contextLost = false;
  let envTex = null;
  let softSprite = null;

  function buildEnvironment() {
    if (envTex) {
      try {
        envTex.dispose();
      } catch {
        // ignore stale handle on lost context
      }
    }
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const rawEnvTex = createAlpineEnvironmentTexture(renderer, device);
    envTex = pmremGenerator.fromEquirectangular(rawEnvTex).texture;
    rawEnvTex.dispose();
    pmremGenerator.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.78;
  }

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    onCtxLostCb?.();
  };
  const onContextRestored = () => {
    contextLost = false;
    try {
      buildEnvironment();
      if (softSprite) softSprite.needsUpdate = true;
      renderer.shadowMap.needsUpdate = true;
    } catch {
      // let caller fall back to reload if GPU refuses restore
    }
    resize();
    onCtxRestoredCb?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);
  if (hostEl) {
    hostEl.innerHTML = '';
    hostEl.appendChild(renderer.domElement);
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xa4cceb, 0.0014);

  // Custom procedural equirectangular Alpine Sky HDR environment lighting
  buildEnvironment();

  const camera = new THREE.PerspectiveCamera(54, width / height, 0.2, 760);
  camera.position.set(0, 6.5, 13.5);

  // 3-point alpine cinema lighting:
  // 1) Warm golden-hour key light from front-right lighting avatar, unicorn & cedar cabin
  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
  sunLight.position.copy(SUN_POSITION);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(device.shadowMapSize, device.shadowMapSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -58;
  sunLight.shadow.camera.right = 58;
  sunLight.shadow.camera.top = 58;
  sunLight.shadow.camera.bottom = -58;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // 2) Cool glacial rim light from opposite rear-left for crisp alpine edge separation
  const rimLight = new THREE.DirectionalLight(0x8cc0ff, 0.55);
  rimLight.position.set(-36, 20, -34);
  scene.add(rimLight);

  // 3) Sky-to-snowbounce hemisphere fill (cool alpine blue shadows)
  const hemiLight = new THREE.HemisphereLight(0xaad4ff, 0x7399c2, 0.62);
  scene.add(hemiLight);

  // Cozy warm amber cabin hearth point light
  const cabinLight = new THREE.PointLight(0xffb347, 1.5, 18, 1.55);
  cabinLight.position.set(-4.2, 4.2, -3.6);
  scene.add(cabinLight);

  // Build world terrain, sky, water, rainbow arch, and biomes
  const terrain = createTerrainAndSky(scene);
  const biomes = createBiomes(scene);

  // GPU Snowfall & floating magic dust particles
  const snowCount = device.snowCount;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 96;
    snowPos[i * 3 + 1] = Math.random() * 28 + 1;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 96;
    snowSpeeds[i] = 0.7 + Math.random() * 1.1;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  softSprite = createSoftParticleTexture();
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    map: softSprite,
    size: 0.42,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.name = 'SnowfallParticles';
  scene.add(snowPoints);

  // Burst particle pool for sparkles / celebrations / gate shatters
  const activeBursts = [];
  const burstGeo = new THREE.OctahedronGeometry(0.16, 0);

  // Expanding world-level magic shockwave rings for unicorn power-ups
  const activeShockwaves = [];
  const shockwaveGeo = new THREE.RingGeometry(0.42, 0.72, 32);

  function spawnMagicPowerWave(bodyPos, hornPos) {
    const bPos = bodyPos instanceof THREE.Vector3
      ? bodyPos.clone()
      : new THREE.Vector3(bodyPos?.x || 0, bodyPos?.y || 1.2, bodyPos?.z || 0);
    const hPos = hornPos instanceof THREE.Vector3
      ? hornPos.clone()
      : new THREE.Vector3(bPos.x, bPos.y + 0.9, bPos.z);

    spawnBurst(hPos, 0xfde047, 16);
    spawnBurst(hPos, 0xf472b6, 14);
    spawnBurst(hPos, 0x38bdf8, 14);
    spawnBurst(bPos, 0xa855f7, 12);
    spawnBurst(bPos, 0x34d399, 10);
    spawnBurst(bPos, 0xfde047, 10);

    const waveDefs = [
      { yOff: 0.15, color: 0xf472b6 },
      { yOff: 0.9, color: 0x38bdf8 },
    ];
    for (const wd of waveDefs) {
      const mat = new THREE.MeshBasicMaterial({
        color: wd.color,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(shockwaveGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(bPos.x, bPos.y + wd.yOff, bPos.z);
      scene.add(mesh);
      activeShockwaves.push({ mesh, mat, life: 1.1, maxLife: 1.1 });
    }
  }

  function spawnBurst(pos, color = 0xfbbf24, count = 18) {
    const origin = pos instanceof THREE.Vector3
      ? pos.clone()
      : new THREE.Vector3(pos?.x || 0, pos?.y || 2, pos?.z || 0);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(burstGeo, mat);
      mesh.position.copy(origin);
      const speed = 2.4 + Math.random() * 4.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.8,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      scene.add(mesh);
      activeBursts.push({ mesh, vel, life: 0.75 + Math.random() * 0.55, maxLife: 1.2 });
    }
  }

  // Direct WebGL2 hardware-MSAA rendering (no postprocessing shader compile stall)

  // Sky mood, world season & reduced-motion state
  let targetSkyFactor = 0.0; // 0 = day, 1 = twilight
  let currentSkyFactor = 0.0;
  let targetSunnyFactor = 0.0; // 0 = winter, 1 = sunny summer
  let currentSunnyFactor = 0.0;
  let motionPaused = false;
  let internalElapsed = 0;

  const dayFogColor = new THREE.Color(0xa4cceb);
  const sunnyFogColor = new THREE.Color(0xbbe4fa);
  const twFogColor = new THREE.Color(0x161b3a);
  const daySunColor = new THREE.Color(0xfff1d6);
  const sunnySunColor = new THREE.Color(0xfff6dc);
  const twSunColor = new THREE.Color(0xb8d4ff);
  const dayRimColor = new THREE.Color(0x8cc0ff);
  const sunnyRimColor = new THREE.Color(0xdcf0ff);
  const twRimColor = new THREE.Color(0x50e3c2);
  const dayHemiSky = new THREE.Color(0xaad4ff);
  const sunnyHemiSky = new THREE.Color(0x9ad8ff);
  const twHemiSky = new THREE.Color(0x4b4c9e);
  const dayHemiGround = new THREE.Color(0x6b8fb8);
  const sunnyHemiGround = new THREE.Color(0x78b05c);
  const twHemiGround = new THREE.Color(0x141836);
  const winterParticleColor = new THREE.Color(0xffffff);
  const sunnyParticleColor = new THREE.Color(0xfff2a6);
  const tmpDayFog = new THREE.Color();
  const tmpDaySun = new THREE.Color();
  const tmpDayRim = new THREE.Color();
  const tmpDayHemiSky = new THREE.Color();
  const tmpDayHemiGround = new THREE.Color();

  function setSkyMode(mode) {
    targetSkyFactor = mode === 'twilight' || mode === 'aurora' || mode === 'sunset' ? 1.0 : 0.0;
  }

  function setSeason(season) {
    const isSunny = season === 'sunny';
    targetSunnyFactor = isSunny ? 1.0 : 0.0;
    terrain.setSeason?.(isSunny ? 'sunny' : 'winter');
    biomes.setSeason?.(isSunny ? 'sunny' : 'winter');
  }

  function setMotionPaused(paused) {
    motionPaused = Boolean(paused);
  }

  function renderFrame(dt = 0.016, elapsed = undefined, unlockedBiomes = [], focusPos = null) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    const stepDt = motionPaused ? 0 : safeDt;
    if (!motionPaused) {
      internalElapsed = elapsed !== undefined ? elapsed : internalElapsed + safeDt;
    }

    // Track player across the large 260x260 world; snap shadow target to 2m grid to avoid texel crawling
    if (focusPos && typeof focusPos.x === 'number' && typeof focusPos.z === 'number') {
      const fx = Math.round(focusPos.x / 2) * 2;
      const fy = typeof focusPos.y === 'number' ? Math.round(focusPos.y / 2) * 2 : 1.2;
      const fz = Math.round(focusPos.z / 2) * 2;
      sunLight.target.position.set(fx, fy, fz);
      sunLight.position.set(fx + SUN_POSITION.x, fy + SUN_POSITION.y, fz + SUN_POSITION.z);
    }

    // Smoothly interpolate skyFactor & sunnyFactor
    currentSkyFactor += (targetSkyFactor - currentSkyFactor) * Math.min(1, safeDt * 2.2);
    currentSunnyFactor += (targetSunnyFactor - currentSunnyFactor) * Math.min(1, safeDt * 3.0);

    // Blend winter day <-> sunny summer day, then toward twilight
    tmpDayFog.lerpColors(dayFogColor, sunnyFogColor, currentSunnyFactor);
    tmpDaySun.lerpColors(daySunColor, sunnySunColor, currentSunnyFactor);
    tmpDayRim.lerpColors(dayRimColor, sunnyRimColor, currentSunnyFactor);
    tmpDayHemiSky.lerpColors(dayHemiSky, sunnyHemiSky, currentSunnyFactor);
    tmpDayHemiGround.lerpColors(dayHemiGround, sunnyHemiGround, currentSunnyFactor);

    const dayFogDensity = 0.0014 + (0.00095 - 0.0014) * currentSunnyFactor;
    const daySunIntensity = 2.35 + (2.65 - 2.35) * currentSunnyFactor;
    const dayHemiIntensity = 0.62 + (0.76 - 0.62) * currentSunnyFactor;

    // Sync lighting & fog smoothly
    scene.fog.color.lerpColors(tmpDayFog, twFogColor, currentSkyFactor);
    scene.fog.density = dayFogDensity + currentSkyFactor * (0.0028 - dayFogDensity);
    sunLight.color.lerpColors(tmpDaySun, twSunColor, currentSkyFactor);
    sunLight.intensity = daySunIntensity + currentSkyFactor * (0.90 - daySunIntensity);
    rimLight.color.lerpColors(tmpDayRim, twRimColor, currentSkyFactor);
    rimLight.intensity = 0.55 - currentSkyFactor * 0.1;
    hemiLight.color.lerpColors(tmpDayHemiSky, twHemiSky, currentSkyFactor);
    hemiLight.groundColor.lerpColors(tmpDayHemiGround, twHemiGround, currentSkyFactor);
    hemiLight.intensity = dayHemiIntensity + currentSkyFactor * (0.38 - dayHemiIntensity);
    scene.environmentIntensity = 0.82 - currentSkyFactor * 0.44;
    cabinLight.intensity = 1.4 + currentSkyFactor * 2.4 + Math.sin(internalElapsed * 5.2) * 0.18;

    // Update sky dome, water ripples, rainbow arch
    terrain.update(internalElapsed, currentSkyFactor, currentSunnyFactor);
    biomes.update(internalElapsed, stepDt, unlockedBiomes, currentSkyFactor, focusPos, camera.position);

    // Update drifting snowfall (winter) or floating sunlit golden meadow motes (sunny)
    snowMat.color.lerpColors(winterParticleColor, sunnyParticleColor, currentSunnyFactor);
    snowMat.opacity = 0.72 + (0.52 - 0.72) * currentSunnyFactor;
    if (!motionPaused) {
      const cx = focusPos?.x ?? 0;
      const cy = focusPos?.y ?? 2;
      const cz = focusPos?.z ?? 0;
      const isSunnyDrift = currentSunnyFactor > 0.5;
      const attr = snowGeo.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        const driftX = isSunnyDrift
          ? Math.sin(internalElapsed * 0.9 + i * 1.3) * 0.75 * stepDt
          : Math.sin(internalElapsed * 0.6 + i) * 0.45 * stepDt;
        const driftY = isSunnyDrift
          ? 0.25 * snowSpeeds[i] * stepDt
          : -snowSpeeds[i] * stepDt;
        let x = attr.getX(i) + driftX;
        let y = attr.getY(i) + driftY;
        let z = attr.getZ(i);
        if (y < cy - 2 || y > cy + 26 || Math.abs(x - cx) > 54 || Math.abs(z - cz) > 54) {
          y = isSunnyDrift ? cy + Math.random() * 6 : cy + 20 + Math.random() * 8;
          x = cx + (Math.random() - 0.5) * 96;
          z = cz + (Math.random() - 0.5) * 96;
        }
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    }

    // Update burst particles
    for (let i = activeBursts.length - 1; i >= 0; i--) {
      const b = activeBursts[i];
      b.life -= safeDt;
      b.vel.y -= 7.8 * safeDt;
      b.mesh.position.addScaledVector(b.vel, safeDt);
      b.mesh.rotation.x += 5.5 * safeDt;
      b.mesh.rotation.y += 4.5 * safeDt;
      b.mesh.material.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        scene.remove(b.mesh);
        b.mesh.material.dispose();
        activeBursts.splice(i, 1);
      }
    }

    // Update expanding magic shockwave rings
    for (let i = activeShockwaves.length - 1; i >= 0; i--) {
      const sw = activeShockwaves[i];
      sw.life -= safeDt;
      const t = Math.max(0, Math.min(1, 1 - sw.life / sw.maxLife));
      const easeOut = 1 - Math.pow(1 - t, 2);
      sw.mesh.scale.setScalar(1 + easeOut * 7.5);
      sw.mat.opacity = Math.max(0, (1 - t) * 0.85);
      if (sw.life <= 0) {
        scene.remove(sw.mesh);
        sw.mat.dispose();
        activeShockwaves.splice(i, 1);
      }
    }

    if (!contextLost) {
      renderer.render(scene, camera);
    }
  }

  function resize() {
    const w = Math.max(1, Math.round(window.visualViewport?.width || hostEl?.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(window.visualViewport?.height || hostEl?.clientHeight || window.innerHeight));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, device.maxPixelRatio));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function dispose() {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored, false);
    activeBursts.forEach((b) => {
      scene.remove(b.mesh);
      b.mesh.material.dispose();
    });
    activeBursts.length = 0;
    activeShockwaves.forEach((sw) => {
      scene.remove(sw.mesh);
      sw.mat.dispose();
    });
    activeShockwaves.length = 0;
    shockwaveGeo.dispose();
    snowGeo.dispose();
    snowMat.dispose();
    softSprite.dispose();
    envTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  }

  return {
    scene,
    camera,
    renderer,
    terrain,
    biomes,
    getTerrainHeight,
    setSkyMode,
    setSeason,
    setMotionPaused,
    spawnBurst,
    spawnMagicPowerWave,
    renderFrame,
    isContextLost: () => contextLost,
    resize,
    dispose,
  };
}
