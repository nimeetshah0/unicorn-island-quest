import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createTerrainAndSky, getTerrainHeight } from './terrainAndSky.js';
import { createBiomes } from './biomes.js';

const SUN_POSITION = new THREE.Vector3(42, 34, 44);
const SUN_DIR = SUN_POSITION.clone().normalize();

/**
 * Procedural equirectangular Alpine Sky HDR environment texture.
 * Deep azure zenith, crisp alpine mid-sky, warm sunlit horizon hotspot,
 * and cool snow-covered mountain bounce below the equator.
 */
function createAlpineEnvironmentTexture(renderer) {
  const width = 256;
  const height = 128;
  const supportsFloat = renderer.capabilities.isWebGL2
    && renderer.extensions.has('OES_texture_float_linear');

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
export function createSceneManager(hostEl) {
  const width = hostEl?.clientWidth || window.innerWidth;
  const height = hostEl?.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (hostEl) {
    hostEl.innerHTML = '';
    hostEl.appendChild(renderer.domElement);
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xa4cceb, 0.0022);

  // Custom procedural equirectangular Alpine Sky HDR environment lighting
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const rawEnvTex = createAlpineEnvironmentTexture(renderer);
  const envTex = pmremGenerator.fromEquirectangular(rawEnvTex).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.78;

  const camera = new THREE.PerspectiveCamera(54, width / height, 0.2, 420);
  camera.position.set(0, 6.5, 13.5);

  // 3-point alpine cinema lighting:
  // 1) Warm golden-hour key light from front-right lighting avatar, unicorn & cedar cabin
  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
  sunLight.position.copy(SUN_POSITION);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -58;
  sunLight.shadow.camera.right = 58;
  sunLight.shadow.camera.top = 58;
  sunLight.shadow.camera.bottom = -58;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);

  // 2) Cool glacial rim light from opposite rear-left for crisp alpine edge separation
  const rimLight = new THREE.DirectionalLight(0x8cc0ff, 0.55);
  rimLight.position.set(-36, 20, -34);
  scene.add(rimLight);

  // 3) Sky-to-snowbounce hemisphere fill (cool alpine blue shadows)
  const hemiLight = new THREE.HemisphereLight(0xaad4ff, 0x6b8fb8, 0.58);
  scene.add(hemiLight);

  // Cozy warm amber cabin hearth point light
  const cabinLight = new THREE.PointLight(0xffb347, 1.5, 18, 1.55);
  cabinLight.position.set(-4.2, 4.2, -3.6);
  scene.add(cabinLight);

  // Build world terrain, sky, water, rainbow arch, and biomes
  const terrain = createTerrainAndSky(scene);
  const biomes = createBiomes(scene);

  // GPU Snowfall & floating magic dust particles
  const snowCount = 380;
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
  const softSprite = createSoftParticleTexture();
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

  // Safe optional postprocessing composer with subtle UnrealBloomPass
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.12, // calibrated subtle magical bloom on emissive crystals/windows only
      0.45, // radius
      1.15  // threshold > 1.0 so bright snow never blooms out!
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch {
    composer = null;
    bloomPass = null;
  }

  // Sky mood & reduced-motion state
  let targetSkyFactor = 0.0; // 0 = day, 1 = twilight
  let currentSkyFactor = 0.0;
  let motionPaused = false;
  let internalElapsed = 0;

  const dayFogColor = new THREE.Color(0xa4cceb);
  const twFogColor = new THREE.Color(0x161b3a);
  const daySunColor = new THREE.Color(0xfff1d6);
  const twSunColor = new THREE.Color(0xb8d4ff);
  const dayRimColor = new THREE.Color(0x8cc0ff);
  const twRimColor = new THREE.Color(0x50e3c2);
  const dayHemiSky = new THREE.Color(0xaad4ff);
  const twHemiSky = new THREE.Color(0x4b4c9e);
  const dayHemiGround = new THREE.Color(0x6b8fb8);
  const twHemiGround = new THREE.Color(0x141836);

  function setSkyMode(mode) {
    targetSkyFactor = mode === 'twilight' || mode === 'aurora' || mode === 'sunset' ? 1.0 : 0.0;
  }

  function setMotionPaused(paused) {
    motionPaused = Boolean(paused);
  }

  function renderFrame(dt = 0.016, elapsed = undefined, unlockedBiomes = []) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    const stepDt = motionPaused ? 0 : safeDt;
    if (!motionPaused) {
      internalElapsed = elapsed !== undefined ? elapsed : internalElapsed + safeDt;
    }

    // Smoothly interpolate skyFactor
    currentSkyFactor += (targetSkyFactor - currentSkyFactor) * Math.min(1, safeDt * 2.2);

    // Sync lighting & fog smoothly
    scene.fog.color.lerpColors(dayFogColor, twFogColor, currentSkyFactor);
    scene.fog.density = 0.0022 + currentSkyFactor * 0.0018;
    sunLight.color.lerpColors(daySunColor, twSunColor, currentSkyFactor);
    sunLight.intensity = 2.35 - currentSkyFactor * 1.45;
    rimLight.color.lerpColors(dayRimColor, twRimColor, currentSkyFactor);
    rimLight.intensity = 0.55 - currentSkyFactor * 0.1;
    hemiLight.color.lerpColors(dayHemiSky, twHemiSky, currentSkyFactor);
    hemiLight.groundColor.lerpColors(dayHemiGround, twHemiGround, currentSkyFactor);
    hemiLight.intensity = 0.58 - currentSkyFactor * 0.22;
    scene.environmentIntensity = 0.78 - currentSkyFactor * 0.42;
    cabinLight.intensity = 1.4 + currentSkyFactor * 2.4 + Math.sin(internalElapsed * 5.2) * 0.18;

    if (bloomPass) {
      bloomPass.strength = 0.12 + currentSkyFactor * 0.08;
    }

    // Update sky dome, water ripples, rainbow arch
    terrain.update(internalElapsed, currentSkyFactor);
    biomes.update(internalElapsed, stepDt, unlockedBiomes);

    // Update drifting snowfall
    if (!motionPaused) {
      const attr = snowGeo.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        let x = attr.getX(i) + Math.sin(internalElapsed * 0.6 + i) * 0.45 * stepDt;
        let y = attr.getY(i) - snowSpeeds[i] * stepDt;
        const z = attr.getZ(i);
        if (y < 0.2) {
          y = 28 + Math.random() * 4;
          x = (Math.random() - 0.5) * 96;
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

    if (composer) {
      try {
        composer.render();
        return;
      } catch {
        composer = null;
      }
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const w = hostEl?.clientWidth || window.innerWidth;
    const h = hostEl?.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) {
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
  }

  function dispose() {
    activeBursts.forEach((b) => {
      scene.remove(b.mesh);
      b.mesh.material.dispose();
    });
    activeBursts.length = 0;
    snowGeo.dispose();
    snowMat.dispose();
    softSprite.dispose();
    rawEnvTex.dispose();
    envTex.dispose();
    pmremGenerator.dispose();
    if (composer && typeof composer.dispose === 'function') {
      composer.dispose();
    }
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
    setMotionPaused,
    spawnBurst,
    renderFrame,
    resize,
    dispose,
  };
}
